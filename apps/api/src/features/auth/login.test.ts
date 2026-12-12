import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../../app.js';

describe('POST /api/auth/login', () => {
  it('returns a one-hour bearer token for valid normalized credentials', async () => {
    const email = `login.${randomUUID()}@example.com`;
    const password = 'correct-horse-battery-staple';
    const registration = await request(app)
      .post('/api/auth/register')
      .send({ email, password });

    const response = await request(app).post('/api/auth/login').send({
      email: `  ${email.toUpperCase()}  `,
      password,
    });

    expect(response.status).toBe(200);
    expect(response.body.tokenType).toBe('Bearer');
    expect(response.body.expiresIn).toBe(3600);
    expect(response.body.token).toEqual(expect.any(String));

    const payload = jwt.verify(
      response.body.token,
      process.env.JWT_SECRET as string,
    );
    expect(payload).toMatchObject({
      sub: registration.body.id,
      role: 'USER',
    });
    expect(typeof payload).not.toBe('string');
    if (typeof payload !== 'string') {
      expect(payload.exp! - payload.iat!).toBe(3600);
    }
  });
});
