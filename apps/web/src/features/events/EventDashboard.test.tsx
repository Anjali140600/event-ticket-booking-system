import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { EventDashboard } from './EventDashboard.js';

describe('EventDashboard', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('lists upcoming availability and books the selected ticket quantity', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          events: [
            {
              id: 'event-1',
              eventCode: 'CONF-2035',
              name: 'TypeScript Summit',
              venue: 'City Hall',
              category: 'Conference',
              startsAt: '2035-06-10T09:00:00.000Z',
              ticketPrice: '25.00',
              seatsAvailable: 4,
            },
            {
              id: 'event-2',
              eventCode: 'SHOW-2035',
              name: 'Evening Show',
              venue: 'Grand Theatre',
              category: 'Theatre',
              startsAt: '2035-06-11T18:00:00.000Z',
              ticketPrice: '40.00',
              seatsAvailable: 0,
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'booking-1', status: 'CONFIRMED', tickets: 2 }),
      });
    vi.stubGlobal('fetch', fetchMock);

    render(<EventDashboard token="customer-token" />);

    expect(await screen.findByRole('heading', { name: 'TypeScript Summit' })).toBeVisible();
    expect(screen.getByText('4 seats available')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();

    await user.clear(screen.getByLabelText('Tickets for TypeScript Summit'));
    await user.type(screen.getByLabelText('Tickets for TypeScript Summit'), '2');
    await user.click(screen.getByRole('button', { name: 'Book TypeScript Summit' }));

    expect(await screen.findByRole('status')).toHaveTextContent('2 tickets booked');
    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/events', {
      headers: { Authorization: 'Bearer customer-token' },
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/events/event-1/book', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer customer-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ tickets: 2 }),
    });
  });

  it('searches events using the populated filters', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ events: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          events: [
            {
              id: 'event-3',
              eventCode: 'MUSIC-35',
              name: 'Summer Music Night',
              venue: 'Open Arena',
              category: 'Concert',
              startsAt: '2035-07-20T18:00:00.000Z',
              ticketPrice: '30.00',
              seatsAvailable: 12,
            },
          ],
        }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<EventDashboard token="customer-token" />);

    await screen.findByRole('heading', { name: 'Upcoming events' });
    await user.type(screen.getByLabelText('Search by name'), 'Summer Music');
    await user.type(screen.getByLabelText('Category'), 'Concert');
    fireEvent.change(screen.getByLabelText('Date to'), {
      target: { value: '2035-07-20' },
    });
    await user.click(screen.getByRole('button', { name: 'Search events' }));

    expect(await screen.findByRole('heading', { name: 'Summer Music Night' })).toBeVisible();
    const inclusiveDateTo = new Date(2035, 6, 20, 23, 59, 59, 999).toISOString();
    const expectedQuery = new URLSearchParams({
      name: 'Summer Music',
      category: 'Concert',
      dateTo: inclusiveDateTo,
    }).toString();
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `/api/events/search?${expectedQuery}`,
      { headers: { Authorization: 'Bearer customer-token' } },
    );
  });

  it('shows the current users bookings and cancels an eligible booking', async () => {
    const user = userEvent.setup();
    const booking = {
      id: 'booking-7',
      eventId: 'event-7',
      tickets: 2,
      totalPrice: '50.00',
      status: 'CONFIRMED',
      bookedAt: '2034-12-01T10:00:00.000Z',
      event: {
        id: 'event-7',
        eventCode: 'CONF-2035',
        name: 'TypeScript Summit',
        venue: 'City Hall',
        category: 'Conference',
        startsAt: '2035-06-10T09:00:00.000Z',
        ticketPrice: '25.00',
        seatsAvailable: 4,
      },
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ events: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ bookings: [booking] }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ...booking, status: 'CANCELLED' }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<EventDashboard token="customer-token" />);

    await user.click(screen.getByRole('button', { name: 'My bookings' }));
    expect(await screen.findByRole('heading', { name: 'Your bookings' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'TypeScript Summit' })).toBeVisible();
    expect(screen.getByText('2 tickets')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Cancel TypeScript Summit booking' }));

    expect(await screen.findByText('Cancelled')).toBeVisible();
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/bookings/me', {
      headers: { Authorization: 'Bearer customer-token' },
    });
    expect(fetchMock).toHaveBeenNthCalledWith(3, '/api/bookings/booking-7/cancel', {
      method: 'POST',
      headers: { Authorization: 'Bearer customer-token' },
    });
  });

  it('allows an administrator to create an event', async () => {
    const user = userEvent.setup();
    const createdEvent = {
      id: 'event-admin-1',
      eventCode: 'ADMIN-2035',
      name: 'Architecture Forum',
      venue: 'Innovation Hall',
      category: 'Conference',
      startsAt: '2035-08-15T09:00:00.000Z',
      ticketPrice: '45.00',
      seatsAvailable: 100,
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ events: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => createdEvent });
    vi.stubGlobal('fetch', fetchMock);
    render(<EventDashboard token="admin-token" isAdmin />);

    await user.click(screen.getByRole('button', { name: 'Admin' }));
    expect(screen.getByRole('heading', { name: 'Event administration' })).toBeVisible();
    await user.type(screen.getByLabelText('Event code'), 'ADMIN-2035');
    await user.type(screen.getByLabelText('Event name'), 'Architecture Forum');
    await user.type(screen.getByLabelText('Event venue'), 'Innovation Hall');
    await user.type(screen.getByLabelText('Event category'), 'Conference');
    fireEvent.change(screen.getByLabelText('Event start'), {
      target: { value: '2035-08-15T09:00' },
    });
    await user.type(screen.getByLabelText('Ticket price'), '45');
    await user.type(screen.getByLabelText('Initial seats'), '100');
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByRole('heading', { name: 'Architecture Forum' })).toBeVisible();
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/events', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer admin-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        eventCode: 'ADMIN-2035',
        name: 'Architecture Forum',
        venue: 'Innovation Hall',
        category: 'Conference',
        startsAt: new Date('2035-08-15T09:00').toISOString(),
        ticketPrice: '45',
        seatsAvailable: 100,
      }),
    });
  });
});
