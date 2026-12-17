import { logger } from '../config/logger.js';

export const requestLoggerMiddleware = (req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    logger.http(`${req.method} ${req.originalUrl}`, {
      requestId: req.requestId,
      statusCode: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });
  next();
};
