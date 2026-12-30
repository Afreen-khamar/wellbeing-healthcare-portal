import type { NextFunction, Request, Response } from 'express';
import { getDatabaseStatus } from '../config/db';

/**
 * Ensures MongoDB Atlas is connected before running database-backed business routes.
 */
export function requireDatabase(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!getDatabaseStatus().connected) {
    res.status(503).json({
      error: 'Service Unavailable',
      message: 'MongoDB Atlas is not connected yet. Configure MONGODB_URI first.',
    });
    return;
  }
  next();
}
