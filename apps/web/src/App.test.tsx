import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { App } from './App.js';

describe('App authentication', () => {
  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it('shows the login form when there is no active session', () => {
    sessionStorage.clear();

    render(<App />);

    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    expect(screen.getByLabelText('Email')).toBeVisible();
    expect(screen.getByLabelText('Password')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Create account' })).toBeVisible();
  });

  it('stores a successful login session and opens the event dashboard', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: 'signed-token', tokenType: 'Bearer', expiresIn: 3600 }),
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);

    await user.type(screen.getByLabelText('Email'), 'anjali@example.com');
    await user.type(screen.getByLabelText('Password'), 'secure-password');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeVisible();
    expect(sessionStorage.getItem('evently.token')).toBe('signed-token');
    expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'anjali@example.com',
        password: 'secure-password',
      }),
    });
  });

  it('registers a regular account and starts its session', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'user-1', email: 'new@example.com', role: 'USER' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ token: 'new-user-token', tokenType: 'Bearer', expiresIn: 3600 }),
      });
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeVisible();
    await user.type(screen.getByLabelText('Email'), 'new@example.com');
    await user.type(screen.getByLabelText('Password'), 'secure-password');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeVisible();
    expect(sessionStorage.getItem('evently.token')).toBe('new-user-token');
    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'new@example.com', password: 'secure-password' }),
    });
  });

  it('shows administrator navigation only for an administrator token', async () => {
    const payload = btoa(JSON.stringify({ sub: 'admin-1', role: 'ADMIN' }));
    sessionStorage.setItem('evently.token', `header.${payload}.signature`);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ events: [] }) }),
    );

    render(<App />);

    expect(await screen.findByRole('button', { name: 'Admin' })).toBeVisible();
  });

  it('clears the session when the user logs out', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem('evently.token', 'active-token');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ events: [] }) }),
    );
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Log out' }));

    expect(sessionStorage.getItem('evently.token')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  });
});
