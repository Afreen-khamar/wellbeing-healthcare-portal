import { Router } from 'express';
import {
  handleGetSettings,
  handleUpdateSettings,
} from '../controllers/settings.controller';
import { requireAdmin, requireCsrf } from '../middleware/auth.middleware';
import { requireDatabase } from '../middleware/dbReady.middleware';

const settingsRouter = Router();

settingsRouter.use('/settings', requireAdmin, requireCsrf, requireDatabase);

settingsRouter.get('/settings', (req, res, next) => {
  void handleGetSettings(req, res).catch(next);
});

settingsRouter.put('/settings', (req, res, next) => {
  void handleUpdateSettings(req, res).catch(next);
});

settingsRouter.patch('/settings', (req, res, next) => {
  void handleUpdateSettings(req, res).catch(next);
});

export default settingsRouter;
