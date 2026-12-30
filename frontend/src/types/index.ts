export type EmployeeStatus = 'active' | 'inactive' | 'left';

export interface Employee {
  /** Internal record ID (maps to SQLite PRIMARY KEY in backend) */
  id: string;
  /** Auto-generated public employee code in EMP-0001 format */
  employeeCode: string;
  fullName: string;
  phone: string;
  /** Designation / role */
  role: string;
  department: string;
  status: EmployeeStatus;
  joiningDate: string; // YYYY-MM-DD
  /** Optional salary cycle start day (1-31) */
  salaryStartDay: number;
  /** Fixed monthly salary in INR */
  monthlySalary: number;
  /** Optional profile photo (Cloudinary URL once uploaded) */
  photoUrl?: string;
  photoPublicId?: string;
  address?: string;
  emergencyContact?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type EmployeeFormInput = Omit<
  Employee,
  'id' | 'employeeCode' | 'createdAt' | 'updatedAt'
>;

export type ClientStatus = 'active' | 'completed';

export interface Client {
  id: string;
  /** Auto-generated client code in CLT-0001 format */
  clientCode: string;
  fullName: string;
  phone: string;
  address: string;
  serviceRequired: string;
  startDate: string; // YYYY-MM-DD
  status: ClientStatus;
  completionDate?: string; // YYYY-MM-DD
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ClientFormInput = Omit<
  Client,
  'id' | 'clientCode' | 'status' | 'completionDate' | 'createdAt' | 'updatedAt'
>;

export type AssignmentStatus = 'active' | 'replaced' | 'removed' | 'completed';

/**
 * Historical staff assignment record.
 * Never overwritten or deleted: every replacement creates a new record
 * while marking the previous assignment as 'replaced'.
 */
export interface StaffAssignment {
  id: string;
  clientId: string;
  employeeId: string;
  roleNote?: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  status: AssignmentStatus;
  replacedByEmployeeId?: string;
  replacedDate?: string; // YYYY-MM-DD
  replacementReason?: string;
  createdAt: string;
}

export type AttendanceStatus =
  | 'present'
  | 'absent'
  | 'half_day'
  | 'weekly_off'
  | 'holiday';

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
  note?: string;
  recordedAt: string;
}

export type AdvancePaymentStatus = 'paid' | 'not_paid';

/**
 * Advance record (no repayment, no outstanding balance tracking).
 * Default amount is 15% of employee's monthly fixed salary when created,
 * editable by admin. Deducted from salary ONLY if status === 'paid'.
 */
export interface AdvanceRecord {
  id: string;
  employeeId: string;
  salaryMonth: string; // YYYY-MM
  /** Auto-calculated 15% default at creation time */
  defaultAmount: number;
  /** Final admin-confirmed advance amount */
  amount: number;
  /** Exact date on which the advance was paid */
  paymentDate?: string; // YYYY-MM-DD
  status: AdvancePaymentStatus;
  deductedInPayrollId?: string | null;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethod = 'cash' | 'bank_transfer' | 'upi' | 'cheque';

export type PayrollStatus = 'unpaid' | 'partially_paid' | 'paid';

/**
 * Six optional salary deduction fields.
 * Undefined/blank stays blank in the UI and payslip, and counts as 0 in calculations.
 */
export interface SalaryDeductions {
  advance?: number;
  food?: number;
  accommodation?: number;
  transport?: number;
  penalty?: number;
  leave?: number;
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  salaryMonth: string; // YYYY-MM
  baseSalary: number;
  deductions: SalaryDeductions;
  /** Paid advance IDs applied to this payroll record (prevents duplicate deductions) */
  deductedAdvanceIds: string[];
  /** Exact date(s) when the deducted advance(s) were paid */
  advancePaymentDate?: string;
  totalDeductions: number;
  netPayable: number;
  amountPaid: number;
  remainingBalance: number;
  paymentDate?: string; // YYYY-MM-DD
  paymentMethod?: PaymentMethod;
  reference?: string;
  note?: string;
  status: PayrollStatus;
  updatedAt: string;
}

export type NotificationCategory =
  | 'salary'
  | 'attendance'
  | 'advance'
  | 'employee'
  | 'client'
  | 'assignment'
  | 'system';

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  description: string;
  timestampLabel: string;
  unread: boolean;
  targetPath?: string;
}

export interface WorkspaceSettings {
  appDisplayName: string;
  tagline: string;
  logoUrl: string;
  logoPublicId?: string | null;
  companyAddress: string;
  companyPhone: string;
  ownerDisplayName: string;
  ownerEmail: string;
  employeeIdPrefix: string;
  employeeIdPadding: number;
  clientIdPrefix: string;
  clientIdPadding: number;
  currencyCode: string;
  currencySymbol: string;
  defaultCheckIn: string;
  defaultCheckOut: string;
  defaultPaymentMethod: PaymentMethod;
}

export interface AuthSession {
  authenticated: boolean;
  ownerName: string;
  ownerEmail: string;
  signedInAt?: string;
}
