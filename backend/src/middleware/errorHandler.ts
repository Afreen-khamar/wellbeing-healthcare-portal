import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';

export class HttpError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  // Handle MongoDB duplicate key errors cleanly
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: number }).code === 11000
  ) {
    res.status(409).json({
      error: 'Conflict',
      message: 'A record with the same unique identifier already exists.',
    });
    return;
  }

  // Handle Mongoose validation errors cleanly
  if (
    typeof err === 'object' &&
    err !== null &&
    'name' in err &&
    (err as { name?: string }).name === 'ValidationError'
  ) {
    res.status(400).json({
      error: 'Validation Error',
      message: err instanceof Error ? err.message : 'Invalid field values.',
    });
    return;
  }

  const statusCode =
    err instanceof HttpError && err.statusCode >= 400 ? err.statusCode : 500;

  const message =
    err instanceof Error ? err.message : 'An unexpected server error occurred.';

  if (statusCode >= 500) {
    console.error('[server] Unhandled error:', err);
  }

  res.status(statusCode).json({
    error: statusCode >= 500 ? 'Internal Server Error' : 'Request Error',
    message:
      statusCode >= 500 && env.NODE_ENV === 'production'
        ? 'Internal server error'
        : message,
  });
}
