import type { Request, Response } from 'express';
import {
  getWorkspaceSettings,
  updateWorkspaceSettings,
} from '../services/settings.service';
import { updateSettingsSchema } from '../validators/settings.validator';

export async function handleGetSettings(
  _req: Request,
  res: Response,
): Promise<void> {
  const data = await getWorkspaceSettings();
  res.status(200).json({ data });
}

export async function handleUpdateSettings(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = updateSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid settings update.',
    });
    return;
  }

  if (Object.keys(parsed.data).length === 0) {
    res.status(400).json({
      error: 'Validation Error',
      message: 'No valid settings fields provided.',
    });
    return;
  }

  const data = await updateWorkspaceSettings(parsed.data);
  res.status(200).json({ data });
}
