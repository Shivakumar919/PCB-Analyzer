// ---------------------------------------------------------------------------
// PCB image upload + image delivery.
// Flow: POST /api/upload (saves file + creates an Analysis in "uploaded" state)
//       then POST /api/analyze to run the AI on it.
// ---------------------------------------------------------------------------
import path from 'path';
import fs from 'fs';
import Analysis from '../models/Analysis.js';
import { HttpError } from '../middleware/error.js';
import { UPLOAD_ROOT } from '../middleware/upload.js';

export async function uploadPcb(req, res) {
  if (!req.file) throw new HttpError(400, 'Please choose an image file (field name: "image")');

  const analysis = await Analysis.create({
    user: req.user._id,
    originalName: req.file.originalname,
    imageFile: req.file.filename,
    mimeType: req.file.mimetype,
  });
  res.status(201).json({ analysis });
}

// Authenticated image delivery - only the owner can fetch their board photo.
export async function getImage(req, res) {
  const analysis = await Analysis.findOne({ _id: req.params.id, user: req.user._id });
  if (!analysis) throw new HttpError(404, 'Image not found');

  const file = path.join(UPLOAD_ROOT, 'pcb', analysis.imageFile);
  if (!fs.existsSync(file)) throw new HttpError(404, 'Image file missing on server');
  res.type(analysis.mimeType || 'image/jpeg');
  fs.createReadStream(file).pipe(res);
}
