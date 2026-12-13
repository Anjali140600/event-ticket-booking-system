import { useState } from 'react';

import { AuthScreen } from './features/auth/AuthScreen.js';
import { EventDashboard } from './features/events/EventDashboard.js';

const tokenKey = 'evently.token';

export const App = () => {
  const [token, setToken] = useState(() => sessionStorage.getItem(tokenKey));

  const handleAuthenticated = (nextToken: string) => {
    sessionStorage.setItem(tokenKey, nextToken);
    setToken(nextToken);
  };

  if (token) {
    return <EventDashboard token={token} />;
  }

  return <AuthScreen onAuthenticated={handleAuthenticated} />;
};
