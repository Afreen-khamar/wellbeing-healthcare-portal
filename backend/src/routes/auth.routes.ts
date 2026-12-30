import { Router } from 'express';
import {
  changeAdminPassword,
  getCurrentAdmin,
  loginAdmin,
  logoutAdmin,
} from '../controllers/auth.controller';
import {
  loginRateLimiter,
  requireAdmin,
  requireCsrf,
} from '../middleware/auth.middleware';

const authRouter = Router();

authRouter.post('/auth/login', loginRateLimiter, (req, res, next) => {
  void loginAdmin(req, res).catch(next);
});

authRouter.get('/auth/me', requireAdmin, getCurrentAdmin);

authRouter.post('/auth/logout', requireAdmin, requireCsrf, logoutAdmin);

authRouter.post(
  '/auth/change-password',
  requireAdmin,
  requireCsrf,
  (req, res, next) => {
    void changeAdminPassword(req, res).catch(next);
  },
);

export default authRouter;
