import express from 'express';

import { errorHandler } from './errors/error-handler.js';
import { requireAuth } from './features/auth/auth.middleware.js';
import { authRouter } from './features/auth/auth.routes.js';
import { bookingsRouter } from './features/bookings/bookings.routes.js';
import { eventsRouter } from './features/events/events.routes.js';

export const app = express();

app.use(express.json());

app.get('/api/health', (_request, response) => {
  response.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/events', requireAuth, eventsRouter);
app.use('/api/bookings', requireAuth, bookingsRouter);

app.use(errorHandler);
