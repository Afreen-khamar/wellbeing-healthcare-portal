import mongoose from 'mongoose';
import { HttpError } from '../middleware/errorHandler';
import { PayrollModel, type IPayroll } from '../models/Payroll.model';
import {
  SalaryPaymentModel,
  type ISalaryPayment,
  type PaymentMethod,
} from '../models/SalaryPayment.model';
import { assertValidObjectId } from '../utils/objectId';
import { derivePayrollStatus } from '../utils/payrollCalc';

export interface PaymentQuery {
  employeeId?: string;
  salaryMonth?: string;
  payrollId?: string;
}

export async function listSalaryPayments(
  query: PaymentQuery,
): Promise<ISalaryPayment[]> {
  const filter: Record<string, unknown> = {};
  if (query.employeeId) {
    filter.employeeId = assertValidObjectId(query.employeeId, 'employee ID');
  }
  if (query.payrollId) {
    filter.payrollId = assertValidObjectId(query.payrollId, 'payroll ID');
  }
  if (query.salaryMonth) {
    filter.salaryMonth = query.salaryMonth;
  }

  return SalaryPaymentModel.find(filter)
    .sort({ paymentDate: -1, createdAt: -1 })
    .exec();
}

/**
 * Records a partial or full salary payment inside a MongoDB transaction.
 * Atomically updates Payroll amountPaid, remainingBalance, status, and lastPaymentDate.
 * Never allows total payments to exceed netPayable.
 */
export async function recordSalaryPayment(input: {
  payrollId: string;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  reference?: string;
  note?: string;
}): Promise<{ payment: ISalaryPayment; payroll: IPayroll }> {
  const payrollObjectId = assertValidObjectId(input.payrollId, 'payroll ID');
  const paymentAmount = Math.round(input.amount);
  if (paymentAmount < 1) {
    throw new HttpError(400, 'Payment amount must be at least 1.');
  }

  const session = await mongoose.startSession();
  try {
    let createdPayment: ISalaryPayment | null = null;
    let updatedPayroll: IPayroll | null = null;

    await session.withTransaction(async () => {
      const payroll = await PayrollModel.findById(payrollObjectId).session(
        session,
      );
      if (!payroll) {
        throw new HttpError(404, 'Payroll record not found.');
      }

      const nextPaid = payroll.amountPaid + paymentAmount;
      if (nextPaid > payroll.netPayable) {
        throw new HttpError(
          400,
          `Payment (${paymentAmount}) exceeds remaining salary balance (${payroll.remainingBalance}).`,
        );
      }

      const [payment] = await SalaryPaymentModel.create(
        [
          {
            payrollId: payroll._id,
            employeeId: payroll.employeeId,
            salaryMonth: payroll.salaryMonth,
            amount: paymentAmount,
            paymentDate: input.paymentDate,
            method: input.method,
            reference: input.reference?.trim() || undefined,
            note: input.note?.trim() || undefined,
          },
        ],
        { session },
      );

      payroll.amountPaid = nextPaid;
      payroll.remainingBalance = Math.max(0, payroll.netPayable - nextPaid);
      payroll.status = derivePayrollStatus(payroll.netPayable, nextPaid);
      payroll.lastPaymentDate = input.paymentDate;
      await payroll.save({ session });

      createdPayment = payment;
      updatedPayroll = payroll;
    });

    if (!createdPayment || !updatedPayroll) {
      throw new HttpError(500, 'Failed to record salary payment.');
    }

    return { payment: createdPayment, payroll: updatedPayroll };
  } finally {
    await session.endSession();
  }
}
