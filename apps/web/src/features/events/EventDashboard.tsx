import { useEffect, useState, type FormEvent } from 'react';

interface EventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: string;
  seatsAvailable: number;
}

interface EventDashboardProps {
  token: string;
}

const authorizationHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
});

export const EventDashboard = ({ token }: EventDashboardProps) => {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [bookingEventId, setBookingEventId] = useState<string>();

  useEffect(() => {
    const loadEvents = async () => {
      try {
        const response = await fetch('/api/events', {
          headers: authorizationHeaders(token),
        });
        const body = await response.json();
        if (!response.ok) {
          setError(body.error?.message ?? 'Unable to load events.');
          return;
        }
        setEvents(Array.isArray(body.events) ? body.events : []);
      } catch {
        setError('Unable to reach the server. Please try again.');
      }
    };

    void loadEvents();
  }, [token]);

  const bookTickets = async (event: EventSummary) => {
    const tickets = quantities[event.id] ?? 1;
    setError(undefined);
    setNotice(undefined);
    setBookingEventId(event.id);

    try {
      const response = await fetch(`/api/events/${event.id}/book`, {
        method: 'POST',
        headers: {
          ...authorizationHeaders(token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tickets }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error?.message ?? 'Unable to complete this booking.');
        return;
      }
      setEvents((current) =>
        current.map((item) =>
          item.id === event.id
            ? { ...item, seatsAvailable: item.seatsAvailable - tickets }
            : item,
        ),
      );
      setNotice(`${tickets} tickets booked for ${event.name}.`);
    } catch {
      setError('Unable to reach the server. Please try again.');
    } finally {
      setBookingEventId(undefined);
    }
  };

  const searchEvents = async (submitEvent: FormEvent<HTMLFormElement>) => {
    submitEvent.preventDefault();
    setError(undefined);
    setNotice(undefined);
    const form = new FormData(submitEvent.currentTarget);
    const parameters = new URLSearchParams();
    for (const name of ['name', 'venue', 'category', 'dateFrom', 'dateTo', 'minPrice', 'maxPrice']) {
      const value = form.get(name)?.toString().trim();
      if (value) {
        parameters.set(name, value);
      }
    }

    try {
      const response = await fetch(`/api/events/search?${parameters.toString()}`, {
        headers: authorizationHeaders(token),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error?.message ?? 'Unable to search events.');
        return;
      }
      setEvents(Array.isArray(body.events) ? body.events : []);
    } catch {
      setError('Unable to reach the server. Please try again.');
    }
  };

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-5 py-5 sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <span className="text-xl font-black text-indigo-700">Evently</span>
          <span className="text-sm font-medium text-slate-500">Your next experience starts here</span>
        </div>
      </header>
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-indigo-600">Discover</p>
        <h1 className="mt-2 text-4xl font-black tracking-tight text-slate-950">Upcoming events</h1>

        <form className="mt-8 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-2 xl:grid-cols-4" onSubmit={searchEvents}>
          <label className="text-sm font-semibold text-slate-700">
            Search by name
            <input className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" name="name" />
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Venue
            <input className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" name="venue" />
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Category
            <input className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" name="category" />
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Date from
            <input className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" name="dateFrom" type="date" />
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Date to
            <input className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" name="dateTo" type="date" />
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Minimum price
            <input className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" min="0" name="minPrice" step="0.01" type="number" />
          </label>
          <label className="text-sm font-semibold text-slate-700">
            Maximum price
            <input className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2" min="0" name="maxPrice" step="0.01" type="number" />
          </label>
          <button className="self-end rounded-xl bg-slate-950 px-4 py-2.5 font-bold text-white" type="submit">
            Search events
          </button>
        </form>

        {notice ? (
          <p className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 font-medium text-emerald-800" role="status">
            {notice}
          </p>
        ) : null}
        {error ? (
          <p className="mt-6 rounded-xl bg-rose-50 px-4 py-3 font-medium text-rose-700" role="alert">
            {error}
          </p>
        ) : null}

        <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => {
            const soldOut = event.seatsAvailable === 0;
            return (
              <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm" key={event.id}>
                <div className="flex items-center justify-between gap-4">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-indigo-700">
                    {event.category}
                  </span>
                  <span className="text-sm font-semibold text-slate-500">{event.eventCode}</span>
                </div>
                <h2 className="mt-5 text-2xl font-black text-slate-950">{event.name}</h2>
                <p className="mt-2 font-medium text-slate-600">{event.venue}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {new Intl.DateTimeFormat(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(event.startsAt))}
                </p>
                <div className="mt-6 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-2xl font-black text-slate-950">₹{event.ticketPrice}</p>
                    <p className={`text-sm font-semibold ${soldOut ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {soldOut ? 'No seats available' : `${event.seatsAvailable} seats available`}
                    </p>
                  </div>
                  {!soldOut ? (
                    <label className="text-sm font-semibold text-slate-700">
                      Tickets for {event.name}
                      <input
                        className="mt-1 block w-20 rounded-lg border border-slate-300 px-3 py-2"
                        type="number"
                        min="1"
                        max={event.seatsAvailable}
                        value={quantities[event.id] ?? 1}
                        onChange={(changeEvent) =>
                          setQuantities((current) => ({
                            ...current,
                            [event.id]: Number(changeEvent.target.value),
                          }))
                        }
                      />
                    </label>
                  ) : null}
                </div>
                <button
                  className="mt-6 w-full rounded-xl bg-indigo-600 px-4 py-3 font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
                  type="button"
                  disabled={soldOut || bookingEventId === event.id}
                  onClick={() => void bookTickets(event)}
                >
                  {soldOut
                    ? 'Sold out'
                    : bookingEventId === event.id
                      ? 'Booking…'
                      : `Book ${event.name}`}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
};
