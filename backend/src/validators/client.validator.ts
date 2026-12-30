import { z } from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const createClientSchema = z.object({
  fullName: z
    .string({ required_error: 'Client name is required.' })
    .trim()
    .min(2, 'Client name must be at least 2 characters.')
    .max(120),
  phone: z
    .string({ required_error: 'Phone number is required.' })
    .trim()
    .min(7, 'Phone number is too short.'),
  address: z
    .string({ required_error: 'Complete address is required.' })
    .trim()
    .min(3, 'Complete address is required.'),
  serviceRequired: z
    .string({ required_error: 'Service required is mandatory.' })
    .trim()
    .min(2, 'Service required is mandatory.'),
  startDate: z
    .string({ required_error: 'Service start date is required.' })
    .regex(ISO_DATE_REGEX, 'Start date must be YYYY-MM-DD.'),
  notes: z.string().trim().optional(),
});

export const updateClientSchema = createClientSchema.partial();

export const completeClientSchema = z.object({
  completionDate: z
    .string({ required_error: 'Completion date is required.' })
    .regex(ISO_DATE_REGEX, 'Completion date must be YYYY-MM-DD.'),
});

export const clientQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum(['all', 'active', 'completed']).optional(),
});
