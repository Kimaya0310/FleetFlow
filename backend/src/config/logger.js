import pino from 'pino';
import { env } from './env.js';

export const logger = pino({
  level: env.LOG_LEVEL,
  base: { service: 'fleetflow-api', env: env.NODE_ENV },
  redact: ['req.headers.authorization', 'password', 'passwordHash', 'token', 'refreshToken'],
  timestamp: pino.stdTimeFunctions.isoTime,
});
