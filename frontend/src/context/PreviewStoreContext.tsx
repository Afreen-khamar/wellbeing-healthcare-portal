import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { appConfig } from '../config/appConfig';
import { DEFAULT_WORKSPACE_SETTINGS } from '../data/previewData';
import {
  ApiError,
  setUnauthorizedHandler,
} from '../services/apiClient';
import { backendService } from '../services/backendService';
import type {
  AdvancePaymentStatus,
  AdvanceRecord,
  AppNotification,
  AttendanceRecord,
  AttendanceStatus,
  AuthSession,
  Client,
  ClientFormInput,
  Employee,
  EmployeeFormInput,
  PaymentMethod,
  PayrollRecord,
  SalaryDeductions,
  StaffAssignment,
  WorkspaceSettings,
} from '../types';
import {
  generateNextClientCode,
  generateNextEmployeeCode,
} from '../utils/idGenerator';
import { todayIsoDate } from '../utils/format';

interface MarkAttendanceItem {
  employeeId: string;
  date: string;
  status: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
  note?: string;
}

interface SaveAdvanceInput {
  employeeId: string;
  salaryMonth: string;
  defaultAmount?: number;
  amount: number;
  paymentDate?: string;
  status: AdvancePaymentStatus;
  notes?: string;
}

interface SavePayrollInput {
  employeeId: string;
  salaryMonth: string;
  baseSalary: number;
  deductions: SalaryDeductions;
  deductedAdvanceIds: string[];
  advancePaymentDate?: string;
  amountPaid: number;
  paymentDate?: string;
  paymentMethod?: PaymentMethod;
  reference?: string;
  note?: string;
}

interface PreviewStoreContextValue {
  isPreviewMode: boolean;
  isAuthChecking: boolean;
  isLoadingData: boolean;
  dataError: string | null;
  referenceDate: string;
  session: AuthSession;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<string>;
  refreshAllData: () => Promise<void>;

  // Employees
  employees: Employee[];
  nextEmployeeCode: string;
  addEmployee: (input: EmployeeFormInput) => Promise<Employee>;
  updateEmployee: (id: string, input: EmployeeFormInput) => Promise<void>;
  deleteEmployee: (id: string) => Promise<void>;
  getEmployeeById: (id: string) => Employee | undefined;

  // Clients & append-only staff assignments
  clients: Client[];
  nextClientCode: string;
  addClient: (input: ClientFormInput) => Promise<Client>;
  updateClient: (id: string, input: ClientFormInput) => Promise<void>;
  completeClient: (id: string, completionDate: string) => Promise<void>;
  getClientById: (id: string) => Client | undefined;

  assignments: StaffAssignment[];
  loadClientAssignments: (clientId: string) => Promise<void>;
  assignEmployeesToClient: (
    clientId: string,
    employeeIds: string[],
    startDate: string,
    roleNote?: string,
  ) => Promise<void>;
  replaceStaffAssignment: (
    assignmentId: string,
    replacementEmployeeId: string,
    replacedDate: string,
    reason?: string,
  ) => Promise<void>;
  removeStaffAssignment: (
    assignmentId: string,
    endDate: string,
    reason?: string,
  ) => Promise<void>;

  // Attendance
  attendance: AttendanceRecord[];
  saveAttendanceBatch: (items: MarkAttendanceItem[]) => Promise<void>;

  // Advances
  advances: AdvanceRecord[];
  addAdvance: (input: SaveAdvanceInput) => Promise<AdvanceRecord>;
  updateAdvance: (id: string, input: Partial<SaveAdvanceInput>) => Promise<void>;
  deleteAdvance: (id: string) => Promise<void>;

  // Payroll & Payslips
  payrollRecords: PayrollRecord[];
  savePayrollRecord: (input: SavePayrollInput) => Promise<PayrollRecord>;

  // Notifications (computed from live data)
  notifications: AppNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Settings & backup
  settings: WorkspaceSettings;
  updateSettings: (partial: Partial<WorkspaceSettings>) => Promise<void>;
  exportBackupSnapshot: () => Promise<string>;
  restoreBackupSnapshot: (backup: unknown) => Promise<Record<string, number>>;

  // Toast
  toastMessage: string | null;
  showToast: (message: string) => void;
  dismissToast: () => void;
}

const PreviewStoreContext = createContext<PreviewStoreContextValue | null>(null);

export function PreviewStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [session, setSession] = useState<AuthSession>({
    authenticated: false,
    ownerName: appConfig.ownerDisplayName,
    ownerEmail: appConfig.ownerEmailPlaceholder,
  });

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [assignments, setAssignments] = useState<StaffAssignment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [advances, setAdvances] = useState<AdvanceRecord[]>([]);
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([]);
  const [settings, setSettings] = useState<WorkspaceSettings>(
    DEFAULT_WORKSPACE_SETTINGS,
  );
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const referenceDate = todayIsoDate();

  useEffect(() => {
    document.title = settings.appDisplayName || appConfig.appName;
  }, [settings.appDisplayName]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3500);
  }, []);

  const dismissToast = useCallback(() => setToastMessage(null), []);

  const refreshAllData = useCallback(async () => {
    setIsLoadingData(true);
    setDataError(null);
    try {
      const [empList, clientList, attList, advList, payList, settingsDoc] =
        await Promise.all([
          backendService.employees.list(),
          backendService.clients.list(),
          backendService.attendance.list(),
          backendService.advances.list(),
          backendService.payroll.list(),
          backendService.settings.get(),
        ]);

      setEmployees(empList);
      setClients(clientList);
      setAttendance(attList);
      setAdvances(advList);
      setPayrollRecords(payList);
      setSettings((prev) => ({
        ...settingsDoc,
        ownerDisplayName: prev.ownerDisplayName,
        ownerEmail: prev.ownerEmail,
      }));

      // Load assignments for all clients so counts and details are ready
      const assignmentLists = await Promise.all(
        clientList.map((c) => backendService.assignments.listByClient(c.id)),
      );
      setAssignments(assignmentLists.flat());
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Failed to load workspace data from the backend.';
      setDataError(msg);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  // Verify existing HTTP-only session on initial mount
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession((prev) => ({
        ...prev,
        authenticated: false,
        signedInAt: undefined,
      }));
      showToast('Session expired. Please sign in again.');
    });

    let active = true;
    (async () => {
      try {
        const admin = await backendService.auth.me();
        if (!active) return;
        setSession({
          authenticated: true,
          ownerName: admin.displayName,
          ownerEmail: admin.email,
          signedInAt: new Date().toISOString(),
        });
        setSettings((prev) => ({
          ...prev,
          ownerDisplayName: admin.displayName,
          ownerEmail: admin.email,
        }));
        await refreshAllData();
      } catch {
        if (!active) return;
        setSession((prev) => ({ ...prev, authenticated: false }));
      } finally {
        if (active) setIsAuthChecking(false);
      }
    })();

    return () => {
      active = false;
      setUnauthorizedHandler(null);
    };
  }, [refreshAllData, showToast]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const admin = await backendService.auth.login(email, password);
      setSession({
        authenticated: true,
        ownerName: admin.displayName,
        ownerEmail: admin.email,
        signedInAt: new Date().toISOString(),
      });
      setSettings((prev) => ({
        ...prev,
        ownerDisplayName: admin.displayName,
        ownerEmail: admin.email,
      }));
      await refreshAllData();
    },
    [refreshAllData],
  );

  const signOut = useCallback(async () => {
    await backendService.auth.logout();
    setSession((prev) => ({
      ...prev,
      authenticated: false,
      signedInAt: undefined,
    }));
    setEmployees([]);
    setClients([]);
    setAssignments([]);
    setAttendance([]);
    setAdvances([]);
    setPayrollRecords([]);
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const msg = await backendService.auth.changePassword(
        currentPassword,
        newPassword,
      );
      showToast(msg);
      return msg;
    },
    [showToast],
  );

  const nextEmployeeCode = useMemo(
    () =>
      generateNextEmployeeCode(
        employees,
        settings.employeeIdPrefix,
        settings.employeeIdPadding,
      ),
    [employees, settings.employeeIdPadding, settings.employeeIdPrefix],
  );

  const nextClientCode = useMemo(
    () =>
      generateNextClientCode(
        clients,
        settings.clientIdPrefix,
        settings.clientIdPadding,
      ),
    [clients, settings.clientIdPadding, settings.clientIdPrefix],
  );

  // ---------------- Employees ----------------
  const addEmployee = useCallback(
    async (input: EmployeeFormInput): Promise<Employee> => {
      const created = await backendService.employees.create(input);
      setEmployees((prev) => [created, ...prev]);
      showToast(`Employee ${created.employeeCode} saved`);
      return created;
    },
    [showToast],
  );

  const updateEmployee = useCallback(
    async (id: string, input: EmployeeFormInput) => {
      const updated = await backendService.employees.update(id, input);
      setEmployees((prev) =>
        prev.map((emp) => (emp.id === id ? updated : emp)),
      );
      showToast('Employee record updated');
    },
    [showToast],
  );

  const deleteEmployee = useCallback(
    async (id: string) => {
      await backendService.employees.remove(id);
      setEmployees((prev) => prev.filter((emp) => emp.id !== id));
      showToast('Employee deleted');
    },
    [showToast],
  );

  const getEmployeeById = useCallback(
    (id: string) => employees.find((e) => e.id === id),
    [employees],
  );

  // ---------------- Clients & Assignments ----------------
  const addClient = useCallback(
    async (input: ClientFormInput): Promise<Client> => {
      const created = await backendService.clients.create(input);
      setClients((prev) => [created, ...prev]);
      showToast(`Client ${created.clientCode} saved`);
      return created;
    },
    [showToast],
  );

  const updateClient = useCallback(
    async (id: string, input: ClientFormInput) => {
      const updated = await backendService.clients.update(id, input);
      setClients((prev) => prev.map((c) => (c.id === id ? updated : c)));
      showToast('Client details updated');
    },
    [showToast],
  );

  const completeClient = useCallback(
    async (id: string, completionDate: string) => {
      const updated = await backendService.clients.complete(id, completionDate);
      setClients((prev) => prev.map((c) => (c.id === id ? updated : c)));
      const refreshed = await backendService.assignments.listByClient(id);
      setAssignments((prev) => [
        ...refreshed,
        ...prev.filter((a) => a.clientId !== id),
      ]);
      showToast('Client marked as completed. History preserved.');
    },
    [showToast],
  );

  const getClientById = useCallback(
    (id: string) => clients.find((c) => c.id === id),
    [clients],
  );

  const loadClientAssignments = useCallback(async (clientId: string) => {
    const items = await backendService.assignments.listByClient(clientId);
    setAssignments((prev) => [
      ...items,
      ...prev.filter((a) => a.clientId !== clientId),
    ]);
  }, []);

  const assignEmployeesToClient = useCallback(
    async (
      clientId: string,
      employeeIds: string[],
      startDate: string,
      roleNote?: string,
    ) => {
      const created = await backendService.assignments.assign(clientId, {
        employeeIds,
        startDate,
        roleNote,
      });
      setAssignments((prev) => [...created, ...prev]);
      showToast(
        `${created.length} ${created.length === 1 ? 'employee' : 'employees'} assigned`,
      );
    },
    [showToast],
  );

  const replaceStaffAssignment = useCallback(
    async (
      assignmentId: string,
      replacementEmployeeId: string,
      replacedDate: string,
      reason?: string,
    ) => {
      const { previous, replacement } =
        await backendService.assignments.replace(assignmentId, {
          replacementEmployeeId,
          replacedDate,
          reason,
        });
      setAssignments((prev) => [
        replacement,
        ...prev.map((a) => (a.id === assignmentId ? previous : a)),
      ]);
      showToast('Staff replaced. Previous assignment preserved in history.');
    },
    [showToast],
  );

  const removeStaffAssignment = useCallback(
    async (assignmentId: string, endDate: string, reason?: string) => {
      const updated = await backendService.assignments.remove(assignmentId, {
        endDate,
        reason,
      });
      setAssignments((prev) =>
        prev.map((a) => (a.id === assignmentId ? updated : a)),
      );
      showToast('Staff removed from active duty. Record kept in history.');
    },
    [showToast],
  );

  // ---------------- Attendance ----------------
  const saveAttendanceBatch = useCallback(
    async (items: MarkAttendanceItem[]) => {
      const saved = await backendService.attendance.upsertBatch(items);
      setAttendance((prev) => {
        const keyOf = (r: AttendanceRecord) => `${r.employeeId}_${r.date}`;
        const map = new Map(prev.map((r) => [keyOf(r), r]));
        for (const item of saved) {
          map.set(keyOf(item), item);
        }
        return Array.from(map.values());
      });
      showToast(
        `${saved.length} attendance ${saved.length === 1 ? 'record' : 'records'} saved`,
      );
    },
    [showToast],
  );

  // ---------------- Advances ----------------
  const addAdvance = useCallback(
    async (input: SaveAdvanceInput): Promise<AdvanceRecord> => {
      const created = await backendService.advances.create({
        employeeId: input.employeeId,
        salaryMonth: input.salaryMonth,
        amount: input.amount,
        status: input.status,
        paymentDate: input.status === 'paid' ? input.paymentDate : undefined,
        notes: input.notes,
      });
      setAdvances((prev) => [created, ...prev]);
      showToast('Advance record saved');
      return created;
    },
    [showToast],
  );

  const updateAdvance = useCallback(
    async (id: string, input: Partial<SaveAdvanceInput>) => {
      const updated = await backendService.advances.update(id, {
        amount: input.amount,
        status: input.status,
        paymentDate: input.paymentDate,
        notes: input.notes,
      });
      setAdvances((prev) => prev.map((a) => (a.id === id ? updated : a)));
      showToast('Advance record updated');
    },
    [showToast],
  );

  const deleteAdvance = useCallback(
    async (id: string) => {
      await backendService.advances.remove(id);
      setAdvances((prev) => prev.filter((a) => a.id !== id));
      showToast('Advance record deleted');
    },
    [showToast],
  );

  // ---------------- Payroll & Payments ----------------
  const savePayrollRecord = useCallback(
    async (input: SavePayrollInput): Promise<PayrollRecord> => {
      const existing = payrollRecords.find(
        (p) =>
          p.employeeId === input.employeeId &&
          p.salaryMonth === input.salaryMonth,
      );

      let savedPayroll: PayrollRecord;
      if (!existing) {
        savedPayroll = await backendService.payroll.generate({
          employeeId: input.employeeId,
          salaryMonth: input.salaryMonth,
          deductions: {
            advance: input.deductions.advance ?? null,
            food: input.deductions.food ?? null,
            accommodation: input.deductions.accommodation ?? null,
            transport: input.deductions.transport ?? null,
            penalty: input.deductions.penalty ?? null,
            leave: input.deductions.leave ?? null,
          },
          note: input.note,
        });
      } else if (existing.amountPaid === 0 && existing.status === 'unpaid') {
        savedPayroll = await backendService.payroll.update(existing.id, {
          deductions: {
            advance: input.deductions.advance ?? null,
            food: input.deductions.food ?? null,
            accommodation: input.deductions.accommodation ?? null,
            transport: input.deductions.transport ?? null,
            penalty: input.deductions.penalty ?? null,
            leave: input.deductions.leave ?? null,
          },
          note: input.note,
        });
      } else {
        savedPayroll = existing;
      }

      // If admin entered a new payment amount above existing amountPaid, record a SalaryPayment
      const additionalPayment = Math.max(
        0,
        Math.round(input.amountPaid) - savedPayroll.amountPaid,
      );
      if (additionalPayment > 0) {
        const res = await backendService.payments.record({
          payrollId: savedPayroll.id,
          amount: additionalPayment,
          paymentDate: input.paymentDate ?? todayIsoDate(),
          method: input.paymentMethod ?? settings.defaultPaymentMethod,
          reference: input.reference,
          note: input.note,
        });
        savedPayroll = res.payroll;
      }

      setPayrollRecords((prev) => {
        const idx = prev.findIndex((p) => p.id === savedPayroll.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = savedPayroll;
          return next;
        }
        return [savedPayroll, ...prev];
      });

      // Refresh advances so deductedInPayrollId stays synchronized
      const refreshedAdvances = await backendService.advances.list();
      setAdvances(refreshedAdvances);

      showToast('Payroll saved');
      return savedPayroll;
    },
    [payrollRecords, settings.defaultPaymentMethod, showToast],
  );

  // ---------------- Live Derived Notifications ----------------
  const notifications = useMemo<AppNotification[]>(() => {
    const items: AppNotification[] = [];
    for (const p of payrollRecords.filter((r) => r.remainingBalance > 0).slice(0, 3)) {
      const emp = employees.find((e) => e.id === p.employeeId);
      const id = `pay_${p.id}`;
      items.push({
        id,
        category: 'salary',
        title: `Salary ${p.status.replace('_', ' ')}`,
        description: `${emp?.fullName ?? 'Employee'} (${emp?.employeeCode ?? ''}) · ${p.salaryMonth}`,
        timestampLabel: p.salaryMonth,
        unread: !readIds.has(id),
        targetPath: '/salary',
      });
    }
    for (const a of advances.filter((r) => r.status === 'paid' && !r.deductedInPayrollId).slice(0, 3)) {
      const emp = employees.find((e) => e.id === a.employeeId);
      const id = `adv_${a.id}`;
      items.push({
        id,
        category: 'advance',
        title: 'Paid advance ready for deduction',
        description: `${emp?.fullName ?? 'Employee'} · ${a.salaryMonth}`,
        timestampLabel: a.paymentDate ?? a.salaryMonth,
        unread: !readIds.has(id),
        targetPath: '/advances',
      });
    }
    for (const c of clients.slice(0, 2)) {
      const id = `clt_${c.id}`;
      items.push({
        id,
        category: 'client',
        title: c.status === 'completed' ? 'Client completed' : 'Active client',
        description: `${c.fullName} (${c.clientCode})`,
        timestampLabel: c.completionDate ?? c.startDate,
        unread: !readIds.has(id),
        targetPath: `/clients/${c.id}`,
      });
    }
    return items;
  }, [advances, clients, employees, payrollRecords, readIds]);

  const markNotificationRead = useCallback((id: string) => {
    setReadIds((prev) => new Set(prev).add(id));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setReadIds(new Set(notifications.map((n) => n.id)));
    showToast('All notifications marked as read');
  }, [notifications, showToast]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications],
  );

  // ---------------- Settings & Backup ----------------
  const updateSettings = useCallback(
    async (partial: Partial<WorkspaceSettings>) => {
      const updated = await backendService.settings.update({
        companyName: partial.appDisplayName,
        tagline: partial.tagline,
        logoUrl: partial.logoUrl,
        logoPublicId: partial.logoPublicId,
        companyAddress: partial.companyAddress,
        companyPhone: partial.companyPhone,
        employeeIdPrefix: partial.employeeIdPrefix,
        employeeIdPadding: partial.employeeIdPadding,
        defaultCheckIn: partial.defaultCheckIn,
        defaultCheckOut: partial.defaultCheckOut,
        defaultPaymentMethod: partial.defaultPaymentMethod,
      });
      setSettings((prev) => ({
        ...updated,
        ownerDisplayName: partial.ownerDisplayName ?? prev.ownerDisplayName,
        ownerEmail: partial.ownerEmail ?? prev.ownerEmail,
      }));
      showToast('Company & admin settings saved');
    },
    [showToast],
  );

  const exportBackupSnapshot = useCallback(async () => {
    const data = await backendService.backup.exportSnapshot();
    return JSON.stringify(data, null, 2);
  }, []);

  const restoreBackupSnapshot = useCallback(
    async (backup: unknown) => {
      const res = await backendService.backup.restoreSnapshot(backup);
      await refreshAllData();
      showToast('Database backup restored successfully');
      return res.restoredCounts;
    },
    [refreshAllData, showToast],
  );

  const value = useMemo<PreviewStoreContextValue>(
    () => ({
      isPreviewMode: false,
      isAuthChecking,
      isLoadingData,
      dataError,
      referenceDate,
      session,
      signIn,
      signOut,
      changePassword,
      refreshAllData,
      employees,
      nextEmployeeCode,
      addEmployee,
      updateEmployee,
      deleteEmployee,
      getEmployeeById,
      clients,
      nextClientCode,
      addClient,
      updateClient,
      completeClient,
      getClientById,
      assignments,
      loadClientAssignments,
      assignEmployeesToClient,
      replaceStaffAssignment,
      removeStaffAssignment,
      attendance,
      saveAttendanceBatch,
      advances,
      addAdvance,
      updateAdvance,
      deleteAdvance,
      payrollRecords,
      savePayrollRecord,
      notifications,
      unreadCount,
      markNotificationRead,
      markAllNotificationsRead,
      settings,
      updateSettings,
      exportBackupSnapshot,
      restoreBackupSnapshot,
      toastMessage,
      showToast,
      dismissToast,
    }),
    [
      isAuthChecking,
      isLoadingData,
      dataError,
      referenceDate,
      session,
      signIn,
      signOut,
      changePassword,
      refreshAllData,
      employees,
      nextEmployeeCode,
      addEmployee,
      updateEmployee,
      deleteEmployee,
      getEmployeeById,
      clients,
      nextClientCode,
      addClient,
      updateClient,
      completeClient,
      getClientById,
      assignments,
      loadClientAssignments,
      assignEmployeesToClient,
      replaceStaffAssignment,
      removeStaffAssignment,
      attendance,
      saveAttendanceBatch,
      advances,
      addAdvance,
      updateAdvance,
      deleteAdvance,
      payrollRecords,
      savePayrollRecord,
      notifications,
      unreadCount,
      markNotificationRead,
      markAllNotificationsRead,
      settings,
      updateSettings,
      exportBackupSnapshot,
      restoreBackupSnapshot,
      toastMessage,
      showToast,
      dismissToast,
    ],
  );

  return (
    <PreviewStoreContext.Provider value={value}>
      {children}
    </PreviewStoreContext.Provider>
  );
}

export function usePreviewStore() {
  const ctx = useContext(PreviewStoreContext);
  if (!ctx) {
    throw new Error('usePreviewStore must be used inside PreviewStoreProvider');
  }
  return ctx;
}
