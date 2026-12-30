import { Router } from 'express';
import {
  handleGetPaymentsByEmployeeMonth,
  handleListPayments,
  handleRecordPayment,
} from '../controllers/payment.controller';
import { requireAdmin, requireCsrf } from '../middleware/auth.middleware';
import { requireDatabase } from '../middleware/dbReady.middleware';

const paymentRouter = Router();

paymentRouter.use('/payments', requireAdmin, requireCsrf, requireDatabase);

paymentRouter.get('/payments', (req, res, next) => {
  void handleListPayments(req, res).catch(next);
});

paymentRouter.get(
  '/payments/employee/:employeeId/month/:salaryMonth',
  (req, res, next) => {
    void handleGetPaymentsByEmployeeMonth(req, res).catch(next);
  },
);

paymentRouter.post('/payments', (req, res, next) => {
  void handleRecordPayment(req, res).catch(next);
});

export default paymentRouter;
