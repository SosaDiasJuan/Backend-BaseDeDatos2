import { build } from 'esbuild';
import { cp, mkdir, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const backend = path.resolve(root, '..');
const frontend = path.resolve(root, '../../Frontend-BaseDeDatos2');
const generated = path.join(root, 'generated');

function run(command, args, cwd, env = process.env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, env, stdio: 'inherit', shell: process.platform === 'win32' });
    child.once('error', reject);
    child.once('exit', (code) => code === 0 ? resolve() : reject(new Error(`${command} termino con codigo ${code}`)));
  });
}

await rm(generated, { recursive: true, force: true });
await mkdir(path.join(generated, 'frontend'), { recursive: true });

await run('npm', ['run', 'build'], frontend, {
  ...process.env,
  VITE_API_URL: '/api',
});

await cp(path.join(frontend, 'dist'), path.join(generated, 'frontend'), { recursive: true });

await build({
  entryPoints: [path.join(root, 'src/server-entry.js')],
  outfile: path.join(generated, 'server.cjs'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  external: ['mysql2', 'express', 'cors', 'dotenv', 'jsonwebtoken'],
  sourcemap: false,
});

console.log('Frontend y backend preparados para empaquetar.');
