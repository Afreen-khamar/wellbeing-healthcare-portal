import { Schema, model, type Document, type Types } from 'mongoose';

export type PayrollStatus = 'unpaid' | 'partially_paid' | 'paid';

export interface ISalaryDeductions {
  advance: number | null;
  food: number | null;
  accommodation: number | null;
  transport: number | null;
  penalty: number | null;
  leave: number | null;
}

export interface IPayroll extends Document {
  employeeId: Types.ObjectId;
  salaryMonth: string;
  /** Immutable snapshots so future employee edits never alter historical payslips */
  employeeCodeSnapshot: string;
  employeeNameSnapshot: string;
  designationSnapshot: string;
  baseSalary: number;
  /** Six optional deductions: null when blank */
  deductions: ISalaryDeductions;
  deductedAdvanceIds: Types.ObjectId[];
  advancePaymentDate: string | null;
  totalDeductions: number;
  netPayable: number;
  amountPaid: number;
  remainingBalance: number;
  lastPaymentDate?: string;
  status: PayrollStatus;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}

const nullableDeductionField = {
  type: Number,
  default: null,
  min: [0, 'Deduction amount cannot be negative'] as [number, string],
};

const deductionsSchema = new Schema<ISalaryDeductions>(
  {
    advance: nullableDeductionField,
    food: nullableDeductionField,
    accommodation: nullableDeductionField,
    transport: nullableDeductionField,
    penalty: nullableDeductionField,
    leave: nullableDeductionField,
  },
  { _id: false },
);

const payrollSchema = new Schema<IPayroll>(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    salaryMonth: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}$/, 'Salary month must be YYYY-MM'],
    },
    employeeCodeSnapshot: {
      type: String,
      required: true,
      trim: true,
    },
    employeeNameSnapshot: {
      type: String,
      required: true,
      trim: true,
    },
    designationSnapshot: {
      type: String,
      required: true,
      trim: true,
    },
    baseSalary: {
      type: Number,
      required: true,
      min: 0,
    },
    deductions: {
      type: deductionsSchema,
      required: true,
      default: () => ({
        advance: null,
        food: null,
        accommodation: null,
        transport: null,
        penalty: null,
        leave: null,
      }),
    },
    deductedAdvanceIds: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Advance',
      },
    ],
    advancePaymentDate: {
      type: String,
      default: null,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Advance payment date must be YYYY-MM-DD'],
    },
    totalDeductions: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    netPayable: {
      type: Number,
      required: true,
      min: 0,
    },
    amountPaid: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    remainingBalance: {
      type: Number,
      required: true,
      min: 0,
    },
    lastPaymentDate: {
      type: String,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Payment date must be YYYY-MM-DD'],
    },
    status: {
      type: String,
      enum: ['unpaid', 'partially_paid', 'paid'],
      required: true,
      default: 'unpaid',
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  {
    collection: 'payrolls',
    timestamps: true,
  },
);

// Prevent duplicate payroll records for the same employee and salary month
payrollSchema.index({ employeeId: 1, salaryMonth: 1 }, { unique: true });
// Prevent the same paid advance from being linked to more than one payroll record
payrollSchema.index(
  { deductedAdvanceIds: 1 },
  {
    unique: true,
    partialFilterExpression: { 'deductedAdvanceIds.0': { $exists: true } },
  },
);
payrollSchema.index({ salaryMonth: 1, status: 1 });

export const PayrollModel = model<IPayroll>('Payroll', payrollSchema);
