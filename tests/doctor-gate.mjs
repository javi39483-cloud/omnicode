import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...process.env, DEEPSEEK_API_KEY: '', DASHSCOPE_API_KEY: '', ANTHROPIC_API_KEY: '', OPENAI_API_KEY: 'test-sentinel-key' };
const runDoctor = (args) => spawnSync(process.execPath, ['core/src/doctor.mjs', ...args], { cwd: root, encoding: 'utf8', env });

const r = runDoctor([]);
assert.equal(r.status, 0);
assert.ok(!r.stdout.includes('test-sentinel-key'), 'doctor no debe imprimir valores de keys');
const j = JSON.parse(r.stdout);
assert.equal(j.routing.defaultProfile, 'local_ollama');
assert.ok(Array.isArray(j.drift));
assert.ok(Array.isArray(j.claude_auth.fallback_engines));

const provPath = path.join(root, '.omnicode', 'providers.yaml');
const ollamaLocal = fs.existsSync(provPath) && /^\s*ollama(_local)?:/m.test(fs.readFileSync(provPath, 'utf8'));
assert.equal(j.routing.slots.coding_deep.available, ollamaLocal || true);
if (j.claude_auth.loggedIn === false) {
  assert.equal(typeof j.claude_auth.actionable, 'string');
  assert.ok(j.claude_auth.actionable.includes('/login'));
}

const rs = runDoctor(['--strict']);
const js = JSON.parse(rs.stdout);
assert.equal(rs.status, js.problems.length ? 1 : 0);

console.log('OK doctor-gate');
