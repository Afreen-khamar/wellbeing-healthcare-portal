import { z } from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const assignStaffSchema = z.object({
  employeeIds: z
    .array(z.string().trim().min(1))
    .min(1, 'Select at least one employee to assign.'),
  startDate: z
    .string({ required_error: 'Assignment start date is required.' })
    .regex(ISO_DATE_REGEX, 'Start date must be YYYY-MM-DD.'),
  roleNote: z.string().trim().max(160).optional(),
});

export const replaceStaffSchema = z.object({
  replacementEmployeeId: z
    .string({ required_error: 'Replacement employee ID is required.' })
    .trim()
    .min(1, 'Replacement employee ID is required.'),
  replacedDate: z
    .string({ required_error: 'Replacement date is required.' })
    .regex(ISO_DATE_REGEX, 'Replacement date must be YYYY-MM-DD.'),
  reason: z.string().trim().max(300).optional(),
});

export const removeStaffSchema = z.object({
  endDate: z
    .string({ required_error: 'End date is required.' })
    .regex(ISO_DATE_REGEX, 'End date must be YYYY-MM-DD.'),
  reason: z.string().trim().max(300).optional(),
});
