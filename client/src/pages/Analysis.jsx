// ---------------------------------------------------------------------------
// Legacy /analysis/:id route: automatically redirects to its ChatGPT session
// (/c/:sessionId) when available, or displays the analysis standalone.
// ---------------------------------------------------------------------------
import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import api, { errorText } from '../api/client.js';
import AnalysisView from '../components/AnalysisView.jsx';
import ImageModal from '../components/ImageModal.jsx';
import { ChatBubbleIcon, SidebarIcon } from '../components/Icons.jsx';

export default function Analysis() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { sidebarOpen, toggleSidebar } = useOutletContext();
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState('');
  const [zoomImg, setZoomImg] = useState(null);

  useEffect(() => {
    api
      .get(`/analysis/${id}`)
      .then((r) => {
        if (r.data.sessionId) {
          navigate(`/c/${r.data.sessionId}`, { replace: true });
          return;
        }
        setAnalysis(r.data.analysis);
      })
      .catch((e) => setError(errorText(e)));
  }, [id, navigate]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <header className="workspace-topbar">
        <div className="topbar-left">
          {!sidebarOpen && (
            <button type="button" className="icon-btn" onClick={toggleSidebar} aria-label="Open sidebar">
              <SidebarIcon size={18} />
            </button>
          )}
          <span className="topbar-title">{analysis?.originalName || 'PCB Analysis'}</span>
        </div>
        {analysis && (
          <div className="topbar-right">
            <Link className="btn small" to={`/dashboard?analysisId=${analysis._id}`}>
              <ChatBubbleIcon size={14} /> Open in Chat
            </Link>
          </div>
        )}
      </header>

      <div className="page-scroll">
        <div className="page-inner">
          {error && <div className="alert">{error}</div>}
          {!error && !analysis && <p className="muted">Loading analysis…</p>}
          {analysis && analysis.status === 'analyzed' && (
            <AnalysisView analysis={analysis} onZoomImage={(src, alt) => setZoomImg({ src, alt })} />
          )}
          {analysis && analysis.status !== 'analyzed' && (
            <div className="alert">
              This image has not been analyzed successfully{analysis.errorMessage ? `: ${analysis.errorMessage}` : '.'}
            </div>
          )}
        </div>
      </div>

      <ImageModal src={zoomImg?.src} alt={zoomImg?.alt} onClose={() => setZoomImg(null)} />
    </div>
  );
}
