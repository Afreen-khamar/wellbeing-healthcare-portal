import { Schema, model, type Document } from 'mongoose';

export type ClientStatus = 'active' | 'completed';

export interface IClient extends Document {
  clientCode: string;
  fullName: string;
  phone: string;
  address: string;
  serviceRequired: string;
  startDate: string;
  status: ClientStatus;
  completionDate?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const clientSchema = new Schema<IClient>(
  {
    clientCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: [/^[A-Z]+-\d{2,8}$/, 'Client code must follow PREFIX-0001 format'],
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
    address: {
      type: String,
      required: true,
      trim: true,
    },
    serviceRequired: {
      type: String,
      required: true,
      trim: true,
    },
    startDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Start date must be YYYY-MM-DD'],
    },
    status: {
      type: String,
      enum: ['active', 'completed'],
      required: true,
      default: 'active',
    },
    completionDate: {
      type: String,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Completion date must be YYYY-MM-DD'],
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    collection: 'clients',
    timestamps: true,
  },
);

clientSchema.pre('validate', function (next) {
  if (this.status === 'completed' && !this.completionDate) {
    this.invalidate(
      'completionDate',
      'Completion date is required when client status is completed.',
    );
  }
  next();
});

clientSchema.index({ status: 1, createdAt: -1 });

export const ClientModel = model<IClient>('Client', clientSchema);
