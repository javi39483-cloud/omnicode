import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function run(cmd) {
  return execSync(cmd, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

const routerList = JSON.parse(run('node core/src/router.mjs --list'));
assert.ok(Array.isArray(routerList.profiles) && routerList.profiles.includes('balanced'));
assert.ok(Array.isArray(routerList.slots) && routerList.slots.includes('coding_strong'));

const route = JSON.parse(run('node core/src/router.mjs --task quick_edit --profile low_cost'));
assert.equal(route.profile, 'low_cost');
assert.equal(route.task, 'quick_edit');
assert.ok(route.recommendation && route.recommendation.provider);

const bridge = JSON.parse(run('node core/src/bridge.mjs --target all'));
assert.equal(bridge.ok, true);
assert.equal(bridge.detected.opencode, true);
assert.equal(bridge.detected.qwen_code, true);
assert.ok(fs.existsSync(path.join(root, 'adapters/opencode/generated-opencode.json')));
assert.ok(fs.existsSync(path.join(root, 'adapters/qwen-code/settings.omnicode.example.json')));

const loader = JSON.parse(run('node core/src/loader.mjs --out core/manifest.json'));
assert.equal(loader.ok, true);
assert.ok(loader.counts.agents >= 2);
assert.ok(loader.counts.workflows >= 2);
assert.ok(loader.counts.skills >= 6);
assert.ok(loader.counts.commands >= 4);
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'core/manifest.json'), 'utf8'));
assert.equal(manifest.engines.opencode.detected, true);
assert.equal(manifest.engines.qwen_code.detected, true);
assert.ok(fs.existsSync(path.join(root, '.opencode/commands/plan.md')));
assert.ok(fs.existsSync(path.join(root, 'adapters/qwen-code/commands/review.md')));
assert.ok(Array.isArray(manifest.shared.memory) && manifest.shared.memory.length >= 1);
assert.ok(Array.isArray(manifest.shared.decisions) && manifest.shared.decisions.length >= 1);

console.log('SMOKE OK', { router: route.recommendation, counts: loader.counts });
