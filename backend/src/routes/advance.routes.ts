import { Router } from 'express';
import {
  handleCreateAdvance,
  handleDeleteAdvance,
  handleGetAdvancesByEmployee,
  handleListAdvances,
  handleUpdateAdvance,
} from '../controllers/advance.controller';
import { requireAdmin, requireCsrf } from '../middleware/auth.middleware';
import { requireDatabase } from '../middleware/dbReady.middleware';

const advanceRouter = Router();

advanceRouter.use('/advances', requireAdmin, requireCsrf, requireDatabase);

advanceRouter.get('/advances', (req, res, next) => {
  void handleListAdvances(req, res).catch(next);
});

advanceRouter.get('/advances/employee/:employeeId', (req, res, next) => {
  void handleGetAdvancesByEmployee(req, res).catch(next);
});

advanceRouter.post('/advances', (req, res, next) => {
  void handleCreateAdvance(req, res).catch(next);
});

advanceRouter.patch('/advances/:id', (req, res, next) => {
  void handleUpdateAdvance(req, res).catch(next);
});

advanceRouter.delete('/advances/:id', (req, res, next) => {
  void handleDeleteAdvance(req, res).catch(next);
});

export default advanceRouter;
