// ---------------------------------------------------------------------------
// Keeps the user's conversation & PCB analysis history synced across the
// ChatGPT sidebar, workspace, and reports pages.
// ---------------------------------------------------------------------------
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const HistoryContext = createContext(null);
export const useHistory = () => useContext(HistoryContext);

export function HistoryProvider({ children }) {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);

  const refreshHistory = useCallback(async () => {
    if (!user) {
      setSessions([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/history');
      setSessions(data.sessions || []);
    } catch {
      /* handled by individual views if needed */
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  const upsertSession = useCallback((session) => {
    if (!session?._id) return;
    setSessions((prev) => {
      const rest = prev.filter((s) => s._id !== session._id);
      return [session, ...rest];
    });
  }, []);

  const renameSession = useCallback(async (id, title) => {
    const { data } = await api.patch(`/history/${id}`, { title });
    setSessions((prev) => prev.map((s) => (s._id === id ? data.session : s)));
    return data.session;
  }, []);

  const deleteSession = useCallback(async (id) => {
    await api.delete(`/history/${id}`);
    setSessions((prev) => prev.filter((s) => s._id !== id));
  }, []);

  return (
    <HistoryContext.Provider
      value={{
        sessions,
        loading,
        refreshHistory,
        upsertSession,
        renameSession,
        deleteSession,
      }}
    >
      {children}
    </HistoryContext.Provider>
  );
}
