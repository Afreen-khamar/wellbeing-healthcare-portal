import { Schema, model, type Document } from 'mongoose';

export type EmployeeStatus = 'active' | 'inactive' | 'left';

export interface IEmployee extends Document {
  employeeCode: string;
  fullName: string;
  phone: string;
  role: string;
  department: string;
  status: EmployeeStatus;
  joiningDate: string;
  salaryStartDay: number;
  monthlySalary: number;
  photoUrl?: string;
  photoPublicId?: string;
  address?: string;
  emergencyContact?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const employeeSchema = new Schema<IEmployee>(
  {
    employeeCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z]+-\d{2,8}$/, 'Employee code must follow PREFIX-0001 format'],
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      default: 'Operations',
      maxlength: 100,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'left'],
      required: true,
      default: 'active',
    },
    joiningDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Joining date must be YYYY-MM-DD'],
    },
    salaryStartDay: {
      type: Number,
      required: true,
      min: 1,
      max: 31,
      default: 1,
    },
    monthlySalary: {
      type: Number,
      required: true,
      min: 0,
    },
    photoUrl: {
      type: String,
      trim: true,
    },
    photoPublicId: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    emergencyContact: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    collection: 'employees',
    timestamps: true,
  },
);

employeeSchema.index({ status: 1, fullName: 1 });

export const EmployeeModel = model<IEmployee>('Employee', employeeSchema);
