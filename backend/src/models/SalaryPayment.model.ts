import { Schema, model, type Document, type Types } from 'mongoose';

export type PaymentMethod = 'cash' | 'bank_transfer' | 'upi' | 'cheque';

export interface ISalaryPayment extends Document {
  payrollId: Types.ObjectId;
  employeeId: Types.ObjectId;
  salaryMonth: string;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  reference?: string;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}

const salaryPaymentSchema = new Schema<ISalaryPayment>(
  {
    payrollId: {
      type: Schema.Types.ObjectId,
      ref: 'Payroll',
      required: true,
    },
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
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    paymentDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Payment date must be YYYY-MM-DD'],
    },
    method: {
      type: String,
      enum: ['cash', 'bank_transfer', 'upi', 'cheque'],
      required: true,
      default: 'bank_transfer',
    },
    reference: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 250,
    },
  },
  {
    collection: 'salary_payments',
    timestamps: true,
  },
);

salaryPaymentSchema.index({ payrollId: 1, paymentDate: -1 });
salaryPaymentSchema.index({ employeeId: 1, salaryMonth: -1 });

export const SalaryPaymentModel = model<ISalaryPayment>(
  'SalaryPayment',
  salaryPaymentSchema,
);
