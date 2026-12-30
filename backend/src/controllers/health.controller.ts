import type { Request, Response } from 'express';
import { getDatabaseStatus } from '../config/db';
import { env } from '../config/env';

export function getHealth(_req: Request, res: Response): void {
  const database = getDatabaseStatus();

  res.status(200).json({
    status: 'ok',
    service: 'wellbeing-healthcare-backend',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database,
  });
}
