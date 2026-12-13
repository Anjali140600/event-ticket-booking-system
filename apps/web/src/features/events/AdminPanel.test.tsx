import { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AdminPanel } from './AdminPanel.js';
import type { EventSummary } from './EventDashboard.js';

const event: EventSummary = {
  id: 'event-1',
  eventCode: 'CONF-2035',
  name: 'TypeScript Summit',
  venue: 'City Hall',
  category: 'Conference',
  startsAt: '2035-06-10T09:00:00.000Z',
  ticketPrice: '25.00',
  seatsAvailable: 4,
};

const AdminHarness = () => {
  const [events, setEvents] = useState([event]);
  return <AdminPanel token="admin-token" events={events} onEventsChange={setEvents} />;
};

describe('AdminPanel event lifecycle', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('updates editable event details', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...event, name: 'Advanced TypeScript Summit' }),
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<AdminHarness />);

    await user.click(screen.getByRole('button', { name: 'Edit TypeScript Summit' }));
    await user.clear(screen.getByLabelText('Edit event name'));
    await user.type(screen.getByLabelText('Edit event name'), 'Advanced TypeScript Summit');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('heading', { name: 'Advanced TypeScript Summit' })).toBeVisible();
    expect(fetchMock).toHaveBeenCalledWith('/api/events/event-1', {
      method: 'PUT',
      headers: {
        Authorization: 'Bearer admin-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        eventCode: 'CONF-2035',
        name: 'Advanced TypeScript Summit',
        venue: 'City Hall',
        category: 'Conference',
        startsAt: '2035-06-10T09:00:00.000Z',
        ticketPrice: '25.00',
      }),
    });
  });

  it('adds seats to an event', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ...event, seatsAvailable: 9 }),
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<AdminHarness />);

    await user.type(screen.getByLabelText('Seats to add for TypeScript Summit'), '5');
    await user.click(screen.getByRole('button', { name: 'Add seats to TypeScript Summit' }));

    expect(await screen.findByText('9 seats available')).toBeVisible();
    expect(fetchMock).toHaveBeenCalledWith('/api/events/event-1/add-seats', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer admin-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ seats: 5 }),
    });
  });

  it('requires confirmation before deleting an event', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    render(<AdminHarness />);

    await user.click(screen.getByRole('button', { name: 'Delete TypeScript Summit' }));
    expect(fetchMock).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Confirm delete TypeScript Summit' }));

    expect(screen.queryByRole('heading', { name: 'TypeScript Summit' })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/events/event-1', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer admin-token' },
    });
  });
});
