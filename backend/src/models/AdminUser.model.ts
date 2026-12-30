import { Schema, model, type Document } from 'mongoose';

export interface IAdminUser extends Document {
  singletonKey: string;
  email: string;
  displayName: string;
  passwordHash: string;
  role: 'admin';
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const adminUserSchema = new Schema<IAdminUser>(
  {
    singletonKey: {
      type: String,
      required: true,
      unique: true,
      default: 'primary_admin',
      immutable: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      default: 'Admin',
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['admin'],
      required: true,
      default: 'admin',
      immutable: true,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    collection: 'admin_users',
    timestamps: true,
  },
);

export const AdminUserModel = model<IAdminUser>('AdminUser', adminUserSchema);
