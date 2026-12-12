import { Router } from 'express';

import { prisma } from '../../infrastructure/database.js';

export const eventsRouter = Router();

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
