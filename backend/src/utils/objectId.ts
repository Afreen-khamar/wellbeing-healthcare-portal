import mongoose from 'mongoose';
import { HttpError } from '../middleware/errorHandler';

export function assertValidObjectId(
  id: string,
  label = 'resource ID',
): mongoose.Types.ObjectId {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new HttpError(400, `Invalid ${label}.`);
  }
  return new mongoose.Types.ObjectId(id);
}
