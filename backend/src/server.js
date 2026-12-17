import http from 'http';
import app from './app.js';
import { env, logger, connectDatabase, disconnectDatabase } from './config/index.js';
import { initSocketServer, closeSocketServer } from './socket/index.js';
import { startScheduledJobs, stopScheduledJobs } from './jobs/index.js';

const server = http.createServer(app);
let isShuttingDown = false;

const startServer = async () => {
  try {
    await connectDatabase();
    initSocketServer(server);
    startScheduledJobs();

    server.listen(env.port, () => {
      logger.info(`FleetFlow backend listening on port ${env.port}`, {
        environment: env.nodeEnv,
        version: env.appVersion,
      });
    });
  } catch (error) {
    logger.error('Failed to start FleetFlow backend', {
      error: error.message,
      stack: error.stack,
    });
    process.exit(1);
  }
};

const gracefulShutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.warn(`Received ${signal}. Starting graceful shutdown...`);

  const forceExitTimer = setTimeout(() => {
    logger.error('Graceful shutdown timed out after 10s. Forcing exit.');
    process.exit(1);
  }, 10000);

  try {
    stopScheduledJobs();
    await closeSocketServer();
    await new Promise((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
    await disconnectDatabase();
    clearTimeout(forceExitTimer);
    logger.info('Graceful shutdown completed.');
    process.exit(0);
  } catch (error) {
    clearTimeout(forceExitTimer);
    logger.error('Error during graceful shutdown', { error: error.message });
    process.exit(1);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection', {
    reason: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
  });
  gracefulShutdown('UNHANDLED_REJECTION');
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', { error: error.message, stack: error.stack });
  gracefulShutdown('UNCAUGHT_EXCEPTION');
});

startServer();
