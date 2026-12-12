import bcrypt from 'bcrypt';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';

import { app } from '../../app.js';
import { prisma } from '../../infrastructure/database.js';

describe('POST /api/auth/register', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('registers a regular user with a normalized email and hashed password', async () => {
    const uniquePart = randomUUID();
    const submittedEmail = `  Anjali.${uniquePart}@Example.COM  `;
    const normalizedEmail = `anjali.${uniquePart}@example.com`;

    const response = await request(app).post('/api/auth/register').send({
      email: submittedEmail,
      password: 'correct-horse-battery-staple',
      role: 'ADMIN',
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      email: normalizedEmail,
      role: 'USER',
    });
    expect(response.body).toHaveProperty('id');
    expect(response.body).not.toHaveProperty('passwordHash');

    const storedUser = await prisma.user.findUniqueOrThrow({
      where: { email: normalizedEmail },
    });
    expect(storedUser.role).toBe('USER');
    await expect(
      bcrypt.compare('correct-horse-battery-staple', storedUser.passwordHash),
    ).resolves.toBe(true);
  });
});
