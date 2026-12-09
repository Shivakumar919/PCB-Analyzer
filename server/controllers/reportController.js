// ---------------------------------------------------------------------------
// Reports = analyses that finished. List them, download as PDF, or delete.
// ---------------------------------------------------------------------------
import Analysis from '../models/Analysis.js';
import ChatMessage from '../models/ChatMessage.js';
import ChatSession from '../models/ChatSession.js';
import fs from 'fs';
import path from 'path';
import { HttpError } from '../middleware/error.js';
import { streamReport } from '../utils/pdfReport.js';
import { UPLOAD_ROOT } from '../middleware/upload.js';

export async function listReports(req, res) {
  const reports = await Analysis.find({ user: req.user._id, status: 'analyzed' })
    .sort({ createdAt: -1 })
    .select('originalName boardType summary qualityScore issues components demo createdAt');

  const sessions = await ChatSession.find({
    user: req.user._id,
    analysis: { $in: reports.map((r) => r._id) },
  }).select('_id analysis');
  const sessionByAnalysis = new Map(sessions.map((s) => [String(s.analysis), s._id]));

  const enriched = reports.map((r) => ({
    ...r.toObject(),
    sessionId: sessionByAnalysis.get(String(r._id)) || null,
    issueCount: r.issues?.length || 0,
    componentCount: r.components?.reduce((sum, c) => sum + (Number(c.count) || 1), 0) || 0,
  }));

  res.json({ reports: enriched });
}

export async function downloadReport(req, res) {
  const analysis = await Analysis.findOne({ _id: req.params.id, user: req.user._id, status: 'analyzed' });
  if (!analysis) throw new HttpError(404, 'Report not found (analyse the image first)');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="pcb-report-${analysis._id}.pdf"`);
  streamReport(analysis, req.user, res);
}

export async function deleteReport(req, res) {
  const analysis = await Analysis.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!analysis) throw new HttpError(404, 'Report not found');

  await ChatMessage.deleteMany({ user: req.user._id, analysis: analysis._id });
  await ChatSession.deleteMany({ user: req.user._id, analysis: analysis._id });
  const file = path.join(UPLOAD_ROOT, 'pcb', analysis.imageFile);
  fs.promises.unlink(file).catch(() => {}); // best effort
  res.json({ ok: true });
}
