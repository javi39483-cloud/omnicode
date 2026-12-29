import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...process.env, DEEPSEEK_API_KEY: '', DASHSCOPE_API_KEY: '', ANTHROPIC_API_KEY: '', OPENAI_API_KEY: 'x' };
const run = (file, args) => spawnSync(process.execPath, [file, ...args], { cwd: root, encoding: 'utf8', env });

function routerRec(task, profile) {
  const args = profile ? ['--task', task, '--profile', profile] : ['--task', task];
  const r = spawnSync(process.execPath, ['core/src/router.mjs', ...args], { cwd: root, encoding: 'utf8', env });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout).recommendation;
}
const cfgProfile = JSON.parse(fs.readFileSync(path.join(root, 'omnicode.config.json'), 'utf8')).routing.profile;
const coding = routerRec('coding_deep', cfgProfile);
const plan = routerRec('plan_review', cfgProfile);
assert.ok(coding && plan, `se esperaba recomendacion para perfil ${cfgProfile}`);

let r = run('core/src/bridge.mjs', ['--target', 'all']);
assert.equal(r.status, 0, r.stderr);
const gen = JSON.parse(fs.readFileSync(path.join(root, 'adapters/opencode/generated-opencode.json'), 'utf8'));
assert.equal(gen._omnicode.routingResolved.coding_deep.recommendation.provider, coding.provider);
assert.equal(gen.agent.build.model, `${coding.provider}/${coding.model}`);
assert.equal(gen.agent.plan.model, `${plan.provider}/${plan.model}`);

const qwen = JSON.parse(fs.readFileSync(path.join(root, 'adapters/qwen-code/settings.omnicode.example.json'), 'utf8'));
assert.equal(qwen.modelRouting.resolved.plan_review.recommendation.provider, plan.provider);
assert.equal(qwen.recommendedUsage.headless, 'qwen "<task>"');

const menuCoding = routerRec('coding_deep');
r = run('core/src/menu.mjs', ['--headless']);
assert.equal(r.status, 0, r.stderr);
const menu = JSON.parse(r.stdout);
assert.equal(menu.status.routing.recommendation.provider, menuCoding.provider);
assert.deepEqual(menu.status.routing.byEngine.claude, menuCoding.provider === 'anthropic' ? ['--model', menuCoding.model] : []);
assert.deepEqual(menu.status.routing.byEngine.opencode, ['--model', `${menuCoding.provider}/${menuCoding.model}`]);

console.log('OK enforcement');
