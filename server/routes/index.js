// ---------------------------------------------------------------------------
// All API routes in one place. Mounted at /api in app.js.
// CHANGE: add a new endpoint by adding a controller function and one line here.
// ---------------------------------------------------------------------------
import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { uploadPcb, uploadAvatar } from '../middleware/upload.js';
import { asyncHandler as h } from '../middleware/error.js';

import * as auth from '../controllers/authController.js';
import * as up from '../controllers/uploadController.js';
import * as an from '../controllers/analyzeController.js';
import * as insp from '../controllers/inpectioncontrol.js';
import * as chat from '../controllers/chatController.js';
import * as hist from '../controllers/historyController.js';
import * as rep from '../controllers/reportController.js';
import * as prof from '../controllers/profileController.js';

const r = Router();

// Public
r.post('/signup', h(auth.signup));
r.post('/login', h(auth.login));

// Everything below needs a valid JWT
r.use(protect);

r.get('/me', h(auth.me));

r.post('/upload', uploadPcb.single('image'), h(up.uploadPcb));
r.get('/image/:id', h(up.getImage));

r.post('/analyze', h(an.analyze));
r.get('/analysis/:id', h(an.getAnalysis));

r.post('/inspections', h(insp.createInspection));

r.get('/history', h(hist.listHistory));
r.get('/history/:id', h(hist.getSession));
r.patch('/history/:id', h(hist.renameSession));
r.delete('/history/:id', h(hist.deleteSession));

r.post('/chat', h(chat.sendMessage));
r.get('/chat', h(chat.getHistory));
r.delete('/chat', h(chat.clearHistory));

r.get('/reports', h(rep.listReports));
r.get('/download/:id', h(rep.downloadReport));
r.delete('/reports/:id', h(rep.deleteReport));

r.get('/profile', h(prof.getProfile));
r.put('/profile', h(prof.updateProfile));
r.post('/profile/avatar', uploadAvatar.single('avatar'), h(prof.uploadAvatar));
r.get('/profile/avatar', h(prof.getAvatar));

export default r;