import { Router } from 'express';
import {
  handleBatchAttendance,
  handleListAttendance,
  handleMarkAttendance,
  handleUpdateAttendance,
} from '../controllers/attendance.controller';
import { requireAdmin, requireCsrf } from '../middleware/auth.middleware';
import { requireDatabase } from '../middleware/dbReady.middleware';

const attendanceRouter = Router();

attendanceRouter.use('/attendance', requireAdmin, requireCsrf, requireDatabase);

attendanceRouter.get('/attendance', (req, res, next) => {
  void handleListAttendance(req, res).catch(next);
});

attendanceRouter.post('/attendance', (req, res, next) => {
  void handleMarkAttendance(req, res).catch(next);
});

attendanceRouter.put('/attendance/batch', (req, res, next) => {
  void handleBatchAttendance(req, res).catch(next);
});

attendanceRouter.patch('/attendance/:id', (req, res, next) => {
  void handleUpdateAttendance(req, res).catch(next);
});

export default attendanceRouter;
