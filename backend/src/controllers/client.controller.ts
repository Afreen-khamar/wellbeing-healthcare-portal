import type { Request, Response } from 'express';
import {
  completeClient,
  createClient,
  getClientById,
  listClients,
  updateClient,
} from '../services/client.service';
import {
  clientQuerySchema,
  completeClientSchema,
  createClientSchema,
  updateClientSchema,
} from '../validators/client.validator';

export async function handleListClients(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = clientQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid query parameters.',
    });
    return;
  }

  const items = await listClients(parsed.data);
  res.status(200).json({ items, count: items.length });
}

export async function handleGetClient(
  req: Request,
  res: Response,
): Promise<void> {
  const data = await getClientById(req.params.id);
  res.status(200).json({ data });
}

export async function handleCreateClient(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createClientSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid client data.',
    });
    return;
  }

  const data = await createClient(parsed.data);
  res.status(201).json({ data });
}

export async function handleUpdateClient(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = updateClientSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid client data.',
    });
    return;
  }

  if (Object.keys(parsed.data).length === 0) {
    res.status(400).json({
      error: 'Validation Error',
      message: 'No valid update fields provided.',
    });
    return;
  }

  const data = await updateClient(req.params.id, parsed.data);
  res.status(200).json({ data });
}

export async function handleCompleteClient(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = completeClientSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message:
        parsed.error.issues[0]?.message ?? 'Completion date is required.',
    });
    return;
  }

  const data = await completeClient(req.params.id, parsed.data.completionDate);
  res.status(200).json({ data });
}
