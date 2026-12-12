import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../../app.js';
import { prisma } from '../../infrastructure/database.js';

const loginWithRole = async (role: 'USER' | 'ADMIN') => {
  const email = `${role.toLowerCase()}.${randomUUID()}@example.com`;
  const password = 'correct-horse-battery-staple';
  await request(app).post('/api/auth/register').send({ email, password });
  if (role === 'ADMIN') {
    await prisma.user.update({ where: { email }, data: { role: 'ADMIN' } });
  }
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email, password });
  return login.body.token as string;
};

const eventInput = () => ({
  eventCode: `  evt-${randomUUID()}  `,
  name: 'Engineering Conference',
  venue: 'Convention Centre',
  category: 'Conference',
  startsAt: new Date(Date.now() + 86_400_000).toISOString(),
  ticketPrice: '149.99',
  seatsAvailable: 100,
});

describe('POST /api/events', () => {
  it('forbids event creation by a regular user', async () => {
    const token = await loginWithRole('USER');

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(eventInput());

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('ADMIN_REQUIRED');
  });

  it('allows an administrator to create a future event', async () => {
    const token = await loginWithRole('ADMIN');
    const input = eventInput();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(input);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      eventCode: input.eventCode.trim().toUpperCase(),
      name: input.name,
      ticketPrice: '149.99',
      seatsAvailable: 100,
    });
    await expect(
      prisma.event.findUnique({ where: { id: response.body.id } }),
    ).resolves.not.toBeNull();
  });

  it('rejects a canonical duplicate event code', async () => {
    const token = await loginWithRole('ADMIN');
    const existing = await prisma.event.create({
      data: {
        eventCode: `DUPLICATE-${randomUUID()}`.toUpperCase(),
        name: 'Existing Event',
        venue: 'Hall',
        category: 'Conference',
        startsAt: new Date(Date.now() + 86_400_000),
        ticketPrice: '10.00',
        seatsAvailable: 10,
      },
    });
    const input = eventInput();
    input.eventCode = `  ${existing.eventCode.toLowerCase()}  `;

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send(input);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_CODE_ALREADY_EXISTS');
  });
});
