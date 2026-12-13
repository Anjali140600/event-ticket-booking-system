import { useState, type FormEvent } from 'react';

import type { EventSummary } from './EventDashboard.js';

interface AdminPanelProps {
  token: string;
  events: EventSummary[];
  onEventsChange: (events: EventSummary[]) => void;
}

const fieldClass = 'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2';

export const AdminPanel = ({ token, events, onEventsChange }: AdminPanelProps) => {
  const [error, setError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string>();
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<string>();

  const createEvent = async (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    setError(undefined);
    setIsSubmitting(true);
    const formElement = submitEvent.currentTarget;
    const form = new FormData(formElement);
    const startsAt = form.get('startsAt')?.toString() ?? '';
    const input = {
      eventCode: form.get('eventCode')?.toString(),
      name: form.get('name')?.toString(),
      venue: form.get('venue')?.toString(),
      category: form.get('category')?.toString(),
      startsAt: new Date(startsAt).toISOString(),
      ticketPrice: form.get('ticketPrice')?.toString(),
      seatsAvailable: Number(form.get('seatsAvailable')),
    };

    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error?.message ?? 'Unable to create this event.');
        return;
      }
      onEventsChange([...events, body]);
      formElement.reset();
    } catch {
      setError('Unable to reach the server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateEvent = async (submitEvent: FormEvent<HTMLFormElement>, event: EventSummary) => {
    submitEvent.preventDefault();
    setError(undefined);
    const form = new FormData(submitEvent.currentTarget);
    const input = {
      eventCode: form.get('eventCode')?.toString(),
      name: form.get('name')?.toString(),
      venue: form.get('venue')?.toString(),
      category: form.get('category')?.toString(),
      startsAt: new Date(form.get('startsAt')?.toString() ?? '').toISOString(),
      ticketPrice: form.get('ticketPrice')?.toString(),
    };
    try {
      const response = await fetch(`/api/events/${event.id}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error?.message ?? 'Unable to update this event.');
        return;
      }
      onEventsChange(events.map((item) => (item.id === event.id ? body : item)));
      setEditingEventId(undefined);
    } catch {
      setError('Unable to reach the server. Please try again.');
    }
  };

  const addSeats = async (submitEvent: FormEvent<HTMLFormElement>, event: EventSummary) => {
    submitEvent.preventDefault();
    setError(undefined);
    const form = new FormData(submitEvent.currentTarget);
    const seats = Number(form.get('seats'));
    try {
      const response = await fetch(`/api/events/${event.id}/add-seats`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ seats }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error?.message ?? 'Unable to add seats.');
        return;
      }
      onEventsChange(events.map((item) => (item.id === event.id ? body : item)));
      submitEvent.currentTarget.reset();
    } catch {
      setError('Unable to reach the server. Please try again.');
    }
  };

  const deleteEvent = async (event: EventSummary) => {
    setError(undefined);
    try {
      const response = await fetch(`/api/events/${event.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const body = await response.json();
        setError(body.error?.message ?? 'Unable to delete this event.');
        return;
      }
      onEventsChange(events.filter((item) => item.id !== event.id));
      setDeleteConfirmationId(undefined);
    } catch {
      setError('Unable to reach the server. Please try again.');
    }
  };

  const toLocalInputValue = (startsAt: string) => {
    const date = new Date(startsAt);
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 16);
  };

  return (
    <>
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-600">Administrator</p>
      <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-950">Event administration</h1>
      <form className="mt-8 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-2 xl:grid-cols-4" onSubmit={createEvent}>
        <label className="text-sm font-semibold text-slate-700">
          Event code
          <input className={fieldClass} name="eventCode" required />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Event name
          <input className={fieldClass} name="name" required />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Event venue
          <input className={fieldClass} name="venue" required />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Event category
          <input className={fieldClass} name="category" required />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Event start
          <input className={fieldClass} name="startsAt" type="datetime-local" required />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Ticket price
          <input className={fieldClass} min="0" name="ticketPrice" step="0.01" type="number" required />
        </label>
        <label className="text-sm font-semibold text-slate-700">
          Initial seats
          <input className={fieldClass} min="0" name="seatsAvailable" type="number" required />
        </label>
        <button className="self-end rounded-xl bg-indigo-600 px-4 py-2.5 font-bold text-white disabled:bg-slate-300" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating…' : 'Create event'}
        </button>
      </form>
      {error ? <p className="mt-5 rounded-xl bg-rose-50 px-4 py-3 font-medium text-rose-700" role="alert">{error}</p> : null}
      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {events.map((event) => {
          const isEditing = editingEventId === event.id;
          return (
            <article className="rounded-2xl border border-slate-200 bg-white p-5" key={event.id}>
              <h2 className="text-xl font-black text-slate-950">{event.name}</h2>
              <p className="mt-1 text-sm font-medium text-slate-600">{event.eventCode} · {event.venue}</p>
              <p className="mt-3 text-sm font-semibold text-slate-700">{event.seatsAvailable} seats available</p>

              {isEditing ? (
                <form className="mt-5 space-y-3 border-t border-slate-200 pt-5" onSubmit={(submitEvent) => void updateEvent(submitEvent, event)}>
                  <label className="block text-sm font-semibold text-slate-700">
                    Edit event code
                    <input className={fieldClass} defaultValue={event.eventCode} name="eventCode" required />
                  </label>
                  <label className="block text-sm font-semibold text-slate-700">
                    Edit event name
                    <input className={fieldClass} defaultValue={event.name} name="name" required />
                  </label>
                  <label className="block text-sm font-semibold text-slate-700">
                    Edit event venue
                    <input className={fieldClass} defaultValue={event.venue} name="venue" required />
                  </label>
                  <label className="block text-sm font-semibold text-slate-700">
                    Edit event category
                    <input className={fieldClass} defaultValue={event.category} name="category" required />
                  </label>
                  <label className="block text-sm font-semibold text-slate-700">
                    Edit event start
                    <input className={fieldClass} defaultValue={toLocalInputValue(event.startsAt)} name="startsAt" type="datetime-local" required />
                  </label>
                  <label className="block text-sm font-semibold text-slate-700">
                    Edit ticket price
                    <input className={fieldClass} defaultValue={event.ticketPrice} min="0" name="ticketPrice" step="0.01" type="number" required />
                  </label>
                  <div className="flex gap-2">
                    <button className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-bold text-white" type="submit">Save changes</button>
                    <button className="rounded-lg px-3 py-2 text-sm font-bold text-slate-600" type="button" onClick={() => setEditingEventId(undefined)}>Cancel edit</button>
                  </div>
                </form>
              ) : (
                <button className="mt-4 rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700" type="button" onClick={() => setEditingEventId(event.id)}>
                  Edit {event.name}
                </button>
              )}

              <form className="mt-4 flex items-end gap-2" onSubmit={(submitEvent) => void addSeats(submitEvent, event)}>
                <label className="flex-1 text-sm font-semibold text-slate-700">
                  Seats to add for {event.name}
                  <input className={fieldClass} min="1" name="seats" type="number" required />
                </label>
                <button className="rounded-lg bg-slate-950 px-3 py-2 text-sm font-bold text-white" type="submit">
                  Add seats to {event.name}
                </button>
              </form>

              {deleteConfirmationId === event.id ? (
                <div className="mt-4 rounded-xl bg-rose-50 p-3">
                  <p className="text-sm font-semibold text-rose-800">Delete this event? Events with bookings will be rejected.</p>
                  <div className="mt-2 flex gap-2">
                    <button className="rounded-lg bg-rose-700 px-3 py-2 text-sm font-bold text-white" type="button" onClick={() => void deleteEvent(event)}>
                      Confirm delete {event.name}
                    </button>
                    <button className="rounded-lg px-3 py-2 text-sm font-bold text-slate-700" type="button" onClick={() => setDeleteConfirmationId(undefined)}>Keep event</button>
                  </div>
                </div>
              ) : (
                <button className="mt-4 rounded-lg px-3 py-2 text-sm font-bold text-rose-700" type="button" onClick={() => setDeleteConfirmationId(event.id)}>
                  Delete {event.name}
                </button>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
};
