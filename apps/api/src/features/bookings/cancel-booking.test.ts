import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../../app.js';
import { prisma } from '../../infrastructure/database.js';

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
});
