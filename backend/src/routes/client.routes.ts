import { Router } from 'express';
import {
  handleCompleteClient,
  handleCreateClient,
  handleGetClient,
  handleListClients,
  handleUpdateClient,
} from '../controllers/client.controller';
import { requireAdmin, requireCsrf } from '../middleware/auth.middleware';
import { requireDatabase } from '../middleware/dbReady.middleware';

const clientRouter = Router();

clientRouter.use('/clients', requireAdmin, requireCsrf, requireDatabase);

clientRouter.get('/clients', (req, res, next) => {
  void handleListClients(req, res).catch(next);
});

clientRouter.post('/clients', (req, res, next) => {
  void handleCreateClient(req, res).catch(next);
});

clientRouter.get('/clients/:id', (req, res, next) => {
  void handleGetClient(req, res).catch(next);
});

clientRouter.patch('/clients/:id', (req, res, next) => {
  void handleUpdateClient(req, res).catch(next);
});

clientRouter.post('/clients/:id/complete', (req, res, next) => {
  void handleCompleteClient(req, res).catch(next);
});

export default clientRouter;
