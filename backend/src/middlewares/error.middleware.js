import { Prisma } from '@prisma/client';
import { logger } from '../config/logger.js';
import { sendError } from '../utils/apiResponse.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    code: 'ROUTE_NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl} does not exist`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err?.isOperational) {
    logger.warn({ err: { code: err.code, message: err.message }, path: req.originalUrl }, 'Operational error');
    return sendError(res, {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details,
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    logger.error({ prismaCode: err.code, meta: err.meta }, 'Database error');
    if (err.code === 'P2002') {
      return sendError(res, {
        statusCode: 409,
        code: 'DUPLICATE_RESOURCE',
        message: 'A record with the provided unique identifier already exists.',
      });
    }
    if (err.code === 'P2025') {
      return sendError(res, {
        statusCode: 404,
        code: 'RECORD_NOT_FOUND',
        message: 'Target database record was not found.',
      });
    }
  }

  logger.error({ err, path: req.originalUrl }, 'Unexpected server error');
  return sendError(res, {
    statusCode: 500,
    code: 'INTERNAL_SERVER_ERROR',
    message: env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message,
  });
}
