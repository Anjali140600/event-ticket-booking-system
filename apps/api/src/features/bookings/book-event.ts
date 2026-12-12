import type { RequestHandler } from 'express';
import type { JwtPayload } from 'jsonwebtoken';
import { z } from 'zod';

import { AppError } from '../../errors/app-error.js';
import { prisma } from '../../infrastructure/database.js';

const bookingSchema = z.object({
  tickets: z.number().int().min(1),
});

export const bookEvent: RequestHandler = async (request, response) => {
  const { tickets } = bookingSchema.parse(request.body);
  const auth = response.locals.auth as JwtPayload;
  const userId = auth.sub as string;
  const eventId = request.params.id as string;

  const booking = await prisma.$transaction(async (transaction) => {
    const event = await transaction.event.findUnique({
      where: { id: eventId },
    });
    if (!event) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found.');
    }
    const inventoryUpdate = await transaction.event.updateMany({
      where: {
        id: eventId,
        startsAt: { gt: new Date() },
        seatsAvailable: { gte: tickets },
      },
      data: { seatsAvailable: { decrement: tickets } },
    });

    if (inventoryUpdate.count !== 1) {
      throw new AppError(
        409,
        'BOOKING_UNAVAILABLE',
        'The event cannot satisfy this booking.',
      );
    }

    return transaction.booking.create({
      data: {
        userId,
        eventId,
        tickets,
        totalPrice: event.ticketPrice.mul(tickets),
      },
    });
  });

  response.status(201).json({
    ...booking,
    totalPrice: booking.totalPrice.toFixed(2),
  });
};
