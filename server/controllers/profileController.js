// ---------------------------------------------------------------------------
// Profile page: view/update name, upload + fetch profile picture, stats.
// ---------------------------------------------------------------------------
import fs from 'fs';
import path from 'path';
import User from '../models/User.js';
import Analysis from '../models/Analysis.js';
import { HttpError } from '../middleware/error.js';
import { UPLOAD_ROOT } from '../middleware/upload.js';
import { publicUser } from './authController.js';
import { isDemoMode } from '../utils/gemini.js';

export async function getProfile(req, res) {
  const analyses = await Analysis.countDocuments({ user: req.user._id, status: 'analyzed' });
  res.json({
    user: publicUser(req.user),
    stats: { analyses },
    ai: { demo: isDemoMode(), model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' },
  });
}

export async function updateProfile(req, res) {
  const { name } = req.body;
  if (!name || !name.trim()) throw new HttpError(400, 'Name is required');
  req.user.name = name.trim();
  await req.user.save();
  res.json({ user: publicUser(req.user) });
}

export async function uploadAvatar(req, res) {
  if (!req.file) throw new HttpError(400, 'Please choose an image (field name: "avatar")');
  const user = await User.findById(req.user._id);

  // Remove the old picture so files do not pile up.
  if (user.avatar) fs.promises.unlink(path.join(UPLOAD_ROOT, 'avatars', user.avatar)).catch(() => {});
  user.avatar = req.file.filename;
  await user.save();
  res.json({ user: publicUser(user) });
}

export async function getAvatar(req, res) {
  if (!req.user.avatar) throw new HttpError(404, 'No avatar');
  const file = path.join(UPLOAD_ROOT, 'avatars', req.user.avatar);
  if (!fs.existsSync(file)) throw new HttpError(404, 'Avatar file missing');
  res.sendFile(file);
}
