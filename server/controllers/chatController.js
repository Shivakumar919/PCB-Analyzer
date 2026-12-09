// ---------------------------------------------------------------------------
// AI chat assistant with persistent session history.
// Supports both session-based threads (ChatGPT-style) and legacy analysisId.
// CHANGE: HISTORY_LIMIT controls how many past messages are sent to the AI.
// ---------------------------------------------------------------------------
import ChatMessage from '../models/ChatMessage.js';
import ChatSession from '../models/ChatSession.js';
import Analysis from '../models/Analysis.js';
import { HttpError } from '../middleware/error.js';
import { chatReply } from '../utils/gemini.js';
import { CHAT_SYSTEM_PROMPT, analysisContext } from '../utils/prompts.js';

const HISTORY_LIMIT = 20;

async function findAnalysis(userId, analysisId) {
  if (!analysisId) return null;
  const a = await Analysis.findOne({ _id: analysisId, user: userId });
  if (!a) throw new HttpError(404, 'Analysis not found');
  return a;
}

export async function sendMessage(req, res) {
  const { message, analysisId, sessionId } = req.body;
  if (!message || !message.trim()) throw new HttpError(400, 'Message is required');
  if (message.length > 4000) throw new HttpError(400, 'Message is too long (max 4000 characters)');

  const trimmed = message.trim();
  let session = null;

  if (sessionId) {
    session = await ChatSession.findOne({ _id: sessionId, user: req.user._id });
    if (!session) throw new HttpError(404, 'Conversation not found');
  }

  let analysis = await findAnalysis(req.user._id, analysisId || session?.analysis);

  if (!session && analysis) {
    session = await ChatSession.findOne({ user: req.user._id, analysis: analysis._id });
  }

  if (!session) {
    const title = trimmed.slice(0, 52) + (trimmed.length > 52 ? '…' : '');
    session = await ChatSession.create({
      user: req.user._id,
      title,
      kind: analysis ? 'analysis' : 'chat',
      analysis: analysis ? analysis._id : null,
      lastMessageAt: new Date(),
    });
  }

  const scope = {
    user: req.user._id,
    session: session._id,
    analysis: analysis ? analysis._id : null,
  };

  const userMsg = await ChatMessage.create({ ...scope, kind: 'text', role: 'user', text: trimmed });

  // Last N messages in this session, oldest first.
  const recent = await ChatMessage.find({ user: req.user._id, session: session._id })
    .sort({ createdAt: -1 })
    .limit(HISTORY_LIMIT);
  const history = recent.reverse().map((m) => ({ role: m.role, text: m.text }));

  const reply = await chatReply({ system: CHAT_SYSTEM_PROMPT + analysisContext(analysis), history });
  const saved = await ChatMessage.create({ ...scope, kind: 'text', role: 'model', text: reply });

  session.lastMessageAt = new Date();
  await session.save();

  const populatedSession = await ChatSession.findById(session._id).populate(
    'analysis',
    'originalName boardType qualityScore status demo createdAt'
  );

  res.json({
    session: populatedSession,
    userMessage: userMsg,
    reply: { id: saved._id, _id: saved._id, role: 'model', kind: 'text', text: saved.text, createdAt: saved.createdAt },
  });
}

export async function getHistory(req, res) {
  const { sessionId, analysisId } = req.query;
  if (sessionId) {
    const session = await ChatSession.findOne({ _id: sessionId, user: req.user._id });
    if (!session) throw new HttpError(404, 'Conversation not found');
    const messages = await ChatMessage.find({ user: req.user._id, session: session._id })
      .sort({ createdAt: 1 })
      .populate('attachmentAnalysis')
      .limit(200);
    return res.json({ messages });
  }

  const analysis = await findAnalysis(req.user._id, analysisId);
  const messages = await ChatMessage.find({ user: req.user._id, analysis: analysis ? analysis._id : null })
    .sort({ createdAt: 1 })
    .limit(200);
  res.json({ messages });
}

export async function clearHistory(req, res) {
  const { sessionId, analysisId } = req.query;
  if (sessionId) {
    await ChatMessage.deleteMany({ user: req.user._id, session: sessionId });
    return res.json({ ok: true });
  }
  const analysis = await findAnalysis(req.user._id, analysisId);
  await ChatMessage.deleteMany({ user: req.user._id, analysis: analysis ? analysis._id : null });
  res.json({ ok: true });
}
