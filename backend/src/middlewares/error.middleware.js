import { Prisma } from '@prisma/client';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { HTTP_STATUS } from '../constants/index.js';
import { AppError, ConflictError, DatabaseError, NotFoundError, ValidationError } from '../utils/AppError.js';

const mapPrismaError = (err) => {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002':
        return new ConflictError('Unique constraint violation', { target: err.meta?.target });
      case 'P2025':
        return new NotFoundError('Requested record does not exist');
      case 'P2003':
        return new ValidationError('Foreign key constraint failed', { field: err.meta?.field_name });
      default:
        return new DatabaseError('Database request failed', { prismaCode: err.code });
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return new ValidationError('Invalid database query parameters');
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    return new DatabaseError('Database connection initialization failed');
  }

  return null;
};

export const errorMiddleware = (err, req, res, _next) => {
  let normalizedError = err;

  const prismaMapped = mapPrismaError(err);
  if (prismaMapped) {
    normalizedError = prismaMapped;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    normalizedError = new AppError('Invalid or expired authentication token', HTTP_STATUS.UNAUTHORIZED, 'INVALID_TOKEN');
  } else if (err.type === 'entity.parse.failed') {
    normalizedError = new AppError('Malformed JSON payload', HTTP_STATUS.BAD_REQUEST, 'INVALID_JSON');
  } else if (!(err instanceof AppError)) {
    normalizedError = new AppError(
      env.isProduction ? 'Internal server error' : err.message || 'Internal server error',
      err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR,
      'INTERNAL_ERROR'
    );
    normalizedError.isOperational = false;
  }

  const logPayload = {
    requestId: req.requestId,
    method: req.method,
    path: req.originalUrl,
    statusCode: normalizedError.statusCode,
    code: normalizedError.code,
    stack: err.stack,
  };

  if (normalizedError.statusCode >= 500) {
    logger.error(normalizedError.message, logPayload);
  } else {
    logger.warn(normalizedError.message, logPayload);
  }

  const responseBody = {
    success: false,
    error: {
      code: normalizedError.code,
      message: normalizedError.message,
      requestId: req.requestId,
    },
  };

  if (normalizedError.details) {
    responseBody.error.details = normalizedError.details;
  }

  if (!env.isProduction && !normalizedError.isOperational) {
    responseBody.error.stack = err.stack;
  }

  res.status(normalizedError.statusCode).json(responseBody);
};
