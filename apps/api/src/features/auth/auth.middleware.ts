import type { RequestHandler } from 'express';
import jwt, { type JwtPayload } from 'jsonwebtoken';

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
    const auth = jwt.verify(token, jwtSecret);
    if (
      typeof auth === 'string' ||
      typeof auth.sub !== 'string' ||
      (auth.role !== 'USER' && auth.role !== 'ADMIN')
    ) {
      throw new Error('Token identity claims are invalid.');
    }
    response.locals.auth = auth;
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

export const requireAdmin: RequestHandler = (_request, response, next) => {
  const auth = response.locals.auth as JwtPayload | undefined;
  if (auth?.role !== 'ADMIN') {
    response.status(403).json({
      error: {
        code: 'ADMIN_REQUIRED',
        message: 'Administrator access is required.',
      },
    });
    return;
  }

  next();
};
