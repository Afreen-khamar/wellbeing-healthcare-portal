import mongoose from 'mongoose';
import { env } from '../config/env';
import { HttpError } from '../middleware/errorHandler';
import { AdvanceModel } from '../models/Advance.model';
import { AttendanceModel } from '../models/Attendance.model';
import { ClientModel } from '../models/Client.model';
import { CounterModel } from '../models/Counter.model';
import { EmployeeModel } from '../models/Employee.model';
import { PayrollModel } from '../models/Payroll.model';
import { SalaryPaymentModel } from '../models/SalaryPayment.model';
import { SettingsModel } from '../models/Settings.model';
import { StaffAssignmentModel } from '../models/StaffAssignment.model';

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  counts: Record<string, number>;
  data: {
    settings: Record<string, unknown>[];
    counters: Record<string, unknown>[];
    employees: Record<string, unknown>[];
    clients: Record<string, unknown>[];
    staffAssignments: Record<string, unknown>[];
    attendance: Record<string, unknown>[];
    advances: Record<string, unknown>[];
    payrolls: Record<string, unknown>[];
    salaryPayments: Record<string, unknown>[];
  };
}

/**
 * Exports all business collections, counters, and settings.
 * Excludes AdminUser credentials/password hashes.
 */
export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const [
    settings,
    counters,
    employees,
    clients,
    staffAssignments,
    attendance,
    advances,
    payrolls,
    salaryPayments,
  ] = await Promise.all([
    SettingsModel.find().lean().exec(),
    CounterModel.find().lean().exec(),
    EmployeeModel.find().lean().exec(),
    ClientModel.find().lean().exec(),
    StaffAssignmentModel.find().lean().exec(),
    AttendanceModel.find().lean().exec(),
    AdvanceModel.find().lean().exec(),
    PayrollModel.find().lean().exec(),
    SalaryPaymentModel.find().lean().exec(),
  ]);

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    counts: {
      settings: settings.length,
      counters: counters.length,
      employees: employees.length,
      clients: clients.length,
      staffAssignments: staffAssignments.length,
      attendance: attendance.length,
      advances: advances.length,
      payrolls: payrolls.length,
      salaryPayments: salaryPayments.length,
    },
    data: {
      settings: settings as unknown as Record<string, unknown>[],
      counters: counters as unknown as Record<string, unknown>[],
      employees: employees as unknown as Record<string, unknown>[],
      clients: clients as unknown as Record<string, unknown>[],
      staffAssignments: staffAssignments as unknown as Record<string, unknown>[],
      attendance: attendance as unknown as Record<string, unknown>[],
      advances: advances as unknown as Record<string, unknown>[],
      payrolls: payrolls as unknown as Record<string, unknown>[],
      salaryPayments: salaryPayments as unknown as Record<string, unknown>[],
    },
  };
}

/**
 * Restores a validated backup snapshot inside a MongoDB transaction.
 * Never touches AdminUser credentials.
 */
export async function restoreDatabaseBackup(input: {
  allowProductionRestore?: boolean;
  backup: {
    schemaVersion: 1;
    exportedAt: string;
    data: BackupPayload['data'];
  };
}): Promise<{ restoredCounts: Record<string, number> }> {
  if (env.NODE_ENV === 'production' && !input.allowProductionRestore) {
    throw new HttpError(
      403,
      'Production restore requires explicit allowProductionRestore: true safeguard.',
    );
  }

  const { data } = input.backup;
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      await Promise.all([
        SalaryPaymentModel.deleteMany({}, { session }),
        PayrollModel.deleteMany({}, { session }),
        AdvanceModel.deleteMany({}, { session }),
        AttendanceModel.deleteMany({}, { session }),
        StaffAssignmentModel.deleteMany({}, { session }),
        ClientModel.deleteMany({}, { session }),
        EmployeeModel.deleteMany({}, { session }),
        CounterModel.deleteMany({}, { session }),
        SettingsModel.deleteMany({}, { session }),
      ]);

      if (data.settings.length > 0) {
        await SettingsModel.insertMany(data.settings, { session, ordered: true });
      }
      if (data.counters.length > 0) {
        await CounterModel.insertMany(data.counters, { session, ordered: true });
      }
      if (data.employees.length > 0) {
        await EmployeeModel.insertMany(data.employees, { session, ordered: true });
      }
      if (data.clients.length > 0) {
        await ClientModel.insertMany(data.clients, { session, ordered: true });
      }
      if (data.staffAssignments.length > 0) {
        await StaffAssignmentModel.insertMany(data.staffAssignments, {
          session,
          ordered: true,
        });
      }
      if (data.attendance.length > 0) {
        await AttendanceModel.insertMany(data.attendance, {
          session,
          ordered: true,
        });
      }
      if (data.advances.length > 0) {
        await AdvanceModel.insertMany(data.advances, { session, ordered: true });
      }
      if (data.payrolls.length > 0) {
        await PayrollModel.insertMany(data.payrolls, { session, ordered: true });
      }
      if (data.salaryPayments.length > 0) {
        await SalaryPaymentModel.insertMany(data.salaryPayments, {
          session,
          ordered: true,
        });
      }
    });

    return {
      restoredCounts: {
        settings: data.settings.length,
        counters: data.counters.length,
        employees: data.employees.length,
        clients: data.clients.length,
        staffAssignments: data.staffAssignments.length,
        attendance: data.attendance.length,
        advances: data.advances.length,
        payrolls: data.payrolls.length,
        salaryPayments: data.salaryPayments.length,
      },
    };
  } finally {
    await session.endSession();
  }
}
