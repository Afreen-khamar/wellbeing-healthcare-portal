import type { NextFunction, Request, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  AUTH_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  safeCompareTokens,
  verifyAdminJwt,
} from '../utils/auth';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // max 10 login attempts per IP per 15-min window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too Many Requests',
    message: 'Too many login attempts. Please wait 15 minutes and try again.',
  },
});

/**
 * Protects all admin-only routes by verifying the HTTP-only JWT cookie.
 */
export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const token = req.cookies?.[AUTH_COOKIE_NAME];

  if (typeof token !== 'string' || !token) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication required. Please sign in as administrator.',
    });
    return;
  }

  try {
    const payload = verifyAdminJwt(token);
    req.admin = {
      id: payload.sub,
      email: payload.email,
      displayName: payload.displayName,
      role: payload.role,
    };
    next();
  } catch {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Session is invalid or expired. Please sign in again.',
    });
  }
}

/**
 * Verifies CSRF token on state-changing authenticated requests.
 * Compares the `X-CSRF-Token` request header against the `wb_csrf_token` cookie.
 */
export function requireCsrf(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get('x-csrf-token');

  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    !safeCompareTokens(cookieToken, headerToken)
  ) {
    res.status(403).json({
      error: 'Forbidden',
      message: 'Invalid or missing CSRF token.',
    });
    return;
  }

  next();
}
