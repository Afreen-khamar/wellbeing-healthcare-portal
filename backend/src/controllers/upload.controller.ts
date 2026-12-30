import type { Request, Response } from 'express';
import { getCloudinaryClient } from '../config/cloudinary';
import { HttpError } from '../middleware/errorHandler';

const ALLOWED_FOLDERS = new Set(['employees', 'branding']);

export async function handleUploadImage(
  req: Request,
  res: Response,
): Promise<void> {
  const client = getCloudinaryClient();
  if (!client) {
    throw new HttpError(
      503,
      'Cloudinary is not configured yet. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.',
    );
  }

  if (!req.file) {
    throw new HttpError(400, 'Please select a JPG, JPEG, or PNG image file.');
  }

  const rawFolder =
    typeof req.body?.folder === 'string' ? req.body.folder.trim() : 'employees';
  const folder = ALLOWED_FOLDERS.has(rawFolder)
    ? `wellbeing/${rawFolder}`
    : 'wellbeing/employees';

  const result = await new Promise<{ secure_url: string; public_id: string }>(
    (resolve, reject) => {
      const stream = client.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
        },
        (error, uploadResult) => {
          if (error || !uploadResult) {
            reject(
              new HttpError(
                502,
                error?.message || 'Failed to upload image to Cloudinary.',
              ),
            );
            return;
          }
          resolve({
            secure_url: uploadResult.secure_url,
            public_id: uploadResult.public_id,
          });
        },
      );
      stream.end(req.file!.buffer);
    },
  );

  res.status(201).json({
    data: {
      url: result.secure_url,
      publicId: result.public_id,
    },
  });
}
