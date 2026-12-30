import type { Request, Response } from 'express';
import {
  createAdvance,
  deleteAdvance,
  listAdvances,
  updateAdvance,
} from '../services/advance.service';
import {
  advanceQuerySchema,
  createAdvanceSchema,
  updateAdvanceSchema,
} from '../validators/advance.validator';

export async function handleListAdvances(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = advanceQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid query parameters.',
    });
    return;
  }

  const items = await listAdvances(parsed.data);
  res.status(200).json({ items, count: items.length });
}

export async function handleGetAdvancesByEmployee(
  req: Request,
  res: Response,
): Promise<void> {
  const items = await listAdvances({ employeeId: req.params.employeeId });
  res.status(200).json({ items, count: items.length });
}

export async function handleCreateAdvance(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createAdvanceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid advance data.',
    });
    return;
  }

  const data = await createAdvance(parsed.data);
  res.status(201).json({ data });
}

export async function handleUpdateAdvance(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = updateAdvanceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid advance update.',
    });
    return;
  }

  const data = await updateAdvance(req.params.id, parsed.data);
  res.status(200).json({ data });
}

export async function handleDeleteAdvance(
  req: Request,
  res: Response,
): Promise<void> {
  await deleteAdvance(req.params.id);
  res.status(200).json({ deleted: true });
}
