import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';

export const requireAuth: RequestHandler = (request, response, next) => {
  const authorization = request.header('authorization');
  const [scheme, token] = authorization?.split(' ') ?? [];
  const jwtSecret = process.env.JWT_SECRET;

  if (scheme !== 'Bearer' || !token || !jwtSecret) {
    response.status(401).json({
      error: {
        code: 'AUTHENTICATION_REQUIRED',
        message: 'A valid bearer token is required.',
      },
    });
    return;
  }

  try {
    response.locals.auth = jwt.verify(token, jwtSecret);
    next();
  } catch {
    response.status(401).json({
      error: {
        code: 'AUTHENTICATION_REQUIRED',
        message: 'A valid bearer token is required.',
      },
    });
  }
};
