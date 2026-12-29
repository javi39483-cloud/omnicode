import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NO_KEYS = { DEEPSEEK_API_KEY: '', DASHSCOPE_API_KEY: '', ANTHROPIC_API_KEY: '', OPENAI_API_KEY: '' };

function runRouter(args, extraEnv = {}) {
  return spawnSync(process.execPath, ['core/src/router.mjs', ...args], {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, ...NO_KEYS, ...extraEnv },
  });
}
function parse(r) { assert.equal(r.status === 0 || r.status === 2, true, r.stderr); return JSON.parse(r.stdout); }

// 1. Solo OPENAI: coding_deep/balanced debe recomendar openai (fallback agregado), no deepseek
let j = parse(runRouter(['--task', 'coding_deep', '--profile', 'balanced'], { OPENAI_API_KEY: 'x' }));
assert.equal(j.recommendation.provider, 'openai');
assert.equal(j.preferred[0].provider, 'deepseek');
assert.equal(j.auto.max_seconds_per_task, 600);

// 2. Alias documentados + sin ninguna key: fim -> fim_completion, recommendation null, --strict exit 2
j = parse(runRouter(['--task', 'fim', '--profile', 'balanced']));
assert.equal(j.task, 'fim_completion');
assert.equal(j.requestedTask, 'fim');
assert.equal(j.recommendation, null);
const strict = runRouter(['--task', 'fim', '--profile', 'balanced', '--strict']);
assert.equal(strict.status, 2);

// 3. Alias plan -> plan_review con OPENAI
j = parse(runRouter(['--task', 'plan', '--profile', 'balanced'], { OPENAI_API_KEY: 'x' }));
assert.equal(j.task, 'plan_review');

// 4. Ollama local: solo si providers.yaml local define ollama (en este workspace sí: ollama_local)
const prov = fs.existsSync(path.join(root, '.omnicode', 'providers.yaml'))
  ? fs.readFileSync(path.join(root, '.omnicode', 'providers.yaml'), 'utf8') : '';
if (/^\s*ollama(_local)?:/m.test(prov)) {
  j = parse(runRouter(['--task', 'plan_review']));
  assert.equal(j.recommendation.provider, 'ollama');
}

console.log('OK router-availability');
