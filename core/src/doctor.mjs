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

const problems = [];
const warnings = [];
if (!report.tools.node) problems.push('Node.js no encontrado');
if (!report.tools.git) problems.push('git no encontrado');
if (!report.engines.opencode_cli && !report.engines.qwen_cli) problems.push('No hay motor instalado (opencode/qwen)');
if (!report.upstreams.opencode || !report.upstreams.qwen_code) problems.push('Faltan upstreams (ejecuta npm run sync:upstreams)');
if (!Object.values(report.keys).some(Boolean)) problems.push('No se detectaron API keys (puedes usar Ollama local)');
if (!report.artifacts.manifest) problems.push('Falta manifest (ejecuta npm run load)');
if (report.engines.claude_cli && !report.claude_auth.loggedIn) {
  warnings.push('Claude Code sin sesión: ejecuta "claude" y /login, o exporta ANTHROPIC_API_KEY (no bloquea omni)');
}

report.warnings = warnings;
report.problems = problems;
report.ok = problems.length === 0;
console.log(JSON.stringify(report, null, 2));
