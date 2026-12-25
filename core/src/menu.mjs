#!/usr/bin/env node
/**
 * OmniCode TUI — estilo OpenCode (split-footer): panel de estado + log arriba,
 * opciones de PROYECTO y MOTORES en la parte baja.
 *
 * Uso:
 *   node core/src/menu.mjs              # interactivo (TTY)
 *   node core/src/menu.mjs --headless   # JSON de estructura+estado (tests)
 *
 * Controles: ↑↓ mover · Enter ejecutar · 1-9 atajo · o/c/q lanzan motor · Esc
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..', '..');
const cwd = process.cwd();
const headless = process.argv.includes('--headless');
const isTTY = process.stdin.isTTY && process.stdout.isTTY;

// ---------- estado ----------
function doctorSnapshot() {
  try {
    const r = spawnSync(process.execPath, [path.join(root, 'core', 'src', 'doctor.mjs')], { encoding: 'utf8', timeout: 20000 });
    return JSON.parse(r.stdout);
  } catch { return null; }
}
function currentProfile() {
  try {
    const m = fs.readFileSync(path.join(root, '.omnicode', 'model-profiles.yaml'), 'utf8').match(/^default:\s*(\S+)/m);
    return m ? m[1] : 'balanced';
  } catch { return '?'; }
}
const PROFILE_NOTE = {
  local_ollama: '~0 costo (Ollama local)', low_cost: 'barato (DeepSeek/Qwen fast)',
  balanced: 'mezcla calidad/costo', max_quality: 'máxima calidad',
};

const status = { doctor: doctorSnapshot(), profile: currentProfile(), log: ['Listo. ↑↓ para moverte, Enter para ejecutar.'] };
const pushLog = (lines) => {
  const arr = Array.isArray(lines) ? lines : [String(lines)];
  status.log = [...status.log, ...arr].slice(-12);
};

// ---------- items del footer (proyecto + motores) ----------
const ITEMS = [
  { id: 'sync', group: 'Proyecto', label: 'Sincronizar pack', hint: 'AGENTS/CLAUDE/MCP/commands/skills' },
  { id: 'plan', group: 'Proyecto', label: 'Plan (flujo)', hint: 'alcance y pasos' },
  { id: 'build', group: 'Proyecto', label: 'Build (flujo)', hint: 'implementar' },
  { id: 'review', group: 'Proyecto', label: 'Review (flujo)', hint: 'revisar cambios' },
  { id: 'doctor', group: 'Proyecto', label: 'Doctor / estado', hint: '' },
  { id: 'test', group: 'Proyecto', label: 'Tests (smoke)', hint: '' },
  { id: 'route', group: 'Proyecto', label: 'Modelo por tarea', hint: '' },
  { id: 'profile', group: 'Proyecto', label: 'Perfil de consumo', hint: '' },
  { id: 'launch', group: 'Motores', label: 'Auto', hint: 'recomendado' },
  { id: 'launch_opencode', group: 'Motores', label: 'OpenCode', hint: '[o]' },
  { id: 'launch_claude', group: 'Motores', label: 'Claude Code', hint: '[c]' },
  { id: 'launch_qwen', group: 'Motores', label: 'Qwen Code', hint: '[q]' },
  { id: 'help', group: 'Omni', label: 'Ayuda', hint: '' },
  { id: 'exit', group: 'Salir', label: 'Salir', hint: 'Esc' },
];
const PROFILE_OPTS = ['local_ollama', 'low_cost', 'balanced', 'max_quality'];
const WORKFLOWS = {
  plan: 'Sigue el flujo OmniCode de PLAN (workflows/plan-build-review.md): entiende el alcance, lista archivos y riesgos, y propone pasos antes de tocar codigo.',
  build: 'Sigue el flujo OmniCode de BUILD (workflows/plan-build-review.md): implementa en pasos pequenos y verifica con el test mas estrecho.',
  review: 'Sigue el flujo OmniCode de REVIEW (workflows/plan-build-review.md): revisa los cambios recientes en busca de bugs, regresiones y tests faltantes.',
};

// ---------- render (estilo OpenCode: contenido arriba, footer abajo) ----------
const T = isTTY ? { g: '\x1b[32m', c: '\x1b[36m', y: '\x1b[33m', r: '\x1b[0m', d: '\x1b[2m', b: '\x1b[1m', dim: '\x1b[2m' } : { g:'', c:'', y:'', r:'', d:'', b:'', dim:'' };
const W = 62;
const pad = (s) => { const plain = String(s).replace(/\x1b\[[0-9;]*m/g, ''); return s + ' '.repeat(Math.max(0, W - 3 - plain.length)); };
const row = (s = '') => '│ ' + pad(s) + '│';
const top = '┌' + '─'.repeat(W - 2) + '┐';
const bot = '└' + '─'.repeat(W - 2) + '┘';
const sep = '├' + '─'.repeat(W - 2) + '┤';

function statusBlock() {
  const d = status.doctor;
  const eng = d ? `OpenCode ${d.engines.opencode_cli ? '✓' : '✗'} · Claude ${d.engines.claude_cli ? (d.claude_auth?.loggedIn ? '✓' : '✓(sin sesión)') : '✗'} · Qwen ${d.engines.qwen_cli ? '✓' : '✗'}` : 'no disponible';
  const probs = d ? (d.problems?.length ? `${d.problems.length} problema(s)` : 'sin problemas') : '?';
  return [
    row(`${T.c}Motores${T.r}  ${eng}`),
    row(`${T.c}Perfil${T.r}   ${status.profile} (${PROFILE_NOTE[status.profile] || 'custom'})`),
    row(`${T.c}Proyecto${T.r} ${cwd.length > 40 ? '…' + cwd.slice(-39) : cwd}`),
    row(`${T.c}Estado${T.r}  ${probs}${d?.warnings?.length ? T.y + ` · ${d.warnings.length} aviso(s)` + T.r : ''}`),
  ];
}

function logBlock() {
  const head = row(`${T.d}── Actividad ──────────────────────────────${T.r}`);
  const lines = status.log.slice(-6).map((l) => {
    const plain = String(l).replace(/\x1b\[[0-9;]*m/g, '');
    const short = plain.length > 50 ? plain.slice(0, 49) + '…' : plain;
    return row(`${T.d} ${short}${T.r}`);
  });
  return [head, ...lines];
}

let stack = [{ name: 'main', sel: 0 }];
const top2 = () => stack[stack.length - 1];

function footerView() {
  const cur = top2();
  const out = [sep, row(`${T.b} Parte baja${T.r} ${T.d}· opciones del menú${T.r}`)];
  if (cur.name === 'profile') {
    out.push(row(`${T.c} Perfil de consumo${T.r}`));
    PROFILE_OPTS.forEach((p, i) => {
      const on = i === cur.sel;
      out.push(row(`${on ? T.c + '▸' + T.r : ' '} ${i + 1} ${p}${p === status.profile ? ' (actual)' : ''}  ${T.d}${PROFILE_NOTE[p]}${T.r}`));
    });
    out.push(row(`${cur.sel === PROFILE_OPTS.length ? T.c + '▸' + T.r : ' '} V ${T.d}Volver (Esc)${T.r}`));
    return out;
  }
  let n = 0;
  let lastGroup = '';
  for (const it of ITEMS) {
    if (it.group !== lastGroup) { out.push(row(`${T.c} ${it.group}${T.r} ${T.d}${'─'.repeat(Math.max(0, 30 - it.group.length))}${T.r}`)); lastGroup = it.group; }
    const i = ITEMS.indexOf(it);
    const on = i === cur.sel;
    const num = n < 9 ? `${n + 1}` : '·';
    n++;
    out.push(row(`${on ? T.c + '▸' + T.r : ' '} ${T.d}${num}${T.r} ${it.label}${it.hint ? T.d + '  ' + it.hint + T.r : ''}`));
  }
  out.push(row(`${T.d}↑↓ mover · Enter · 1-9 · o/c/q · Esc${T.r}`));
  return out;
}

function render() {
  if (isTTY) process.stdout.write('\x1b[2J\x1b[H');
  const view = [
    top,
    row(`${T.b}${T.c}◆ OmniCode${T.r} ${T.d}· fusión OpenCode + Claude + Qwen${T.r}`),
    row(`${T.d}v1 · perfil ${status.profile}${T.r}`),
    sep,
    ...statusBlock(),
    ...logBlock(),
    ...footerView(),
    bot,
  ].join('\n');
  process.stdout.write(view + '\n');
}

// ---------- ejecución ----------
function runCapture(cmd, args) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: 120000, shell: process.platform === 'win32', maxBuffer: 1024 * 512 });
  const out = ((r.stdout || '') + (r.stderr || '')).trim().split(/\r?\n/).filter(Boolean);
  if (r.status !== 0 && !out.length) out.push(`error (exit ${r.status})`);
  pushLog(out.slice(-6));
}
function runInteractive(cmd, args) {
  process.stdin.setRawMode?.(false);
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: 'inherit', cwd, shell: process.platform === 'win32' });
    const done = () => { process.stdin.setRawMode?.(true); setTimeout(resolve, 150); };
    child.on('exit', done);
    child.on('error', (e) => { pushLog(['No se pudo lanzar: ' + e.message]); done(); });
  });
}
function resolveEngine(id) {
  if (id === 'launch_opencode') return 'opencode';
  if (id === 'launch_claude') return 'claude';
  if (id === 'launch_qwen') return 'qwen';
  const d = status.doctor;
  return d?.engines?.opencode_cli ? 'opencode' : d?.engines?.claude_cli ? 'claude' : d?.engines?.qwen_cli ? 'qwen' : null;
}
async function launchEngine(id) {
  const bin = resolveEngine(id);
  if (!bin) { pushLog(['No hay motor instalado (opencode/claude/qwen).']); return; }
  if (bin === 'claude' && status.doctor && !status.doctor.claude_auth?.loggedIn && !process.env.ANTHROPIC_API_KEY) {
    pushLog(['AVISO Claude sin sesión: pedirá /login una vez (o exporta ANTHROPIC_API_KEY).']);
  }
  pushLog([`Abriendo ${bin} en ${cwd}…`]);
  await runInteractive(bin, []);
  status.doctor = doctorSnapshot();
  status.profile = currentProfile();
}
function setProfile(name) {
  const p = path.join(root, '.omnicode', 'model-profiles.yaml');
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/^default:\s*\S+.*$/m, `default: ${name}`));
  status.profile = name;
  pushLog([`Perfil de consumo -> ${name}`]);
}

async function activateInner(id) {
  const cur = top2();
  if (id === 'back') { stack.pop(); render(); return; }
  if (cur.name === 'profile') {
    setProfile(id); stack.pop(); render(); return;
  }
  switch (id) {
    case 'exit': process.stdout.write('\x1b[2J\x1b[H'); process.exit(0); break;
    case 'profile': stack.push({ name: 'profile', sel: 0 }); render(); break;
    case 'sync': runCapture(process.execPath, [path.join(root, 'core', 'src', 'sync.mjs'), '--path', cwd]); render(); break;
    case 'doctor': runCapture(process.execPath, [path.join(root, 'core', 'src', 'doctor.mjs')]); render(); break;
    case 'test': runCapture(process.execPath, [path.join(root, 'tests', 'smoke.mjs')]); render(); break;
    case 'route': runCapture(process.execPath, [path.join(root, 'core', 'src', 'router.mjs'), '--task', 'coding_deep']); render(); break;
    case 'plan': case 'build': case 'review': {
      const bin = resolveEngine('launch') || 'opencode';
      pushLog([`${id}: lanzando ${bin} con el flujo…`]);
      render();
      await runInteractive(bin, [WORKFLOWS[id]]);
      status.doctor = doctorSnapshot();
      render();
      break;
    }
    case 'help':
      pushLog(['omni=menú · omni o|c|q=directo · omni switch o|c|q=sync+motor · omni sync=pack al proyecto']);
      render(); break;
    default:
      if (id.startsWith('launch')) { await launchEngine(id); render(); }
  }
}
let busy = false;
async function activate(id) {
  if (busy) return;
  busy = true;
  try { await activateInner(id); }
  catch (e) { pushLog(['Error: ' + (e?.message || e)]); render(); }
  busy = false;
}

// ---------- input ----------
if (headless || !isTTY) {
  if (process.argv.includes('--preview')) { render(); process.exit(0); }
  console.log(JSON.stringify({
    ok: true, tui: 'omnicode-menu', layout: 'opencode-split-footer',
    menus: {
      main: ITEMS.map((i) => i.id),
      engine: ['auto', 'opencode', 'claude', 'qwen'],
      profile: PROFILE_OPTS,
    },
    footerGroups: ['Proyecto', 'Motores', 'Omni', 'Salir'],
    workflows: Object.keys(WORKFLOWS),
    status: { profile: status.profile, engines: status.doctor?.engines ?? null, claudeAuth: status.doctor?.claude_auth ?? null, problems: status.doctor?.problems ?? null },
    note: 'Interactivo: node core/src/menu.mjs (TTY).',
  }, null, 2));
  process.exit(0);
}

readline.emitKeypressEvents(process.stdin);
process.stdin.setRawMode(true);
process.stdin.on('keypress', (str, key) => {
  if (!key || busy) return;
  const cur = top2();
  const list = cur.name === 'profile' ? [...PROFILE_OPTS.map((p) => ({ id: p })), { id: 'back' }] : ITEMS;
  const len = list.length;
  if (key.name === 'up') { cur.sel = (cur.sel - 1 + len) % len; render(); }
  else if (key.name === 'down') { cur.sel = (cur.sel + 1) % len; render(); }
  else if (key.name === 'return') activate(list[cur.sel].id);
  else if (key.name === 'escape') { if (stack.length > 1) { stack.pop(); render(); } else activate('exit'); }
  else if (/^[1-9]$/.test(str) && cur.name === 'main') {
    const i = Number(str) - 1;
    if (i < ITEMS.length) { cur.sel = i; activate(ITEMS[i].id); }
  } else if (/^[1-4]$/.test(str) && cur.name === 'profile') {
    cur.sel = Number(str) - 1; activate(PROFILE_OPTS[cur.sel]);
  } else if (cur.name === 'main') {
    const k = String(str).toLowerCase();
    if (k === 'o') { cur.sel = 9; activate('launch_opencode'); }
    else if (k === 'c') { cur.sel = 10; activate('launch_claude'); }
    else if (k === 'q') { cur.sel = 11; activate('launch_qwen'); }
  }
});
process.stdin.on('end', () => process.exit(0));

render();
