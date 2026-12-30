import mongoose from 'mongoose';
import { HttpError } from '../middleware/errorHandler';
import { AdvanceModel } from '../models/Advance.model';
import { EmployeeModel } from '../models/Employee.model';
import {
  PayrollModel,
  type IPayroll,
  type ISalaryDeductions,
  type PayrollStatus,
} from '../models/Payroll.model';
import { SalaryPaymentModel } from '../models/SalaryPayment.model';
import { SettingsModel } from '../models/Settings.model';
import { assertValidObjectId } from '../utils/objectId';
import {
  computePayrollTotals,
  normalizeDeductions,
} from '../utils/payrollCalc';

export interface PayrollQuery {
  salaryMonth?: string;
  employeeId?: string;
  status?: PayrollStatus;
}

export async function listPayrolls(query: PayrollQuery): Promise<IPayroll[]> {
  const filter: Record<string, unknown> = {};
  if (query.salaryMonth) filter.salaryMonth = query.salaryMonth;
  if (query.employeeId) {
    filter.employeeId = assertValidObjectId(query.employeeId, 'employee ID');
  }
  if (query.status) filter.status = query.status;

  return PayrollModel.find(filter)
    .sort({ salaryMonth: -1, createdAt: -1 })
    .exec();
}

export async function getPayrollByEmployeeAndMonth(
  employeeId: string,
  salaryMonth: string,
): Promise<IPayroll> {
  const empObjectId = assertValidObjectId(employeeId, 'employee ID');
  const record = await PayrollModel.findOne({
    employeeId: empObjectId,
    salaryMonth,
  }).exec();
  if (!record) {
    throw new HttpError(404, 'Payroll record not found for employee and month.');
  }
  return record;
}

export async function getPayslipData(payrollId: string) {
  const objectId = assertValidObjectId(payrollId, 'payroll ID');
  const payroll = await PayrollModel.findById(objectId).exec();
  if (!payroll) {
    throw new HttpError(404, 'Payroll record not found.');
  }

  const [payments, settings] = await Promise.all([
    SalaryPaymentModel.find({ payrollId: objectId })
      .sort({ paymentDate: 1 })
      .exec(),
    SettingsModel.findOne({ singletonKey: 'workspace_settings' }).exec(),
  ]);

  return {
    payroll,
    payments,
    company: {
      companyName: settings?.companyName ?? 'WellBeing Healthcare Service',
      tagline: settings?.tagline ?? 'Healing Hands Caring Hearts',
      logoUrl: settings?.logoUrl ?? '/assets/wellbeing-logo.jpg',
      companyAddress: settings?.companyAddress ?? '',
      companyPhone: settings?.companyPhone ?? '',
      currencyCode: settings?.currencyCode ?? 'INR',
      currencySymbol: settings?.currencySymbol ?? '₹',
    },
  };
}

export async function generatePayrollForEmployee(input: {
  employeeId: string;
  salaryMonth: string;
  deductions?: Partial<Record<keyof ISalaryDeductions, number | null>>;
  note?: string;
}): Promise<IPayroll> {
  const empObjectId = assertValidObjectId(input.employeeId, 'employee ID');
  const session = await mongoose.startSession();

  try {
    let createdPayroll: IPayroll | null = null;

    await session.withTransaction(async () => {
      const employee = await EmployeeModel.findById(empObjectId).session(session);
      if (!employee) {
        throw new HttpError(404, 'Employee not found.');
      }

      const duplicate = await PayrollModel.exists({
        employeeId: empObjectId,
        salaryMonth: input.salaryMonth,
      }).session(session);

      if (duplicate) {
        throw new HttpError(
          409,
          `Payroll already exists for ${employee.fullName} in ${input.salaryMonth}.`,
        );
      }

      // Only PAID advances that have NOT yet been deducted are eligible
      const eligiblePaidAdvances = await AdvanceModel.find({
        employeeId: empObjectId,
        salaryMonth: input.salaryMonth,
        status: 'paid',
        deductedInPayrollId: null,
      }).session(session);

      const deductions = normalizeDeductions(input.deductions);
      let deductedAdvanceIds: mongoose.Types.ObjectId[] = [];
      let advancePaymentDate: string | null = null;

      // Auto-populate Paid advances unless admin explicitly passed null
      const adminExplicitlyClearedAdvance =
        input.deductions && input.deductions.advance === null;

      if (!adminExplicitlyClearedAdvance && eligiblePaidAdvances.length > 0) {
        const paidSum = eligiblePaidAdvances.reduce(
          (sum, adv) => sum + adv.amount,
          0,
        );
        if (deductions.advance === null) {
          deductions.advance = paidSum;
        }
        deductedAdvanceIds = eligiblePaidAdvances.map(
          (adv) => adv._id as mongoose.Types.ObjectId,
        );
        const dates = eligiblePaidAdvances
          .map((a) => a.paymentDate)
          .filter((d): d is string => Boolean(d));
        advancePaymentDate = dates.length > 0 ? dates[dates.length - 1] : null;
      }

      const { totalDeductions, netPayable } = computePayrollTotals(
        employee.monthlySalary,
        deductions,
      );

      const [payroll] = await PayrollModel.create(
        [
          {
            employeeId: empObjectId,
            salaryMonth: input.salaryMonth,
            employeeCodeSnapshot: employee.employeeCode,
            employeeNameSnapshot: employee.fullName,
            designationSnapshot: employee.role,
            baseSalary: employee.monthlySalary,
            deductions,
            deductedAdvanceIds,
            advancePaymentDate,
            totalDeductions,
            netPayable,
            amountPaid: 0,
            remainingBalance: netPayable,
            status: 'unpaid',
            note: input.note?.trim() || undefined,
          },
        ],
        { session },
      );

      // Atomically lock deducted advances so they can NEVER be deducted twice
      if (deductedAdvanceIds.length > 0) {
        const updateRes = await AdvanceModel.updateMany(
          {
            _id: { $in: deductedAdvanceIds },
            status: 'paid',
            deductedInPayrollId: null,
          },
          { $set: { deductedInPayrollId: payroll._id } },
          { session },
        );

        if (updateRes.modifiedCount !== deductedAdvanceIds.length) {
          throw new HttpError(
            409,
            'One or more advances were already deducted in another payroll.',
          );
        }
      }

      createdPayroll = payroll;
    });

    if (!createdPayroll) {
      throw new HttpError(500, 'Failed to generate payroll.');
    }
    return createdPayroll;
  } finally {
    await session.endSession();
  }
}

export async function generateBulkPayroll(input: {
  salaryMonth: string;
  employeeIds?: string[];
}): Promise<{ created: IPayroll[]; skipped: string[] }> {
  const empFilter: Record<string, unknown> = { status: 'active' };
  if (input.employeeIds && input.employeeIds.length > 0) {
    empFilter._id = {
      $in: input.employeeIds.map((id) =>
        assertValidObjectId(id, 'employee ID'),
      ),
    };
  }

  const employees = await EmployeeModel.find(empFilter).exec();
  const created: IPayroll[] = [];
  const skipped: string[] = [];

  for (const emp of employees) {
    const exists = await PayrollModel.exists({
      employeeId: emp._id,
      salaryMonth: input.salaryMonth,
    });
    if (exists) {
      skipped.push(String(emp._id));
      continue;
    }

    const record = await generatePayrollForEmployee({
      employeeId: String(emp._id),
      salaryMonth: input.salaryMonth,
    });
    created.push(record);
  }

  return { created, skipped };
}

/**
 * Allows editing deductions/notes BEFORE any payment has been recorded.
 * Prevents altering finalized or partially-paid payroll records.
 */
export async function updatePayrollBeforeFinalization(
  payrollId: string,
  input: {
    deductions?: Partial<Record<keyof ISalaryDeductions, number | null>>;
    note?: string;
  },
): Promise<IPayroll> {
  const objectId = assertValidObjectId(payrollId, 'payroll ID');
  const payroll = await PayrollModel.findById(objectId).exec();
  if (!payroll) {
    throw new HttpError(404, 'Payroll record not found.');
  }

  if (payroll.amountPaid > 0 || payroll.status !== 'unpaid') {
    throw new HttpError(
      409,
      'Cannot modify deductions after salary payments have been recorded.',
    );
  }

  if (input.deductions) {
    const merged: ISalaryDeductions = {
      advance:
        input.deductions.advance !== undefined
          ? input.deductions.advance
          : payroll.deductions.advance,
      food:
        input.deductions.food !== undefined
          ? input.deductions.food
          : payroll.deductions.food,
      accommodation:
        input.deductions.accommodation !== undefined
          ? input.deductions.accommodation
          : payroll.deductions.accommodation,
      transport:
        input.deductions.transport !== undefined
          ? input.deductions.transport
          : payroll.deductions.transport,
      penalty:
        input.deductions.penalty !== undefined
          ? input.deductions.penalty
          : payroll.deductions.penalty,
      leave:
        input.deductions.leave !== undefined
          ? input.deductions.leave
          : payroll.deductions.leave,
    };

    const normalized = normalizeDeductions(merged);
    const { totalDeductions, netPayable } = computePayrollTotals(
      payroll.baseSalary,
      normalized,
    );

    payroll.deductions = normalized;
    payroll.totalDeductions = totalDeductions;
    payroll.netPayable = netPayable;
    payroll.remainingBalance = netPayable;
  }

  if (input.note !== undefined) {
    payroll.note = input.note.trim() || undefined;
  }

  await payroll.save();
  return payroll;
}
