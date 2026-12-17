import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { corsOptions, apiRateLimiter } from './config/index.js';
import {
  requestIdMiddleware,
  requestLoggerMiddleware,
  sanitizeInputMiddleware,
  notFoundMiddleware,
  errorMiddleware,
} from './middlewares/index.js';
import routes from './routes/index.js';

const app = express();

// Trust reverse proxy headers (e.g., Nginx, AWS ALB) for accurate IP rate limiting
app.set('trust proxy', 1);

// Core security & request context middlewares
app.use(requestIdMiddleware);
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(sanitizeInputMiddleware);
app.use(requestLoggerMiddleware);

// Apply global rate limiting to API routes
app.use('/api', apiRateLimiter);

// Mount health checks & versioned API routes
app.use('/', routes);

// 404 & Global error handling
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
