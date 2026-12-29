#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..', '..');
const has = (p) => fs.existsSync(path.join(root, p));
const which = (cmd) => { try { execSync(process.platform === 'win32' ? `where ${cmd}` : `which ${cmd}`, {stdio:'ignore'}); return true; } catch { return false; } };
const env = (n) => Boolean(process.env[n]);
const claudeAuth = () => {
  if (env('ANTHROPIC_API_KEY')) return { loggedIn: true, via: 'ANTHROPIC_API_KEY' };
  try {
    // claude puede salir con código != 0 cuando no hay sesión: leemos igual
    const r = spawnSync('claude', ['auth', 'status'], { encoding: 'utf8', timeout: 8000 });
    const out = (r.stdout || '') + (r.stderr || '');
    const m = out.match(/\{[\s\S]*\}/);
    if (m) { const j = JSON.parse(m[0]); return { loggedIn: Boolean(j.loggedIn), via: j.authMethod || 'none' }; }
  } catch {}
  return { loggedIn: false, via: 'unknown' };
};

const report = {
  name: 'omnicode-doctor',
  ok: true,
  engines: {
    opencode_cli: which('opencode'),
    claude_cli: which('claude'),
    qwen_cli: which('qwen')
  },
  claude_auth: claudeAuth(),
  tools: {
    node: which('node'),
    git: which('git')
  },
  upstreams: {
    opencode: has('upstreams/opencode/.git'),
    qwen_code: has('upstreams/qwen-code/.git')
  },
  config: {
    omnicode_config: has('omnicode.config.json'),
    opencode_json: has('opencode.json'),
    model_profiles: has('.omnicode/model-profiles.yaml'),
    providers_example: has('.omnicode/providers.example.yaml'),
    providers_local: has('.omnicode/providers.yaml')
  },
  keys: {
    DEEPSEEK_API_KEY: env('DEEPSEEK_API_KEY'),
    DASHSCOPE_API_KEY: env('DASHSCOPE_API_KEY'),
    ANTHROPIC_API_KEY: env('ANTHROPIC_API_KEY'),
    OPENAI_API_KEY: env('OPENAI_API_KEY')
  },
  artifacts: {
    manifest: has('core/manifest.json'),
    bridge_opencode: has('adapters/opencode/generated-opencode.json'),
    bridge_qwen: has('adapters/qwen-code/settings.omnicode.example.json'),
    commands: has('commands/plan.md') && has('commands/build.md')
  }
};

const strict = process.argv.includes('--strict');
function routerFor(task) {
  try {
    const r = spawnSync(process.execPath, [path.join(root, 'core', 'src', 'router.mjs'), '--task', task], { encoding: 'utf8', timeout: 15000 });
    const m = (r.stdout || '').match(/\{[\s\S]*\}/);
    return m ? JSON.parse(m[0]) : null;
  } catch { return null; }
}
const activeProfile = (() => {
  try { return fs.readFileSync(path.join(root, '.omnicode', 'model-profiles.yaml'), 'utf8').match(/^default:\s*(\S+)/m)?.[1] || 'balanced'; }
  catch { return 'balanced'; }
})();
const routing = { defaultProfile: activeProfile, slots: {} };
for (const t of ['plan_review', 'coding_deep', 'quick_edit', 'search_summarize', 'fim_completion']) {
  const rr = routerFor(t);
  routing.slots[t] = { available: Boolean(rr?.recommendation), recommendation: rr?.recommendation || null };
}
report.routing = routing;

function relDrift(srcRel, destRel) {
  const s = path.join(root, srcRel), d = path.join(root, destRel);
  if (!fs.existsSync(s)) return null;
  if (!fs.existsSync(d)) return { file: destRel, state: 'missing' };
  return fs.readFileSync(s).equals(fs.readFileSync(d)) ? null : { file: destRel, state: 'stale' };
}
const drift = [];
{
  const pairs = [];
  for (const f of ['AGENTS.md', 'CLAUDE.md', '.mcp.json']) pairs.push([f, f]);
  const walk = (dir, rel) => {
    if (!fs.existsSync(path.join(root, dir))) return;
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const r = `${rel}/${e.name}`;
      if (e.isDirectory()) walk(`${dir}/${e.name}`, r);
      else pairs.push([`${dir}/${e.name}`, r]);
    }
  };
  walk('commands', '.claude/commands'); walk('commands', '.qwen/commands'); walk('commands', '.opencode/commands');
  walk('skills', '.claude/skills'); walk('skills', '.opencode/skill');
  for (const [s, d] of pairs) { const x = relDrift(s, d); if (x) drift.push(x); }
}
report.drift = drift;

report.claude_auth.fallback_engines = [
  ...(report.engines.opencode_cli ? ['opencode'] : []),
  ...(report.engines.qwen_cli ? ['qwen'] : []),
];
report.claude_auth.actionable = report.claude_auth.loggedIn ? null
  : `El agente no ejecuta /login. Corre vos "omni c" y dentro "/login" una vez, o exporta ANTHROPIC_API_KEY en tu shell. Mientras tanto el menu salta claude y usa: ${report.claude_auth.fallback_engines.join(', ') || 'ningun motor instalado'}.`;

const problems = [];
const warnings = [];
if (!report.tools.node) problems.push('Node.js no encontrado');
if (!report.tools.git) problems.push('git no encontrado');
if (!report.engines.opencode_cli && !report.engines.qwen_cli) problems.push('No hay motor instalado (opencode/qwen)');
if (!report.upstreams.opencode || !report.upstreams.qwen_code) problems.push('Faltan upstreams (ejecuta npm run sync:upstreams)');
if (!Object.values(report.keys).some(Boolean)) problems.push('No se detectaron API keys (puedes usar Ollama local)');
if (!routing.slots.plan_review.available) problems.push(`Perfil activo ${activeProfile}: plan_review sin provider disponible (revisa DEEPSEEK_API_KEY/DASHSCOPE_API_KEY/ANTHROPIC_API_KEY/OPENAI_API_KEY u Ollama local en .omnicode/providers.yaml)`);
if (!routing.slots.coding_deep.available) problems.push(`Perfil activo ${activeProfile}: coding_deep sin provider disponible (revisa DEEPSEEK_API_KEY/DASHSCOPE_API_KEY/ANTHROPIC_API_KEY/OPENAI_API_KEY u Ollama local en .omnicode/providers.yaml)`);
for (const t of ['quick_edit', 'search_summarize', 'fim_completion']) {
  if (!routing.slots[t].available) warnings.push(`Perfil activo ${activeProfile}: ${t} sin provider disponible (no bloquea)`);
}
for (const d of drift) warnings.push(`Drift pack: ${d.file} (${d.state}) - repara con: node core/src/sync.mjs --path . --overwrite`);
if (report.engines.claude_cli && !report.claude_auth.loggedIn && !report.engines.opencode_cli && !report.engines.qwen_cli) {
  problems.push('Claude sin sesion y sin fallback disponible (opencode/qwen no instalados)');
}
if (!report.artifacts.manifest) problems.push('Falta manifest (ejecuta npm run load)');
if (report.engines.claude_cli && !report.claude_auth.loggedIn) {
  warnings.push('Claude Code sin sesión: ejecuta "claude" y /login, o exporta ANTHROPIC_API_KEY (no bloquea omni)');
}

report.warnings = warnings;
report.problems = problems;
report.ok = problems.length === 0;
console.log(JSON.stringify(report, null, 2));
if (strict && report.problems.length) process.exit(1);
