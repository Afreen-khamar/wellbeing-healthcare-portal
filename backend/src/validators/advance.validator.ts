import { z } from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-\d{2}$/;

export const advanceStatusSchema = z.enum(['paid', 'not_paid']);

export const createAdvanceSchema = z
  .object({
    employeeId: z.string().trim().min(1, 'Employee ID is required.'),
    salaryMonth: z
      .string()
      .regex(MONTH_REGEX, 'Salary month must be YYYY-MM.'),
    amount: z.coerce
      .number()
      .min(1, 'Advance amount must be at least 1.')
      .optional(),
    status: advanceStatusSchema.default('not_paid'),
    paymentDate: z
      .string()
      .regex(ISO_DATE_REGEX, 'Payment date must be YYYY-MM-DD.')
      .optional(),
    notes: z.string().trim().max(300).optional(),
  })
  .refine((data) => data.status !== 'paid' || Boolean(data.paymentDate), {
    message: 'Payment date is required when advance status is Paid.',
    path: ['paymentDate'],
  });

export const updateAdvanceSchema = z
  .object({
    amount: z.coerce.number().min(1).optional(),
    status: advanceStatusSchema.optional(),
    paymentDate: z.string().regex(ISO_DATE_REGEX).optional(),
    notes: z.string().trim().max(300).optional(),
  })
  .refine((data) => data.status !== 'paid' || Boolean(data.paymentDate), {
    message: 'Payment date is required when marking advance as Paid.',
    path: ['paymentDate'],
  });

export const advanceQuerySchema = z.object({
  employeeId: z.string().trim().optional(),
  salaryMonth: z.string().regex(MONTH_REGEX).optional(),
  status: advanceStatusSchema.optional(),
});
