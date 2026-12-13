import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../../app.js';
import { prisma } from '../../infrastructure/database.js';

const adminToken = async () => {
  const email = `seats.admin.${randomUUID()}@example.com`;
  const password = 'correct-horse-battery-staple';
  await request(app).post('/api/auth/register').send({ email, password });
  await prisma.user.update({ where: { email }, data: { role: 'ADMIN' } });
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email, password });
  return login.body.token as string;
};

describe('POST /api/events/:id/add-seats', () => {
  it('atomically adds a positive whole number of seats', async () => {
    const token = await adminToken();
    const event = await prisma.event.create({
      data: {
        eventCode: `SEATS-${randomUUID()}`.toUpperCase(),
        name: 'Expandable Event',
        venue: 'Arena',
        category: 'Sports',
        startsAt: new Date(Date.now() + 86_400_000),
        ticketPrice: '30.00',
        seatsAvailable: 10,
      },
    });

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats: 7 });

    expect(response.status).toBe(200);
    expect(response.body.seatsAvailable).toBe(17);
  });

  it.each([0, -1, 1.5])('rejects an invalid seat increment of %s', async (seats) => {
    const token = await adminToken();
    const event = await prisma.event.create({
      data: {
        eventCode: `BAD-SEATS-${randomUUID()}`.toUpperCase(),
        name: 'Fixed Event',
        venue: 'Arena',
        category: 'Sports',
        startsAt: new Date(Date.now() + 86_400_000),
        ticketPrice: '30.00',
        seatsAvailable: 10,
      },
    });

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats });

    expect(response.status).toBe(400);
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 10 });
  });

  it('returns not found when adding seats to an unknown event', async () => {
    const token = await adminToken();
    const response = await request(app)
      .post(`/api/events/${randomUUID()}/add-seats`)
      .set('Authorization', `Bearer ${token}`)
      .send({ seats: 5 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
  });
});
