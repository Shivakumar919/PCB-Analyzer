// ---------------------------------------------------------------------------
// Reports & Analysis History Archive:
// Search, filter by quality score, open in ChatGPT workspace, export PDF, or delete.
// ---------------------------------------------------------------------------
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import api, { errorText } from '../api/client.js';
import { useHistory } from '../context/HistoryContext.jsx';
import SecureImage from '../components/SecureImage.jsx';
import { downloadPdf } from '../components/AnalysisView.jsx';
import { ChatBubbleIcon, DownloadIcon, PlusIcon, SidebarIcon, TrashIcon } from '../components/Icons.jsx';

export default function Reports() {
  const { sidebarOpen, toggleSidebar } = useOutletContext();
  const { refreshHistory } = useHistory();
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all | good | attention

  useEffect(() => {
    api
      .get('/reports')
      .then((r) => setReports(r.data.reports || []))
      .catch((e) => setError(errorText(e)))
      .finally(() => setLoading(false));
  }, []);

  const remove = async (id) => {
    if (!window.confirm('Delete this PCB report, its conversation history, and its image?')) return;
    try {
      await api.delete(`/reports/${id}`);
      setReports((r) => r.filter((x) => x._id !== id));
      refreshHistory();
    } catch (e) {
      setError(errorText(e));
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      const score = r.qualityScore ?? 0;
      if (filter === 'good' && score < 80) return false;
      if (filter === 'attention' && score >= 80) return false;
      if (!q) return true;
      return `${r.originalName} ${r.boardType} ${r.summary}`.toLowerCase().includes(q);
    });
  }, [reports, search, filter]);

  const scored = reports.filter((r) => typeof r.qualityScore === 'number');
  const avgScore = scored.length
    ? Math.round(scored.reduce((s, r) => s + r.qualityScore, 0) / scored.length)
    : '–';
  const totalIssues = reports.reduce((s, r) => s + (r.issueCount || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <header className="workspace-topbar">
        <div className="topbar-left">
          {!sidebarOpen && (
            <button type="button" className="icon-btn" onClick={toggleSidebar} aria-label="Open sidebar">
              <SidebarIcon size={18} />
            </button>
          )}
          <span className="topbar-title">Reports &amp; Analysis History</span>
        </div>
        <div className="topbar-right">
          <Link className="btn small" to="/dashboard">
            <PlusIcon size={14} /> New Analysis
          </Link>
        </div>
      </header>

      <div className="page-scroll">
        <div className="page-inner">
          <div className="stats-grid">
            <div className="card stat-card">
              <b>{reports.length}</b>
              <span>PCBs Analyzed</span>
            </div>
            <div className="card stat-card">
              <b>{avgScore}{typeof avgScore === 'number' ? '/100' : ''}</b>
              <span>Avg Quality Score</span>
            </div>
            <div className="card stat-card">
              <b>{totalIssues}</b>
              <span>Total Issues Flagged</span>
            </div>
          </div>

          <div className="card" style={{ marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="search"
              className="input"
              style={{ flex: 1, minWidth: 220, marginTop: 0 }}
              placeholder="Filter by filename, board type, or summary…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="input"
              style={{ width: 'auto', marginTop: 0 }}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="all">All Boards</option>
              <option value="good">High Quality (80+)</option>
              <option value="attention">Needs Attention (&lt; 80)</option>
            </select>
          </div>

          {error && <div className="alert">{error}</div>}

          {loading ? (
            <p className="muted">Loading reports…</p>
          ) : filtered.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
              <p className="muted" style={{ marginBottom: '1rem' }}>
                {reports.length === 0 ? 'No PCB analyses yet.' : 'No reports match your filter.'}
              </p>
              <Link className="btn" to="/dashboard">Analyze your first PCB</Link>
            </div>
          ) : (
            <div className="card reports-table-wrap" style={{ padding: '0.5rem 1rem' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Board</th>
                    <th>Type &amp; Summary</th>
                    <th>Score</th>
                    <th>Issues</th>
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => {
                    const tone = r.qualityScore >= 80 ? 'low' : r.qualityScore >= 50 ? 'medium' : 'high';
                    return (
                      <tr key={r._id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <SecureImage path={`/image/${r._id}`} alt={r.originalName} className="table-thumb" />
                            <div>
                              <div style={{ fontWeight: 600, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {r.originalName}
                              </div>
                              {r.demo && <span className="badge medium">Demo</span>}
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 500 }}>{r.boardType || 'PCB'}</div>
                          <div className="muted" style={{ fontSize: '0.8rem', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {r.summary}
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${tone}`}>{r.qualityScore ?? '–'}/100</span>
                        </td>
                        <td>{r.issueCount ?? 0}</td>
                        <td className="muted">{new Date(r.createdAt).toLocaleDateString()}</td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                            <button
                              type="button"
                              className="btn secondary small"
                              onClick={() => navigate(r.sessionId ? `/c/${r.sessionId}` : `/analysis/${r._id}`)}
                              title="Open conversation"
                            >
                              <ChatBubbleIcon size={13} /> Open
                            </button>
                            <button
                              type="button"
                              className="btn small"
                              onClick={() => downloadPdf(r._id, setError)}
                              title="Download PDF"
                            >
                              <DownloadIcon size={13} /> PDF
                            </button>
                            <button
                              type="button"
                              className="btn danger-ghost small"
                              onClick={() => remove(r._id)}
                              title="Delete"
                            >
                              <TrashIcon size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
