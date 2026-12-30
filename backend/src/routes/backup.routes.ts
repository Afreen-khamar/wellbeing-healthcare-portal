import { Router } from 'express';
import {
  handleExportBackup,
  handleRestoreBackup,
} from '../controllers/backup.controller';
import { requireAdmin, requireCsrf } from '../middleware/auth.middleware';
import { requireDatabase } from '../middleware/dbReady.middleware';

const backupRouter = Router();

backupRouter.use('/backup', requireAdmin, requireCsrf, requireDatabase);

backupRouter.get('/backup/export', (req, res, next) => {
  void handleExportBackup(req, res).catch(next);
});

backupRouter.post('/backup/restore', (req, res, next) => {
  void handleRestoreBackup(req, res).catch(next);
});

export default backupRouter;
