import http from 'http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma } from './config/prisma.js';
import { initSocketIO } from './socket/socketManager.js';
import { startBackgroundJobs, stopBackgroundJobs } from './jobs/index.js';

const app = createApp();
const server = http.createServer(app);
const io = initSocketIO(server);

async function bootstrap() {
  try {
    await prisma.$connect();
    logger.info('Connected to PostgreSQL database');
  } catch (err) {
    logger.error(
      { databaseUrl: env.DATABASE_URL ? 'configured' : 'missing' },
      'Cannot connect to PostgreSQL at localhost:5432. Start PostgreSQL (e.g. "docker compose up -d postgres") or update DATABASE_URL in .env, then restart.'
    );
    process.exit(1);
  }

  server.listen(env.PORT, () => {
    logger.info(`FleetFlow API running on port ${env.PORT} [${env.NODE_ENV}]`);
    startBackgroundJobs();
  });
}

bootstrap();

async function gracefulShutdown(signal) {
  logger.info({ signal }, 'Graceful shutdown initiated');
  stopBackgroundJobs();

  io.close(() => {
    logger.info('Socket.IO server closed');
  });

  server.close(async () => {
    logger.info('HTTP server closed');
    await prisma.$disconnect();
    logger.info('PostgreSQL connection closed');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
