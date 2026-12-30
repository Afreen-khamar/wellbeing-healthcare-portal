import type { Server } from 'http';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import advanceRouter from './routes/advance.routes';
import assignmentRouter from './routes/assignment.routes';
import attendanceRouter from './routes/attendance.routes';
import authRouter from './routes/auth.routes';
import backupRouter from './routes/backup.routes';
import clientRouter from './routes/client.routes';
import employeeRouter from './routes/employee.routes';
import healthRouter from './routes/health.routes';
import paymentRouter from './routes/payment.routes';
import payrollRouter from './routes/payroll.routes';
import settingsRouter from './routes/settings.routes';
import uploadRouter from './routes/upload.routes';

const app = express();

// Trust first proxy (required on Render for secure cookies & client IP)
app.set('trust proxy', 1);

const allowedOrigins = new Set(
  env.CLIENT_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean),
);

if (env.NODE_ENV === 'development') {
  allowedOrigins.add('http://localhost:5173');
  allowedOrigins.add('http://127.0.0.1:5173');
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients (curl/health checks) or configured origins
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  }),
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// API routes
app.use('/api', healthRouter);
app.use('/api', authRouter);
app.use('/api', employeeRouter);
app.use('/api', clientRouter);
app.use('/api', assignmentRouter);
app.use('/api', attendanceRouter);
app.use('/api', advanceRouter);
app.use('/api', payrollRouter);
app.use('/api', paymentRouter);
app.use('/api', settingsRouter);
app.use('/api', backupRouter);
app.use('/api', uploadRouter);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

let server: Server | null = null;
let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`[server] Received ${signal}. Shutting down gracefully...`);

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server!.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await disconnectDatabase();
    console.info('[server] Shutdown complete.');
    process.exit(0);
  } catch (error) {
    console.error('[server] Error during shutdown:', error);
    process.exit(1);
  }
}

async function start(): Promise<void> {
  await connectDatabase();

  server = app.listen(env.PORT, () => {
    console.info(
      `[server] WellBeing Healthcare backend listening on http://localhost:${env.PORT} (${env.NODE_ENV})`,
    );
  });
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});
process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

void start();

export { app };
