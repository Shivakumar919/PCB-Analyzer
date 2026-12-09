// ---------------------------------------------------------------------------
// Main ChatGPT-style PCB Analyzer Workspace.
// Handles:
//  - Drag-and-drop, file-picker, or clipboard-paste PCB image uploads
//  - Structured AI PCB inspection reports inline in the conversation
//  - Follow-up interactive technical Q&A grounded in the analyzed PCB
//  - Persistent session history (/c/:sessionId)
// ---------------------------------------------------------------------------
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext, useParams, useSearchParams } from 'react-router-dom';
import api, { errorText } from '../api/client.js';
import { useHistory } from '../context/HistoryContext.jsx';
import AnalysisView, { downloadPdf } from '../components/AnalysisView.jsx';
import MarkdownText from '../components/MarkdownText.jsx';
import SecureImage from '../components/SecureImage.jsx';
import ImageModal from '../components/ImageModal.jsx';
import {
  ArrowUpIcon,
  CheckIcon,
  ChipIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  PaperclipIcon,
  SidebarIcon,
  UploadCloudIcon,
} from '../components/Icons.jsx';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const STARTERS = [
  {
    title: 'Inspect solder joints & defects',
    desc: 'Upload a board photo to check for bridges, cold joints, or lifted pads',
    prompt: 'Inspect all visible solder joints for cold joints, solder bridges, tombstoning, or lifted pads.',
    needsImage: true,
  },
  {
    title: 'Identify ICs & components',
    desc: 'Catalog resistors, capacitors, regulators, connectors, and their locations',
    prompt: 'Identify all major components and ICs, their approximate counts, and board layout zones.',
    needsImage: true,
  },
  {
    title: 'Debug a shorted power rail',
    desc: 'Step-by-step troubleshooting for low resistance on 3.3V / 5V rails',
    prompt: 'How do I systematically locate a short circuit on a 3.3V PCB power rail without damaging components?',
    needsImage: false,
  },
  {
    title: 'Decoupling & EMI best practices',
    desc: 'Placement rules for bypass capacitors and ground planes',
    prompt: 'What are the best practices for placing decoupling capacitors and routing ground planes on a 4-layer microcontroller PCB?',
    needsImage: false,
  },
];

export default function Workspace() {
  const { sessionId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { sidebarOpen, toggleSidebar } = useOutletContext();
  const { upsertSession } = useHistory();

  const [session, setSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingSession, setLoadingSession] = useState(false);

  const [text, setText] = useState('');
  const [pendingFile, setPendingFile] = useState(null);
  const [pendingPreview, setPendingPreview] = useState(null);
  const [stage, setStage] = useState('idle'); // idle | uploading | analyzing | thinking
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);
  const [zoomImg, setZoomImg] = useState(null);
  const [aiInfo, setAiInfo] = useState({ demoAI: false, model: 'gemini-2.5-flash' });

  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const bottomRef = useRef(null);
  const skipNextFetchRef = useRef(false);

  // Check AI mode from /health
  useEffect(() => {
    fetch('/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setAiInfo({ demoAI: Boolean(d.demoAI), model: d.model || 'gemini-2.5-flash' });
      })
      .catch(() => {});
  }, []);

  // Support legacy ?analysisId=<id> redirects into /c/:sessionId
  useEffect(() => {
    const legacyAnalysisId = searchParams.get('analysisId');
    if (!sessionId && legacyAnalysisId) {
      api
        .get(`/analysis/${legacyAnalysisId}`)
        .then((r) => {
          if (r.data.sessionId) navigate(`/c/${r.data.sessionId}`, { replace: true });
        })
        .catch(() => {});
    }
  }, [sessionId, searchParams, navigate]);

  // Load session & messages when sessionId changes
  useEffect(() => {
    setError('');
    if (!sessionId) {
      setSession(null);
      setMessages([]);
      setLoadingSession(false);
      return;
    }

    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    let cancelled = false;
    setLoadingSession(true);
    api
      .get(`/history/${sessionId}`)
      .then((res) => {
        if (cancelled) return;
        setSession(res.data.session);
        setMessages(res.data.messages || []);
      })
      .catch((err) => {
        if (!cancelled) setError(errorText(err));
      })
      .finally(() => {
        if (!cancelled) setLoadingSession(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  // Create/revoke preview URL for staged PCB file
  useEffect(() => {
    if (!pendingFile) {
      setPendingPreview(null);
      return;
    }
    const url = URL.createObjectURL(pendingFile);
    setPendingPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [pendingFile]);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, stage]);

  // Auto-resize composer textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [text]);

  const stageFile = (file) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Only JPG, PNG, or WEBP PCB images are supported.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Image exceeds the 10 MB upload limit.');
      return;
    }
    setError('');
    setPendingFile(file);
    textareaRef.current?.focus();
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          stageFile(file);
          break;
        }
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) stageFile(file);
  };

  const sendTextOnly = async (promptText) => {
    const msg = promptText.trim();
    if (!msg || stage !== 'idle') return;
    setError('');
    setText('');

    const tempId = `tmp-u-${Date.now()}`;
    setMessages((prev) => [...prev, { _id: tempId, role: 'user', kind: 'text', text: msg }]);
    setStage('thinking');

    try {
      const { data } = await api.post('/chat', {
        message: msg,
        sessionId: session?._id || sessionId || undefined,
        analysisId: session?.analysis?._id || undefined,
      });

      setMessages((prev) => [
        ...prev.map((m) => (m._id === tempId ? data.userMessage : m)),
        data.reply,
      ]);
      setSession(data.session);
      upsertSession(data.session);

      if (!sessionId && data.session?._id) {
        skipNextFetchRef.current = true;
        navigate(`/c/${data.session._id}`, { replace: true });
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== tempId));
      setText(msg);
      setError(errorText(err));
    } finally {
      setStage('idle');
    }
  };

  const sendImageAnalysis = async () => {
    if (!pendingFile || stage !== 'idle') return;
    setError('');

    const fileToUpload = pendingFile;
    const previewUrl = pendingPreview;
    const focusPrompt = text.trim();
    const displayPrompt = focusPrompt || `Analyze PCB image: ${fileToUpload.name}`;

    setPendingFile(null);
    setText('');

    const tempUserId = `tmp-img-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        _id: tempUserId,
        role: 'user',
        kind: 'text',
        text: displayPrompt,
        localPreview: previewUrl,
      },
    ]);

    try {
      setStage('uploading');
      const fd = new FormData();
      fd.append('image', fileToUpload);
      const up = await api.post('/upload', fd);

      setStage('analyzing');
      const { data } = await api.post('/analyze', {
        analysisId: up.data.analysis._id,
        prompt: focusPrompt || undefined,
        sessionId: session?._id || sessionId || undefined,
      });

      setMessages((prev) => [
        ...prev.filter((m) => m._id !== tempUserId),
        ...(data.messages || []),
      ]);
      setSession(data.session);
      upsertSession(data.session);

      if (!sessionId && data.session?._id) {
        skipNextFetchRef.current = true;
        navigate(`/c/${data.session._id}`, { replace: true });
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== tempUserId));
      setError(errorText(err));
    } finally {
      setStage('idle');
    }
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (stage !== 'idle') return;
    if (pendingFile) {
      sendImageAnalysis();
    } else if (text.trim()) {
      sendTextOnly(text);
    }
  };

  const handleReanalyze = async (analysisId) => {
    if (stage !== 'idle') return;
    setError('');
    setStage('analyzing');
    try {
      const { data } = await api.post('/analyze', {
        analysisId,
        prompt: 'Re-run full technical PCB inspection and verify detected components and defects.',
        sessionId: session?._id || sessionId || undefined,
      });
      setMessages((prev) => [...prev, ...(data.messages || [])]);
      setSession(data.session);
      upsertSession(data.session);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setStage('idle');
    }
  };

  const handleStarterClick = (item) => {
    if (item.needsImage) {
      setText(item.prompt);
      fileInputRef.current?.click();
    } else {
      sendTextOnly(item.prompt);
    }
  };

  const copyMessage = (id, content) => {
    navigator.clipboard?.writeText(content);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 1500);
  };

  const busy = stage !== 'idle';
  const activeAnalysis = session?.analysis;
  const stageLabel =
    stage === 'uploading'
      ? 'Uploading PCB image…'
      : stage === 'analyzing'
      ? 'Inspecting circuit board with AI…'
      : 'Thinking…';

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragActive(false);
      }}
      onDrop={handleDrop}
    >
      {dragActive && (
        <div className="drag-overlay">
          <div className="drag-overlay-card">
            <UploadCloudIcon size={36} />
            <h3 style={{ margin: '0.5rem 0 0.2rem' }}>Drop PCB Image to Inspect</h3>
            <p className="muted" style={{ margin: 0 }}>JPG, PNG, or WEBP up to 10 MB</p>
          </div>
        </div>
      )}

      {/* Topbar */}
      <header className="workspace-topbar">
        <div className="topbar-left">
          {!sidebarOpen && (
            <button
              type="button"
              className="icon-btn"
              onClick={toggleSidebar}
              title="Open sidebar"
              aria-label="Open sidebar"
            >
              <SidebarIcon size={18} />
            </button>
          )}
          <span className="topbar-title">{session?.title || 'New PCB Analysis'}</span>
          <span className={`mode-chip ${aiInfo.demoAI ? 'demo' : 'live'}`}>
            {aiInfo.demoAI ? 'Demo Mode' : aiInfo.model}
          </span>
        </div>

        <div className="topbar-right">
          {activeAnalysis?._id && activeAnalysis?.status === 'analyzed' && (
            <button
              type="button"
              className="btn secondary small"
              onClick={() => downloadPdf(activeAnalysis._id, setError)}
            >
              <DownloadIcon size={14} /> Export PDF
            </button>
          )}
        </div>
      </header>

      {/* Scrollable conversation stream */}
      <div className="workspace-scroll">
        {loadingSession ? (
          <div className="thread-container">
            <p className="muted">Loading conversation…</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-state">
            <div className="empty-emblem">
              <ChipIcon size={26} />
            </div>
            <h1>What PCB are we analyzing today?</h1>
            <p className="muted" style={{ maxWidth: 520, margin: '0 auto' }}>
              Upload a printed circuit board photo for automated component detection, defect inspection, and PDF reporting — or ask any electronics engineering question.
            </p>

            <div
              className={`empty-dropzone ${dragActive ? 'dragover' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
            >
              <UploadCloudIcon size={30} />
              <strong>Click to upload or drag &amp; drop a PCB image</strong>
              <span className="muted">Supports JPG, PNG, WEBP (max 10 MB) · Or paste with Ctrl+V</span>
            </div>

            <div className="starter-grid">
              {STARTERS.map((s) => (
                <button
                  key={s.title}
                  type="button"
                  className="starter-card"
                  onClick={() => handleStarterClick(s)}
                >
                  <strong>{s.title}</strong>
                  <span>{s.desc}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="thread-container">
            {messages.map((m) => {
              const isUser = m.role === 'user';
              const attached = m.attachmentAnalysis;
              const attachedId = typeof attached === 'object' ? attached?._id : attached;

              if (isUser) {
                return (
                  <div key={m._id} className="msg-row user">
                    <div className="user-bubble">
                      {m.localPreview && (
                        <img
                          src={m.localPreview}
                          alt="Uploaded PCB"
                          className="user-msg-img"
                          onClick={() => setZoomImg({ src: m.localPreview, alt: 'Uploaded PCB' })}
                        />
                      )}
                      {!m.localPreview && attachedId && (
                        <SecureImage
                          path={`/image/${attachedId}`}
                          alt="Uploaded PCB"
                          className="user-msg-img"
                          onZoom={(src, alt) => setZoomImg({ src, alt })}
                        />
                      )}
                      <div className="msg-text">{m.text}</div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={m._id} className="msg-row assistant">
                  <div className="assistant-avatar" title="PCB Analyzer AI">
                    <ChipIcon size={16} />
                  </div>
                  <div className="assistant-body">
                    {m.kind === 'analysis' && attached && typeof attached === 'object' ? (
                      <AnalysisView
                        analysis={attached}
                        onZoomImage={(src, alt) => setZoomImg({ src, alt })}
                        onReanalyze={handleReanalyze}
                        busy={busy}
                      />
                    ) : (
                      <>
                        <MarkdownText text={m.text} />
                        <div className="msg-toolbar">
                          <button
                            type="button"
                            className="copy-pill"
                            onClick={() => copyMessage(m._id, m.text)}
                          >
                            {copiedMsgId === m._id ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                            {copiedMsgId === m._id ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {busy && (
              <div className="msg-row assistant">
                <div className="assistant-avatar">
                  <ChipIcon size={16} />
                </div>
                <div className="assistant-body">
                  <div className="thinking-dots">
                    <span className="pulse-dot" />
                    <span>{stageLabel}</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Sticky ChatGPT Composer */}
      <div className="composer-area">
        <div className="composer-inner">
          {error && <div className="alert">{error}</div>}

          {activeAnalysis?._id && !pendingFile && (
            <div className="context-strip">
              <span>
                Active board context: <strong>{activeAnalysis.boardType || activeAnalysis.originalName}</strong>
                {typeof activeAnalysis.qualityScore === 'number' ? ` · Quality ${activeAnalysis.qualityScore}/100` : ''}
              </span>
              <span className="muted" style={{ color: 'inherit', opacity: 0.85 }}>Ask follow-up questions below</span>
            </div>
          )}

          <form className="composer-box" onSubmit={handleSubmit}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) stageFile(file);
                e.target.value = '';
              }}
            />

            {pendingPreview && pendingFile && (
              <div className="staged-attachment">
                <img src={pendingPreview} alt="Staged PCB" className="staged-thumb" />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.84rem', fontWeight: 500, maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {pendingFile.name}
                  </div>
                  <div className="muted" style={{ fontSize: '0.74rem' }}>
                    {(pendingFile.size / (1024 * 1024)).toFixed(2)} MB · Ready to inspect
                  </div>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 26, height: 26 }}
                  onClick={() => setPendingFile(null)}
                  title="Remove image"
                >
                  <CloseIcon size={14} />
                </button>
              </div>
            )}

            <div className="composer-row">
              <button
                type="button"
                className="icon-btn"
                onClick={() => fileInputRef.current?.click()}
                disabled={busy}
                title="Attach PCB image (JPG, PNG, WEBP)"
                aria-label="Attach PCB image"
              >
                <PaperclipIcon size={18} />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                className="composer-textarea"
                value={text}
                maxLength={4000}
                onPaste={handlePaste}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder={
                  pendingFile
                    ? 'Optional: specify what to check on this PCB (or press Enter to inspect)…'
                    : activeAnalysis
                    ? 'Ask a follow-up question about this PCB, or attach another board…'
                    : 'Upload a PCB photo or ask any electronics question…'
                }
              />

              <button
                type="submit"
                className="send-circle-btn"
                disabled={busy || (!pendingFile && !text.trim())}
                title={pendingFile ? 'Analyze PCB' : 'Send message'}
                aria-label="Send"
              >
                <ArrowUpIcon size={17} />
              </button>
            </div>
          </form>

          <div className="composer-hint">
            PCB Analyzer AI inspects visual solder &amp; component layout. Always verify electrical measurements before powering hardware.
          </div>
        </div>
      </div>

      <ImageModal src={zoomImg?.src} alt={zoomImg?.alt} onClose={() => setZoomImg(null)} />
    </div>
  );
}
