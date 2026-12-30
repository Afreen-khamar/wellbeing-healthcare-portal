import { HttpError } from '../middleware/errorHandler';
import type { ISalaryDeductions, PayrollStatus } from '../models/Payroll.model';

/**
 * Normalizes an optional deduction field:
 * - Blank / undefined / null stays `null` (never coerced to 0).
 * - Provided positive/zero numbers are rounded to nearest integer.
 */
export function normalizeOptionalDeduction(
  value: number | null | undefined,
): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (!Number.isFinite(value) || value < 0) {
    throw new HttpError(400, 'Deduction amounts cannot be negative.');
  }
  return Math.round(value);
}

export function normalizeDeductions(
  input?: Partial<Record<keyof ISalaryDeductions, number | null>>,
): ISalaryDeductions {
  return {
    advance: normalizeOptionalDeduction(input?.advance),
    food: normalizeOptionalDeduction(input?.food),
    accommodation: normalizeOptionalDeduction(input?.accommodation),
    transport: normalizeOptionalDeduction(input?.transport),
    penalty: normalizeOptionalDeduction(input?.penalty),
    leave: normalizeOptionalDeduction(input?.leave),
  };
}

export function toNumericDeduction(value: number | null | undefined): number {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.round(value));
}

export function computePayrollTotals(
  baseSalary: number,
  deductions: ISalaryDeductions,
): { totalDeductions: number; netPayable: number } {
  const safeBase = Math.max(0, Math.round(baseSalary));
  const totalDeductions =
    toNumericDeduction(deductions.advance) +
    toNumericDeduction(deductions.food) +
    toNumericDeduction(deductions.accommodation) +
    toNumericDeduction(deductions.transport) +
    toNumericDeduction(deductions.penalty) +
    toNumericDeduction(deductions.leave);

  if (totalDeductions > safeBase) {
    throw new HttpError(
      400,
      `Total deductions (${totalDeductions}) cannot exceed base salary (${safeBase}).`,
    );
  }

  return {
    totalDeductions,
    netPayable: safeBase - totalDeductions,
  };
}

export function derivePayrollStatus(
  netPayable: number,
  amountPaid: number,
): PayrollStatus {
  if (amountPaid <= 0) return 'unpaid';
  if (amountPaid >= netPayable) return 'paid';
  return 'partially_paid';
}

export function calculateDefaultAdvanceAmount(monthlySalary: number): number {
  const safe = Number.isFinite(monthlySalary) ? Math.max(0, monthlySalary) : 0;
  return Math.round(safe * 0.15);
}
