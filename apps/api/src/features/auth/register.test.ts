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

  it('rejects an email that already exists after normalization', async () => {
    const uniquePart = randomUUID();
    const email = `duplicate.${uniquePart}@example.com`;
    const password = 'correct-horse-battery-staple';

    await request(app).post('/api/auth/register').send({ email, password });
    const response = await request(app).post('/api/auth/register').send({
      email: `  ${email.toUpperCase()}  `,
      password,
    });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: {
        code: 'EMAIL_ALREADY_EXISTS',
        message: 'An account with this email already exists.',
      },
    });
    await expect(prisma.user.count({ where: { email } })).resolves.toBe(1);
  });

  it('rejects an invalid email address', async () => {
    const response = await request(app).post('/api/auth/register').send({
      email: 'not-an-email',
      password: 'correct-horse-battery-staple',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a password shorter than eight bytes', async () => {
    const response = await request(app).post('/api/auth/register').send({
      email: `${randomUUID()}@example.com`,
      password: 'short',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a password longer than bcrypts 72-byte limit', async () => {
    const response = await request(app).post('/api/auth/register').send({
      email: `${randomUUID()}@example.com`,
      password: 'é'.repeat(37),
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
