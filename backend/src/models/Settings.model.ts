import { Schema, model, type Document } from 'mongoose';
import type { PaymentMethod } from './SalaryPayment.model';

export interface ISettings extends Document {
  singletonKey: string;
  companyName: string;
  tagline: string;
  logoUrl: string;
  logoPublicId?: string;
  companyAddress: string;
  companyPhone: string;
  employeeIdPrefix: string;
  employeeIdPadding: number;
  clientIdPrefix: string;
  clientIdPadding: number;
  currencyCode: string;
  currencySymbol: string;
  defaultCheckIn: string;
  defaultCheckOut: string;
  defaultPaymentMethod: PaymentMethod;
  createdAt: Date;
  updatedAt: Date;
}

const settingsSchema = new Schema<ISettings>(
  {
    singletonKey: {
      type: String,
      required: true,
      unique: true,
      default: 'workspace_settings',
      immutable: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
      default: 'WellBeing Healthcare Service',
    },
    tagline: {
      type: String,
      required: true,
      trim: true,
      default: 'Healing Hands Caring Hearts',
    },
    logoUrl: {
      type: String,
      required: true,
      trim: true,
      default: '/assets/wellbeing-logo.jpg',
    },
    logoPublicId: {
      type: String,
      trim: true,
    },
    companyAddress: {
      type: String,
      required: true,
      trim: true,
      default: '12 Healthcare Plaza, Main Road, City - 400001',
    },
    companyPhone: {
      type: String,
      required: true,
      trim: true,
      default: '+91 98000 00000',
    },
    employeeIdPrefix: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      default: 'EMP',
    },
    employeeIdPadding: {
      type: Number,
      required: true,
      min: 2,
      max: 8,
      default: 4,
    },
    clientIdPrefix: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      default: 'CLT',
    },
    clientIdPadding: {
      type: Number,
      required: true,
      min: 2,
      max: 8,
      default: 4,
    },
    currencyCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      default: 'INR',
    },
    currencySymbol: {
      type: String,
      required: true,
      trim: true,
      default: '₹',
    },
    defaultCheckIn: {
      type: String,
      required: true,
      default: '09:00',
    },
    defaultCheckOut: {
      type: String,
      required: true,
      default: '17:00',
    },
    defaultPaymentMethod: {
      type: String,
      enum: ['cash', 'bank_transfer', 'upi', 'cheque'],
      required: true,
      default: 'bank_transfer',
    },
  },
  {
    collection: 'settings',
    timestamps: true,
  },
);

export const SettingsModel = model<ISettings>('Settings', settingsSchema);
