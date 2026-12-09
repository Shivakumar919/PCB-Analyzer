// ---------------------------------------------------------------------------
// File upload handling with Multer.
//  - uploadPcb:    PCB images   -> server/uploads/pcb
//  - uploadAvatar: profile pics -> server/uploads/avatars
// CHANGE: allowed file types / size limit are set below.
// ---------------------------------------------------------------------------
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_ROOT = path.join(__dirname, '..', 'uploads');

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp']; // CHANGE: add types here
const maxBytes = () => (Number(process.env.MAX_UPLOAD_MB) || 10) * 1024 * 1024;

function makeUploader(subfolder) {
  const dir = path.join(UPLOAD_ROOT, subfolder);
  fs.mkdirSync(dir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, dir),
    // Random file names so users cannot guess or overwrite each other's files.
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`);
    },
  });

  return multer({
    storage,
    limits: { fileSize: maxBytes() },
    fileFilter: (_req, file, cb) => {
      if (ALLOWED.includes(file.mimetype)) return cb(null, true);
      cb(new Error('Only JPG, PNG or WEBP images are allowed'));
    },
  });
}

export const uploadPcb = makeUploader('pcb');
export const uploadAvatar = makeUploader('avatars');
