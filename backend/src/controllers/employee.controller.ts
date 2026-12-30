import type { Request, Response } from 'express';
import {
  changeEmployeeStatus,
  createEmployee,
  deleteEmployeeSafely,
  getEmployeeById,
  listEmployees,
  updateEmployee,
} from '../services/employee.service';
import {
  changeEmployeeStatusSchema,
  createEmployeeSchema,
  employeeQuerySchema,
  updateEmployeeSchema,
} from '../validators/employee.validator';

export async function handleListEmployees(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = employeeQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid query parameters.',
    });
    return;
  }

  const items = await listEmployees(parsed.data);
  res.status(200).json({ items, count: items.length });
}

export async function handleGetEmployee(
  req: Request,
  res: Response,
): Promise<void> {
  const data = await getEmployeeById(req.params.id);
  res.status(200).json({ data });
}

export async function handleCreateEmployee(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createEmployeeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid employee data.',
    });
    return;
  }

  const data = await createEmployee(parsed.data);
  res.status(201).json({ data });
}

export async function handleUpdateEmployee(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = updateEmployeeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid employee data.',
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

  const data = await updateEmployee(req.params.id, parsed.data);
  res.status(200).json({ data });
}

export async function handleChangeEmployeeStatus(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = changeEmployeeStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid status value.',
    });
    return;
  }

  const data = await changeEmployeeStatus(req.params.id, parsed.data.status);
  res.status(200).json({ data });
}

export async function handleDeleteEmployee(
  req: Request,
  res: Response,
): Promise<void> {
  await deleteEmployeeSafely(req.params.id);
  res.status(200).json({ deleted: true });
}
