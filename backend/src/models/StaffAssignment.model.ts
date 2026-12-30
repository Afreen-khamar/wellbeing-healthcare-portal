import { Schema, model, type Document, type Types } from 'mongoose';

export type AssignmentStatus = 'active' | 'replaced' | 'removed' | 'completed';

export interface IStaffAssignment extends Document {
  clientId: Types.ObjectId;
  employeeId: Types.ObjectId;
  roleNote?: string;
  startDate: string;
  endDate?: string;
  status: AssignmentStatus;
  replacedByEmployeeId?: Types.ObjectId;
  replacedDate?: string;
  replacementReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const staffAssignmentSchema = new Schema<IStaffAssignment>(
  {
    clientId: {
      type: Schema.Types.ObjectId,
      ref: 'Client',
      required: true,
    },
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    roleNote: {
      type: String,
      trim: true,
      maxlength: 160,
    },
    startDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Start date must be YYYY-MM-DD'],
    },
    endDate: {
      type: String,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'End date must be YYYY-MM-DD'],
    },
    status: {
      type: String,
      enum: ['active', 'replaced', 'removed', 'completed'],
      required: true,
      default: 'active',
    },
    replacedByEmployeeId: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
    },
    replacedDate: {
      type: String,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Replaced date must be YYYY-MM-DD'],
    },
    replacementReason: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  {
    collection: 'staff_assignments',
    timestamps: true,
  },
);

staffAssignmentSchema.pre('validate', function (next) {
  if (this.status === 'replaced' && !this.replacedByEmployeeId) {
    this.invalidate(
      'replacedByEmployeeId',
      'Replacement employee is required when assignment status is replaced.',
    );
  }
  next();
});

staffAssignmentSchema.index({ clientId: 1, status: 1 });
staffAssignmentSchema.index({ clientId: 1, createdAt: -1 });
staffAssignmentSchema.index({ employeeId: 1, status: 1 });

export const StaffAssignmentModel = model<IStaffAssignment>(
  'StaffAssignment',
  staffAssignmentSchema,
);
