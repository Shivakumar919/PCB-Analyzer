// ---------------------------------------------------------------------------
// Keeps the logged-in user + token available to every component.
// Usage:  const { user, login, signup, logout, refreshUser } = useAuth();
// ---------------------------------------------------------------------------
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { TOKEN_KEY } from '../api/client.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const refreshUser = useCallback(async () => {
    const { data } = await api.get('/me');
    setUser(data.user);
  }, []);

  // On first load, if a token exists, fetch the user it belongs to.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    refreshUser()
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, [refreshUser]);

  const authenticate = async (path, body) => {
    const { data } = await api.post(path, body);
    localStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
  };

  const value = {
    user,
    loading,
    setUser,
    refreshUser,
    login: (email, password) => authenticate('/login', { email, password }),
    signup: (name, email, password) => authenticate('/signup', { name, email, password }),
    logout: () => {
      localStorage.removeItem(TOKEN_KEY);
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
