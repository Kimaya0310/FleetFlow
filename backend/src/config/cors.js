import { env } from './env.js';

const allowedOrigins = env.clientUrl
  .split(',')
  .map((origin) => new URL(origin.trim()).origin);

export const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser clients (e.g., curl, server-to-server, Postman) when no origin header is sent
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS policy blocked origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'Idempotency-Key'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 86400,
};
