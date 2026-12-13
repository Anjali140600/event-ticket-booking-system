import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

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

afterEach(() => {
  vi.useRealTimers();
});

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

  it.each([0, -1, 1.5])('rejects an invalid ticket count of %s without changing seats', async (tickets) => {
    const { token } = await loginAsUser();
    const event = await prisma.event.create({
      data: {
        eventCode: `INVALID-${randomUUID()}`.toUpperCase(),
        name: 'Quantity Event',
        venue: 'Hall',
        category: 'Conference',
        startsAt: new Date(Date.now() + 86_400_000),
        ticketPrice: '10.00',
        seatsAvailable: 5,
      },
    });

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets });

    expect(response.status).toBe(400);
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 5 });
  });

  it('rejects insufficient capacity without creating a booking', async () => {
    const { token } = await loginAsUser();
    const event = await prisma.event.create({
      data: {
        eventCode: `SOLD-${randomUUID()}`.toUpperCase(),
        name: 'Sold Out Event',
        venue: 'Hall',
        category: 'Concert',
        startsAt: new Date(Date.now() + 86_400_000),
        ticketPrice: '10.00',
        seatsAvailable: 1,
      },
    });

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('BOOKING_UNAVAILABLE');
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 1 });
    await expect(
      prisma.booking.count({ where: { eventId: event.id } }),
    ).resolves.toBe(0);
  });

  it('rejects booking an event that has already started', async () => {
    const { token } = await loginAsUser();
    const event = await prisma.event.create({
      data: {
        eventCode: `PAST-BOOK-${randomUUID()}`.toUpperCase(),
        name: 'Started Event',
        venue: 'Hall',
        category: 'Theatre',
        startsAt: new Date(Date.now() - 1000),
        ticketPrice: '10.00',
        seatsAvailable: 5,
      },
    });

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(409);
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 5 });
  });

  it('rejects booking exactly at the event start instant', async () => {
    const startsAt = new Date('2035-06-10T09:00:00.000Z');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(startsAt);
    const { token } = await loginAsUser();
    const event = await prisma.event.create({
      data: {
        eventCode: `BOUNDARY-BOOK-${randomUUID()}`.toUpperCase(),
        name: 'Boundary Event',
        venue: 'Hall',
        category: 'Conference',
        startsAt,
        ticketPrice: '10.00',
        seatsAvailable: 5,
      },
    });

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(409);
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 5 });
  });
});
