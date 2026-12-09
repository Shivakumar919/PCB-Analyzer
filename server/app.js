// ---------------------------------------------------------------------------
// PCB Analyzer AI - server entry point.
// Start with:  npm run dev   (auto-restart)   or   npm start
// ---------------------------------------------------------------------------
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

import { connectDB, isDbConnected } from './config/db.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';
import { isDemoMode } from './utils/gemini.js';

const app = express();

// CORS: allow React dev server (localhost & 127.0.0.1). CHANGE: add more origins in CLIENT_URL.
const defaultOrigins = 'http://localhost:5173,http://127.0.0.1:5173';
const origins = (process.env.CLIENT_URL || defaultOrigins)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({ origin: origins }));
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) =>
  res.json({
    ok: true,
    dbConnected: isDbConnected(),
    demoAI: isDemoMode(),
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  })
);
app.use('/api', routes);

// OPTIONAL PRODUCTION MODE: if you run `npm run build` in /client, the server will
// also serve the built React app, so one process hosts everything.
const dist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith('your_')) {
    throw new Error('JWT_SECRET is missing. Copy server/.env.example to server/.env and fill it in.');
  }
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    if (isDemoMode()) console.log('AI is in DEMO mode (no GEMINI_API_KEY). Add one to server/.env for real analysis.');
  });
}

start().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});

export default app;
