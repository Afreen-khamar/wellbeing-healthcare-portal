import { Router } from 'express';
import multer from 'multer';
import { handleUploadImage } from '../controllers/upload.controller';
import { requireAdmin, requireCsrf } from '../middleware/auth.middleware';
import { HttpError } from '../middleware/errorHandler';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(
        new HttpError(
          400,
          'Unsupported file format. Please upload a JPG, JPEG, or PNG image.',
        ),
      );
      return;
    }
    cb(null, true);
  },
});

const uploadRouter = Router();

uploadRouter.post(
  '/uploads/image',
  requireAdmin,
  requireCsrf,
  upload.single('image'),
  (req, res, next) => {
    void handleUploadImage(req, res).catch(next);
  },
);

export default uploadRouter;
