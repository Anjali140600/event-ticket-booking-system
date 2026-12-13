import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../../app.js';
import { prisma } from '../../infrastructure/database.js';

const adminToken = async () => {
  const email = `delete.admin.${randomUUID()}@example.com`;
  const password = 'correct-horse-battery-staple';
  await request(app).post('/api/auth/register').send({ email, password });
  await prisma.user.update({ where: { email }, data: { role: 'ADMIN' } });
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email, password });
  return login.body.token as string;
};

const createEvent = () =>
  prisma.event.create({
    data: {
      eventCode: `DELETE-${randomUUID()}`.toUpperCase(),
      name: 'Deletable Event',
      venue: 'Hall',
      category: 'Conference',
      startsAt: new Date(Date.now() + 86_400_000),
      ticketPrice: '20.00',
      seatsAvailable: 10,
    },
  });

describe('DELETE /api/events/:id', () => {
  it('deletes an event with no booking history', async () => {
    const token = await adminToken();
    const event = await createEvent();

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(204);
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.toBeNull();
  });

  it('rejects deletion when any booking history exists', async () => {
    const token = await adminToken();
    const event = await createEvent();
    const user = await prisma.user.create({
      data: {
        email: `history.${randomUUID()}@example.com`,
        passwordHash: 'not-used',
      },
    });
    await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 1,
        totalPrice: '20.00',
        status: 'CANCELLED',
      },
    });

    const response = await request(app)
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    await expect(
      prisma.event.findUnique({ where: { id: event.id } }),
    ).resolves.not.toBeNull();
  });

  it('returns not found when deleting an unknown event', async () => {
    const token = await adminToken();
    const response = await request(app)
      .delete(`/api/events/${randomUUID()}`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('rejects a malformed event identifier', async () => {
    const token = await adminToken();
    const response = await request(app)
      .delete('/api/events/not-a-uuid')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
