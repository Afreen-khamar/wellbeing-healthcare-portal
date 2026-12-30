import type { Request, Response } from 'express';
import {
  listSalaryPayments,
  recordSalaryPayment,
} from '../services/payment.service';
import {
  paymentQuerySchema,
  recordPaymentSchema,
} from '../validators/payment.validator';

export async function handleListPayments(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = paymentQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid query parameters.',
    });
    return;
  }

  const items = await listSalaryPayments(parsed.data);
  res.status(200).json({ items, count: items.length });
}

export async function handleGetPaymentsByEmployeeMonth(
  req: Request,
  res: Response,
): Promise<void> {
  const items = await listSalaryPayments({
    employeeId: req.params.employeeId,
    salaryMonth: req.params.salaryMonth,
  });
  res.status(200).json({ items, count: items.length });
}

export async function handleRecordPayment(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = recordPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid payment data.',
    });
    return;
  }

  const data = await recordSalaryPayment(parsed.data);
  res.status(201).json({ data });
}
