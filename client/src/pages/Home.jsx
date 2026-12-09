// Public landing page styled after ChatGPT's clean conversational workspace.
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { ChatBubbleIcon, ChipIcon, DownloadIcon, MoonIcon, SunIcon, UploadCloudIcon } from '../components/Icons.jsx';

const FEATURES = [
  {
    icon: <UploadCloudIcon size={22} />,
    title: 'Instant PCB Vision Upload',
    desc: 'Drag, drop, or paste any circuit board image (JPG, PNG, WEBP) directly into the chat composer.',
  },
  {
    icon: <ChipIcon size={22} />,
    title: 'Automated Technical Insights',
    desc: 'Detect components, solder defects, lifted pads, burnt areas, and receive a 0–100 quality score.',
  },
  {
    icon: <ChatBubbleIcon size={22} />,
    title: 'Interactive ChatGPT-Style History',
    desc: 'Ask follow-up debugging questions with full context of your board, saved automatically in your sidebar.',
  },
  {
    icon: <DownloadIcon size={22} />,
    title: 'Downloadable PDF Reports',
    desc: 'Export structured engineering inspection reports with board imagery, BOM summary, and severity flags.',
  },
];

export default function Home() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="sidebar-brand" style={{ padding: 0, fontSize: '1.05rem' }}>
          <div className="brand-mark">
            <ChipIcon size={17} />
          </div>
          <span>PCB Analyzer AI</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <button type="button" className="icon-btn" onClick={toggleTheme} title="Toggle theme">
            {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
          </button>
          {user ? (
            <Link className="btn" to="/dashboard">Open Workspace</Link>
          ) : (
            <>
              <Link className="btn ghost" to="/login">Log in</Link>
              <Link className="btn" to="/signup">Sign up</Link>
            </>
          )}
        </div>
      </header>

      <section className="landing-hero">
        <div className="pill-badge">
          <ChipIcon size={14} /> AI-Powered Circuit Board Inspection
        </div>
        <h1>Analyze any PCB in a ChatGPT-style workspace</h1>
        <p>
          Upload a Printed Circuit Board photo to generate automated component &amp; defect insights, ask interactive technical follow-up questions, revisit full history, and export PDF reports.
        </p>
        <div className="hero-actions">
          <Link className="btn big" to={user ? '/dashboard' : '/signup'}>
            {user ? 'Launch PCB Workspace' : 'Get Started Free'}
          </Link>
          {!user && (
            <Link className="btn secondary big" to="/login">
              Sign in to History
            </Link>
          )}
        </div>
      </section>

      <section className="landing-preview">
        <div className="preview-window">
          <div className="preview-sidebar">
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>
              Today
            </div>
            <div className="preview-item active">ESP32-S3 Power Stage</div>
            <div className="preview-item">USB-C PD Controller Rev B</div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--muted)', marginTop: '0.5rem' }}>
              Previous 7 Days
            </div>
            <div className="preview-item">Buck Converter Solder Check</div>
            <div className="preview-item">STM32 Decoupling Placement</div>
          </div>
          <div className="preview-main">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ alignSelf: 'flex-end', background: 'var(--user-bubble)', padding: '0.55rem 0.9rem', borderRadius: '14px', fontSize: '0.86rem', border: '1px solid var(--border)' }}>
                Inspect solder joints around the QFN microcontroller and 5V regulator.
              </div>
              <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <div className="assistant-avatar" style={{ width: 26, height: 26 }}>
                  <ChipIcon size={13} />
                </div>
                <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: '12px', padding: '0.85rem', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                    <strong style={{ fontSize: '0.92rem' }}>ESP32-S3 Dev Board · Quality 88/100</strong>
                    <span className="badge low">Analyzed</span>
                  </div>
                  <p className="muted" style={{ margin: '0 0 0.5rem', fontSize: '0.82rem' }}>
                    Detected 14 SMD capacitors, 1 LDO regulator, 1 USB-C receptacle. Flagged minor solder bridge risk on pins 12–13.
                  </p>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <span className="badge medium">Medium: Flux residue</span>
                    <span className="badge low">PDF Ready</span>
                  </div>
                </div>
              </div>
            </div>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '999px', padding: '0.5rem 0.9rem', fontSize: '0.82rem', color: 'var(--muted)' }}>
              Ask a follow-up question about this PCB or drop a new image…
            </div>
          </div>
        </div>
      </section>

      <section className="landing-features">
        {FEATURES.map((f) => (
          <div className="card feature-card" key={f.title}>
            <div style={{ color: 'var(--accent)' }}>{f.icon}</div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
