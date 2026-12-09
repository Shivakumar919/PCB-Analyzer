// ---------------------------------------------------------------------------
// Zero-dependency local setup helper:
//  - Creates server/.env from server/.env.example with a secure random JWT_SECRET
//    if server/.env does not already exist.
//  - Ensures client/node_modules and server/node_modules are present (runs npm
//    install if missing).
// ---------------------------------------------------------------------------
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverDir = path.join(root, 'server');
const clientDir = path.join(root, 'client');
const envExample = path.join(serverDir, '.env.example');
const envFile = path.join(serverDir, '.env');

if (!fs.existsSync(envFile)) {
  let content = fs.readFileSync(envExample, 'utf8');
  const secret = crypto.randomBytes(48).toString('hex');
  content = content.replace('JWT_SECRET=your_jwt_secret', `JWT_SECRET=${secret}`);
  fs.writeFileSync(envFile, content, 'utf8');
  console.log('Created server/.env with a generated JWT_SECRET (using local MongoDB by default).');
} else {
  console.log('server/.env already exists — keeping existing configuration.');
}

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

for (const [label, dir] of [
  ['server', serverDir],
  ['client', clientDir],
]) {
  if (!fs.existsSync(path.join(dir, 'node_modules'))) {
    console.log(`Installing ${label} dependencies...`);
    const res = spawnSync(npmCmd, ['install'], { cwd: dir, stdio: 'inherit', shell: process.platform === 'win32' });
    if (res.status !== 0) process.exit(res.status || 1);
  } else {
    console.log(`${label}/node_modules already installed.`);
  }
}

console.log('\nLocal setup complete! Next steps:');
console.log('  1. Ensure MongoDB is running locally (or set MongoDB Atlas MONGO_URI in server/.env).');
console.log('  2. Optional: add GEMINI_API_KEY in server/.env for real AI PCB analysis (runs in Demo Mode without it).');
console.log('  3. Run: npm run dev');
