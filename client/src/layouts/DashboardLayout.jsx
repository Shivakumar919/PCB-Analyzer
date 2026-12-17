// ---------------------------------------------------------------------------
// ChatGPT-style Sidebar + Main Canvas Shell.
// Includes: New Analysis CTA, searchable chronological History (Today /
// Yesterday / Previous 7 Days / Older), previous search history dropdown,
// inline rename, PDF export, delete, theme switcher, and user profile menu.
// ---------------------------------------------------------------------------
import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useHistory } from '../context/HistoryContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import SecureImage from '../components/SecureImage.jsx';
import { downloadPdf } from '../components/AnalysisView.jsx';
import {
  ChatBubbleIcon,
  ChipIcon,
  DownloadIcon,
  EditIcon,
  FolderIcon,
  LogoutIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  SidebarIcon,
  SunIcon,
  TrashIcon,
} from '../components/Icons.jsx';

const MAX_RECENT_SEARCHES = 8;

function groupSessionsByDate(sessions) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const oneDay = 24 * 60 * 60 * 1000;
  const groups = { Today: [], Yesterday: [], 'Previous 7 Days': [], Older: [] };

  sessions.forEach((s) => {
    const t = new Date(s.lastMessageAt || s.updatedAt || s.createdAt).getTime();
    if (t >= startOfToday) groups.Today.push(s);
    else if (t >= startOfToday - oneDay) groups.Yesterday.push(s);
    else if (t >= startOfToday - 7 * oneDay) groups['Previous 7 Days'].push(s);
    else groups.Older.push(s);
  });

  return Object.entries(groups).filter(([, list]) => list.length > 0);
}

function getSessionSearchText(session) {
  return `${session.title || ''} ${session.analysis?.originalName || ''} ${session.analysis?.boardType || ''}`
    .trim()
    .toLowerCase();
}

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { sessions, loading, renameSession, deleteSession } = useHistory();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { sessionId } = useParams();

  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 860);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');

  const searchBoxRef = useRef(null);
  const storageKey = `pcb_recent_searches_${user?._id || user?.email || 'guest'}`;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(saved)) setRecentSearches(saved);
    } catch {
      setRecentSearches([]);
    }
  }, [storageKey]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const saveRecentSearch = (term) => {
    const cleaned = term.trim();
    if (!cleaned) return;
    setRecentSearches((prev) => {
      const next = [
        cleaned,
        ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase()),
      ].slice(0, MAX_RECENT_SEARCHES);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* ignore storage quota issues */
      }
      return next;
    });
  };

  const clearRecentSearches = (e) => {
    e.stopPropagation();
    setRecentSearches([]);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* ignore */
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => getSessionSearchText(s).includes(q));
  }, [sessions, query]);

  const visibleRecentSearches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return recentSearches;
    return recentSearches.filter((item) => item.toLowerCase().includes(q));
  }, [recentSearches, query]);

  const findMatchingSession = (term) => {
    const q = term.trim().toLowerCase();
    if (!q) return null;
    return (
      sessions.find((s) => (s.title || '').toLowerCase() === q) ||
      sessions.find((s) => (s.title || '').toLowerCase().includes(q)) ||
      sessions.find((s) => getSessionSearchText(s).includes(q)) ||
      null
    );
  };

  const handleSelectPreviousSearch = (term) => {
    setQuery(term);
    saveRecentSearch(term);
    setSearchFocused(false);

    const match = findMatchingSession(term);
    if (match?._id) {
      navigate(`/c/${match._id}`);
      closeOnMobile();
    }
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      const trimmed = query.trim();
      if (!trimmed) return;
      saveRecentSearch(trimmed);
      setSearchFocused(false);
      const match = findMatchingSession(trimmed);
      if (match?._id) {
        navigate(`/c/${match._id}`);
        closeOnMobile();
      }
    } else if (e.key === 'Escape') {
      setSearchFocused(false);
    }
  };

  const grouped = useMemo(() => groupSessionsByDate(filtered), [filtered]);

  const closeOnMobile = () => {
    if (window.innerWidth <= 860) setSidebarOpen(false);
  };

  const startNewAnalysis = () => {
    navigate('/dashboard');
    closeOnMobile();
  };

  const beginRename = (e, session) => {
    e.stopPropagation();
    setEditingId(session._id);
    setEditTitle(session.title);
  };

  const commitRename = async (id) => {
    const trimmed = editTitle.trim();
    setEditingId(null);
    if (!trimmed) return;
    try {
      await renameSession(id, trimmed);
    } catch {
      /* ignore */
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this analysis/conversation from history?')) return;
    await deleteSession(id);
    if (sessionId === id) navigate('/dashboard');
  };

  const scoreTone = (score) => (score >= 80 ? 'good' : score >= 50 ? 'warn' : 'bad');

  return (
    <div className="chatgpt-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'visible' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`chatgpt-sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
        <div className="sidebar-top">
          <div className="sidebar-brand">
            <div className="brand-mark" style={{ width: 26, height: 26, borderRadius: 7 }}>
              <ChipIcon size={15} />
            </div>
            <span>PCB Analyzer AI</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSidebarOpen(false)}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <SidebarIcon size={17} />
          </button>
        </div>

        <button type="button" className="new-chat-btn" onClick={startNewAnalysis}>
          <PlusIcon size={16} />
          <span>PCB Analysis</span>
        </button>

        <nav className="sidebar-nav-links">
          <NavLink
            to="/dashboard"
            end
            onClick={closeOnMobile}
            className={({ isActive }) =>
              `sidebar-nav-link ${isActive && !sessionId ? 'active' : ''}`
            }
          >
            <ChipIcon size={15} />
            <span>Workspace</span>
          </NavLink>
          <NavLink
            to="/reports"
            onClick={closeOnMobile}
            className={({ isActive }) => `sidebar-nav-link ${isActive ? 'active' : ''}`}
          >
            <FolderIcon size={15} />
            <span>Reports & Archive</span>
          </NavLink>
        </nav>

        <div className="sidebar-search-wrap" ref={searchBoxRef} style={{ position: 'relative' }}>
          <span className="sidebar-search-icon">
            <SearchIcon size={14} />
          </span>
          <input
            type="search"
            className="sidebar-search"
            placeholder="Search history…"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchFocused(true);
            }}
            onKeyDown={handleSearchKeyDown}
          />

          {searchFocused && visibleRecentSearches.length > 0 && (
            <div className="recent-searches-dropdown" role="listbox" aria-label="Previous searches">
              <div className="recent-searches-header">
                <span>Previous searches</span>
                <button
                  type="button"
                  className="recent-searches-clear"
                  onClick={clearRecentSearches}
                >
                  Clear
                </button>
              </div>
              {visibleRecentSearches.map((term) => {
                const matchedSession = findMatchingSession(term);
                return (
                  <button
                    key={term}
                    type="button"
                    className="recent-search-item"
                    onClick={() => handleSelectPreviousSearch(term)}
                    title={
                      matchedSession?.title
                        ? `Open "${matchedSession.title}"`
                        : `Search "${term}"`
                    }
                  >
                    <SearchIcon size={12} />
                    <span className="recent-search-title">{term}</span>
                    {matchedSession?.title &&
                      matchedSession.title.toLowerCase() !== term.toLowerCase() && (
                        <span className="recent-search-session-hint">
                          {matchedSession.title}
                        </span>
                      )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="history-scroll">
          {loading && sessions.length === 0 ? (
            <p className="muted" style={{ padding: '0.6rem' }}>Loading history…</p>
          ) : grouped.length === 0 ? (
            <p className="muted" style={{ padding: '0.6rem', fontSize: '0.8rem' }}>
              {query ? 'No matching history found.' : 'Your PCB analyses and chats will appear here.'}
            </p>
          ) : (
            grouped.map(([label, items]) => (
              <div key={label}>
                <div className="history-group-label">{label}</div>
                {items.map((s) => {
                  const active = location.pathname === `/c/${s._id}`;
                  const score = s.analysis?.qualityScore;
                  return (
                    <div
                      key={s._id}
                      className={`history-item ${active ? 'active' : ''}`}
                      onClick={() => {
                        if (editingId !== s._id) {
                          if (s.title) saveRecentSearch(s.title);
                          setSearchFocused(false);
                          navigate(`/c/${s._id}`);
                          closeOnMobile();
                        }
                      }}
                      title={s.title}
                    >
                      {s.kind === 'analysis' ? (
                        <ChipIcon size={14} />
                      ) : (
                        <ChatBubbleIcon size={14} />
                      )}

                      {editingId === s._id ? (
                        <input
                          className="history-rename-input"
                          value={editTitle}
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setEditTitle(e.target.value)}
                          onBlur={() => commitRename(s._id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitRename(s._id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                        />
                      ) : (
                        <>
                          <span className="history-item-title">{s.title}</span>
                          {typeof score === 'number' && (
                            <span className={`history-score-pill ${scoreTone(score)}`}>
                              {score}
                            </span>
                          )}
                          <div className="history-actions">
                            {s.analysis?._id && s.analysis?.status === 'analyzed' && (
                              <button
                                type="button"
                                className="history-action-btn"
                                title="Download PDF Report"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  downloadPdf(s.analysis._id);
                                }}
                              >
                                <DownloadIcon size={13} />
                              </button>
                            )}
                            <button
                              type="button"
                              className="history-action-btn"
                              title="Rename"
                              onClick={(e) => beginRename(e, s)}
                            >
                              <EditIcon size={13} />
                            </button>
                            <button
                              type="button"
                              className="history-action-btn del"
                              title="Delete"
                              onClick={(e) => handleDelete(e, s._id)}
                            >
                              <TrashIcon size={13} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="sidebar-footer">
          <NavLink to="/profile" className="user-row" onClick={closeOnMobile}>
            {user?.hasAvatar ? (
              <SecureImage path="/profile/avatar" alt={user.name} className="avatar-sm" />
            ) : (
              <div className="avatar-sm placeholder">{user?.name?.[0]?.toUpperCase() || 'U'}</div>
            )}
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.name}
              </div>
              <div className="muted" style={{ fontSize: '0.74rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.email}
              </div>
            </div>
          </NavLink>

          <div className="footer-controls">
            <button
              type="button"
              className="btn secondary small"
              style={{ flex: 1 }}
              onClick={toggleTheme}
              title="Toggle light/dark mode"
            >
              {theme === 'dark' ? <SunIcon size={14} /> : <MoonIcon size={14} />}
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
            <button
              type="button"
              className="btn ghost small"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              title="Log out"
            >
              <LogoutIcon size={14} /> Log out
            </button>
          </div>
        </div>
      </aside>

      <main className="chatgpt-main">
        <Outlet context={{ sidebarOpen, setSidebarOpen, toggleSidebar: () => setSidebarOpen((v) => !v) }} />
      </main>
    </div>
  );
}