import { useEffect, useState } from 'react';
import AuthPage from './components/AuthPage.jsx';
import Dashboard from './components/Dashboard.jsx';
import { api, getToken, setToken, clearToken } from './api';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  // If a token exists from a previous visit, restore the session.
  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  function handleAuth({ token, user }) {
    setToken(token);
    setUser(user);
  }

  function handleLogout() {
    clearToken();
    setUser(null);
  }

  if (loading) return <div className="center-screen">Loading...</div>;
  return user ? <Dashboard user={user} onLogout={handleLogout} /> : <AuthPage onAuth={handleAuth} />;
}
