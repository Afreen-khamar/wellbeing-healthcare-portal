import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import type { CookieOptions } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export const AUTH_COOKIE_NAME = 'wb_auth_token';
export const CSRF_COOKIE_NAME = 'wb_csrf_token';

const BCRYPT_SALT_ROUNDS = 12;
const JWT_EXPIRES_IN = '7d';
const COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Ephemeral random secret for local development only if JWT_SECRET is not set yet.
// Never hardcoded; rotated every process restart.
let runtimeDevSecret: string | null = null;

function getJwtSecret(): string {
  const configured = env.JWT_SECRET.trim();
  const isPlaceholder =
    !configured || configured === 'replace-with-a-strong-random-jwt-secret';

  if (!isPlaceholder) {
    if (env.NODE_ENV === 'production' && configured.length < 32) {
      throw new Error(
        'JWT_SECRET must be at least 32 characters in production.',
      );
    }
    return configured;
  }

  if (env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be configured in production.');
  }

  if (!runtimeDevSecret) {
    runtimeDevSecret = crypto.randomBytes(32).toString('hex');
    console.warn(
      '[auth] JWT_SECRET not configured; using an ephemeral random secret for this dev session.',
    );
  }
  return runtimeDevSecret;
}

export interface AdminJwtPayload {
  sub: string;
  email: string;
  displayName: string;
  role: 'admin';
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_SALT_ROUNDS);
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}

export function signAdminJwt(payload: AdminJwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: JWT_EXPIRES_IN,
    issuer: 'wellbeing-healthcare-api',
  });
}

export function verifyAdminJwt(token: string): AdminJwtPayload {
  const decoded = jwt.verify(token, getJwtSecret(), {
    issuer: 'wellbeing-healthcare-api',
  });

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof decoded.email !== 'string' ||
    decoded.role !== 'admin'
  ) {
    throw new Error('Invalid token payload');
  }

  return {
    sub: decoded.sub,
    email: decoded.email,
    displayName:
      typeof decoded.displayName === 'string' ? decoded.displayName : 'Admin',
    role: 'admin',
  };
}

export function generateCsrfToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function safeCompareTokens(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getAuthCookieOptions(): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: COOKIE_MAX_AGE_MS,
  };
}

export function getCsrfCookieOptions(): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: COOKIE_MAX_AGE_MS,
  };
}

export function getClearCookieOptions(): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  };
}
