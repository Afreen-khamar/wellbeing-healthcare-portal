import { Schema, model, type Document, type Types } from 'mongoose';

export type AdvancePaymentStatus = 'paid' | 'not_paid';

/**
 * Advance record (15% default snapshot at creation, editable amount).
 * No repayment or outstanding balance tracking.
 */
export interface IAdvance extends Document {
  employeeId: Types.ObjectId;
  salaryMonth: string;
  defaultAmount: number;
  amount: number;
  status: AdvancePaymentStatus;
  paymentDate?: string;
  /** References the Payroll record that deducted this advance (prevents duplicate deduction) */
  deductedInPayrollId: Types.ObjectId | null;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const advanceSchema = new Schema<IAdvance>(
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
    defaultAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: ['paid', 'not_paid'],
      required: true,
      default: 'not_paid',
    },
    paymentDate: {
      type: String,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Payment date must be YYYY-MM-DD'],
    },
    deductedInPayrollId: {
      type: Schema.Types.ObjectId,
      ref: 'Payroll',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  {
    collection: 'advances',
    timestamps: true,
  },
);

advanceSchema.pre('validate', function (next) {
  if (this.status === 'paid' && !this.paymentDate) {
    this.invalidate(
      'paymentDate',
      'Exact advance payment date is required when status is Paid.',
    );
  }
  if (this.status === 'not_paid' && this.deductedInPayrollId) {
    this.invalidate(
      'deductedInPayrollId',
      'An advance marked Not Paid can never be deducted from payroll.',
    );
  }
  next();
});

advanceSchema.index({ employeeId: 1, salaryMonth: 1 });
advanceSchema.index({ status: 1, salaryMonth: 1 });
advanceSchema.index({ deductedInPayrollId: 1 });

export const AdvanceModel = model<IAdvance>('Advance', advanceSchema);
