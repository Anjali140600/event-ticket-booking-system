import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../../app.js';
import { prisma } from '../../infrastructure/database.js';

const loginAsUser = async () => {
  const email = `search.${randomUUID()}@example.com`;
  const password = 'correct-horse-battery-staple';
  await request(app).post('/api/auth/register').send({ email, password });
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email, password });
  return login.body.token as string;
};

describe('GET /api/events/search', () => {
  it('combines text, date, and price filters with AND semantics', async () => {
    const token = await loginAsUser();
    const suffix = randomUUID();
    const targetStart = new Date(Date.now() + 3 * 86_400_000);
    const common = {
      venue: 'Central Arena',
      category: 'Live Music',
      startsAt: targetStart,
      seatsAvailable: 20,
    };
    const [target] = await Promise.all([
      prisma.event.create({
        data: {
          ...common,
          eventCode: `SEARCH-A-${suffix}`,
          name: 'Midnight Jazz Festival',
          ticketPrice: '75.00',
        },
      }),
      prisma.event.create({
        data: {
          ...common,
          eventCode: `SEARCH-B-${suffix}`,
          name: 'Midnight Jazz Premium',
          ticketPrice: '175.00',
        },
      }),
      prisma.event.create({
        data: {
          ...common,
          eventCode: `SEARCH-C-${suffix}`,
          name: 'Classical Evening',
          ticketPrice: '75.00',
        },
      }),
    ]);

    const response = await request(app)
      .get('/api/events/search')
      .query({
        name: 'jAzZ',
        venue: 'central',
        category: 'music',
        dateFrom: new Date(targetStart.getTime() - 1000).toISOString(),
        dateTo: new Date(targetStart.getTime() + 1000).toISOString(),
        minPrice: '70.00',
        maxPrice: '80.00',
      })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { id: string }) => event.id)).toEqual([
      target.id,
    ]);
  });

  it('rejects reversed date and price ranges', async () => {
    const token = await loginAsUser();
    const response = await request(app)
      .get('/api/events/search')
      .query({
        dateFrom: '2030-02-01T00:00:00.000Z',
        dateTo: '2030-01-01T00:00:00.000Z',
        minPrice: '100.00',
        maxPrice: '50.00',
      })
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
