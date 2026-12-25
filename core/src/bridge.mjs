#!/usr/bin/env node
/**
 * OmniCode bridge: one config -> engine-specific config hints.
 * Usage:
 *   node core/src/bridge.mjs --target opencode
 *   node core/src/bridge.mjs --target qwen-code
 *   node core/src/bridge.mjs --target all
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..', '..');
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? def : (process.argv[i+1] ?? true); };

function loadRouterRecommendation(task, profile) {
  // Reuse router via CLI output would be easy, but keep in-process simple by reading JSON result.
  // We call the router as a subprocess-less fallback: import not needed; just compute minimal logic here.
  // For robustness we shell out? No. We'll read the profiles file using the router module by spawning node is overkill.
  // Minimal: just return the task/profile; actual selection is done by router.mjs.
  return { task, profile, hint: `run: node core/src/router.mjs --task ${task} --profile ${profile}` };
}

function buildOpenCode() {
  const base = readJson('opencode.json');
  const omni = readJson('omnicode.config.json');
  return {
    engine: 'opencode',
    detectedUpstream: fs.existsSync(path.join(root, 'upstreams/opencode/.git')),
    configFile: 'opencode.json',
    merged: {
      ...base,
      _omnicode: {
        unified: true,
        engineRole: 'primary-runtime',
        routing: omni.routing,
        fusion: omni.fusion,
        adapters: ['adapters/opencode/adapter.md'],
        note: 'Usa este config directamente con OpenCode. El routing de modelo se aplica por perfil/agente.'
      }
    },
    run: 'opencode .',
    routing: loadRouterRecommendation('coding_deep', omni.routing.profile)
  };
}

function buildQwenCode() {
  const omni = readJson('omnicode.config.json');
  return {
    engine: 'qwen-code',
    detectedUpstream: fs.existsSync(path.join(root, 'upstreams/qwen-code/.git')),
    configFile: 'adapters/qwen-code/settings.omnicode.example.json',
    merged: {
      $schema: 'omnicode-qwen-adapter-v1',
      instructions: ['AGENTS.md', 'CLAUDE.md'],
      modelRouting: omni.routing,
      fusion: omni.fusion,
      recommendedUsage: {
        terminal: 'qwen',
        web: 'qwen serve --open',
        headless: 'qwen -p "<task>"'
      },
      agentRoles: {
        plan: 'read-only analysis, no edits',
        build: 'implement changes with verification',
        review: 'bug/regression/test-gap review',
        research: 'code/docs investigation before coding'
      },
      providersPolicy: '.omnicode/providers.example.yaml',
      note: 'Plantilla de adaptación OmniCode para Qwen Code. Ajustar a la versión instalada de Qwen Code.'
    },
    run: 'qwen',
    routing: loadRouterRecommendation('coding_deep', omni.routing.profile)
  };
}

function main() {
  const target = arg('target', 'all');
  const out = {};
  if (target === 'opencode' || target === 'all') out.opencode = buildOpenCode();
  if (target === 'qwen-code' || target === 'all') out.qwen_code = buildQwenCode();

  // Write adapter outputs
  if (out.opencode) {
    fs.mkdirSync(path.join(root, 'adapters/opencode'), { recursive: true });
    fs.writeFileSync(path.join(root, 'adapters/opencode/generated-opencode.json'), JSON.stringify(out.opencode.merged, null, 2));
  }
  if (out.qwen_code) {
    fs.mkdirSync(path.join(root, 'adapters/qwen-code'), { recursive: true });
    fs.writeFileSync(path.join(root, 'adapters/qwen-code/settings.omnicode.example.json'), JSON.stringify(out.qwen_code.merged, null, 2));
  }

  console.log(JSON.stringify({ ok: true, target, outputs: Object.keys(out), detected: {
    opencode: fs.existsSync(path.join(root, 'upstreams/opencode/.git')),
    qwen_code: fs.existsSync(path.join(root, 'upstreams/qwen-code/.git')),
  }}, null, 2));
}

main();
