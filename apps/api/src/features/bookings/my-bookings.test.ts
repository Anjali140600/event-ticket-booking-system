import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../../app.js';
import { prisma } from '../../infrastructure/database.js';

describe('GET /api/bookings/me', () => {
  it('returns only the current users bookings newest first', async () => {
    const email = `mine.${randomUUID()}@example.com`;
    const password = 'correct-horse-battery-staple';
    const registration = await request(app)
      .post('/api/auth/register')
      .send({ email, password });
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email, password });
    const otherUser = await prisma.user.create({
      data: {
        email: `other.${randomUUID()}@example.com`,
        passwordHash: 'not-used',
      },
    });
    const event = await prisma.event.create({
      data: {
        eventCode: `MINE-${randomUUID()}`,
        name: 'My Event',
        venue: 'Hall',
        category: 'Conference',
        startsAt: new Date(Date.now() + 86_400_000),
        ticketPrice: '40.00',
        seatsAvailable: 10,
      },
    });
    await prisma.booking.createMany({
      data: [
        {
          userId: registration.body.id,
          eventId: event.id,
          tickets: 1,
          totalPrice: '40.00',
          status: 'CONFIRMED',
          bookedAt: new Date('2026-01-01T10:00:00Z'),
        },
        {
          userId: registration.body.id,
          eventId: event.id,
          tickets: 2,
          totalPrice: '80.00',
          status: 'CANCELLED',
          bookedAt: new Date('2026-01-02T10:00:00Z'),
        },
        {
          userId: otherUser.id,
          eventId: event.id,
          tickets: 3,
          totalPrice: '120.00',
        },
      ],
    });

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(2);
    expect(response.body.bookings.map((booking: { status: string }) => booking.status)).toEqual([
      'CANCELLED',
      'CONFIRMED',
    ]);
    expect(response.body.bookings[0]).toMatchObject({
      totalPrice: '80.00',
      event: { name: 'My Event' },
    });
  });
});
