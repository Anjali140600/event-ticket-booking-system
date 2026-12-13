import { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';

import { AppError } from '../../errors/app-error.js';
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

const updateEventSchema = createEventSchema.omit({ seatsAvailable: true });
const addSeatsSchema = z.object({ seats: z.number().int().positive() });
const eventIdSchema = z.uuid();

const searchEventsSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional(),
    minPrice: priceSchema.optional(),
    maxPrice: priceSchema.optional(),
  })
  .superRefine((input, context) => {
    if (input.dateFrom && input.dateTo && input.dateFrom > input.dateTo) {
      context.addIssue({
        code: 'custom',
        message: 'dateFrom must not be after dateTo.',
        path: ['dateFrom'],
      });
    }
    if (
      input.minPrice &&
      input.maxPrice &&
      new Prisma.Decimal(input.minPrice).gt(input.maxPrice)
    ) {
      context.addIssue({
        code: 'custom',
        message: 'minPrice must not exceed maxPrice.',
        path: ['minPrice'],
      });
    }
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

eventsRouter.get('/search', async (request, response) => {
  const filters = searchEventsSchema.parse(request.query);
  const where: Prisma.EventWhereInput = {
    startsAt: {
      gt: new Date(),
      gte: filters.dateFrom,
      lte: filters.dateTo,
    },
    ticketPrice:
      filters.minPrice || filters.maxPrice
        ? { gte: filters.minPrice, lte: filters.maxPrice }
        : undefined,
    name: filters.name
      ? { contains: filters.name, mode: 'insensitive' }
      : undefined,
    venue: filters.venue
      ? { contains: filters.venue, mode: 'insensitive' }
      : undefined,
    category: filters.category
      ? { contains: filters.category, mode: 'insensitive' }
      : undefined,
  };
  const events = await prisma.event.findMany({
    where,
    orderBy: { startsAt: 'asc' },
  });

  response.status(200).json({
    events: events.map((event) => ({
      ...event,
      ticketPrice: event.ticketPrice.toFixed(2),
    })),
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

eventsRouter.put('/:id', requireAdmin, async (request, response) => {
  const input = updateEventSchema.parse(request.body);
  const eventId = eventIdSchema.parse(request.params.id);
  const event = await prisma.event.update({
    where: { id: eventId },
    data: input,
  });

  response.status(200).json({
    ...event,
    ticketPrice: event.ticketPrice.toFixed(2),
  });
});

eventsRouter.delete('/:id', requireAdmin, async (request, response) => {
  const eventId = eventIdSchema.parse(request.params.id);
  const bookingCount = await prisma.booking.count({ where: { eventId } });
  if (bookingCount > 0) {
    throw new AppError(
      409,
      'EVENT_HAS_BOOKINGS',
      'An event with booking history cannot be deleted.',
    );
  }

  await prisma.event.delete({ where: { id: eventId } });
  response.status(204).send();
});

eventsRouter.post('/:id/add-seats', requireAdmin, async (request, response) => {
  const { seats } = addSeatsSchema.parse(request.body);
  const eventId = eventIdSchema.parse(request.params.id);
  const event = await prisma.event.update({
    where: { id: eventId },
    data: { seatsAvailable: { increment: seats } },
  });

  response.status(200).json({
    ...event,
    ticketPrice: event.ticketPrice.toFixed(2),
  });
});

eventsRouter.post('/:id/book', bookEvent);
