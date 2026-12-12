import { Router } from 'express';
import type { JwtPayload } from 'jsonwebtoken';

import { AppError } from '../../errors/app-error.js';
import { prisma } from '../../infrastructure/database.js';

export const bookingsRouter = Router();

bookingsRouter.get('/me', async (_request, response) => {
  const auth = response.locals.auth as JwtPayload;
  const bookings = await prisma.booking.findMany({
    where: { userId: auth.sub },
    include: { event: true },
    orderBy: { bookedAt: 'desc' },
  });

  response.status(200).json({
    bookings: bookings.map(({ event, ...booking }) => ({
      ...booking,
      totalPrice: booking.totalPrice.toFixed(2),
      event: {
        ...event,
        ticketPrice: event.ticketPrice.toFixed(2),
      },
    })),
  });
});

bookingsRouter.post('/:id/cancel', async (request, response) => {
  const auth = response.locals.auth as JwtPayload;
  const userId = auth.sub as string;
  const bookingId = request.params.id as string;

  const booking = await prisma.$transaction(async (transaction) => {
    const existing = await transaction.booking.findUnique({
      where: { id: bookingId },
    });
    if (!existing) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }
    if (existing.userId !== userId) {
      throw new AppError(
        403,
        'BOOKING_FORBIDDEN',
        'Only the booking owner can cancel this booking.',
      );
    }

    const cancellation = await transaction.booking.updateMany({
      where: {
        id: bookingId,
        userId,
        status: 'CONFIRMED',
        event: { startsAt: { gt: new Date() } },
      },
      data: { status: 'CANCELLED' },
    });
    if (cancellation.count !== 1) {
      throw new AppError(
        409,
        'CANCELLATION_NOT_ALLOWED',
        'This booking cannot be cancelled.',
      );
    }

    await transaction.event.update({
      where: { id: existing.eventId },
      data: { seatsAvailable: { increment: existing.tickets } },
    });

    return transaction.booking.findUniqueOrThrow({ where: { id: bookingId } });
  });

  response.status(200).json({
    ...booking,
    totalPrice: booking.totalPrice.toFixed(2),
  });
});
