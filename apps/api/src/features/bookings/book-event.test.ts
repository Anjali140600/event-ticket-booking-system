import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../../app.js';
import { prisma } from '../../infrastructure/database.js';

const loginAsUser = async () => {
  const email = `booking.${randomUUID()}@example.com`;
  const password = 'correct-horse-battery-staple';
  const registration = await request(app)
    .post('/api/auth/register')
    .send({ email, password });
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email, password });
  return { token: login.body.token as string, userId: registration.body.id as string };
};

describe('POST /api/events/:id/book', () => {
  it('creates a confirmed price snapshot and decrements available seats', async () => {
    const { token, userId } = await loginAsUser();
    const event = await prisma.event.create({
      data: {
        eventCode: `BOOK-${randomUUID()}`,
        name: 'Booking Event',
        venue: 'Main Hall',
        category: 'Concert',
        startsAt: new Date(Date.now() + 86_400_000),
        ticketPrice: '12.50',
        seatsAvailable: 3,
      },
    });

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      userId,
      eventId: event.id,
      tickets: 2,
      totalPrice: '25.00',
      status: 'CONFIRMED',
    });
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 1 });
  });

  it('allows only one concurrent booking to claim the final inventory', async () => {
    const firstUser = await loginAsUser();
    const secondUser = await loginAsUser();
    const event = await prisma.event.create({
      data: {
        eventCode: `RACE-${randomUUID()}`,
        name: 'High Demand Event',
        venue: 'Arena',
        category: 'Sports',
        startsAt: new Date(Date.now() + 86_400_000),
        ticketPrice: '30.00',
        seatsAvailable: 2,
      },
    });

    const responses = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${firstUser.token}`)
        .send({ tickets: 2 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${secondUser.token}`)
        .send({ tickets: 2 }),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    const rejected = responses.find(({ status }) => status === 409)!;
    expect(rejected.body.error.code).toBe('BOOKING_UNAVAILABLE');
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 0 });
    await expect(
      prisma.booking.count({ where: { eventId: event.id } }),
    ).resolves.toBe(1);
  });

  it('returns not found without creating a booking for an unknown event', async () => {
    const { token, userId } = await loginAsUser();
    const unknownEventId = randomUUID();

    const response = await request(app)
      .post(`/api/events/${unknownEventId}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
    await expect(prisma.booking.count({ where: { userId } })).resolves.toBe(0);
  });
});
