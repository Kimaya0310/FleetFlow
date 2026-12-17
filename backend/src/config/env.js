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

const validateEnv = () => {
  const missing = REQUIRED_VARS.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  const validEnvs = ['development', 'test', 'staging', 'production'];
  if (!validEnvs.includes(process.env.NODE_ENV)) {
    throw new Error(`Invalid NODE_ENV "${process.env.NODE_ENV}". Expected one of: ${validEnvs.join(', ')}`);
  }

  if (process.env.NODE_ENV === 'production') {
    if (process.env.JWT_SECRET.length < 32 || process.env.REFRESH_SECRET.length < 32) {
      throw new Error('JWT_SECRET and REFRESH_SECRET must be at least 32 characters in production.');
    }
  }
};

validateEnv();

export const env = Object.freeze({
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV,
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test',
  appVersion: process.env.APP_VERSION || '1.0.0',
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  refreshSecret: process.env.REFRESH_SECRET,
  refreshTokenTtlMs: Number(process.env.REFRESH_TOKEN_TTL_MS) || 604800000,
  clientUrl: process.env.CLIENT_URL,
  logLevel: process.env.LOG_LEVEL || 'info',
  rateLimit: Number(process.env.RATE_LIMIT) || 100,
  autoCancelTimeout: Number(process.env.AUTO_CANCEL_TIMEOUT) || 120000,
});
