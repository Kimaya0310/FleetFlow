import { PrismaClient } from '@prisma/client';
import { env } from './env.js';
import { logger } from './logger.js';

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__fleetflowPrisma ||
  new PrismaClient({
    log: env.isProduction
      ? [{ emit: 'event', level: 'error' }]
      : [
          { emit: 'event', level: 'query' },
          { emit: 'event', level: 'error' },
          { emit: 'event', level: 'warn' },
        ],
  });

if (!env.isProduction) {
  globalForPrisma.__fleetflowPrisma = prisma;
}

prisma.$on('error', (e) => {
  logger.error('Prisma error event', { message: e.message, target: e.target });
});

prisma.$on('warn', (e) => {
  logger.warn('Prisma warn event', { message: e.message });
});

export const connectDatabase = async () => {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;
  logger.info('PostgreSQL connection established via Prisma');
};

export const disconnectDatabase = async () => {
  await prisma.$disconnect();
  logger.info('PostgreSQL connection closed cleanly');
};

export const checkDatabaseHealth = async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: 'up' };
  } catch (error) {
    logger.error('Database health check failed', { error: error.message });
    return { status: 'down', error: error.message };
  }
};
