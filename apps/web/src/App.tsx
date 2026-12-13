import { useState } from 'react';

import { AuthScreen } from './features/auth/AuthScreen.js';
import { EventDashboard } from './features/events/EventDashboard.js';

const tokenKey = 'evently.token';

const hasAdminRole = (token: string) => {
  try {
    const payload = token.split('.')[1];
    if (!payload) return false;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(payload.length / 4) * 4, '=');
    return JSON.parse(atob(base64)).role === 'ADMIN';
  } catch {
    return false;
  }
};

export const App = () => {
  const [token, setToken] = useState(() => sessionStorage.getItem(tokenKey));

  const handleAuthenticated = (nextToken: string) => {
    sessionStorage.setItem(tokenKey, nextToken);
    setToken(nextToken);
  };

  const handleLogout = () => {
    sessionStorage.removeItem(tokenKey);
    setToken(null);
  };

  if (token) {
    return <EventDashboard token={token} isAdmin={hasAdminRole(token)} onLogout={handleLogout} />;
  }

  return <AuthScreen onAuthenticated={handleAuthenticated} />;
};
