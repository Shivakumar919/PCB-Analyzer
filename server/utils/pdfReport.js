// ---------------------------------------------------------------------------
// Builds the downloadable PDF analysis report with PDFKit.
// CHANGE: edit the layout / headings / colours in this one file.
// ---------------------------------------------------------------------------
import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';
import { UPLOAD_ROOT } from '../middleware/upload.js';

const SEVERITY_COLOR = {
  critical: '#8e1b1b',
  high: '#c0392b',
  medium: '#d68910',
  low: '#2e7d32',
};

const PAGE_MARGIN = 50;
const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const CONTENT_RIGHT = A4_WIDTH - PAGE_MARGIN; // 545.28

function cleanText(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  const normalized = value.replace(/\s+/g, ' ').trim();
  return normalized.length ? normalized : fallback;
}

function ensureSpace(doc, neededHeight = 60) {
  if (doc.y + neededHeight > A4_HEIGHT - PAGE_MARGIN) {
    doc.addPage();
  }
}

export function streamReport(analysis = {}, user = {}, res) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="pcb-report-${cleanText(analysis.reportId || analysis.report_id, 'analysis')}.pdf"`
  );

  const doc = new PDFDocument({
    size: 'A4',
    margin: PAGE_MARGIN,
    info: {
      Title: 'PCB Analysis Report',
      Author: cleanText(user?.name, 'PCB Inspector'),
    },
  });

  doc.on('error', (err) => {
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to generate PDF report' });
    } else {
      res.destroy(err);
    }
  });

  doc.pipe(res);

  // Normalize schema fields with fallback to legacy flat fields
  const overview = analysis.overview || {};
  const preparedFor = analysis.preparedFor || analysis.prepared_for || user || {};
  const sourceFile = analysis.sourceFile || analysis.source_file || {};

  const boardType = cleanText(
    overview.board_type || overview.boardType || analysis.boardType,
    'n/a'
  );
  const boardSide = cleanText(overview.board_side || overview.boardSide, '');
  const qualityScore =
    overview.quality_score ?? overview.qualityScore ?? analysis.qualityScore ?? 'n/a';
  const isOperational =
    overview.is_operational ?? overview.isOperational ?? analysis.isOperational;
  const summary = cleanText(
    overview.summary || analysis.summary,
    'No summary available.'
  );

  const components = Array.isArray(analysis.detected_components)
    ? analysis.detected_components
    : Array.isArray(analysis.components)
      ? analysis.components
      : [];

  const issues = Array.isArray(analysis.issues) ? analysis.issues : [];

  const rawRecs = analysis.recommendations;
  const recommendations = Array.isArray(rawRecs)
    ? rawRecs
    : Array.isArray(rawRecs?.actions)
      ? rawRecs.actions
      : [];

  const displayName = cleanText(preparedFor.name, 'User');
  const displayEmail = cleanText(preparedFor.email, 'n/a');
  const fileName = cleanText(
    sourceFile.filename || analysis.originalName || analysis.imageFile,
    'n/a'
  );
  const generatedAt = analysis.generated_at || analysis.generatedAt
    ? new Date(analysis.generated_at || analysis.generatedAt).toLocaleString()
    : new Date().toLocaleString();

  // Header
  doc.fontSize(22).fillColor('#0b5d3b').text('PCB Analysis Report', { align: 'left' });
  doc
    .moveDown(0.25)
    .fontSize(10)
    .fillColor('#555')
    .text(`Prepared for: ${displayName} (${displayEmail})`)
    .text(`File: ${fileName}`)
    .text(`Generated: ${generatedAt}`);

  if (analysis.demo) {
    doc
      .moveDown(0.5)
      .fillColor('#c0392b')
      .text('NOTE: demo data - no real AI analysis was performed.');
  }

  if (rawRecs?.do_not_power_on) {
    doc
      .moveDown(0.5)
      .fillColor('#8e1b1b')
      .text('SAFETY WARNING: Do not power on this board.');
  }

  doc.moveDown();

  // Board image (skip silently if missing or unreadable)
  const imageFile = cleanText(sourceFile.filename || analysis.imageFile, '');
  if (imageFile) {
    const imgPath = path.join(UPLOAD_ROOT, 'pcb', imageFile);
    if (fs.existsSync(imgPath)) {
      try {
        ensureSpace(doc, 260);
        doc.image(imgPath, { fit: [495, 240], align: 'center' });
        doc.moveDown();
      } catch {
        /* unsupported image data - continue without the picture */
      }
    }
  }

  // Overview
  section(doc, 'Overview');
  doc
    .fontSize(11)
    .fillColor('#222')
    .text(`Board type: ${boardType}${boardSide ? ` (${boardSide} side)` : ''}`)
    .text(`Quality score: ${qualityScore} / 100`);

  if (typeof isOperational === 'boolean') {
    doc.text(`Operational: ${isOperational ? 'Yes' : 'No'}`);
  }

  doc.moveDown(0.5).text(summary);

  // Detected components
  section(doc, 'Detected components');
  if (components.length) {
    components.forEach((c) => {
      ensureSpace(doc, 24);
      const name = cleanText(c.type || c.name, 'Unknown component');
      const count = c.count ?? '?';
      const location = cleanText(c.location, 'location n/a');
      const condition = cleanText(c.condition, '');
      const conditionSuffix = condition ? ` • condition: ${condition}` : '';
      doc
        .fontSize(11)
        .fillColor('#222')
        .text(`• ${name}  x${count}  (${location}${conditionSuffix})`);
    });
  } else {
    doc.fontSize(11).fillColor('#222').text('None detected.');
  }

  // Possible issues
  section(doc, 'Possible issues');
  if (issues.length) {
    issues.forEach((issue) => {
      ensureSpace(doc, 48);
      const severity = cleanText(issue.severity, 'low').toLowerCase();
      const title = cleanText(issue.title, 'Unspecified issue');
      const detail = cleanText(issue.description || issue.detail, '');
      const area = cleanText(issue.affected_area || issue.affectedArea, '');

      doc
        .fontSize(11)
        .fillColor(SEVERITY_COLOR[severity] || '#222')
        .text(`[${severity.toUpperCase()}] ${title}`);

      if (area) {
        doc.fontSize(9.5).fillColor('#666').text(`Area: ${area}`);
      }
      if (detail) {
        doc.fontSize(10).fillColor('#333').text(detail);
      }
      doc.moveDown(0.45);
    });
  } else {
    doc.fontSize(11).fillColor('#222').text('No issues reported.');
  }

  // Recommendations
  section(doc, 'Recommendations');
  if (recommendations.length) {
    recommendations.forEach((rec, index) => {
      ensureSpace(doc, 26);
      const text =
        typeof rec === 'string'
          ? cleanText(rec)
          : cleanText(rec.action || rec.text);
      const priority =
        typeof rec === 'object' && rec?.priority != null ? rec.priority : index + 1;

      if (text) {
        doc
          .fontSize(11)
          .fillColor('#222')
          .text(`• ${typeof rec === 'object' ? `[P${priority}] ` : ''}${text}`);
      }
    });
  } else {
    doc.fontSize(11).fillColor('#222').text('None.');
  }

  doc.end();
}

function section(doc, title) {
  ensureSpace(doc, 42);
  doc.moveDown(0.8).fontSize(14).fillColor('#0b5d3b').text(title);
  doc.moveTo(doc.x, doc.y).lineTo(CONTENT_RIGHT, doc.y).strokeColor('#cfd8d3').stroke();
  doc.moveDown(0.4);
}