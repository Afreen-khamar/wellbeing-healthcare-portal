import { z } from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const employeeStatusSchema = z.enum(['active', 'inactive', 'left']);

export const createEmployeeSchema = z.object({
  fullName: z
    .string({ required_error: 'Full name is required.' })
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(120),
  phone: z
    .string({ required_error: 'Phone number is required.' })
    .trim()
    .min(7, 'Phone number is too short.'),
  role: z
    .string({ required_error: 'Designation / role is required.' })
    .trim()
    .min(2, 'Designation / role is required.')
    .max(100),
  department: z.string().trim().min(1).max(100).default('Operations'),
  status: employeeStatusSchema.default('active'),
  joiningDate: z
    .string({ required_error: 'Joining date is required.' })
    .regex(ISO_DATE_REGEX, 'Joining date must be YYYY-MM-DD.'),
  salaryStartDay: z.coerce.number().int().min(1).max(31).default(1),
  monthlySalary: z.coerce
    .number({ required_error: 'Fixed monthly salary is required.' })
    .min(0, 'Monthly salary cannot be negative.'),
  photoUrl: z.string().trim().optional(),
  photoPublicId: z.string().trim().optional(),
  address: z.string().trim().optional(),
  emergencyContact: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export const updateEmployeeSchema = createEmployeeSchema.partial();

export const changeEmployeeStatusSchema = z.object({
  status: employeeStatusSchema,
});

export const employeeQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum(['all', 'active', 'inactive', 'left']).optional(),
});
