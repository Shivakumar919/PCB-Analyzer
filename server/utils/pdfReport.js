// ---------------------------------------------------------------------------
// Builds the downloadable PDF analysis report with PDFKit.
// CHANGE: edit the layout / headings / colours in this one file.
// ---------------------------------------------------------------------------
import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';
import { UPLOAD_ROOT } from '../middleware/upload.js';

const SEVERITY_COLOR = { high: '#c0392b', medium: '#d68910', low: '#2e7d32' };

export function streamReport(analysis, user, res) {
  const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: 'PCB Analysis Report' } });
  doc.pipe(res);

  // Header
  doc.fontSize(22).fillColor('#0b5d3b').text('PCB Analysis Report', { align: 'left' });
  doc.moveDown(0.2).fontSize(10).fillColor('#555')
    .text(`Prepared for: ${user.name} (${user.email})`)
    .text(`File: ${analysis.originalName || analysis.imageFile}`)
    .text(`Generated: ${new Date().toLocaleString()}`);
  if (analysis.demo) {
    doc.moveDown(0.5).fillColor('#c0392b').text('NOTE: demo data - no real AI analysis was performed.');
  }
  doc.moveDown();

  // Board image (skip silently if the file is missing)
  const imgPath = path.join(UPLOAD_ROOT, 'pcb', analysis.imageFile);
  if (fs.existsSync(imgPath)) {
    try {
      doc.image(imgPath, { fit: [495, 240], align: 'center' });
      doc.moveDown();
    } catch {
      /* unsupported image data - continue without the picture */
    }
  }

  section(doc, 'Overview');
  doc.fontSize(11).fillColor('#222')
    .text(`Board type: ${analysis.boardType || 'n/a'}`)
    .text(`Quality score: ${analysis.qualityScore ?? 'n/a'} / 100`)
    .moveDown(0.5)
    .text(analysis.summary || 'No summary available.');

  section(doc, 'Detected components');
  if (analysis.components?.length) {
    analysis.components.forEach((c) =>
      doc.fontSize(11).fillColor('#222').text(`• ${c.name}  x${c.count ?? '?'}  (${c.location || 'location n/a'})`)
    );
  } else doc.fontSize(11).fillColor('#222').text('None detected.');

  section(doc, 'Possible issues');
  if (analysis.issues?.length) {
    analysis.issues.forEach((i) => {
      doc.fontSize(11).fillColor(SEVERITY_COLOR[i.severity] || '#222').text(`[${(i.severity || 'low').toUpperCase()}] ${i.title}`);
      doc.fontSize(10).fillColor('#333').text(i.detail || '').moveDown(0.4);
    });
  } else doc.fontSize(11).fillColor('#222').text('No issues reported.');

  section(doc, 'Recommendations');
  if (analysis.recommendations?.length) {
    analysis.recommendations.forEach((r) => doc.fontSize(11).fillColor('#222').text(`• ${r}`));
  } else doc.fontSize(11).fillColor('#222').text('None.');

  doc.end();
}

function section(doc, title) {
  doc.moveDown(0.8).fontSize(14).fillColor('#0b5d3b').text(title);
  doc.moveTo(doc.x, doc.y).lineTo(545, doc.y).strokeColor('#cfd8d3').stroke();
  doc.moveDown(0.4);
}
