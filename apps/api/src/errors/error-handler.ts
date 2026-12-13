import { Prisma } from '@prisma/client';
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

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002' &&
    Array.isArray(error.meta?.target) &&
    error.meta.target.includes('eventCode')
  ) {
    response.status(409).json({
      error: {
        code: 'EVENT_CODE_ALREADY_EXISTS',
        message: 'An event with this code already exists.',
      },
    });
    return;
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2025'
  ) {
    response.status(404).json({
      error: {
        code: 'EVENT_NOT_FOUND',
        message: 'Event not found.',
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
