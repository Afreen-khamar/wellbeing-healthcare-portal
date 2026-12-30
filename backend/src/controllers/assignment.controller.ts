import type { Request, Response } from 'express';
import {
  assignEmployeesToClient,
  getClientAssignments,
  removeStaffAssignment,
  replaceStaffAssignment,
} from '../services/assignment.service';
import {
  assignStaffSchema,
  removeStaffSchema,
  replaceStaffSchema,
} from '../validators/assignment.validator';

export async function handleGetClientAssignments(
  req: Request,
  res: Response,
): Promise<void> {
  const activeOnly = req.query.activeOnly === 'true';
  const items = await getClientAssignments(req.params.id, activeOnly);
  res.status(200).json({ items, count: items.length });
}

export async function handleAssignStaff(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = assignStaffSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid assignment payload.',
    });
    return;
  }

  const items = await assignEmployeesToClient(req.params.id, parsed.data);
  res.status(201).json({ items, count: items.length });
}

export async function handleReplaceStaff(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = replaceStaffSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message:
        parsed.error.issues[0]?.message ?? 'Invalid replacement payload.',
    });
    return;
  }

  const data = await replaceStaffAssignment(req.params.id, parsed.data);
  res.status(200).json({ data });
}

export async function handleRemoveStaff(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = removeStaffSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid removal payload.',
    });
    return;
  }

  const data = await removeStaffAssignment(req.params.id, parsed.data);
  res.status(200).json({ data });
}
