import { z } from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-\d{2}$/;

export const attendanceStatusSchema = z.enum([
  'present',
  'absent',
  'half_day',
  'weekly_off',
  'holiday',
]);

export const markAttendanceSchema = z.object({
  employeeId: z.string().trim().min(1, 'Employee ID is required.'),
  date: z.string().regex(ISO_DATE_REGEX, 'Date must be YYYY-MM-DD.'),
  status: attendanceStatusSchema,
  checkIn: z.string().trim().optional(),
  checkOut: z.string().trim().optional(),
  note: z.string().trim().max(250).optional(),
});

export const batchAttendanceSchema = z.object({
  records: z
    .array(markAttendanceSchema)
    .min(1, 'At least one attendance record is required.'),
});

export const updateAttendanceSchema = z.object({
  status: attendanceStatusSchema.optional(),
  checkIn: z.string().trim().optional(),
  checkOut: z.string().trim().optional(),
  note: z.string().trim().max(250).optional(),
});

export const attendanceQuerySchema = z.object({
  date: z.string().regex(ISO_DATE_REGEX).optional(),
  month: z.string().regex(MONTH_REGEX).optional(),
  employeeId: z.string().trim().optional(),
  status: attendanceStatusSchema.optional(),
});
