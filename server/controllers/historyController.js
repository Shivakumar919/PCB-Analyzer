// ---------------------------------------------------------------------------
// History controller - manages persistent ChatGPT-style conversation sessions
// (both PCB image analyses and general PCB technical chat threads).
// ---------------------------------------------------------------------------
import fs from 'fs';
import path from 'path';
import Analysis from '../models/Analysis.js';
import ChatSession from '../models/ChatSession.js';
import ChatMessage from '../models/ChatMessage.js';
import { HttpError } from '../middleware/error.js';
import { UPLOAD_ROOT } from '../middleware/upload.js';

// Backfills any legacy analyzed boards that do not yet have a ChatSession.
async function syncLegacyAnalyses(userId) {
  const analyses = await Analysis.find({ user: userId, status: 'analyzed' }).sort({ createdAt: -1 }).limit(100);
  if (!analyses.length) return;

  const existing = await ChatSession.find({ user: userId, analysis: { $in: analyses.map((a) => a._id) } }).select('analysis');
  const linkedIds = new Set(existing.map((s) => String(s.analysis)));

  const missing = analyses.filter((a) => !linkedIds.has(String(a._id)));
  for (const a of missing) {
    const title = (a.boardType && !a.demo ? a.boardType : a.originalName) || 'PCB Inspection';
    const session = await ChatSession.create({
      user: userId,
      title: title.slice(0, 140),
      kind: 'analysis',
      analysis: a._id,
      lastMessageAt: a.updatedAt || a.createdAt || new Date(),
    });

    await ChatMessage.create([
      {
        user: userId,
        session: session._id,
        analysis: a._id,
        attachmentAnalysis: a._id,
        kind: 'text',
        role: 'user',
        text: `Analyze PCB image: ${a.originalName || 'uploaded board'}`,
        createdAt: a.createdAt,
      },
      {
        user: userId,
        session: session._id,
        analysis: a._id,
        attachmentAnalysis: a._id,
        kind: 'analysis',
        role: 'model',
        text: a.summary || 'PCB analysis complete.',
        createdAt: a.updatedAt || a.createdAt,
      },
    ]);
  }
}

export async function listHistory(req, res) {
  await syncLegacyAnalyses(req.user._id);

  const q = String(req.query.q || '').trim().toLowerCase();
  const sessions = await ChatSession.find({ user: req.user._id })
    .sort({ lastMessageAt: -1, createdAt: -1 })
    .populate('analysis', 'originalName boardType qualityScore status demo createdAt')
    .limit(200);

  const filtered = q
    ? sessions.filter((s) => {
        const hay = `${s.title} ${s.analysis?.originalName || ''} ${s.analysis?.boardType || ''}`.toLowerCase();
        return hay.includes(q);
      })
    : sessions;

  res.json({ sessions: filtered });
}

export async function getSession(req, res) {
  const session = await ChatSession.findOne({ _id: req.params.id, user: req.user._id }).populate('analysis');
  if (!session) throw new HttpError(404, 'Conversation not found');

  const messages = await ChatMessage.find({ user: req.user._id, session: session._id })
    .sort({ createdAt: 1 })
    .populate('attachmentAnalysis')
    .limit(500);

  res.json({ session, messages });
}

export async function renameSession(req, res) {
  const title = String(req.body.title || '').trim();
  if (!title) throw new HttpError(400, 'Title is required');

  const session = await ChatSession.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { title: title.slice(0, 140) },
    { returnDocument: 'after' }
  ).populate('analysis', 'originalName boardType qualityScore status demo createdAt');

  if (!session) throw new HttpError(404, 'Conversation not found');
  res.json({ session });
}

export async function deleteSession(req, res) {
  const session = await ChatSession.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!session) throw new HttpError(404, 'Conversation not found');

  await ChatMessage.deleteMany({ user: req.user._id, session: session._id });

  if (session.analysis && req.query.keepAnalysis !== 'true') {
    const otherRefs = await ChatSession.countDocuments({ user: req.user._id, analysis: session.analysis });
    if (otherRefs === 0) {
      const deleted = await Analysis.findOneAndDelete({ _id: session.analysis, user: req.user._id });
      if (deleted?.imageFile) {
        fs.promises.unlink(path.join(UPLOAD_ROOT, 'pcb', deleted.imageFile)).catch(() => {});
      }
    }
  }

  res.json({ ok: true });
}
