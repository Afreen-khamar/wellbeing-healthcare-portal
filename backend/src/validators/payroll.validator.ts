import { z } from 'zod';

const MONTH_REGEX = /^\d{4}-\d{2}$/;

const nullableDeduction = z.union([
  z.coerce.number().min(0, 'Deduction cannot be negative.'),
  z.null(),
]).optional();

export const deductionsInputSchema = z
  .object({
    advance: nullableDeduction,
    food: nullableDeduction,
    accommodation: nullableDeduction,
    transport: nullableDeduction,
    penalty: nullableDeduction,
    leave: nullableDeduction,
  })
  .optional();

export const generatePayrollSchema = z.object({
  employeeId: z.string().trim().min(1, 'Employee ID is required.'),
  salaryMonth: z
    .string()
    .regex(MONTH_REGEX, 'Salary month must be YYYY-MM.'),
  deductions: deductionsInputSchema,
  note: z.string().trim().max(300).optional(),
});

export const generateBulkPayrollSchema = z.object({
  salaryMonth: z
    .string()
    .regex(MONTH_REGEX, 'Salary month must be YYYY-MM.'),
  employeeIds: z.array(z.string().trim().min(1)).optional(),
});

export const updatePayrollSchema = z.object({
  deductions: deductionsInputSchema,
  note: z.string().trim().max(300).optional(),
});

export const payrollQuerySchema = z.object({
  salaryMonth: z.string().regex(MONTH_REGEX).optional(),
  employeeId: z.string().trim().optional(),
  status: z.enum(['unpaid', 'partially_paid', 'paid']).optional(),
});
