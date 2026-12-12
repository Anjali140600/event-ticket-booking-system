import bcrypt from 'bcrypt';
import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../infrastructure/database.js';

const registrationSchema = z.object({
  email: z.string().transform((email) => email.trim().toLowerCase()),
  password: z.string(),
});

export const authRouter = Router();

authRouter.post('/register', async (request, response) => {
  const input = registrationSchema.parse(request.body);
  const passwordHash = await bcrypt.hash(input.password, 12);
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
});
