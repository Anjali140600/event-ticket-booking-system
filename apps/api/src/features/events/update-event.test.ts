import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../../app.js';
import { prisma } from '../../infrastructure/database.js';

const tokenFor = async (role: 'USER' | 'ADMIN') => {
  const email = `update.${role.toLowerCase()}.${randomUUID()}@example.com`;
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

const createEvent = () =>
  prisma.event.create({
    data: {
      eventCode: `UPDATE-${randomUUID()}`.toUpperCase(),
      name: 'Original Event',
      venue: 'Original Hall',
      category: 'Conference',
      startsAt: new Date(Date.now() + 86_400_000),
      ticketPrice: '50.00',
      seatsAvailable: 20,
    },
  });

describe('PUT /api/events/:id', () => {
  it('forbids updates by regular users', async () => {
    const event = await createEvent();
    const token = await tokenFor('USER');

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('ADMIN_REQUIRED');
  });

  it('updates event details without changing available inventory', async () => {
    const event = await createEvent();
    const token = await tokenFor('ADMIN');
    const input = {
      eventCode: `  revised-${randomUUID()}  `,
      name: 'Revised Event',
      venue: 'New Hall',
      category: 'Technology',
      startsAt: new Date(Date.now() + 172_800_000).toISOString(),
      ticketPrice: '75.50',
      seatsAvailable: 999,
    };

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send(input);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      eventCode: input.eventCode.trim().toUpperCase(),
      name: 'Revised Event',
      ticketPrice: '75.50',
      seatsAvailable: 20,
    });
  });

  it('rejects changing an event to an existing canonical code', async () => {
    const event = await createEvent();
    const existing = await createEvent();
    const token = await tokenFor('ADMIN');

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        eventCode: ` ${existing.eventCode.toLowerCase()} `,
        name: 'Conflicting Event',
        venue: 'Hall',
        category: 'Conference',
        startsAt: new Date(Date.now() + 172_800_000).toISOString(),
        ticketPrice: '20.00',
      });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_CODE_ALREADY_EXISTS');
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ eventCode: event.eventCode });
  });

  it('returns not found when updating an unknown event', async () => {
    const token = await tokenFor('ADMIN');
    const response = await request(app)
      .put(`/api/events/${randomUUID()}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        eventCode: `UNKNOWN-${randomUUID()}`,
        name: 'Unknown Event',
        venue: 'Hall',
        category: 'Conference',
        startsAt: new Date(Date.now() + 86_400_000).toISOString(),
        ticketPrice: '20.00',
      });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
  });
});
