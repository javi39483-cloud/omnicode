#!/usr/bin/env node
/**
 * OmniCode sync — lleva el pack unificado a cualquier proyecto para que
 * OpenCode, Claude Code y Qwen Code trabajen con el mismo contexto.
 *
 * Uso:
 *   node core/src/sync.mjs [--path <dir>] [--dry-run] [--json]
 *
 * Qué copia (solo si falta en el destino, nunca pisa lo existente):
 *   AGENTS.md            <- pack de instrucciones (lo leen OpenCode y Qwen)
 *   CLAUDE.md            <- mismo pack en formato Claude Code
 *   .mcp.json            <- MCP (filesystem/git/memory, formato Claude Code)
 *   .claude/commands/    <- comandos unificados (plan/build/review/debug)
 *   .claude/skills/      <- skills unificados (SKILL.md)
 *   .qwen/commands/      <- comandos unificados (Qwen Code)
 *   .opencode/commands/  <- comandos unificados (OpenCode)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..', '..');

function getArg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}
const dryRun = process.argv.includes('--dry-run');
const asJson = process.argv.includes('--json');
const target = path.resolve(getArg('path', process.cwd()));

if (!fs.existsSync(target)) {
  console.error(`No existe el destino: ${target}`);
  process.exit(1);
}

const created = [];
const skipped = [];

function copyFile(src, relDest, { overwrite = false } = {}) {
  const dest = path.join(target, relDest);
  if (fs.existsSync(dest) && !overwrite) {
    skipped.push(relDest);
    return;
  }
  if (!dryRun) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
  created.push(relDest);
}

function copyDir(srcDir, relDestDir, { filter = () => true } = {}) {
  if (!fs.existsSync(srcDir)) return;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (!filter(entry)) continue;
    const src = path.join(srcDir, entry.name);
    const rel = path.join(relDestDir, entry.name);
    if (entry.isDirectory()) copyDir(src, rel);
    else copyFile(src, rel);
  }
}

// 1. Instrucciones de proyecto (AGENTS.md / CLAUDE.md)
copyFile(path.join(root, 'AGENTS.md'), 'AGENTS.md');
copyFile(path.join(root, 'CLAUDE.md'), 'CLAUDE.md');

// 2. MCP compatible con Claude Code (.mcp.json en raíz del proyecto)
copyFile(path.join(root, '.mcp.json'), '.mcp.json');

// 3. Comandos en los 3 motores
copyDir(path.join(root, 'commands'), path.join('.claude', 'commands'));
copyDir(path.join(root, 'commands'), path.join('.qwen', 'commands'));
copyDir(path.join(root, 'commands'), path.join('.opencode', 'commands'));

// 4. Skills para Claude Code (.claude/skills/<name>/SKILL.md)
copyDir(path.join(root, 'skills'), path.join('.claude', 'skills'));

// 5. Skills para OpenCode (.opencode/skill/<name>/SKILL.md)
copyDir(path.join(root, 'skills'), path.join('.opencode', 'skill'));

const report = {
  ok: true,
  dryRun,
  path: target,
  createdCount: created.length,
  skippedCount: skipped.length,
  created,
  skipped,
  note: 'Sync OmniCode: pack compartido (AGENTS/CLAUDE/MCP/commands/skills) para OpenCode+Claude+Qwen.',
};

if (asJson) console.log(JSON.stringify(report, null, 2));
else {
  console.log(`OmniCode sync ${dryRun ? '(dry-run) ' : ''}-> ${target}`);
  console.log(`  creados: ${created.length} | ya existentes (sin tocar): ${skipped.length}`);
  for (const f of created) console.log(`  + ${f}`);
  if (!created.length) console.log('  (nada nuevo: el proyecto ya está sincronizado)');
}
