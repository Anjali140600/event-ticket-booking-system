import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

import { AppError } from './app-error.js';

export const errorHandler: ErrorRequestHandler = (
  error,
  request,
  response,
  next,
) => {
  void request;
  void next;

  if (error instanceof ZodError) {
    response.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The request contains invalid data.',
      },
    });
    return;
  }

  if (error instanceof AppError) {
    response.status(error.status).json({
      error: {
        code: error.code,
        message: error.message,
      },
    });
    return;
  }

  response.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred.',
    },
  });
};
