// ---------------------------------------------------------------------------
// Structured PCB Technical Analysis Card (used inside ChatGPT messages and
// standalone analysis views).
// ---------------------------------------------------------------------------
import { useState } from 'react';
import api, { errorText } from '../api/client.js';
import SecureImage from './SecureImage.jsx';
import { CheckIcon, CopyIcon, DownloadIcon, RefreshIcon } from './Icons.jsx';

export async function downloadPdf(id, setError) {
  try {
    const res = await api.get(`/download/${id}`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pcb-report-${id}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    setError?.(errorText(e));
  }
}

function buildMarkdownSummary(analysis) {
  const comps = (analysis.components || [])
    .map((c) => `- ${c.name} x${c.count ?? '?'}${c.location ? ` (${c.location})` : ''}`)
    .join('\n');
  const issues = (analysis.issues || [])
    .map((i) => `- [${String(i.severity || 'low').toUpperCase()}] ${i.title}: ${i.detail}`)
    .join('\n');
  const recs = (analysis.recommendations || []).map((r) => `- ${r}`).join('\n');
  return [
    `# PCB Analysis: ${analysis.boardType || analysis.originalName || 'PCB'}`,
    `Quality Score: ${analysis.qualityScore ?? 'n/a'}/100`,
    '',
    analysis.summary || '',
    '',
    '## Detected Components',
    comps || '- None detected',
    '',
    '## Issues',
    issues || '- None reported',
    '',
    '## Recommendations',
    recs || '- None',
  ].join('\n');
}

export default function AnalysisView({ analysis, onZoomImage, onReanalyze, busy = false, hideImage = false }) {
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const score = analysis.qualityScore;
  const scoreClass = score >= 80 ? 'good' : score >= 50 ? 'warn' : 'bad';

  const copySummary = () => {
    navigator.clipboard?.writeText(buildMarkdownSummary(analysis));
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="pcb-report-card">
      {analysis.demo && (
        <div className="notice" style={{ marginBottom: 0 }}>
          Demo mode: <code>GEMINI_API_KEY</code> is not set on the server, so this is a placeholder inspection. Add a key in <code>server/.env</code> for real AI vision analysis.
        </div>
      )}
      {error && <div className="alert" style={{ marginBottom: 0 }}>{error}</div>}

      <div className="report-header">
        <div className="report-title-group">
          <h3>{analysis.boardType || 'Printed Circuit Board'}</h3>
          <span className="muted">
            {analysis.originalName} · {new Date(analysis.createdAt).toLocaleString()}
          </span>
        </div>
        <div className="score-ring-box">
          <span className={`score-num ${scoreClass}`}>{score ?? '–'}</span>
          <span className="muted">/ 100<br />Quality</span>
        </div>
      </div>

      <div className={hideImage ? '' : 'report-overview-grid'}>
        {!hideImage && (
          <SecureImage
            path={`/image/${analysis._id}`}
            alt={analysis.originalName || 'Uploaded PCB'}
            className="pcb-thumb"
            onZoom={onZoomImage}
          />
        )}
        <div>
          <p style={{ margin: 0, lineHeight: 1.6 }}>{analysis.summary}</p>
        </div>
      </div>

      <div className="report-sections-grid">
        <div className="report-subpanel">
          <h4>Detected Components ({analysis.components?.length || 0})</h4>
          {analysis.components?.length ? (
            <ul className="comp-list">
              {analysis.components.map((c, i) => (
                <li key={i} className="comp-row">
                  <div>
                    <strong>{c.name}</strong>
                    {c.location && <div className="muted" style={{ fontSize: '0.8rem' }}>{c.location}</div>}
                  </div>
                  <span className="qty-pill">×{c.count ?? '?'}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted" style={{ margin: 0 }}>None detected.</p>
          )}
        </div>

        <div className="report-subpanel">
          <h4>Detected Issues ({analysis.issues?.length || 0})</h4>
          {analysis.issues?.length ? (
            <ul className="issue-list">
              {analysis.issues.map((i, k) => (
                <li key={k}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.15rem' }}>
                    <span className={`badge ${i.severity}`}>{i.severity}</span>
                    <strong style={{ fontSize: '0.9rem' }}>{i.title}</strong>
                  </div>
                  <div className="muted" style={{ fontSize: '0.83rem' }}>{i.detail}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted" style={{ margin: 0 }}>No visible defects reported.</p>
          )}
        </div>
      </div>

      <div className="report-subpanel">
        <h4>Engineering Recommendations</h4>
        {analysis.recommendations?.length ? (
          <ul className="rec-list" style={{ paddingLeft: '1.1rem', listStyle: 'disc' }}>
            {analysis.recommendations.map((r, i) => (
              <li key={i} style={{ fontSize: '0.9rem' }}>{r}</li>
            ))}
          </ul>
        ) : (
          <p className="muted" style={{ margin: 0 }}>No additional recommendations.</p>
        )}
      </div>

      <div className="report-actions">
        <button type="button" className="btn small" onClick={() => downloadPdf(analysis._id, setError)}>
          <DownloadIcon size={14} /> Download PDF Report
        </button>
        <button type="button" className="btn secondary small" onClick={copySummary}>
          {copied ? <CheckIcon /> : <CopyIcon />} {copied ? 'Copied Markdown' : 'Copy Summary'}
        </button>
        {onReanalyze && (
          <button type="button" className="btn ghost small" disabled={busy} onClick={() => onReanalyze(analysis._id)}>
            <RefreshIcon /> Re-analyze
          </button>
        )}
      </div>
    </div>
  );
}
