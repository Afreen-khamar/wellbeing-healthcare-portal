import type { Request, Response } from 'express';
import { getDatabaseStatus } from '../config/db';
import { AdminUserModel } from '../models/AdminUser.model';
import {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  generateCsrfToken,
  getAuthCookieOptions,
  getClearCookieOptions,
  getCsrfCookieOptions,
  hashPassword,
  signAdminJwt,
  verifyPassword,
} from '../utils/auth';
import {
  changePasswordSchema,
  loginSchema,
} from '../validators/auth.validator';

export async function loginAdmin(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid login details.',
    });
    return;
  }

  if (!getDatabaseStatus().connected) {
    res.status(503).json({
      error: 'Service Unavailable',
      message: 'Database is not connected yet. Configure MONGODB_URI first.',
    });
    return;
  }

  const { email, password } = parsed.data;
  const admin = await AdminUserModel.findOne({ email }).select('+passwordHash');

  if (!admin) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid email or password.',
    });
    return;
  }

  const isMatch = await verifyPassword(password, admin.passwordHash);
  if (!isMatch) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid email or password.',
    });
    return;
  }

  admin.lastLoginAt = new Date();
  await admin.save();

  const token = signAdminJwt({
    sub: String(admin._id),
    email: admin.email,
    displayName: admin.displayName,
    role: admin.role,
  });
  const csrfToken = generateCsrfToken();

  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

  res.status(200).json({
    admin: {
      id: String(admin._id),
      email: admin.email,
      displayName: admin.displayName,
      role: admin.role,
      lastLoginAt: admin.lastLoginAt,
    },
    csrfToken,
  });
}

export function getCurrentAdmin(req: Request, res: Response): void {
  if (!req.admin) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication required.',
    });
    return;
  }

  let csrfToken = req.cookies?.[CSRF_COOKIE_NAME];
  if (typeof csrfToken !== 'string' || !csrfToken) {
    csrfToken = generateCsrfToken();
    res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());
  }

  res.status(200).json({
    admin: req.admin,
    csrfToken,
  });
}

export function logoutAdmin(_req: Request, res: Response): void {
  const clearOpts = getClearCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, clearOpts);
  res.clearCookie(CSRF_COOKIE_NAME, clearOpts);

  res.status(200).json({
    message: 'Signed out successfully.',
  });
}

export async function changeAdminPassword(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.admin) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication required.',
    });
    return;
  }

  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message:
        parsed.error.issues[0]?.message ?? 'Invalid password change request.',
    });
    return;
  }

  if (!getDatabaseStatus().connected) {
    res.status(503).json({
      error: 'Service Unavailable',
      message: 'Database is not connected yet.',
    });
    return;
  }

  const admin = await AdminUserModel.findById(req.admin.id).select(
    '+passwordHash',
  );
  if (!admin) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Administrator account not found.',
    });
    return;
  }

  const matches = await verifyPassword(
    parsed.data.currentPassword,
    admin.passwordHash,
  );
  if (!matches) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Current password is incorrect.',
    });
    return;
  }

  admin.passwordHash = await hashPassword(parsed.data.newPassword);
  await admin.save();

  // Rotate session & CSRF tokens after password change
  const token = signAdminJwt({
    sub: String(admin._id),
    email: admin.email,
    displayName: admin.displayName,
    role: admin.role,
  });
  const csrfToken = generateCsrfToken();

  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

  res.status(200).json({
    message: 'Password updated successfully.',
    csrfToken,
  });
}
