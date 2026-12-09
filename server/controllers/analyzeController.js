// ---------------------------------------------------------------------------
// Runs the AI analysis on an uploaded PCB image, stores the structured result,
// and creates/updates the corresponding ChatSession & ChatMessages for History.
// ---------------------------------------------------------------------------
import path from 'path';
import Analysis from '../models/Analysis.js';
import ChatSession from '../models/ChatSession.js';
import ChatMessage from '../models/ChatMessage.js';
import { HttpError } from '../middleware/error.js';
import { UPLOAD_ROOT } from '../middleware/upload.js';
import { analyzeImage } from '../utils/gemini.js';
import { buildAnalysisPrompt } from '../utils/prompts.js';

const clampScore = (n) => (Number.isFinite(Number(n)) ? Math.max(0, Math.min(100, Math.round(Number(n)))) : undefined);
const SEVERITIES = ['low', 'medium', 'high'];

export async function analyze(req, res) {
  const { analysisId, prompt, sessionId } = req.body;
  if (!analysisId) throw new HttpError(400, 'analysisId is required (upload an image first)');

  const analysis = await Analysis.findOne({ _id: analysisId, user: req.user._id });
  if (!analysis) throw new HttpError(404, 'Analysis not found');

  try {
    const result = await analyzeImage({
      filePath: path.join(UPLOAD_ROOT, 'pcb', analysis.imageFile),
      mimeType: analysis.mimeType || 'image/jpeg',
      prompt: buildAnalysisPrompt(prompt),
    });

    // Defensive mapping: never trust AI output shape blindly.
    analysis.boardType = String(result.boardType || '');
    analysis.summary = String(result.summary || '');
    analysis.components = (Array.isArray(result.components) ? result.components : []).map((c) => ({
      name: String(c.name || 'Unknown'),
      count: Number.isFinite(Number(c.count)) ? Number(c.count) : undefined,
      location: c.location ? String(c.location) : undefined,
    }));
    analysis.issues = (Array.isArray(result.issues) ? result.issues : []).map((i) => ({
      severity: SEVERITIES.includes(String(i.severity).toLowerCase()) ? String(i.severity).toLowerCase() : 'low',
      title: String(i.title || 'Issue'),
      detail: String(i.detail || ''),
    }));
    analysis.recommendations = (Array.isArray(result.recommendations) ? result.recommendations : []).map(String);
    analysis.qualityScore = clampScore(result.qualityScore);
    analysis.demo = Boolean(result.demo);
    analysis.status = 'analyzed';
    analysis.errorMessage = undefined;
    await analysis.save();

    const suggestedTitle = (
      (analysis.boardType && !analysis.demo ? analysis.boardType : analysis.originalName) || 'PCB Inspection'
    ).slice(0, 140);

    let session = null;
    if (sessionId) {
      session = await ChatSession.findOne({ _id: sessionId, user: req.user._id });
    }
    if (!session) {
      session = await ChatSession.findOne({ user: req.user._id, analysis: analysis._id });
    }

    if (session) {
      session.kind = 'analysis';
      session.analysis = analysis._id;
      session.lastMessageAt = new Date();
      if (!session.title || session.title === 'New PCB Chat') session.title = suggestedTitle;
      await session.save();
    } else {
      session = await ChatSession.create({
        user: req.user._id,
        title: suggestedTitle,
        kind: 'analysis',
        analysis: analysis._id,
        lastMessageAt: new Date(),
      });
    }

    const userText =
      typeof prompt === 'string' && prompt.trim()
        ? prompt.trim()
        : `Analyze PCB image: ${analysis.originalName || 'uploaded board'}`;

    const [userMsg, modelMsg] = await ChatMessage.create([
      {
        user: req.user._id,
        session: session._id,
        analysis: analysis._id,
        attachmentAnalysis: analysis._id,
        kind: 'text',
        role: 'user',
        text: userText,
      },
      {
        user: req.user._id,
        session: session._id,
        analysis: analysis._id,
        attachmentAnalysis: analysis._id,
        kind: 'analysis',
        role: 'model',
        text: analysis.summary || 'PCB inspection complete.',
      },
    ]);

    const populatedSession = await ChatSession.findById(session._id).populate(
      'analysis',
      'originalName boardType qualityScore status demo createdAt'
    );

    res.json({
      analysis,
      session: populatedSession,
      messages: [
        { ...userMsg.toObject(), attachmentAnalysis: analysis },
        { ...modelMsg.toObject(), attachmentAnalysis: analysis },
      ],
    });
  } catch (err) {
    analysis.status = 'failed';
    analysis.errorMessage = err.message;
    await analysis.save();
    throw err; // central handler returns the message to the client
  }
}

export async function getAnalysis(req, res) {
  const analysis = await Analysis.findOne({ _id: req.params.id, user: req.user._id });
  if (!analysis) throw new HttpError(404, 'Analysis not found');
  const session = await ChatSession.findOne({ user: req.user._id, analysis: analysis._id }).select('_id title');
  res.json({ analysis, sessionId: session?._id || null });
}
