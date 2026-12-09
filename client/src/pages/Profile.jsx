// ---------------------------------------------------------------------------
// Profile & Local Environment Status page.
// ---------------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import api, { errorText } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import SecureImage from '../components/SecureImage.jsx';
import { SidebarIcon } from '../components/Icons.jsx';

export default function Profile() {
  const { sidebarOpen, toggleSidebar } = useOutletContext();
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [stats, setStats] = useState({ analyses: 0 });
  const [aiStatus, setAiStatus] = useState({ demo: true, model: 'gemini-2.5-flash' });
  const [health, setHealth] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [avatarKey, setAvatarKey] = useState(0);

  useEffect(() => {
    api
      .get('/profile')
      .then((r) => {
        setStats(r.data.stats || { analyses: 0 });
        if (r.data.ai) setAiStatus(r.data.ai);
      })
      .catch(() => {});

    fetch('/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setHealth(d))
      .catch(() => {});
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      const { data } = await api.put('/profile', { name });
      setUser(data.user);
      setMsg('Profile updated.');
    } catch (err) {
      setError(errorText(err));
    }
  };

  const onAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setMsg('');
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const { data } = await api.post('/profile/avatar', fd);
      setUser(data.user);
      setAvatarKey((k) => k + 1);
      setMsg('Profile picture updated.');
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <header className="workspace-topbar">
        <div className="topbar-left">
          {!sidebarOpen && (
            <button type="button" className="icon-btn" onClick={toggleSidebar} aria-label="Open sidebar">
              <SidebarIcon size={18} />
            </button>
          )}
          <span className="topbar-title">Profile &amp; Settings</span>
        </div>
      </header>

      <div className="page-scroll">
        <div className="page-inner">
          <div className="profile-grid">
            <div className="card">
              <h2 style={{ marginTop: 0 }}>Account Details</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                {user.hasAvatar ? (
                  <SecureImage key={avatarKey} path={`/profile/avatar?v=${avatarKey}`} alt="Avatar" className="avatar-lg" />
                ) : (
                  <div className="avatar-lg placeholder">{user.name?.[0]?.toUpperCase() || 'U'}</div>
                )}
                <div>
                  <label className="btn secondary small" style={{ cursor: 'pointer' }}>
                    Change picture
                    <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onAvatar} />
                  </label>
                  <p className="muted" style={{ margin: '0.45rem 0 0', fontSize: '0.8rem' }}>
                    Member since {new Date(user.createdAt).toLocaleDateString()} · {stats.analyses} boards analyzed
                  </p>
                </div>
              </div>

              <form onSubmit={save}>
                {msg && <div className="success-banner">{msg}</div>}
                {error && <div className="alert">{error}</div>}
                <label className="field">
                  Display Name
                  <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
                </label>
                <label className="field">
                  Email Address
                  <input className="input" value={user.email} disabled />
                </label>
                <button className="btn">Save Changes</button>
              </form>
            </div>

            <div className="card">
              <h2 style={{ marginTop: 0 }}>System &amp; Local Setup</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.55rem' }}>
                  <span className="muted">Database (MongoDB)</span>
                  <span className={`badge ${health?.dbConnected ? 'low' : 'medium'}`}>
                    {health?.dbConnected ? 'Connected' : 'Checking'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.55rem' }}>
                  <span className="muted">AI Vision Mode</span>
                  <span className={`badge ${aiStatus.demo ? 'medium' : 'low'}`}>
                    {aiStatus.demo ? 'Demo Mode' : 'Gemini Live'}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.55rem' }}>
                  <span className="muted">Model</span>
                  <code>{aiStatus.model}</code>
                </div>
              </div>

              {aiStatus.demo && (
                <div className="notice" style={{ marginTop: '1rem', marginBottom: 0 }}>
                  To switch from Demo Mode to real Gemini AI inspection, set <code>GEMINI_API_KEY</code> inside <code>server/.env</code> and restart the backend server.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
