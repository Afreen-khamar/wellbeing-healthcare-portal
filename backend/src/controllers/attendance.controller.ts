import type { Request, Response } from 'express';
import {
  listAttendance,
  markSingleAttendance,
  updateAttendance,
  upsertBatchAttendance,
} from '../services/attendance.service';
import {
  attendanceQuerySchema,
  batchAttendanceSchema,
  markAttendanceSchema,
  updateAttendanceSchema,
} from '../validators/attendance.validator';

export async function handleListAttendance(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = attendanceQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid query parameters.',
    });
    return;
  }

  const items = await listAttendance(parsed.data);
  res.status(200).json({ items, count: items.length });
}

export async function handleMarkAttendance(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = markAttendanceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid attendance data.',
    });
    return;
  }

  const data = await markSingleAttendance(parsed.data);
  res.status(201).json({ data });
}

export async function handleBatchAttendance(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = batchAttendanceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message:
        parsed.error.issues[0]?.message ?? 'Invalid batch attendance payload.',
    });
    return;
  }

  const items = await upsertBatchAttendance(parsed.data.records);
  res.status(200).json({ items, count: items.length });
}

export async function handleUpdateAttendance(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = updateAttendanceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid update payload.',
    });
    return;
  }

  const data = await updateAttendance(req.params.id, parsed.data);
  res.status(200).json({ data });
}
