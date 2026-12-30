import { v2 as cloudinary } from 'cloudinary';
import { env } from './env';

export function isCloudinaryConfigured(): boolean {
  const name = env.CLOUDINARY_CLOUD_NAME.trim();
  const key = env.CLOUDINARY_API_KEY.trim();
  const secret = env.CLOUDINARY_API_SECRET.trim();

  if (!name || !key || !secret) return false;
  if (
    name === 'your-cloud-name' ||
    key === 'your-api-key' ||
    secret === 'your-api-secret'
  ) {
    return false;
  }
  return true;
}

export function getCloudinaryClient() {
  if (!isCloudinaryConfigured()) {
    return null;
  }
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: env.CLOUDINARY_API_KEY.trim(),
    api_secret: env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });
  return cloudinary;
}
