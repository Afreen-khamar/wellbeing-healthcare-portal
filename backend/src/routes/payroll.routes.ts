import { Router } from 'express';
import {
  handleGenerateBulkPayroll,
  handleGeneratePayroll,
  handleGetPayrollByEmployeeMonth,
  handleGetPayslip,
  handleListPayrolls,
  handleUpdatePayroll,
} from '../controllers/payroll.controller';
import { requireAdmin, requireCsrf } from '../middleware/auth.middleware';
import { requireDatabase } from '../middleware/dbReady.middleware';

const payrollRouter = Router();

payrollRouter.use('/payroll', requireAdmin, requireCsrf, requireDatabase);

payrollRouter.get('/payroll', (req, res, next) => {
  void handleListPayrolls(req, res).catch(next);
});

payrollRouter.get(
  '/payroll/employee/:employeeId/month/:salaryMonth',
  (req, res, next) => {
    void handleGetPayrollByEmployeeMonth(req, res).catch(next);
  },
);

payrollRouter.get('/payroll/:id/payslip', (req, res, next) => {
  void handleGetPayslip(req, res).catch(next);
});

payrollRouter.post('/payroll/generate', (req, res, next) => {
  void handleGeneratePayroll(req, res).catch(next);
});

payrollRouter.post('/payroll/generate-bulk', (req, res, next) => {
  void handleGenerateBulkPayroll(req, res).catch(next);
});

payrollRouter.patch('/payroll/:id', (req, res, next) => {
  void handleUpdatePayroll(req, res).catch(next);
});

export default payrollRouter;
