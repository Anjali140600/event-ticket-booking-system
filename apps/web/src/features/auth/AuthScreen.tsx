export const AuthScreen = () => (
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
        <h1 className="mt-3 text-3xl font-black tracking-tight text-slate-950">Welcome back</h1>
        <p className="mt-2 text-slate-600">Log in to discover events and manage your bookings.</p>

        <form className="mt-8 space-y-5">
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
              autoComplete="current-password"
              required
            />
          </div>
          <button
            className="w-full rounded-xl bg-indigo-600 px-4 py-3 font-bold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200"
            type="submit"
          >
            Log in
          </button>
        </form>

        <div className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-600">
          <span>New to Evently?</span>
          <button className="font-bold text-indigo-700 hover:text-indigo-900" type="button">
            Create account
          </button>
        </div>
      </div>
    </section>
  </main>
);
