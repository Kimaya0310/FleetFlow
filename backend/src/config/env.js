import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(__dirname, '../../', envFile) });

const REQUIRED_VARS = [
  'PORT',
  'DATABASE_URL',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'REFRESH_SECRET',
  'NODE_ENV',
  'CLIENT_URL',
];
const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'];

const validateEnv = () => {
  const missing = REQUIRED_VARS.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  const validEnvs = ['development', 'test', 'staging', 'production'];
  if (!validEnvs.includes(process.env.NODE_ENV)) {
    throw new Error(`Invalid NODE_ENV "${process.env.NODE_ENV}". Expected one of: ${validEnvs.join(', ')}`);
  }

  const port = Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  const origins = process.env.CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean);
  if (origins.length === 0 || origins.some((origin) => {
    try {
      const parsed = new URL(origin);
      return !['http:', 'https:'].includes(parsed.protocol);
    } catch {
      return true;
    }
  })) {
    throw new Error('CLIENT_URL must contain one or more valid HTTP(S) origins, comma-separated.');
  }

  const logLevel = process.env.LOG_LEVEL || 'info';
  if (!LOG_LEVELS.includes(logLevel)) {
    throw new Error(`Invalid LOG_LEVEL "${logLevel}". Expected one of: ${LOG_LEVELS.join(', ')}`);
  }
  if (!/^\d+(?:\.\d+)?\s*(?:ms|s|m|h|d|w|y)$/i.test(process.env.JWT_EXPIRES_IN)) {
    throw new Error('JWT_EXPIRES_IN must be a positive duration such as 15m or 1h.');
  }

  if (process.env.NODE_ENV === 'production') {
    if (process.env.JWT_SECRET.length < 32 || process.env.REFRESH_SECRET.length < 32) {
      throw new Error('JWT_SECRET and REFRESH_SECRET must be at least 32 characters in production.');
    }
    if (process.env.JWT_SECRET === process.env.REFRESH_SECRET) {
      throw new Error('JWT_SECRET and REFRESH_SECRET must be different in production.');
    }
    if (origins.some((origin) => new URL(origin).protocol !== 'https:')) {
      throw new Error('CLIENT_URL origins must use HTTPS in production.');
    }
  }
};

const positiveInteger = (value, fallback) => {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const positiveIntervalSeconds = (value, fallback) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.max(1, Math.min(59, Math.floor(parsed)));
};

validateEnv();

export const env = Object.freeze({
  port: Number(process.env.PORT),
  nodeEnv: process.env.NODE_ENV,
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  appVersion: process.env.APP_VERSION || '1.0.0',
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  refreshSecret: process.env.REFRESH_SECRET,
  refreshTokenTtlMs: positiveInteger(process.env.REFRESH_TOKEN_TTL_MS, 604800000),
  clientUrl: process.env.CLIENT_URL,
  logLevel: process.env.LOG_LEVEL || 'info',
  rateLimit: positiveInteger(process.env.RATE_LIMIT, 2000),
  autoCancelTimeout: positiveInteger(process.env.AUTO_CANCEL_TIMEOUT, 120000),
  movementIntervalSeconds: positiveIntervalSeconds(process.env.MOVEMENT_INTERVAL_SECONDS, 1),
  autoCancelCheckIntervalSeconds: positiveIntervalSeconds(process.env.AUTO_CANCEL_CHECK_INTERVAL_SECONDS, 10),
});
