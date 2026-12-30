import { Router } from 'express';
import {
  handleAssignStaff,
  handleGetClientAssignments,
  handleRemoveStaff,
  handleReplaceStaff,
} from '../controllers/assignment.controller';
import { requireAdmin, requireCsrf } from '../middleware/auth.middleware';
import { requireDatabase } from '../middleware/dbReady.middleware';

const assignmentRouter = Router();

assignmentRouter.use(
  '/clients/:id/assignments',
  requireAdmin,
  requireCsrf,
  requireDatabase,
);
assignmentRouter.use(
  '/assignments',
  requireAdmin,
  requireCsrf,
  requireDatabase,
);

assignmentRouter.get('/clients/:id/assignments', (req, res, next) => {
  void handleGetClientAssignments(req, res).catch(next);
});

assignmentRouter.post('/clients/:id/assignments', (req, res, next) => {
  void handleAssignStaff(req, res).catch(next);
});

assignmentRouter.post('/assignments/:id/replace', (req, res, next) => {
  void handleReplaceStaff(req, res).catch(next);
});

assignmentRouter.post('/assignments/:id/remove', (req, res, next) => {
  void handleRemoveStaff(req, res).catch(next);
});

export default assignmentRouter;
