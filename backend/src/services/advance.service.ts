import { HttpError } from '../middleware/errorHandler';
import {
  AdvanceModel,
  type AdvancePaymentStatus,
  type IAdvance,
} from '../models/Advance.model';
import { EmployeeModel } from '../models/Employee.model';
import { assertValidObjectId } from '../utils/objectId';
import { calculateDefaultAdvanceAmount } from '../utils/payrollCalc';

const EMPLOYEE_POPULATE = 'employeeCode fullName role monthlySalary status photoUrl';

export interface AdvanceQuery {
  employeeId?: string;
  salaryMonth?: string;
  status?: AdvancePaymentStatus;
}

export async function listAdvances(query: AdvanceQuery): Promise<IAdvance[]> {
  const filter: Record<string, unknown> = {};

  if (query.employeeId) {
    filter.employeeId = assertValidObjectId(query.employeeId, 'employee ID');
  }
  if (query.salaryMonth) {
    filter.salaryMonth = query.salaryMonth;
  }
  if (query.status) {
    filter.status = query.status;
  }

  return AdvanceModel.find(filter)
    .populate('employeeId', EMPLOYEE_POPULATE)
    .sort({ createdAt: -1 })
    .exec();
}

export async function createAdvance(input: {
  employeeId: string;
  salaryMonth: string;
  amount?: number;
  status: AdvancePaymentStatus;
  paymentDate?: string;
  notes?: string;
}): Promise<IAdvance> {
  const empObjectId = assertValidObjectId(input.employeeId, 'employee ID');
  const employee = await EmployeeModel.findById(empObjectId).exec();
  if (!employee) {
    throw new HttpError(404, 'Employee not found.');
  }

  // 15% of employee's fixed monthly salary as default; editable by admin
  const defaultAmount = calculateDefaultAdvanceAmount(employee.monthlySalary);
  const finalAmount =
    input.amount !== undefined ? Math.round(input.amount) : defaultAmount;

  if (finalAmount < 1) {
    throw new HttpError(400, 'Advance amount must be at least 1.');
  }

  const created = await AdvanceModel.create({
    employeeId: empObjectId,
    salaryMonth: input.salaryMonth,
    defaultAmount,
    amount: finalAmount,
    status: input.status,
    paymentDate: input.status === 'paid' ? input.paymentDate : undefined,
    deductedInPayrollId: null,
    notes: input.notes,
  });

  return created.populate('employeeId', EMPLOYEE_POPULATE);
}

export async function updateAdvance(
  id: string,
  input: {
    amount?: number;
    status?: AdvancePaymentStatus;
    paymentDate?: string;
    notes?: string;
  },
): Promise<IAdvance> {
  const objectId = assertValidObjectId(id, 'advance ID');
  const advance = await AdvanceModel.findById(objectId).exec();
  if (!advance) {
    throw new HttpError(404, 'Advance record not found.');
  }

  if (advance.deductedInPayrollId !== null) {
    throw new HttpError(
      409,
      'Cannot modify an advance that has already been deducted in payroll.',
    );
  }

  const nextStatus = input.status ?? advance.status;
  if (nextStatus === 'paid' && !(input.paymentDate ?? advance.paymentDate)) {
    throw new HttpError(
      400,
      'Exact payment date is required when advance status is Paid.',
    );
  }

  if (input.amount !== undefined) {
    advance.amount = Math.round(input.amount);
  }
  advance.status = nextStatus;
  advance.paymentDate =
    nextStatus === 'paid' ? input.paymentDate ?? advance.paymentDate : undefined;
  if (input.notes !== undefined) {
    advance.notes = input.notes;
  }

  await advance.save();
  return advance.populate('employeeId', EMPLOYEE_POPULATE);
}

export async function deleteAdvance(id: string): Promise<void> {
  const objectId = assertValidObjectId(id, 'advance ID');
  const advance = await AdvanceModel.findById(objectId).exec();
  if (!advance) {
    throw new HttpError(404, 'Advance record not found.');
  }

  if (advance.deductedInPayrollId !== null) {
    throw new HttpError(
      409,
      'Cannot delete an advance that has already been deducted in payroll.',
    );
  }

  await AdvanceModel.deleteOne({ _id: objectId }).exec();
}
