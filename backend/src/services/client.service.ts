import mongoose from 'mongoose';
import { HttpError } from '../middleware/errorHandler';
import {
  ClientModel,
  type ClientStatus,
  type IClient,
} from '../models/Client.model';
import { StaffAssignmentModel } from '../models/StaffAssignment.model';
import { generateSequentialCode } from '../utils/counter';
import { assertValidObjectId } from '../utils/objectId';

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface ListClientsParams {
  search?: string;
  status?: 'all' | ClientStatus;
}

export async function listClients(
  params: ListClientsParams,
): Promise<IClient[]> {
  const filter: Record<string, unknown> = {};

  if (params.status && params.status !== 'all') {
    filter.status = params.status;
  }

  if (params.search && params.search.trim()) {
    const regex = new RegExp(escapeRegex(params.search.trim()), 'i');
    filter.$or = [
      { fullName: regex },
      { clientCode: regex },
      { serviceRequired: regex },
      { phone: regex },
    ];
  }

  return ClientModel.find(filter).sort({ createdAt: -1 }).exec();
}

export async function getClientById(id: string): Promise<IClient> {
  const objectId = assertValidObjectId(id, 'client ID');
  const client = await ClientModel.findById(objectId).exec();
  if (!client) {
    throw new HttpError(404, 'Client not found.');
  }
  return client;
}

export async function createClient(
  input: Record<string, unknown>,
): Promise<IClient> {
  const clientCode = await generateSequentialCode('client');
  return ClientModel.create({
    ...input,
    clientCode,
    status: 'active',
  });
}

export async function updateClient(
  id: string,
  input: Record<string, unknown>,
): Promise<IClient> {
  const objectId = assertValidObjectId(id, 'client ID');
  const updated = await ClientModel.findByIdAndUpdate(
    objectId,
    { $set: input },
    { new: true, runValidators: true },
  ).exec();

  if (!updated) {
    throw new HttpError(404, 'Client not found.');
  }
  return updated;
}

/**
 * Marks a client as completed and closes all active staff assignments
 * inside a MongoDB transaction, preserving full assignment history.
 */
export async function completeClient(
  id: string,
  completionDate: string,
): Promise<IClient> {
  const objectId = assertValidObjectId(id, 'client ID');
  const session = await mongoose.startSession();

  try {
    let completedClient: IClient | null = null;

    await session.withTransaction(async () => {
      const client = await ClientModel.findById(objectId).session(session);
      if (!client) {
        throw new HttpError(404, 'Client not found.');
      }
      if (client.status === 'completed') {
        throw new HttpError(409, 'Client is already marked as completed.');
      }

      client.status = 'completed';
      client.completionDate = completionDate;
      await client.save({ session });

      await StaffAssignmentModel.updateMany(
        { clientId: objectId, status: 'active' },
        { $set: { status: 'completed', endDate: completionDate } },
        { session },
      );

      completedClient = client;
    });

    if (!completedClient) {
      throw new HttpError(500, 'Failed to complete client.');
    }
    return completedClient;
  } finally {
    await session.endSession();
  }
}
