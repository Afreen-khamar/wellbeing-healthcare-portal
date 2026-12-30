import { appConfig } from '../config/appConfig';
import { apiRequest, setCsrfToken } from './apiClient';
import type {
  AdvancePaymentStatus,
  AdvanceRecord,
  AttendanceRecord,
  AttendanceStatus,
  Client,
  ClientFormInput,
  Employee,
  EmployeeFormInput,
  EmployeeStatus,
  PaymentMethod,
  PayrollRecord,
  SalaryDeductions,
  StaffAssignment,
  WorkspaceSettings,
} from '../types';

type RawDoc = Record<string, unknown>;

function extractId(val: unknown): string {
  if (typeof val === 'string') return val;
  if (val && typeof val === 'object') {
    const obj = val as RawDoc;
    if (typeof obj._id === 'string') return obj._id;
    if (typeof obj.id === 'string') return obj.id;
  }
  return '';
}

function normalizeEmployee(raw: RawDoc): Employee {
  return {
    id: extractId(raw._id ?? raw.id),
    employeeCode: String(raw.employeeCode ?? ''),
    fullName: String(raw.fullName ?? ''),
    phone: String(raw.phone ?? ''),
    role: String(raw.role ?? ''),
    department: String(raw.department ?? 'Operations'),
    status: (raw.status as EmployeeStatus) ?? 'active',
    joiningDate: String(raw.joiningDate ?? ''),
    salaryStartDay: Number(raw.salaryStartDay ?? 1),
    monthlySalary: Number(raw.monthlySalary ?? 0),
    photoUrl: typeof raw.photoUrl === 'string' ? raw.photoUrl : undefined,
    photoPublicId:
      typeof raw.photoPublicId === 'string' ? raw.photoPublicId : undefined,
    address: typeof raw.address === 'string' ? raw.address : undefined,
    emergencyContact:
      typeof raw.emergencyContact === 'string'
        ? raw.emergencyContact
        : undefined,
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
    createdAt: String(raw.createdAt ?? ''),
    updatedAt: String(raw.updatedAt ?? ''),
  };
}

function normalizeClient(raw: RawDoc): Client {
  return {
    id: extractId(raw._id ?? raw.id),
    clientCode: String(raw.clientCode ?? ''),
    fullName: String(raw.fullName ?? ''),
    phone: String(raw.phone ?? ''),
    address: String(raw.address ?? ''),
    serviceRequired: String(raw.serviceRequired ?? ''),
    startDate: String(raw.startDate ?? ''),
    status: (raw.status as 'active' | 'completed') ?? 'active',
    completionDate:
      typeof raw.completionDate === 'string' ? raw.completionDate : undefined,
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
    createdAt: String(raw.createdAt ?? ''),
    updatedAt: String(raw.updatedAt ?? ''),
  };
}

function normalizeAssignment(raw: RawDoc): StaffAssignment {
  return {
    id: extractId(raw._id ?? raw.id),
    clientId: extractId(raw.clientId),
    employeeId: extractId(raw.employeeId),
    roleNote: typeof raw.roleNote === 'string' ? raw.roleNote : undefined,
    startDate: String(raw.startDate ?? ''),
    endDate: typeof raw.endDate === 'string' ? raw.endDate : undefined,
    status:
      (raw.status as StaffAssignment['status']) ?? 'active',
    replacedByEmployeeId: raw.replacedByEmployeeId
      ? extractId(raw.replacedByEmployeeId)
      : undefined,
    replacedDate:
      typeof raw.replacedDate === 'string' ? raw.replacedDate : undefined,
    replacementReason:
      typeof raw.replacementReason === 'string'
        ? raw.replacementReason
        : undefined,
    createdAt: String(raw.createdAt ?? ''),
  };
}

function normalizeAttendance(raw: RawDoc): AttendanceRecord {
  return {
    id: extractId(raw._id ?? raw.id),
    employeeId: extractId(raw.employeeId),
    date: String(raw.date ?? ''),
    status: (raw.status as AttendanceStatus) ?? 'present',
    checkIn: typeof raw.checkIn === 'string' ? raw.checkIn : undefined,
    checkOut: typeof raw.checkOut === 'string' ? raw.checkOut : undefined,
    note: typeof raw.note === 'string' ? raw.note : undefined,
    recordedAt: String(raw.updatedAt ?? raw.createdAt ?? ''),
  };
}

function normalizeAdvance(raw: RawDoc): AdvanceRecord {
  return {
    id: extractId(raw._id ?? raw.id),
    employeeId: extractId(raw.employeeId),
    salaryMonth: String(raw.salaryMonth ?? ''),
    defaultAmount: Number(raw.defaultAmount ?? 0),
    amount: Number(raw.amount ?? 0),
    status: (raw.status as AdvancePaymentStatus) ?? 'not_paid',
    paymentDate:
      typeof raw.paymentDate === 'string' ? raw.paymentDate : undefined,
    deductedInPayrollId: raw.deductedInPayrollId
      ? extractId(raw.deductedInPayrollId)
      : null,
    notes: typeof raw.notes === 'string' ? raw.notes : undefined,
    createdAt: String(raw.createdAt ?? ''),
    updatedAt: String(raw.updatedAt ?? ''),
  };
}

function normalizeDeductionField(val: unknown): number | undefined {
  return typeof val === 'number' && Number.isFinite(val) ? val : undefined;
}

function normalizePayroll(raw: RawDoc): PayrollRecord {
  const ded = (raw.deductions as RawDoc | undefined) ?? {};
  const deductedIds = Array.isArray(raw.deductedAdvanceIds)
    ? raw.deductedAdvanceIds.map((item) => extractId(item)).filter(Boolean)
    : [];

  return {
    id: extractId(raw._id ?? raw.id),
    employeeId: extractId(raw.employeeId),
    salaryMonth: String(raw.salaryMonth ?? ''),
    baseSalary: Number(raw.baseSalary ?? 0),
    deductions: {
      advance: normalizeDeductionField(ded.advance),
      food: normalizeDeductionField(ded.food),
      accommodation: normalizeDeductionField(ded.accommodation),
      transport: normalizeDeductionField(ded.transport),
      penalty: normalizeDeductionField(ded.penalty),
      leave: normalizeDeductionField(ded.leave),
    },
    deductedAdvanceIds: deductedIds,
    advancePaymentDate:
      typeof raw.advancePaymentDate === 'string'
        ? raw.advancePaymentDate
        : undefined,
    totalDeductions: Number(raw.totalDeductions ?? 0),
    netPayable: Number(raw.netPayable ?? 0),
    amountPaid: Number(raw.amountPaid ?? 0),
    remainingBalance: Number(raw.remainingBalance ?? 0),
    paymentDate:
      typeof raw.lastPaymentDate === 'string' ? raw.lastPaymentDate : undefined,
    note: typeof raw.note === 'string' ? raw.note : undefined,
    status: (raw.status as PayrollRecord['status']) ?? 'unpaid',
    updatedAt: String(raw.updatedAt ?? ''),
  };
}

function normalizeSettings(raw: RawDoc): WorkspaceSettings {
  return {
    appDisplayName: String(raw.companyName ?? appConfig.appName),
    tagline: String(raw.tagline ?? appConfig.tagline),
    logoUrl: String(raw.logoUrl ?? appConfig.logoPath),
    logoPublicId:
      typeof raw.logoPublicId === 'string' ? raw.logoPublicId : undefined,
    companyAddress: String(raw.companyAddress ?? appConfig.companyAddress),
    companyPhone: String(raw.companyPhone ?? appConfig.companyPhone),
    ownerDisplayName: appConfig.ownerDisplayName,
    ownerEmail: appConfig.ownerEmailPlaceholder,
    employeeIdPrefix: String(
      raw.employeeIdPrefix ?? appConfig.employeeIdPrefix,
    ),
    employeeIdPadding: Number(
      raw.employeeIdPadding ?? appConfig.employeeIdPadding,
    ),
    clientIdPrefix: String(raw.clientIdPrefix ?? appConfig.clientIdPrefix),
    clientIdPadding: Number(raw.clientIdPadding ?? appConfig.clientIdPadding),
    currencyCode: String(raw.currencyCode ?? appConfig.currencyCode),
    currencySymbol: String(raw.currencySymbol ?? appConfig.currencySymbol),
    defaultCheckIn: String(raw.defaultCheckIn ?? '09:00'),
    defaultCheckOut: String(raw.defaultCheckOut ?? '17:00'),
    defaultPaymentMethod:
      (raw.defaultPaymentMethod as PaymentMethod) ?? 'bank_transfer',
  };
}

export interface AdminUserDto {
  id: string;
  email: string;
  displayName: string;
  role: 'admin';
}

export const backendService = {
  isApiConnected: () => appConfig.dataMode === 'api',

  auth: {
    login: async (email: string, password: string) => {
      const res = await apiRequest<{ admin: AdminUserDto; csrfToken: string }>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password }),
          skipAuthRedirect: true,
        },
      );
      setCsrfToken(res.csrfToken);
      return res.admin;
    },
    me: async () => {
      const res = await apiRequest<{ admin: AdminUserDto; csrfToken: string }>(
        '/auth/me',
        { skipAuthRedirect: true },
      );
      setCsrfToken(res.csrfToken);
      return res.admin;
    },
    logout: async () => {
      try {
        await apiRequest<{ message: string }>('/auth/logout', {
          method: 'POST',
          skipAuthRedirect: true,
        });
      } finally {
        setCsrfToken(null);
      }
    },
    changePassword: async (currentPassword: string, newPassword: string) => {
      const res = await apiRequest<{ message: string; csrfToken: string }>(
        '/auth/change-password',
        {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        },
      );
      setCsrfToken(res.csrfToken);
      return res.message;
    },
  },

  uploads: {
    uploadImage: async (
      file: File,
      folder: 'employees' | 'branding',
    ): Promise<{ url: string; publicId: string }> => {
      const formData = new FormData();
      formData.append('folder', folder);
      formData.append('image', file);
      const res = await apiRequest<{ data: { url: string; publicId: string } }>(
        '/uploads/image',
        {
          method: 'POST',
          body: formData,
        },
      );
      return res.data;
    },
  },

  employees: {
    list: async () => {
      const res = await apiRequest<{ items: RawDoc[] }>('/employees');
      return res.items.map(normalizeEmployee);
    },
    create: async (payload: EmployeeFormInput) => {
      const res = await apiRequest<{ data: RawDoc }>('/employees', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return normalizeEmployee(res.data);
    },
    update: async (id: string, payload: Partial<EmployeeFormInput>) => {
      const res = await apiRequest<{ data: RawDoc }>(`/employees/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return normalizeEmployee(res.data);
    },
    remove: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/employees/${id}`, {
        method: 'DELETE',
      }),
  },

  clients: {
    list: async () => {
      const res = await apiRequest<{ items: RawDoc[] }>('/clients');
      return res.items.map(normalizeClient);
    },
    create: async (payload: ClientFormInput) => {
      const res = await apiRequest<{ data: RawDoc }>('/clients', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return normalizeClient(res.data);
    },
    update: async (id: string, payload: Partial<ClientFormInput>) => {
      const res = await apiRequest<{ data: RawDoc }>(`/clients/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return normalizeClient(res.data);
    },
    complete: async (id: string, completionDate: string) => {
      const res = await apiRequest<{ data: RawDoc }>(`/clients/${id}/complete`, {
        method: 'POST',
        body: JSON.stringify({ completionDate }),
      });
      return normalizeClient(res.data);
    },
  },

  assignments: {
    listByClient: async (clientId: string) => {
      const res = await apiRequest<{ items: RawDoc[] }>(
        `/clients/${clientId}/assignments`,
      );
      return res.items.map(normalizeAssignment);
    },
    assign: async (
      clientId: string,
      payload: { employeeIds: string[]; startDate: string; roleNote?: string },
    ) => {
      const res = await apiRequest<{ items: RawDoc[] }>(
        `/clients/${clientId}/assignments`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
      return res.items.map(normalizeAssignment);
    },
    replace: async (
      assignmentId: string,
      payload: {
        replacementEmployeeId: string;
        replacedDate: string;
        reason?: string;
      },
    ) => {
      const res = await apiRequest<{
        data: { previous: RawDoc; replacement: RawDoc };
      }>(`/assignments/${assignmentId}/replace`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return {
        previous: normalizeAssignment(res.data.previous),
        replacement: normalizeAssignment(res.data.replacement),
      };
    },
    remove: async (
      assignmentId: string,
      payload: { endDate: string; reason?: string },
    ) => {
      const res = await apiRequest<{ data: RawDoc }>(
        `/assignments/${assignmentId}/remove`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
      return normalizeAssignment(res.data);
    },
  },

  attendance: {
    list: async () => {
      const res = await apiRequest<{ items: RawDoc[] }>('/attendance');
      return res.items.map(normalizeAttendance);
    },
    upsertBatch: async (
      records: Array<{
        employeeId: string;
        date: string;
        status: AttendanceStatus;
        checkIn?: string;
        checkOut?: string;
        note?: string;
      }>,
    ) => {
      const res = await apiRequest<{ items: RawDoc[] }>('/attendance/batch', {
        method: 'PUT',
        body: JSON.stringify({ records }),
      });
      return res.items.map(normalizeAttendance);
    },
  },

  advances: {
    list: async () => {
      const res = await apiRequest<{ items: RawDoc[] }>('/advances');
      return res.items.map(normalizeAdvance);
    },
    create: async (payload: {
      employeeId: string;
      salaryMonth: string;
      amount: number;
      status: AdvancePaymentStatus;
      paymentDate?: string;
      notes?: string;
    }) => {
      const res = await apiRequest<{ data: RawDoc }>('/advances', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return normalizeAdvance(res.data);
    },
    update: async (
      id: string,
      payload: {
        amount?: number;
        status?: AdvancePaymentStatus;
        paymentDate?: string;
        notes?: string;
      },
    ) => {
      const res = await apiRequest<{ data: RawDoc }>(`/advances/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return normalizeAdvance(res.data);
    },
    remove: (id: string) =>
      apiRequest<{ deleted: boolean }>(`/advances/${id}`, {
        method: 'DELETE',
      }),
  },

  payroll: {
    list: async (month?: string) => {
      const res = await apiRequest<{ items: RawDoc[] }>(
        month ? `/payroll?salaryMonth=${encodeURIComponent(month)}` : '/payroll',
      );
      return res.items.map(normalizePayroll);
    },
    generate: async (payload: {
      employeeId: string;
      salaryMonth: string;
      deductions?: Partial<Record<keyof SalaryDeductions, number | null>>;
      note?: string;
    }) => {
      const res = await apiRequest<{ data: RawDoc }>('/payroll/generate', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return normalizePayroll(res.data);
    },
    update: async (
      id: string,
      payload: {
        deductions?: Partial<Record<keyof SalaryDeductions, number | null>>;
        note?: string;
      },
    ) => {
      const res = await apiRequest<{ data: RawDoc }>(`/payroll/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      return normalizePayroll(res.data);
    },
  },

  payments: {
    record: async (payload: {
      payrollId: string;
      amount: number;
      paymentDate: string;
      method: PaymentMethod;
      reference?: string;
      note?: string;
    }) => {
      const res = await apiRequest<{
        data: { payment: RawDoc; payroll: RawDoc };
      }>('/payments', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return {
        payroll: normalizePayroll(res.data.payroll),
      };
    },
  },

  settings: {
    get: async () => {
      const res = await apiRequest<{ data: RawDoc }>('/settings');
      return normalizeSettings(res.data);
    },
    update: async (payload: {
      companyName?: string;
      tagline?: string;
      logoUrl?: string;
      logoPublicId?: string | null;
      companyAddress?: string;
      companyPhone?: string;
      employeeIdPrefix?: string;
      employeeIdPadding?: number;
      defaultCheckIn?: string;
      defaultCheckOut?: string;
      defaultPaymentMethod?: PaymentMethod;
    }) => {
      const res = await apiRequest<{ data: RawDoc }>('/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      return normalizeSettings(res.data);
    },
  },

  backup: {
    exportSnapshot: async () => {
      const res = await apiRequest<{ data: unknown }>('/backup/export');
      return res.data;
    },
    restoreSnapshot: async (backup: unknown) => {
      const res = await apiRequest<{
        data: { restoredCounts: Record<string, number> };
      }>('/backup/restore', {
        method: 'POST',
        body: JSON.stringify({
          confirmOverwrite: true,
          confirmationPhrase: 'RESTORE_WELLBEING_DATA',
          backup,
        }),
      });
      return res.data;
    },
  },
};
