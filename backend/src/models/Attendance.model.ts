import { Schema, model, type Document, type Types } from 'mongoose';

export type AttendanceStatus =
  | 'present'
  | 'absent'
  | 'half_day'
  | 'weekly_off'
  | 'holiday';

export interface IAttendance extends Document {
  employeeId: Types.ObjectId;
  date: string;
  status: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceSchema = new Schema<IAttendance>(
  {
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Attendance date must be YYYY-MM-DD'],
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'half_day', 'weekly_off', 'holiday'],
      required: true,
    },
    checkIn: {
      type: String,
      trim: true,
    },
    checkOut: {
      type: String,
      trim: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 250,
    },
  },
  {
    collection: 'attendances',
    timestamps: true,
  },
);

// Prevent duplicate attendance records for the same employee and date
attendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1, status: 1 });

export const AttendanceModel = model<IAttendance>(
  'Attendance',
  attendanceSchema,
);
