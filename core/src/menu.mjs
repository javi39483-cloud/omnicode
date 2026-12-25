#!/usr/bin/env node
/**
 * OmniCode TUI — menú de terminal para elegir motor (OpenCode/Claude/Qwen)
 * y administrar OmniCode, estilo "launcher con panel de estado".
 *
 * Uso:
 *   node core/src/menu.mjs              # interactivo (TTY)
 *   node core/src/menu.mjs --headless   # imprime estructura+estado en JSON (tests)
 *
 * Controles: ↑↓ mover · Enter elegir · números directos · Esc/volver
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
    const r = spawnSync(process.execPath, [path.join(root, 'core', 'src', 'doctor.mjs')], {
      encoding: 'utf8', timeout: 20000,
    });
    return JSON.parse(r.stdout);
  } catch { return null; }
}

function currentProfile() {
  try {
    const y = fs.readFileSync(path.join(root, '.omnicode', 'model-profiles.yaml'), 'utf8');
    const m = y.match(/^default:\s*(\S+)/m);
    return m ? m[1] : 'balanced';
  } catch { return '?'; }
}

const PROFILE_NOTE = {
  local_ollama: '~0 costo (Ollama local)',
  low_cost: 'barato (DeepSeek/Qwen fast)',
  balanced: 'mezcla calidad/costo',
  max_quality: 'caro (máxima calidad)',
};

const ENGINES = [
  { id: 'auto', label: 'Auto (recomendado)', bin: null },
  { id: 'opencode', label: 'OpenCode', bin: 'opencode' },
  { id: 'claude', label: 'Claude Code', bin: 'claude' },
  { id: 'qwen', label: 'Qwen Code', bin: 'qwen' },
];

const MAIN_ITEMS = [
  { id: 'launch', label: 'Abrir motor', hint: 'selector OpenCode/Claude/Qwen' },
  { id: 'sync', label: 'Sincronizar proyecto', hint: 'AGENTS/CLAUDE/MCP/commands/skills' },
  { id: 'route', label: 'Ver modelo por tarea (route)', hint: '' },
  { id: 'doctor', label: 'Doctor / estado', hint: '' },
  { id: 'test', label: 'Tests (smoke)', hint: '' },
  { id: 'profile', label: 'Cambiar perfil de consumo', hint: 'costo de API' },
  { id: 'help', label: 'Ayuda', hint: '' },
  { id: 'exit', label: 'Salir', hint: '' },
];

const status = { doctor: doctorSnapshot(), profile: currentProfile() };

// ---------- render ----------
const C = isTTY ? { g: '\x1b[32m', c: '\x1b[36m', y: '\x1b[33m', d: '\x1b[2m', b: '\x1b[1m', r: '\x1b[0m', dim: '\x1b[2m' } : { g:'', c:'', y:'', d:'', b:'', r:'', dim:'' };
const W = 58;
const line = (s = '') => '│' + ' '.repeat(0) + s.padEnd(W - 2) + '│';
const top = '┌' + '─'.repeat(W - 2) + '┐';
const bot = '└' + '─'.repeat(W - 2) + '┘';

function statusLines() {
  const d = status.doctor;
  const engines = d ? [
    `OpenCode ${d.engines.opencode_cli ? '✓' : '✗'}`,
    `Claude ${d.engines.claude_cli ? (d.claude_auth?.loggedIn ? '✓' : '✓(sin sesión)') : '✗'}`,
    `Qwen ${d.engines.qwen_cli ? '✓' : '✗'}`,
  ].join('  ·  ') : 'no disponible';
  const probs = d ? (d.problems?.length ? d.problems.length + ' problema(s)' : 'ninguno') : '?';
  return [
    line(`${C.c}Motores${C.r}  ${engines}`),
    line(`${C.c}Perfil${C.r}   ${status.profile} (${PROFILE_NOTE[status.profile] || 'custom'})`),
    line(`${C.c}Proyecto${C.r} ${cwd.length > 40 ? '…' + cwd.slice(-39) : cwd}`),
    line(`${C.c}Estado${C.r}  ${probs}${d?.warnings?.length ? C.y + ' · ' + d.warnings.length + ' aviso(s)' + C.r : ''}`),
  ];
}

function header(title) {
  return [
    top,
    line(`${C.b}${C.c}◈ OmniCode${C.r} · fusión OpenCode + Claude + Qwen`),
    line(`${C.dim}${title}${C.r}`),
    '├' + '─'.repeat(W - 2) + '┤',
    ...statusLines(),
    '├' + '─'.repeat(W - 2) + '┤',
  ];
}

function menuView(items, sel, footer) {
  const rows = items.map((it, i) => {
    const mark = i === sel ? `${C.c}▸ ${C.r}` : '  ';
    const num = `${C.dim}${(i + 1) % 10}${C.r} `;
    const hint = it.hint ? `${C.dim} ${it.hint}${C.r}` : '';
    return line(`${mark}${num}${it.label}${hint}`);
  });
  return [
    ...header(footer || '↑↓ mover · Enter elegir · números directos · Esc/volver'),
    ...rows,
    bot,
  ].join('\n');
}

function clear() { if (isTTY) process.stdout.write('\x1b[2J\x1b[H'); }

// ---------- acciones ----------
function runChild(cmd, args) {
  return new Promise((resolve) => {
    process.stdin.setRawMode?.(false);
    process.stdout.write('\x1b[2J\x1b[H');
    const child = spawn(cmd, args, { stdio: 'inherit', cwd, shell: process.platform === 'win32' });
    child.on('exit', (code) => { process.stdin.setRawMode?.(true); setTimeout(() => resolve(code ?? 0), 150); });
    child.on('error', (e) => { console.error('No se pudo lanzar: ' + e.message); process.stdin.setRawMode?.(true); setTimeout(() => resolve(1), 500); });
  });
}

async function launchEngine(id) {
  let bin = id;
  if (id === 'auto') {
    const d = status.doctor;
    bin = d?.engines?.opencode_cli ? 'opencode' : d?.engines?.claude_cli ? 'claude' : d?.engines?.qwen_cli ? 'qwen' : null;
    if (!bin) { console.error('No hay motor instalado.'); await pause(); return; }
  }
  if (bin === 'claude' && status.doctor && !status.doctor.claude_auth?.loggedIn && !process.env.ANTHROPIC_API_KEY) {
    console.log(`${C.y}Aviso:${C.r} Claude Code sin sesión. Se abrirá y pedirá /login (una vez).`);
    console.log(`${C.dim}Alternativas: claude -> /login, o exporta ANTHROPIC_API_KEY${C.r}`);
  }
  console.log(`${C.c}OmniCode -> ${bin}${C.r} ${C.dim}(${cwd})${C.r}`);
  await runChild(bin, []);
}

function setProfile(name) {
  const p = path.join(root, '.omnicode', 'model-profiles.yaml');
  let y = fs.readFileSync(p, 'utf8');
  y = y.replace(/^default:\s*\S+.*$/m, `default: ${name}`);
  fs.writeFileSync(p, y);
  status.profile = name;
}

async function pause(msg = '  Pulsa cualquier tecla para volver al menú…') {
  if (!isTTY) return;
  process.stdin.setRawMode?.(true);
  process.stdout.write('\n' + C.dim + msg + C.r + '\n');
  await new Promise((res) => {
    const h = () => { process.stdin.off('keypress', h); res(); };
    readline.emitKeypressEvents(process.stdin);
    process.stdin.once('keypress', h);
    process.stdin.resume();
  });
}

// ---------- menús ----------
let stack = [{ name: 'main', sel: 0 }];
const top2 = () => stack[stack.length - 1];

function render() {
  const cur = top2();
  clear();
  if (cur.name === 'main') process.stdout.write(menuView(MAIN_ITEMS, cur.sel));
  else if (cur.name === 'engine') {
    const items = ENGINES.map((e) => ({ id: e.id, label: e.label, hint: e.id === 'auto' ? '(detectado)' : '' }));
    items.push({ id: 'back', label: 'Volver', hint: '' });
    process.stdout.write(menuView(items, cur.sel, 'Elige el motor · Esc/volver'));
  } else if (cur.name === 'profile') {
    const items = ['local_ollama', 'low_cost', 'balanced', 'max_quality'].map((p) => ({
      id: p, label: p + (p === status.profile ? '  (actual)' : ''), hint: PROFILE_NOTE[p],
    }));
    items.push({ id: 'back', label: 'Volver', hint: '' });
    process.stdout.write(menuView(items, cur.sel, 'Perfil de consumo · aplica a omni route'));
  }
}

async function activateInner(id) {
  const cur = top2();
  if (id === 'back') { stack.pop(); render(); return; }
  if (cur.name === 'main') {
    if (id === 'launch') { stack.push({ name: 'engine', sel: 0 }); render(); return; }
    if (id === 'profile') { stack.push({ name: 'profile', sel: 0 }); render(); return; }
    if (id === 'exit') { shutdown(0); return; }
    const map = {
      sync: [path.join(root, 'core', 'src', 'sync.mjs'), ['--path', cwd]],
      route: [path.join(root, 'core', 'src', 'router.mjs'), []],
      doctor: [path.join(root, 'core', 'src', 'doctor.mjs'), []],
      test: [path.join(root, 'tests', 'smoke.mjs'), []],
    };
    if (map[id]) {
      await runChild(process.execPath, map[id]);
      await pause();
      status.doctor = doctorSnapshot();
      status.profile = currentProfile();
      render();
    }
    if (id === 'help') {
      console.log('\n  omni            -> este menú');
      console.log('  omni o|c|q      -> motor directo (sin menú)');
      console.log('  omni sync [dir] -> lleva el pack al proyecto');
      console.log('  omni switch o|c|q -> sync + motor');
      console.log('  omni doctor / route / test\n');
      await pause();
      render();
    }
    return;
  }
  if (cur.name === 'engine') {
    if (id === 'back') { stack.pop(); render(); return; }
    await launchEngine(id);
    status.doctor = doctorSnapshot();
    render();
    return;
  }
  if (cur.name === 'profile') {
    setProfile(id);
    await pause(`  Perfil cambiado a: ${id}`);
    stack.pop();
    render();
  }
}

function shutdown(code) {
  process.stdout.write('\x1b[2J\x1b[H');
  process.exit(code);
}

// ---------- input ----------
let busy = false;
async function activate(id) {
  if (busy) return;
  busy = true;
  try { await activateInner(id); }
  catch (e) { console.error('Error: ' + (e?.message || e)); await pause('  Pulsa una tecla para continuar…'); }
  busy = false;
}

if (headless || !isTTY) {
  const out = {
    ok: true,
    tui: 'omnicode-menu',
    menus: { main: MAIN_ITEMS.map((i) => i.id), engine: ENGINES.map((e) => e.id), profile: ['local_ollama', 'low_cost', 'balanced', 'max_quality'] },
    status: { profile: status.profile, engines: status.doctor?.engines ?? null, claudeAuth: status.doctor?.claude_auth ?? null, problems: status.doctor?.problems ?? null },
    note: 'Interactivo: node core/src/menu.mjs (TTY).',
  };
  console.log(JSON.stringify(out, null, 2));
  process.exit(0);
}

readline.emitKeypressEvents(process.stdin);
process.stdin.setRawMode(true);
process.stdin.on('keypress', (str, key) => {
  if (!key) return;
  const cur = top2();
  const len = cur.name === 'main' ? MAIN_ITEMS.length : cur.name === 'engine' ? ENGINES.length + 1 : 5;
  if (key.name === 'up') { cur.sel = (cur.sel - 1 + len) % len; render(); }
  else if (key.name === 'down') { cur.sel = (cur.sel + 1) % len; render(); }
  else if (key.name === 'return') {
    const id = cur.name === 'main' ? MAIN_ITEMS[cur.sel].id
      : cur.name === 'engine' ? (cur.sel < ENGINES.length ? ENGINES[cur.sel].id : 'back')
      : (cur.sel < 4 ? ['local_ollama', 'low_cost', 'balanced', 'max_quality'][cur.sel] : 'back');
    activate(id);
  }
  else if (key.name === 'escape') { if (stack.length > 1) { stack.pop(); render(); } else shutdown(0); }
  else if (/^[0-9]$/.test(str)) {
    const n = str === '0' ? len - 1 : Number(str) - 1;
    if (n < len) {
      cur.sel = n;
      const id = cur.name === 'main' ? MAIN_ITEMS[n].id
        : cur.name === 'engine' ? (n < ENGINES.length ? ENGINES[n].id : 'back')
        : (n < 4 ? ['local_ollama', 'low_cost', 'balanced', 'max_quality'][n] : 'back');
      activate(id);
    }
  }
});
process.stdin.on('end', () => shutdown(0));

render();
