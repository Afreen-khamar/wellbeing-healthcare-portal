import { Router } from 'express';
import {
  handleChangeEmployeeStatus,
  handleCreateEmployee,
  handleDeleteEmployee,
  handleGetEmployee,
  handleListEmployees,
  handleUpdateEmployee,
} from '../controllers/employee.controller';
import { requireAdmin, requireCsrf } from '../middleware/auth.middleware';
import { requireDatabase } from '../middleware/dbReady.middleware';

const employeeRouter = Router();

employeeRouter.use('/employees', requireAdmin, requireCsrf, requireDatabase);

employeeRouter.get('/employees', (req, res, next) => {
  void handleListEmployees(req, res).catch(next);
});

employeeRouter.post('/employees', (req, res, next) => {
  void handleCreateEmployee(req, res).catch(next);
});

employeeRouter.get('/employees/:id', (req, res, next) => {
  void handleGetEmployee(req, res).catch(next);
});

employeeRouter.patch('/employees/:id', (req, res, next) => {
  void handleUpdateEmployee(req, res).catch(next);
});

employeeRouter.patch('/employees/:id/status', (req, res, next) => {
  void handleChangeEmployeeStatus(req, res).catch(next);
});

employeeRouter.delete('/employees/:id', (req, res, next) => {
  void handleDeleteEmployee(req, res).catch(next);
});

export default employeeRouter;
