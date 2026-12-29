#!/usr/bin/env node
/**
 * OmniCode model router (zero deps).
 * Reads .omnicode/model-profiles.yaml (simple YAML subset) and picks a model slot.
 *
 * Usage:
 *   node core/src/router.mjs --task plan_review
 *   node core/src/router.mjs --task coding_deep --profile max_quality
 *   node core/src/router.mjs --list
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..', '..');
const profilesPath = path.join(root, '.omnicode', 'model-profiles.yaml');
const PROVIDER_ENV = {
  deepseek: 'DEEPSEEK_API_KEY',
  qwen: 'DASHSCOPE_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  ollama: null,
  ollama_local: null,
  openrouter_free: 'OPENROUTER_API_KEY',
  google_ai_studio: 'GOOGLE_AI_STUDIO_API_KEY',
  opencode_zen: 'OPENCODE_ZEN_API_KEY',
};
const TASK_ALIASES = { plan: 'plan_review', review: 'plan_review', coding: 'coding_deep', quick: 'quick_edit', fim: 'fim_completion' };
function providerAvailable(provider) {
  if (provider === 'ollama' || provider === 'ollama_local') {
    try { return /^\s*ollama(_local)?:/m.test(fs.readFileSync(path.join(root, '.omnicode', 'providers.yaml'), 'utf8')); }
    catch { return false; }
  }
  const v = PROVIDER_ENV[provider];
  return v ? Boolean(process.env[v]) : false;
}

function parseSimpleYaml(text) {
  // Minimal YAML parser for this specific file shape (key: value, nesting by 2 spaces, lists with -).
  // Not a general YAML parser; good enough for our controlled config.
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const rootObj = {};
  const stack = [{ indent: -1, obj: rootObj, key: null }];

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (!raw.trim() || raw.trimStart().startsWith('#')) continue;
    const indent = raw.match(/^ */)[0].length;
    const line = raw.trim();

    while (stack.length > 1 && indent <= stack[stack.length - 1].indent) stack.pop();
    const parent = stack[stack.length - 1].obj;

    if (line.startsWith('- ')) {
      const itemRaw = line.slice(2);
      if (!Array.isArray(parent)) throw new Error('List item but parent is not array: ' + raw);
      if (itemRaw.includes(':')) {
        const [k, ...rest] = itemRaw.split(':');
        const v = rest.join(':').trim();
        const obj = {};
        obj[k.trim()] = parseScalar(v);
        parent.push(obj);
        // allow nested keys under this list object
        stack.push({ indent, obj, key: null });
      } else {
        parent.push(parseScalar(itemRaw));
      }
      continue;
    }

    const m = line.match(/^([^:]+):(?:\s*(.*))?$/);
    if (!m) continue;
    const key = m[1].trim();
    let value = (m[2] ?? '').trim();

    if (value === '') {
      // peek next meaningful line to decide array vs object
      let container = {};
      for (let j = i + 1; j < lines.length; j++) {
        const nxt = lines[j];
        if (!nxt.trim() || nxt.trimStart().startsWith('#')) continue;
        const nIndent = nxt.match(/^ */)[0].length;
        if (nIndent <= indent) break;
        container = nxt.trim().startsWith('- ') ? [] : {};
        break;
      }
      if (Array.isArray(parent)) {
        // attach to last object in list
        const last = parent[parent.length - 1];
        if (last && typeof last === 'object' && !Array.isArray(last)) last[key] = container;
        else parent.push({ [key]: container });
        stack.push({ indent, obj: container, key });
      } else {
        parent[key] = container;
        stack.push({ indent, obj: container, key });
      }
    } else {
      const scalar = parseScalar(value);
      if (Array.isArray(parent)) {
        const last = parent[parent.length - 1];
        if (last && typeof last === 'object' && !Array.isArray(last)) last[key] = scalar;
        else parent.push({ [key]: scalar });
      } else {
        parent[key] = scalar;
      }
    }
  }

  // Second pass: convert objects that should be arrays (where children were '-')
  // Our minimal parser above handles common case; fix known list containers.
  return fixArrays(rootObj);
}

function parseScalar(v) {
  if (v === '' || v === undefined) return '';
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  if (v.startsWith('[') && v.endsWith(']')) {
    return v.slice(1, -1).split(',').map(s => parseScalar(s.trim())).filter(s => s !== '');
  }
  return v;
}

function fixArrays(obj) {
  // Handle specific known arrays in our schema by walking structure.
  // Generic: if object has only numeric-like? not our case.
  // Also convert {"0":..} not needed. Our parser pushes into arrays when '- ' seen.
  if (Array.isArray(obj)) return obj.map(fixArrays);
  if (obj && typeof obj === 'object') {
    for (const k of Object.keys(obj)) obj[k] = fixArrays(obj[k]);
  }
  return obj;
}

function getArg(name, def = undefined) {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return def;
  return process.argv[i + 1] ?? true;
}

function main() {
  if (!fs.existsSync(profilesPath)) {
    console.error('No se encontró ' + profilesPath);
    process.exit(1);
  }
  const cfg = parseSimpleYaml(fs.readFileSync(profilesPath, 'utf8'));
  if (getArg('list')) {
    console.log(JSON.stringify({ profiles: Object.keys(cfg.profiles || {}), slots: Object.keys(cfg.slots || {}), rules: cfg.routing_rules || [] }, null, 2));
    return;
  }
  const requestedTask = getArg('task', 'plan_review');
  const task = TASK_ALIASES[requestedTask] || requestedTask;
  const profileName = getArg('profile', cfg.default || 'balanced');
  const profile = (cfg.profiles || {})[profileName];
  if (!profile) {
    console.error(`Perfil desconocido: ${profileName}`);
    process.exit(1);
  }
  const slotName = profile[task];
  if (!slotName) {
    console.error(`Tarea desconocida: ${task}. Tareas: ${Object.keys(profile).join(', ')}. Aliases: ${Object.keys(TASK_ALIASES).join(', ')}`);
    process.exit(1);
  }
  const slot = (cfg.slots || {})[slotName] || {};
  const preferred = slot.preferred || [];
  const available = preferred.filter((p) => providerAvailable(p.provider));
  const recommendation = available[0] || null;
  const result = {
    task,
    requestedTask,
    profile: profileName,
    slot: slotName,
    preferred,
    available,
    recommendation,
    fallback: available.slice(1),
    auto: cfg.auto || null,
    note: recommendation
      ? 'OmniCode router: recommendation es el primer provider de preferred con key presente (u ollama local en providers.yaml).'
      : 'Sin provider disponible para este slot: exporta la API key del provider (DEEPSEEK_API_KEY, DASHSCOPE_API_KEY, ANTHROPIC_API_KEY u OPENAI_API_KEY) o inicia Ollama local.',
  };
  console.log(JSON.stringify(result, null, 2));
  if (getArg('strict') && !recommendation) process.exit(2);
}

main();
