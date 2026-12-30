import { z } from 'zod';
import { paymentMethodSchema } from './payment.validator';

export const updateSettingsSchema = z.object({
  companyName: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().trim().min(2).max(160).optional(),
  logoUrl: z.string().trim().min(1).optional(),
  logoPublicId: z.string().trim().nullable().optional(),
  companyAddress: z.string().trim().min(3).max(300).optional(),
  companyPhone: z.string().trim().min(5).max(40).optional(),
  employeeIdPrefix: z.string().trim().min(1).max(10).toUpperCase().optional(),
  employeeIdPadding: z.coerce.number().int().min(2).max(8).optional(),
  clientIdPrefix: z.string().trim().min(1).max(10).toUpperCase().optional(),
  clientIdPadding: z.coerce.number().int().min(2).max(8).optional(),
  currencyCode: z.string().trim().min(3).max(6).toUpperCase().optional(),
  currencySymbol: z.string().trim().min(1).max(5).optional(),
  defaultCheckIn: z.string().trim().optional(),
  defaultCheckOut: z.string().trim().optional(),
  defaultPaymentMethod: paymentMethodSchema.optional(),
});

export const backupRestoreSchema = z.object({
  confirmOverwrite: z.literal(true, {
    errorMap: () => ({
      message: 'confirmOverwrite must be true to restore backup data.',
    }),
  }),
  confirmationPhrase: z.literal('RESTORE_WELLBEING_DATA', {
    errorMap: () => ({
      message: 'confirmationPhrase must equal RESTORE_WELLBEING_DATA.',
    }),
  }),
  allowProductionRestore: z.boolean().optional(),
  backup: z.object({
    schemaVersion: z.literal(1),
    exportedAt: z.string().min(1),
    data: z.object({
      settings: z.array(z.record(z.unknown())).optional().default([]),
      counters: z.array(z.record(z.unknown())).optional().default([]),
      employees: z.array(z.record(z.unknown())),
      clients: z.array(z.record(z.unknown())),
      staffAssignments: z.array(z.record(z.unknown())),
      attendance: z.array(z.record(z.unknown())),
      advances: z.array(z.record(z.unknown())),
      payrolls: z.array(z.record(z.unknown())),
      salaryPayments: z.array(z.record(z.unknown())),
    }),
  }),
});
