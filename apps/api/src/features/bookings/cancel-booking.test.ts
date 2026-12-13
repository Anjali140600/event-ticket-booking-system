import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { app } from '../../app.js';
import { prisma } from '../../infrastructure/database.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels once and restores the booked seats exactly once', async () => {
    const email = `cancel.${randomUUID()}@example.com`;
    const password = 'correct-horse-battery-staple';
    await request(app).post('/api/auth/register').send({ email, password });
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email, password });
    const event = await prisma.event.create({
      data: {
        eventCode: `CANCEL-${randomUUID()}`,
        name: 'Cancellable Event',
        venue: 'City Hall',
        category: 'Theatre',
        startsAt: new Date(Date.now() + 86_400_000),
        ticketPrice: '25.00',
        seatsAvailable: 3,
      },
    });
    const booking = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({ tickets: 2 });

    const cancellation = await request(app)
      .post(`/api/bookings/${booking.body.id}/cancel`)
      .set('Authorization', `Bearer ${login.body.token}`);
    const repeatedCancellation = await request(app)
      .post(`/api/bookings/${booking.body.id}/cancel`)
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(cancellation.status).toBe(200);
    expect(cancellation.body.status).toBe('CANCELLED');
    expect(repeatedCancellation.status).toBe(409);
    expect(repeatedCancellation.body.error.code).toBe('CANCELLATION_NOT_ALLOWED');
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 3 });
  });

  it('forbids another user from cancelling the booking', async () => {
    const ownerEmail = `owner.${randomUUID()}@example.com`;
    const otherEmail = `other.${randomUUID()}@example.com`;
    const password = 'correct-horse-battery-staple';
    const owner = await request(app)
      .post('/api/auth/register')
      .send({ email: ownerEmail, password });
    await request(app)
      .post('/api/auth/register')
      .send({ email: otherEmail, password });
    const otherLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: otherEmail, password });
    const event = await prisma.event.create({
      data: {
        eventCode: `OWNER-${randomUUID()}`.toUpperCase(),
        name: 'Owner Event',
        venue: 'Hall',
        category: 'Conference',
        startsAt: new Date(Date.now() + 86_400_000),
        ticketPrice: '20.00',
        seatsAvailable: 8,
      },
    });
    const booking = await prisma.booking.create({
      data: {
        userId: owner.body.id,
        eventId: event.id,
        tickets: 2,
        totalPrice: '40.00',
      },
    });

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${otherLogin.body.token}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('BOOKING_FORBIDDEN');
    await expect(
      prisma.booking.findUniqueOrThrow({ where: { id: booking.id } }),
    ).resolves.toMatchObject({ status: 'CONFIRMED' });
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 8 });
  });

  it('restores seats only once under concurrent cancellation requests', async () => {
    const email = `race-cancel.${randomUUID()}@example.com`;
    const password = 'correct-horse-battery-staple';
    const owner = await request(app)
      .post('/api/auth/register')
      .send({ email, password });
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email, password });
    const event = await prisma.event.create({
      data: {
        eventCode: `RACE-CANCEL-${randomUUID()}`.toUpperCase(),
        name: 'Cancellation Race',
        venue: 'Arena',
        category: 'Sports',
        startsAt: new Date(Date.now() + 86_400_000),
        ticketPrice: '20.00',
        seatsAvailable: 8,
      },
    });
    const booking = await prisma.booking.create({
      data: {
        userId: owner.body.id,
        eventId: event.id,
        tickets: 2,
        totalPrice: '40.00',
      },
    });

    const responses = await Promise.all([
      request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${login.body.token}`),
      request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${login.body.token}`),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 10 });
    await expect(
      prisma.booking.findUniqueOrThrow({ where: { id: booking.id } }),
    ).resolves.toMatchObject({ status: 'CANCELLED' });
  });

  it('rejects cancellation exactly at the event start instant', async () => {
    const startsAt = new Date('2035-06-10T09:00:00.000Z');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(startsAt);
    const email = `boundary-cancel.${randomUUID()}@example.com`;
    const password = 'correct-horse-battery-staple';
    const owner = await request(app)
      .post('/api/auth/register')
      .send({ email, password });
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email, password });
    const event = await prisma.event.create({
      data: {
        eventCode: `BOUNDARY-CANCEL-${randomUUID()}`.toUpperCase(),
        name: 'Cancellation Boundary',
        venue: 'Hall',
        category: 'Theatre',
        startsAt,
        ticketPrice: '20.00',
        seatsAvailable: 3,
      },
    });
    const booking = await prisma.booking.create({
      data: {
        userId: owner.body.id,
        eventId: event.id,
        tickets: 2,
        totalPrice: '40.00',
      },
    });

    const response = await request(app)
      .post(`/api/bookings/${booking.id}/cancel`)
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CANCELLATION_NOT_ALLOWED');
    await expect(
      prisma.booking.findUniqueOrThrow({ where: { id: booking.id } }),
    ).resolves.toMatchObject({ status: 'CONFIRMED' });
    await expect(
      prisma.event.findUniqueOrThrow({ where: { id: event.id } }),
    ).resolves.toMatchObject({ seatsAvailable: 3 });
  });
});
