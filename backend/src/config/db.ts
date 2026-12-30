import mongoose from 'mongoose';
import { env } from './env';

export type DatabaseConnectionState =
  | 'disconnected'
  | 'connected'
  | 'connecting'
  | 'disconnecting'
  | 'unconfigured';

const READY_STATE_LABELS: Record<number, DatabaseConnectionState> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

function hasValidMongoUri(uri: string): boolean {
  const trimmed = uri.trim();
  if (!trimmed) return false;
  if (trimmed.includes('<username>') || trimmed.includes('<password>')) {
    return false;
  }
  return trimmed.startsWith('mongodb://') || trimmed.startsWith('mongodb+srv://');
}

export function getDatabaseStatus(): {
  connected: boolean;
  state: DatabaseConnectionState;
} {
  if (!hasValidMongoUri(env.MONGODB_URI)) {
    return { connected: false, state: 'unconfigured' };
  }

  const readyState = mongoose.connection.readyState;
  const state = READY_STATE_LABELS[readyState] ?? 'disconnected';
  return {
    connected: readyState === 1,
    state,
  };
}

let listenersRegistered = false;

function registerConnectionListeners(): void {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('error', (err) => {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[db] MongoDB connection error: ${message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected');
  });
}

export async function connectDatabase(): Promise<void> {
  if (!hasValidMongoUri(env.MONGODB_URI)) {
    console.warn(
      '[db] MONGODB_URI is not configured yet. Server running without a MongoDB Atlas connection.',
    );
    return;
  }

  registerConnectionListeners();

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.info('[db] Connected to MongoDB Atlas');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`[db] MongoDB Atlas connection failed: ${message}`);
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.info('[db] Disconnected from MongoDB');
  }
}
