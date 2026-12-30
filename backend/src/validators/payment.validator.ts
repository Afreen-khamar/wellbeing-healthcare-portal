import { z } from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-\d{2}$/;

export const paymentMethodSchema = z.enum([
  'cash',
  'bank_transfer',
  'upi',
  'cheque',
]);

export const recordPaymentSchema = z.object({
  payrollId: z.string().trim().min(1, 'Payroll ID is required.'),
  amount: z.coerce.number().min(1, 'Payment amount must be at least 1.'),
  paymentDate: z
    .string()
    .regex(ISO_DATE_REGEX, 'Payment date must be YYYY-MM-DD.'),
  method: paymentMethodSchema.default('bank_transfer'),
  reference: z.string().trim().max(100).optional(),
  note: z.string().trim().max(250).optional(),
});

export const paymentQuerySchema = z.object({
  employeeId: z.string().trim().optional(),
  salaryMonth: z.string().regex(MONTH_REGEX).optional(),
  payrollId: z.string().trim().optional(),
});
