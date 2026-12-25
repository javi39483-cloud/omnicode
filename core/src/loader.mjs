#!/usr/bin/env node
/**
 * OmniCode loader: scans shared agents/workflows/skills and emits a manifest.
 * Usage:
 *   node core/src/loader.mjs
 *   node core/src/loader.mjs --out core/manifest.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..', '..');
const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? def : (process.argv[i+1] ?? true); };

function listMarkdown(dir) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return [];
  return fs.readdirSync(abs).filter(f => f.endsWith('.md')).map(f => ({ name: f.replace(/\.md$/, ''), path: `${dir}/${f}` })).sort((a,b)=>a.name.localeCompare(b.name));
}

function listSkills(dir) {
  const abs = path.join(root, dir);
  if (!fs.existsSync(abs)) return [];
  const out = [];
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillFile = path.join(abs, entry.name, 'SKILL.md');
    if (fs.existsSync(skillFile)) out.push({ name: entry.name, path: `${dir}/${entry.name}/SKILL.md` });
  }
  return out.sort((a,b)=>a.name.localeCompare(b.name));
}

function main() {
  const manifest = {
    name: 'omnicode',
    version: '0.1.0',
    engines: {
      opencode: { detected: fs.existsSync(path.join(root, 'upstreams/opencode/.git')), config: 'opencode.json' },
      qwen_code: { detected: fs.existsSync(path.join(root, 'upstreams/qwen-code/.git')), adapter: 'adapters/qwen-code/settings.omnicode.example.json' }
    },
    shared: {
      agents: listMarkdown('agents'),
      workflows: listMarkdown('workflows'),
      skills: listSkills('skills'),
      commands: listMarkdown('commands'),
      instructions: ['AGENTS.md', 'CLAUDE.md'].filter(p => fs.existsSync(path.join(root,p))),
      routing: '.omnicode/model-profiles.yaml',
      memory: listMarkdown('memory'),
      decisions: listMarkdown('decisions')
    }
  };

  const out = arg('out');
  const json = JSON.stringify(manifest, null, 2);
  if (out) {
    fs.mkdirSync(path.dirname(path.join(root, out)), { recursive: true });
    fs.writeFileSync(path.join(root, out), json);
    console.log(JSON.stringify({ ok: true, out, counts: {
      agents: manifest.shared.agents.length,
      workflows: manifest.shared.workflows.length,
      skills: manifest.shared.skills.length,
      commands: manifest.shared.commands.length
    } }, null, 2));
  } else {
    console.log(json);
  }
}

main();
