import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { app } from '../../app.js';
import { prisma } from '../../infrastructure/database.js';

const loginAsUser = async () => {
  const email = `events.${randomUUID()}@example.com`;
  const password = 'correct-horse-battery-staple';
  await request(app).post('/api/auth/register').send({ email, password });
  const login = await request(app)
    .post('/api/auth/login')
    .send({ email, password });
  return login.body.token as string;
};

describe('GET /api/events', () => {
  it('rejects requests without a bearer token', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: {
        code: 'AUTHENTICATION_REQUIRED',
        message: 'A valid bearer token is required.',
      },
    });
  });

  it('rejects a signed token without required identity claims', async () => {
    const token = jwt.sign({}, process.env.JWT_SECRET as string, {
      expiresIn: 3600,
    });

    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('AUTHENTICATION_REQUIRED');
  });

  it('lists upcoming events soonest first and includes sold-out events', async () => {
    const token = await loginAsUser();
    const suffix = randomUUID();
    const now = Date.now();
    const createdEvents = await Promise.all([
      prisma.event.create({
        data: {
          eventCode: `LATER-${suffix}`,
          name: 'Later concert',
          venue: 'Grand Hall',
          category: 'Concert',
          startsAt: new Date(now + 7_200_000),
          ticketPrice: '50.00',
          seatsAvailable: 25,
        },
      }),
      prisma.event.create({
        data: {
          eventCode: `SOON-${suffix}`,
          name: 'Soon sold-out talk',
          venue: 'Tech Hub',
          category: 'Conference',
          startsAt: new Date(now + 3_600_000),
          ticketPrice: '20.00',
          seatsAvailable: 0,
        },
      }),
      prisma.event.create({
        data: {
          eventCode: `PAST-${suffix}`,
          name: 'Past event',
          venue: 'Old Hall',
          category: 'Theatre',
          startsAt: new Date(now - 3_600_000),
          ticketPrice: '10.00',
          seatsAvailable: 10,
        },
      }),
    ]);

    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    const relevantEvents = response.body.events.filter((event: { id: string }) =>
      createdEvents.some((created) => created.id === event.id),
    );
    expect(relevantEvents.map((event: { name: string }) => event.name)).toEqual([
      'Soon sold-out talk',
      'Later concert',
    ]);
    expect(relevantEvents[0]).toMatchObject({
      seatsAvailable: 0,
      ticketPrice: '20.00',
    });
  });
});
