import type { Request, Response } from 'express';
import {
  generateBulkPayroll,
  generatePayrollForEmployee,
  getPayrollByEmployeeAndMonth,
  getPayslipData,
  listPayrolls,
  updatePayrollBeforeFinalization,
} from '../services/payroll.service';
import {
  generateBulkPayrollSchema,
  generatePayrollSchema,
  payrollQuerySchema,
  updatePayrollSchema,
} from '../validators/payroll.validator';

export async function handleListPayrolls(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = payrollQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid query parameters.',
    });
    return;
  }

  const items = await listPayrolls(parsed.data);
  res.status(200).json({ items, count: items.length });
}

export async function handleGetPayrollByEmployeeMonth(
  req: Request,
  res: Response,
): Promise<void> {
  const data = await getPayrollByEmployeeAndMonth(
    req.params.employeeId,
    req.params.salaryMonth,
  );
  res.status(200).json({ data });
}

export async function handleGetPayslip(
  req: Request,
  res: Response,
): Promise<void> {
  const data = await getPayslipData(req.params.id);
  res.status(200).json({ data });
}

export async function handleGeneratePayroll(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = generatePayrollSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid payroll payload.',
    });
    return;
  }

  const data = await generatePayrollForEmployee(parsed.data);
  res.status(201).json({ data });
}

export async function handleGenerateBulkPayroll(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = generateBulkPayrollSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message:
        parsed.error.issues[0]?.message ?? 'Invalid bulk payroll payload.',
    });
    return;
  }

  const result = await generateBulkPayroll(parsed.data);
  res.status(201).json({ data: result });
}

export async function handleUpdatePayroll(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = updatePayrollSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Validation Error',
      message: parsed.error.issues[0]?.message ?? 'Invalid payroll update.',
    });
    return;
  }

  const data = await updatePayrollBeforeFinalization(
    req.params.id,
    parsed.data,
  );
  res.status(200).json({ data });
}
