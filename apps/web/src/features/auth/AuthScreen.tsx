import { useState, type FormEvent } from 'react';

interface AuthScreenProps {
  onAuthenticated: (token: string) => void;
}

export const AuthScreen = ({ onAuthenticated }: AuthScreenProps) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(undefined);
    setIsSubmitting(true);
    const form = new FormData(event.currentTarget);

    try {
      const credentials = {
        email: form.get('email'),
        password: form.get('password'),
      };

      if (mode === 'register') {
        const registrationResponse = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credentials),
        });
        const registrationBody = await registrationResponse.json();
        if (!registrationResponse.ok) {
          setError(registrationBody.error?.message ?? 'Unable to create your account.');
          return;
        }
      }

      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.error?.message ?? 'Unable to log in.');
        return;
      }
      onAuthenticated(body.token);
    } catch {
      setError('Unable to reach the server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
  <main className="grid min-h-screen bg-slate-950 lg:grid-cols-2">
    <section className="hidden flex-col justify-between bg-gradient-to-br from-indigo-700 via-violet-700 to-fuchsia-700 p-12 text-white lg:flex">
      <div className="text-xl font-bold tracking-tight">Evently</div>
      <div className="max-w-lg">
        <p className="mb-5 text-sm font-semibold uppercase tracking-[0.3em] text-indigo-100">
          Find your next experience
        </p>
        <h2 className="text-5xl font-black leading-tight">
          Great events deserve an effortless booking experience.
        </h2>
        <p className="mt-6 text-lg leading-8 text-indigo-100">
          Explore upcoming concerts, conferences, sports, and theatre—all in one place.
        </p>
      </div>
      <p className="text-sm text-indigo-100">Secure booking. Clear availability. No surprises.</p>
    </section>

    <section className="flex items-center justify-center bg-slate-50 px-5 py-12 sm:px-10">
      <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl shadow-slate-900/10 sm:p-10">
        <div className="mb-8 lg:hidden">
          <span className="text-xl font-black text-indigo-700">Evently</span>
        </div>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">
          Member access
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950">
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h1>
        <p className="mt-2 text-slate-600">
          {mode === 'login'
            ? 'Log in to discover events and manage your bookings.'
            : 'Register as a customer to start booking events.'}
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="email">
              Email
            </label>
            <input
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700" htmlFor="password">
              Password
            </label>
            <input
              className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              id="password"
              name="password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
          </div>
          {error ? (
            <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
              {error}
            </p>
          ) : null}
          <button
            className="w-full rounded-xl bg-indigo-600 px-4 py-3 font-bold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? mode === 'login'
                ? 'Logging in…'
                : 'Creating account…'
              : mode === 'login'
                ? 'Log in'
                : 'Create account'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-600">
          <span>{mode === 'login' ? 'New to Evently?' : 'Already have an account?'}</span>
          <button
            className="font-bold text-indigo-700 hover:text-indigo-900"
            type="button"
            onClick={() => {
              setError(undefined);
              setMode(mode === 'login' ? 'register' : 'login');
            }}
          >
            {mode === 'login' ? 'Create account' : 'Log in'}
          </button>
        </div>
      </div>
    </section>
  </main>
  );
};
