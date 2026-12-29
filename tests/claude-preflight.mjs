import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...process.env, ANTHROPIC_API_KEY: '' };
const run = (extra) => spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', 'bin/claude-preflight.ps1', ...extra], { cwd: root, encoding: 'utf8', env });

const r = run([]);
assert.equal(r.status, 0, r.stderr);
assert.match(r.stdout, /Claude auth: loggedIn=(True|False)/);
if (r.stdout.includes('loggedIn=False')) {
  assert.ok(r.stdout.includes('/login'));
  assert.ok(r.stdout.includes('Fallback'));
  assert.ok(r.stdout.includes('$env:ANTHROPIC_API_KEY'));
  assert.equal(run(['-Strict']).status, 2);
}

console.log('OK claude-preflight');
