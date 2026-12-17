import { checkDatabaseHealth } from '../config/database.js';
import { env } from '../config/env.js';
import { HTTP_STATUS } from '../constants/index.js';
import { asyncHandler, sendSuccess } from '../utils/index.js';

export const getHealth = asyncHandler(async (_req, res) => {
  const db = await checkDatabaseHealth();
  const statusCode = db.status === 'up' ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE;

  return sendSuccess(
    res,
    {
      status: db.status === 'up' ? 'healthy' : 'degraded',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      dependencies: {
        database: db.status,
      },
    },
    'Health check completed',
    statusCode
  );
});

export const getReadiness = asyncHandler(async (_req, res) => {
  const db = await checkDatabaseHealth();
  if (db.status !== 'up') {
    return res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({
      success: false,
      error: {
        code: 'NOT_READY',
        message: 'Service dependencies are not ready',
        dependencies: { database: db.status },
      },
    });
  }

  return sendSuccess(res, { status: 'ready', database: 'up' }, 'Service is ready');
});

export const getLiveness = (_req, res) => {
  return sendSuccess(res, {
    status: 'alive',
    pid: process.pid,
    uptimeSeconds: Math.floor(process.uptime()),
  });
};

export const getVersion = (_req, res) => {
  return sendSuccess(res, {
    name: 'fleetflow-backend',
    version: env.appVersion,
    environment: env.nodeEnv,
    nodeVersion: process.version,
  });
};
