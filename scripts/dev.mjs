// ---------------------------------------------------------------------------
// Zero-dependency concurrent dev runner for server + client.
// Run from repo root:  npm run dev
// ---------------------------------------------------------------------------
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, 'server', '.env');

if (!fs.existsSync(envFile)) {
  console.error('Missing server/.env. Run "npm run setup" first.');
  process.exit(1);
}

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function launch(name, cwd) {
  const child = spawn(npmCmd, ['run', 'dev'], {
    cwd,
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
  });

  const prefix = `[${name}] `;
  child.stdout.on('data', (chunk) => {
    process.stdout.write(chunk.toString().replace(/^/gm, prefix));
  });
  child.stderr.on('data', (chunk) => {
    process.stderr.write(chunk.toString().replace(/^/gm, prefix));
  });
  return child;
}

const server = launch('server', path.join(root, 'server'));
const client = launch('client', path.join(root, 'client'));

const shutdown = () => {
  server.kill();
  client.kill();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
