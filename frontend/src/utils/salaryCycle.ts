import { appConfig } from '../config/appConfig';
import type {
  AdvanceRecord,
  PayrollRecord,
  PayrollStatus,
  SalaryDeductions,
} from '../types';

/**
 * Calculates the default advance amount (15% of employee's monthly fixed salary).
 * Used ONLY as the default value when creating a new advance.
 */
export function calculateDefaultAdvance(monthlySalary: number): number {
  const safe = Number.isFinite(monthlySalary) ? Math.max(0, monthlySalary) : 0;
  return Math.round((safe * appConfig.defaultAdvancePercent) / 100);
}

/**
 * Converts an optional deduction value safely into a non-negative number for calculation.
 * Undefined / blank counts as 0.
 */
export function toNumericDeduction(value?: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.round(value);
}

/**
 * Computes total deductions across all six optional fields.
 */
export function sumDeductions(deductions: SalaryDeductions): number {
  return (
    toNumericDeduction(deductions.advance) +
    toNumericDeduction(deductions.food) +
    toNumericDeduction(deductions.accommodation) +
    toNumericDeduction(deductions.transport) +
    toNumericDeduction(deductions.penalty) +
    toNumericDeduction(deductions.leave)
  );
}

/**
 * Computes net salary payable = Fixed Monthly Salary - Total Deductions.
 */
export function computeNetSalary(
  baseSalary: number,
  deductions: SalaryDeductions,
): { totalDeductions: number; netPayable: number } {
  const totalDeductions = sumDeductions(deductions);
  const netPayable = Math.max(0, Math.round(baseSalary) - totalDeductions);
  return { totalDeductions, netPayable };
}

/**
 * Determines payroll status based on net payable and amount paid.
 */
export function derivePayrollStatus(
  netPayable: number,
  amountPaid: number,
): PayrollStatus {
  if (amountPaid <= 0) return 'unpaid';
  if (amountPaid >= netPayable) return 'paid';
  return 'partially_paid';
}

/**
 * Collects all Paid advances for an employee + salary month that have NOT yet been
 * deducted in another payroll record (prevents duplicate deductions).
 * Not Paid advances are NEVER returned.
 */
export function getEligiblePaidAdvances(
  employeeId: string,
  salaryMonth: string,
  advances: AdvanceRecord[],
  payrollRecords: PayrollRecord[],
  excludePayrollId?: string,
): AdvanceRecord[] {
  const alreadyDeductedIds = new Set<string>();
  for (const rec of payrollRecords) {
    if (excludePayrollId && rec.id === excludePayrollId) continue;
    for (const advId of rec.deductedAdvanceIds) {
      alreadyDeductedIds.add(advId);
    }
  }

  return advances.filter(
    (adv) =>
      adv.employeeId === employeeId &&
      adv.salaryMonth === salaryMonth &&
      adv.status === 'paid' &&
      !alreadyDeductedIds.has(adv.id),
  );
}

/**
 * Builds a CSV string safely escaped for download.
 */
export function buildCsv(
  headers: string[],
  rows: (string | number)[][],
): string {
  const escape = (cell: string | number) => {
    const str = String(cell ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [
    headers.map(escape).join(','),
    ...rows.map((row) => row.map(escape).join(',')),
  ].join('\n');
}

export function triggerTextDownload(
  filename: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8',
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
