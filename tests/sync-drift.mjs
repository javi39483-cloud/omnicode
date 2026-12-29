import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const runSync = (args) => spawnSync(process.execPath, ['core/src/sync.mjs', ...args], { cwd: root, encoding: 'utf8' });
const tmp = fs.mkdtempSync(path.join(process.env.TEMP || process.env.TMP || root, 'omni-syncdrift-'));
try {
  assert.equal(runSync(['--path', tmp]).status, 0);
  fs.appendFileSync(path.join(tmp, 'AGENTS.md'), '\ndrift\n');
  let r = runSync(['--path', tmp, '--check', '--json']);
  assert.equal(r.status, 1);
  let j = JSON.parse(r.stdout);
  assert.equal(j.ok, false);
  assert.ok(j.drift.some((d) => d.file === 'AGENTS.md' && d.state === 'stale'));

  r = runSync(['--path', tmp, '--overwrite', '--json']);
  assert.equal(r.status, 0);
  assert.equal(fs.readFileSync(path.join(tmp, 'AGENTS.md'), 'utf8'), fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'));

  r = runSync(['--path', tmp, '--check', '--json']);
  assert.equal(r.status, 0);
  assert.deepEqual(JSON.parse(r.stdout).drift, []);

  const before = createHash('sha256').update(fs.readFileSync(path.join(root, 'AGENTS.md'))).digest('hex');
  r = runSync(['--path', root, '--overwrite', '--json']);
  assert.equal(r.status, 0);
  const after = createHash('sha256').update(fs.readFileSync(path.join(root, 'AGENTS.md'))).digest('hex');
  assert.equal(after, before);

  // missing: borrar un derivado -> --check reporta missing (ruta POSIX)
  const cmdPath = path.join(tmp, '.claude', 'commands', 'plan.md');
  assert.ok(fs.existsSync(cmdPath));
  fs.rmSync(cmdPath);
  r = runSync(['--path', tmp, '--check', '--json']);
  assert.equal(r.status, 1);
  j = JSON.parse(r.stdout);
  assert.ok(j.drift.some((d) => d.file === '.claude/commands/plan.md' && d.state === 'missing'), JSON.stringify(j.drift));
  r = runSync(['--path', tmp, '--overwrite', '--json']);
  assert.equal(r.status, 0);
  assert.ok(fs.existsSync(cmdPath));

  // obsolete: archivo solo-en-destino en un directorio gestionado
  const obsoletePath = path.join(tmp, '.claude', 'commands', 'zz-obsolete.md');
  fs.writeFileSync(obsoletePath, 'obsolete\n');
  r = runSync(['--path', tmp, '--check', '--json']);
  assert.equal(r.status, 1);
  j = JSON.parse(r.stdout);
  assert.ok(j.drift.some((d) => d.file === '.claude/commands/zz-obsolete.md' && d.state === 'obsolete'), JSON.stringify(j.drift));
  r = runSync(['--path', tmp, '--overwrite', '--json']);
  assert.equal(r.status, 0);
  assert.ok(!fs.existsSync(obsoletePath));
  j = JSON.parse(r.stdout);
  assert.ok(Array.isArray(j.removed) && j.removed.some((f) => f.split(path.sep).join('/') === '.claude/commands/zz-obsolete.md'), JSON.stringify(j.removed));
  r = runSync(['--path', tmp, '--check', '--json']);
  assert.equal(r.status, 0);
  assert.deepEqual(JSON.parse(r.stdout).drift, []);

  // conflicto --check + --overwrite: exit 2, sin escribir
  fs.appendFileSync(path.join(tmp, 'AGENTS.md'), '\ndrift-conflict\n');
  const conflictContent = fs.readFileSync(path.join(tmp, 'AGENTS.md'), 'utf8');
  r = runSync(['--path', tmp, '--check', '--overwrite', '--json']);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--check y --overwrite son excluyentes/);
  assert.equal(fs.readFileSync(path.join(tmp, 'AGENTS.md'), 'utf8'), conflictContent);
  r = runSync(['--path', tmp, '--overwrite', '--json']);
  assert.equal(r.status, 0);
  assert.equal(fs.readFileSync(path.join(tmp, 'AGENTS.md'), 'utf8'), fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'));

  // dry-run + overwrite no modifica el archivo en disco
  fs.appendFileSync(path.join(tmp, 'AGENTS.md'), '\ndrift-dry\n');
  const dryContent = fs.readFileSync(path.join(tmp, 'AGENTS.md'), 'utf8');
  r = runSync(['--path', tmp, '--dry-run', '--overwrite', '--json']);
  assert.equal(r.status, 0);
  assert.equal(fs.readFileSync(path.join(tmp, 'AGENTS.md'), 'utf8'), dryContent);
  r = runSync(['--path', tmp, '--overwrite', '--json']);
  assert.equal(r.status, 0);

  // directorio en lugar de archivo: --check no crashea y --overwrite no lo borra
  const agentsPath = path.join(tmp, 'AGENTS.md');
  fs.rmSync(agentsPath);
  fs.mkdirSync(agentsPath);
  r = runSync(['--path', tmp, '--check', '--json']);
  assert.equal(r.status, 1);
  j = JSON.parse(r.stdout);
  assert.ok(j.drift.some((d) => d.file === 'AGENTS.md'), JSON.stringify(j.drift));
  r = runSync(['--path', tmp, '--overwrite', '--json']);
  assert.equal(r.status, 0);
  assert.ok(fs.statSync(agentsPath).isDirectory());
  fs.rmSync(agentsPath, { recursive: true, force: true });
  r = runSync(['--path', tmp, '--overwrite', '--json']);
  assert.equal(r.status, 0);
  assert.ok(fs.lstatSync(agentsPath).isFile());

  // symlink: no seguir el enlace (solo si el entorno lo permite crear)
  const sentinelDir = fs.mkdtempSync(path.join(process.env.TEMP || process.env.TMP || root, 'omni-symlink-sentinel-'));
  try {
    const sentinel = path.join(sentinelDir, 'sentinel.txt');
    fs.writeFileSync(sentinel, 'sentinel\n');
    let symlinkOk = true;
    try {
      fs.rmSync(cmdPath, { force: true });
      fs.symlinkSync(sentinel, cmdPath, 'file');
    } catch (e) {
      symlinkOk = false;
      console.log(`symlink no permitido en este entorno (${e.code || e.message}); se omite el caso`);
    }
    if (symlinkOk) {
      r = runSync(['--path', tmp, '--check', '--json']);
      assert.equal(r.status, 1);
      j = JSON.parse(r.stdout);
      assert.ok(j.drift.some((d) => d.file === '.claude/commands/plan.md' && (d.state === 'symlink' || d.state === 'stale')), JSON.stringify(j.drift));
      r = runSync(['--path', tmp, '--overwrite', '--json']);
      assert.equal(fs.readFileSync(sentinel, 'utf8'), 'sentinel\n');
      assert.ok(fs.lstatSync(cmdPath).isSymbolicLink());
      j = JSON.parse(r.stdout);
      assert.equal(j.ok, false);
      fs.rmSync(cmdPath, { force: true });
      r = runSync(['--path', tmp, '--overwrite', '--json']);
      assert.equal(r.status, 0);
      assert.ok(fs.lstatSync(cmdPath).isFile());
      assert.equal(fs.readFileSync(sentinel, 'utf8'), 'sentinel\n');
    } else {
      try { fs.rmSync(cmdPath, { force: true }); } catch {}
      r = runSync(['--path', tmp, '--overwrite', '--json']);
      assert.equal(r.status, 0);
    }
  } finally {
    fs.rmSync(sentinelDir, { recursive: true, force: true });
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log('OK sync-drift');
