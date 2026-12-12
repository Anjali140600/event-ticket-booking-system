import { Router } from 'express';
import { z } from 'zod';

import { prisma } from '../../infrastructure/database.js';
import { requireAdmin } from '../auth/auth.middleware.js';
import { bookEvent } from '../bookings/book-event.js';

const priceSchema = z
  .union([z.string(), z.number()])
  .transform(String)
  .pipe(z.string().regex(/^\d+(?:\.\d{1,2})?$/));

const createEventSchema = z.object({
  eventCode: z.string().trim().min(1).toUpperCase(),
  name: z.string().trim().min(1),
  venue: z.string().trim().min(1),
  category: z.string().trim().min(1),
  startsAt: z.coerce.date().refine((date) => date.getTime() > Date.now()),
  ticketPrice: priceSchema,
  seatsAvailable: z.number().int().nonnegative(),
});

export const eventsRouter = Router();

eventsRouter.post('/', requireAdmin, async (request, response) => {
  const input = createEventSchema.parse(request.body);
  const event = await prisma.event.create({ data: input });

  response.status(201).json({
    ...event,
    ticketPrice: event.ticketPrice.toFixed(2),
  });
});

eventsRouter.get('/', async (_request, response) => {
  const events = await prisma.event.findMany({
    where: { startsAt: { gt: new Date() } },
    orderBy: { startsAt: 'asc' },
  });

  response.status(200).json({
    events: events.map((event) => ({
      ...event,
      ticketPrice: event.ticketPrice.toFixed(2),
    })),
  });
});

eventsRouter.post('/:id/book', bookEvent);
