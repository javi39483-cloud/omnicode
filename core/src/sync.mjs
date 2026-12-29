#!/usr/bin/env node
/**
 * OmniCode sync — lleva el pack unificado a cualquier proyecto para que
 * OpenCode, Claude Code y Qwen Code trabajen con el mismo contexto.
 *
 * Uso:
 *   node core/src/sync.mjs [--path <dir>] [--dry-run] [--json] [--check] [--overwrite]
 *
 * Fuente única de verdad (origen; nunca editar las copias):
 *   AGENTS.md, CLAUDE.md, .mcp.json, commands/, skills/ en la raíz del repo.
 * Copias DERIVADAS (se regeneran con --overwrite; no editar a mano):
 *   <dest>/.claude/commands/, <dest>/.qwen/commands/, <dest>/.opencode/commands/
 *   <dest>/.claude/skills/, <dest>/.opencode/skill/  (ojo: singular en OpenCode)
 * Nota: no se sincronizan skills hacia .qwen/ (comportamiento actual; fuera de alcance).
 * Uso: --check compara sin escribir (exit 1 si hay drift, incluye obsoletos
 * solo-en-destino en los directorios gestionados); --check y --overwrite son
 * excluyentes (exit 2). --overwrite repara faltantes y desactualizados, y
 * borra obsoletos SOLO en los directorios gestionados. Sin flags:
 * comportamiento histórico (copia solo si falta).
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
const checkOnly = process.argv.includes('--check');
const overwrite = process.argv.includes('--overwrite');
const target = path.resolve(getArg('path', process.cwd()));

if (checkOnly && overwrite) {
  console.error('--check y --overwrite son excluyentes');
  process.exit(2);
}

function toPosix(p) { return p.split(path.sep).join('/'); }
function normForCompare(p) { return process.platform === 'win32' ? p.toLowerCase() : p; }
function sameResolvedPath(a, b) { return normForCompare(path.resolve(a)) === normForCompare(path.resolve(b)); }
function isInsideDir(parent, child, strict = false) {
  const rel = path.relative(normForCompare(parent), normForCompare(child));
  if (rel === '') return !strict;
  return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
}
function realPathNearest(p) {
  let cur = path.resolve(p);
  const suffix = [];
  while (!fs.existsSync(cur)) {
    suffix.unshift(path.basename(cur));
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  let real = cur;
  try { real = fs.realpathSync(cur); } catch {}
  return suffix.length ? path.join(real, ...suffix) : real;
}
function lstatOrNull(p) { try { return fs.lstatSync(p); } catch { return null; } }

let targetReal;
try { targetReal = fs.realpathSync(target); } catch { targetReal = path.resolve(target); }
for (const sub of ['commands', 'skills']) {
  const subDir = path.join(root, sub);
  const subReal = fs.existsSync(subDir) ? fs.realpathSync(subDir) : path.resolve(subDir);
  if (isInsideDir(subReal, targetReal, true)) {
    console.error(`El destino está dentro de ${sub}/ del pack (auto-contaminación): ${target}`);
    process.exit(2);
  }
}
function isOutsideTarget(p) { return !isInsideDir(targetReal, realPathNearest(p)); }

if (!fs.existsSync(target)) {
  console.error(`No existe el destino: ${target}`);
  process.exit(1);
}

const created = [];
const skipped = [];
const drift = [];
const removed = [];

function copyFile(src, relDest) {
  const dest = path.join(target, relDest);
  const posixRel = toPosix(relDest);
  if (sameResolvedPath(src, dest)) {
    if (checkOnly && !fs.existsSync(src)) drift.push({ file: posixRel, state: 'missing-source' });
    else skipped.push(relDest);
    return;
  }
  if (checkOnly) {
    const destStat = lstatOrNull(dest);
    if (!destStat) { drift.push({ file: posixRel, state: 'missing' }); return; }
    if (destStat.isSymbolicLink()) { drift.push({ file: posixRel, state: 'symlink' }); return; }
    if (!destStat.isFile()) { drift.push({ file: posixRel, state: 'stale' }); return; }
    if (!fs.existsSync(src)) { drift.push({ file: posixRel, state: 'missing-source' }); return; }
    if (isOutsideTarget(dest)) { drift.push({ file: posixRel, state: 'outside-target' }); return; }
    if (!fs.readFileSync(src).equals(fs.readFileSync(dest))) drift.push({ file: posixRel, state: 'stale' });
    return;
  }
  if (fs.existsSync(dest) && !overwrite) { skipped.push(relDest); return; }
  if (overwrite) {
    const destStat = lstatOrNull(dest);
    if (destStat?.isSymbolicLink()) { drift.push({ file: posixRel, state: 'symlink' }); return; }
    if (destStat && !destStat.isFile()) { drift.push({ file: posixRel, state: 'stale' }); return; }
  }
  if (isOutsideTarget(dest)) { drift.push({ file: posixRel, state: 'outside-target' }); return; }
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

const managedDirs = [
  ['commands', path.join('.claude', 'commands')],
  ['commands', path.join('.qwen', 'commands')],
  ['commands', path.join('.opencode', 'commands')],
  ['skills', path.join('.claude', 'skills')],
  ['skills', path.join('.opencode', 'skill')],
];

function collectDestFiles(dirAbs, baseAbs, out) {
  let entries;
  try { entries = fs.readdirSync(dirAbs, { withFileTypes: true }); } catch { return; }
  for (const entry of entries) {
    const p = path.join(dirAbs, entry.name);
    if (entry.isDirectory()) collectDestFiles(p, baseAbs, out);
    else out.push(path.relative(baseAbs, p));
  }
}

function handleObsolete() {
  if (!checkOnly && !overwrite) return;
  for (const [srcRelDir, destRelDir] of managedDirs) {
    const destDirAbs = path.join(target, destRelDir);
    const destStat = lstatOrNull(destDirAbs);
    if (!destStat || !destStat.isDirectory()) continue;
    const srcDirAbs = path.join(root, srcRelDir);
    const destFiles = [];
    collectDestFiles(destDirAbs, destDirAbs, destFiles);
    for (const relInside of destFiles) {
      if (fs.existsSync(path.join(srcDirAbs, relInside))) continue;
      const destAbs = path.join(destDirAbs, relInside);
      const posixFile = toPosix(path.join(destRelDir, relInside));
      if (checkOnly) { drift.push({ file: posixFile, state: 'obsolete' }); continue; }
      if (isOutsideTarget(path.dirname(destAbs))) { drift.push({ file: posixFile, state: 'outside-target' }); continue; }
      if (!dryRun) {
        try { fs.unlinkSync(destAbs); } catch { continue; }
      }
      removed.push(posixFile);
    }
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

// 6. Obsoletos solo-en-destino (solo directorios gestionados)
handleObsolete();

const report = {
  ok: drift.length === 0,
  dryRun,
  path: target,
  createdCount: created.length,
  skippedCount: skipped.length,
  removedCount: removed.length,
  created,
  skipped,
  removed,
  drift,
  note: 'Sync OmniCode: pack compartido (AGENTS/CLAUDE/MCP/commands/skills) para OpenCode+Claude+Qwen.',
};

if (checkOnly) {
  if (asJson) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`OmniCode sync --check -> ${target}`);
    for (const d of drift) console.log(`  ${d.state}: ${d.file}`);
    if (!drift.length) console.log('  sin drift');
  }
  process.exit(drift.length ? 1 : 0);
}
if (asJson) console.log(JSON.stringify(report, null, 2));
else {
  console.log(`OmniCode sync ${dryRun ? '(dry-run) ' : ''}-> ${target}`);
  console.log(`  creados: ${created.length} | ya existentes (sin tocar): ${skipped.length}`);
  for (const f of created) console.log(`  + ${f}`);
  for (const f of removed) console.log(`  - ${f}`);
  if (!created.length) console.log('  (nada nuevo: el proyecto ya está sincronizado)');
}
