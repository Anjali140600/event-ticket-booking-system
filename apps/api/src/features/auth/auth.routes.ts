import bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';

import { prisma } from '../../infrastructure/database.js';

const registrationSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().refine(
    (password) => {
      const bytes = Buffer.byteLength(password, 'utf8');
      return bytes >= 8 && bytes <= 72;
    },
    { message: 'Password must contain between 8 and 72 bytes.' },
  ),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string(),
});

export const authRouter = Router();

authRouter.post('/register', async (request, response) => {
  const input = registrationSchema.parse(request.body);
  const passwordHash = await bcrypt.hash(input.password, 12);
  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
      },
      select: {
        id: true,
        email: true,
        role: true,
      },
    });

    response.status(201).json(user);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      response.status(409).json({
        error: {
          code: 'EMAIL_ALREADY_EXISTS',
          message: 'An account with this email already exists.',
        },
      });
      return;
    }

    throw error;
  }
});

authRouter.post('/login', async (request, response) => {
  const input = loginSchema.parse(request.body);
  const user = await prisma.user.findUnique({ where: { email: input.email } });

  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    response.status(401).json({
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'Email or password is incorrect.',
      },
    });
    return;
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET is required.');
  }

  const token = jwt.sign({ role: user.role }, jwtSecret, {
    expiresIn: 3600,
    subject: user.id,
  });

  response.status(200).json({
    token,
    tokenType: 'Bearer',
    expiresIn: 3600,
  });
});
