import type { Request, Response } from 'express';
import {
  exportDatabaseBackup,
  restoreDatabaseBackup,
} from '../services/backup.service';
import { backupRestoreSchema } from '../validators/settings.validator';

export async function handleExportBackup(
  _req: Request,
  res: Response,
): Promise<void> {
  const backup = await exportDatabaseBackup();
  res.status(200).json({ data: backup });
}

export async function handleRestoreBackup(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = backupRestoreSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message:
        parsed.error.issues[0]?.message ?? 'Invalid backup restore payload.',
    });
    return;
  }

  const result = await restoreDatabaseBackup(parsed.data);
  res.status(200).json({ data: result });
}
