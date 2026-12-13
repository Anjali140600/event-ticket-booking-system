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
        {events.map((event) => (
          <article className="rounded-2xl border border-slate-200 bg-white p-5" key={event.id}>
            <h2 className="text-xl font-black text-slate-950">{event.name}</h2>
            <p className="mt-1 text-sm font-medium text-slate-600">{event.eventCode} · {event.venue}</p>
            <p className="mt-3 text-sm font-semibold text-slate-700">{event.seatsAvailable} seats available</p>
          </article>
        ))}
      </div>
    </>
  );
};
