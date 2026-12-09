// Login page. On success JWT is stored and user enters the ChatGPT-style workspace.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errorText } from '../api/client.js';
import { ChipIcon } from '../components/Icons.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="center-screen">
      <form className="card auth-card" onSubmit={submit}>
        <div className="auth-logo">
          <div className="brand-mark"><ChipIcon size={17} /></div>
          <span>PCB Analyzer AI</span>
        </div>
        <h2 style={{ margin: '0 0 0.35rem' }}>Welcome back</h2>
        <p className="muted" style={{ margin: '0 0 1.25rem' }}>Sign in to access your PCB analysis history.</p>

        {error && <div className="alert">{error}</div>}
        <label className="field">
          Email
          <input
            className="input"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label className="field">
          Password
          <input
            className="input"
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>
        <button className="btn" style={{ width: '100%' }} disabled={busy}>
          {busy ? 'Signing in…' : 'Log in'}
        </button>
        <p className="muted" style={{ textAlign: 'center', marginTop: '1rem', marginBottom: 0 }}>
          Don&apos;t have an account? <Link to="/signup">Sign up</Link>
        </p>
      </form>
    </div>
  );
}
