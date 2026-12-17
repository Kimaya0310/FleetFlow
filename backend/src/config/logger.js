import pino from 'pino';
import { env } from './env.js';

const baseLogger = pino({
  level: env.isTest ? 'silent' : env.logLevel,
  base: { service: 'fleetflow-backend' },
  timestamp: pino.stdTimeFunctions.isoTime,
});

// Keep a single message/metadata signature across HTTP, application and audit logs.
export const logger = Object.freeze({
  info: (message, metadata = {}) => baseLogger.info(metadata, message),
  warn: (message, metadata = {}) => baseLogger.warn(metadata, message),
  error: (message, metadata = {}) => baseLogger.error(metadata, message),
  debug: (message, metadata = {}) => baseLogger.debug(metadata, message),
  http: (message, metadata = {}) => baseLogger.info({ ...metadata, category: 'HTTP' }, message),
});
