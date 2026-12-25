#!/usr/bin/env node
/**
 * OmniCode TUI — pantalla estilo OpenCode (logo ASCII + caja de input abajo).
 * TODO corre dentro de este entorno: los motores se ejecutan en modo
 * headless (opencode run / claude -p / qwen one-shot) y su salida aparece
 * en el panel de Actividad. No se sale nunca al TUI de cada motor.
 *
 * Render: centrado al ancho real de la terminal y refresco suave
 * (re-scribe desde la última línea, sin clear brutal).
 *
 * Uso:
 *   node core/src/menu.mjs              # interactivo (TTY)
 *   node core/src/menu.mjs --preview    # vista estática
 *   node core/src/menu.mjs --headless   # JSON (tests)
 *
 * Abajo puedes escribir:
 *   - un motor:        opencode | claude | qwen | auto   (lo activa aquí)
 *   - un comando:      sync | plan | build | review | doctor | test | route
 *   - un cambio:       perfil local_ollama|low_cost|balanced|max_quality
 *   - o tu tarea libre (se ejecuta con el motor activo dentro de OmniCode)
 * Atajos: ctrl+p comandos · shift+tab motor · enter ejecutar · esc cancelar/salir
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..', '..');
const cwd = process.cwd();
const argv = process.argv.slice(2);
const headless = argv.includes('--headless');
const preview = argv.includes('--preview');
const isTTY = Boolean(process.stdin.isTTY && process.stdout.isTTY) && !preview;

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
  local_ollama: 'Ollama local ~0 costo', low_cost: 'DeepSeek/Qwen barato',
  balanced: 'mezcla calidad/costo', max_quality: 'máxima calidad',
};
const WORKFLOWS = {
  plan: 'Sigue el flujo OmniCode de PLAN (workflows/plan-build-review.md): entiende el alcance, lista archivos y riesgos, y propone pasos antes de tocar codigo.',
  build: 'Sigue el flujo OmniCode de BUILD (workflows/plan-build-review.md): implementa en pasos pequenos y verifica con el test mas estrecho.',
  review: 'Sigue el flujo OmniCode de REVIEW (workflows/plan-build-review.md): revisa los cambios recientes en busca de bugs, regresiones y tests faltantes.',
};
const ENGINES = ['auto', 'opencode', 'claude', 'qwen'];

const state = {
  doctor: doctorSnapshot(),
  profile: currentProfile(),
  engine: 'auto',
  buffer: '',
  palette: false,
  paletteSel: 0,
  running: false,
  runTask: '',
  runStartedAt: 0,
  runLines: [],
  log: ['Bienvenida OmniCode. Escribe abajo: un motor, un comando, o tu tarea.'],
  history: [], // acciones completadas (persisten, no se pierden)
};
const pushLog = (x) => {
  const arr = Array.isArray(x) ? x : [String(x)];
  state.log = [...state.log, ...arr].slice(-8);
};
const pushHistory = (action, result) => {
  const t = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  state.history.push({ t, action, result });
  if (state.history.length > 20) state.history.shift();
};

// ---------- panel de comandos (ctrl+p) ----------
const COMMANDS = [
  { id: 'sync', label: 'Sincronizar pack en el proyecto' },
  { id: 'plan', label: 'Plan (flujo proyecto)' },
  { id: 'build', label: 'Build (flujo proyecto)' },
  { id: 'review', label: 'Review (flujo proyecto)' },
  { id: 'doctor', label: 'Doctor / estado' },
  { id: 'test', label: 'Tests (smoke)' },
  { id: 'route', label: 'Modelo por tarea (route)' },
  { id: 'perfil', label: 'Perfil de consumo…' },
  ...ENGINES.map((e) => ({ id: 'engine:' + e, label: 'Motor activo: ' + e })),
  { id: 'help', label: 'Ayuda' },
  { id: 'exit', label: 'Salir' },
];

// ---------- logo ASCII (omni gris + code blanco, estilo opencode) ----------
const GLYPHS = {
  O: ['██████', '██  ██', '██  ██', '██  ██', '██████'],
  M: ['██  ██', '██████', '██████', '██  ██', '██  ██'],
  N: ['███  ██', '██ █ ██', '██  ███', '██   ██', '██   ██'],
  I: ['███', ' █ ', ' █ ', ' █ ', '███'],
  C: [' █████', '██    ', '██    ', '██    ', ' █████'],
  D: ['██████', '██   █', '██   █', '██   █', '██████'],
  E: ['██████', '██    ', '████  ', '██    ', '██████'],
};
function logoLines() {
  const word = 'OMNICODE';
  const rows = ['', '', '', '', ''];
  for (let i = 0; i < word.length; i++) {
    const g = GLYPHS[word[i]];
    for (let r = 0; r < 5; r++) rows[r] += (i ? ' ' : '') + g[r];
  }
  return rows;
}

// ---------- helpers de render ----------
const plain = (s) => String(s).replace(/\x1b\[[0-9;]*m/g, '');
const fit = (s, n) => { const p = plain(s); return p.length > n ? p.slice(0, Math.max(0, n - 1)) + '…' : s; };
const cols = () => (process.stdout.columns || 80);
const centerIn = (s) => {
  const w = cols();
  const len = plain(s).length;
  return ' '.repeat(Math.max(0, Math.floor((w - len) / 2))) + s;
};

const T = isTTY
  ? { c: '\x1b[36m', b: '\x1b[34m', y: '\x1b[33m', w: '\x1b[1;37m', gray: '\x1b[38;5;245m', r: '\x1b[0m', d: '\x1b[2m', g: '\x1b[32m' }
  : { c:'', b:'', y:'', w:'', gray:'', r:'', d:'', g:'' };
const SPIN = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

// ---------- construcción de líneas ----------
function activityBlock() {
  const w = cols();
  const inner = Math.max(30, Math.min(72, w - 8));
  const head = centerIn(`${T.d}── Actividad ──────────────────────────────${T.r}`);
  const lines = [];
  if (state.running) {
    const spin = SPIN[Math.floor(Date.now() / 120) % SPIN.length];
    const secs = Math.round((Date.now() - state.runStartedAt) / 1000);
    lines.push(centerIn(`  ${T.y}${spin}${T.r} ${T.w}${fit(state.runTask, 46)}${T.r} ${T.d}· ${secs}s${T.r}`));
    for (const l of state.runLines.slice(-4)) lines.push(centerIn(`  ${T.d}${fit(l, inner - 4)}${T.r}`));
    if (!state.runLines.length) lines.push(centerIn(`  ${T.d}esperando salida…${T.r}`));
  } else {
    for (const l of state.log.slice(-3)) lines.push(centerIn(`  ${T.d}${fit(l, inner - 4)}${T.r}`));
  }
  // Historial persistente (últimas 6 acciones completadas)
  if (state.history.length) {
    lines.push(centerIn(`  ${T.c} Historial${T.r} ${T.d}· lo que ya se hizo${T.r}`));
    for (const h of state.history.slice(-6)) {
      const ok = /exit 0|✓|ok/i.test(h.result || '');
      const mark = ok ? `${T.g}✓${T.r}` : `${T.y}·${T.r}`;
      lines.push(centerIn(`  ${T.d}${h.t}${T.r} ${mark} ${fit(h.action, 34)} ${T.d}→ ${fit(h.result || '', 22)}${T.r}`));
    }
  }
  // Qué podemos hacer (sugerencias contextuales)
  if (!state.running) {
    const next = state.history.length
      ? 'Siguiente: escribe una tarea, un comando (sync/plan/build/review/doctor/test), o shift+tab para cambiar motor'
      : 'Puedes: escribir una tarea libre · sync · plan · build · review · doctor · test · perfil <nombre>';
    lines.push(centerIn(`  ${T.c} Siguiente${T.r} ${T.d}· qué podemos hacer${T.r}`));
    lines.push(centerIn(`  ${T.d}${fit(next, inner - 4)}${T.r}`));
  }
  return [head, ...lines];
}
function inputBox() {
  const w = cols();
  const boxW = Math.max(44, Math.min(64, w - 6));
  const inner = boxW - 2;
  const placeholder = 'Escribe: claude · sync · plan · perfil · tu tarea…';
  const empty = state.buffer.length === 0;
  const l1raw = empty ? `${T.d}${placeholder}${T.r}` : `${T.c}▸${T.r} ${state.buffer}${T.c}▌${T.r}`;
  const stRaw = `${T.b}Menú${T.r} · ${state.profile} · ${T.w}${state.engine}${T.r}`;
  const padTo = (s, n) => s + ' '.repeat(Math.max(0, n - plain(s).length));
  const half = Math.max(0, Math.floor((w - boxW) / 2));
  const pad = ' '.repeat(half);
  return [
    pad + `${T.d}┌${'─'.repeat(inner)}┐${T.r}`,
    pad + `${T.b}│${T.r}${padTo(l1raw, inner)}${T.b}│${T.r}`,
    pad + `${T.b}│${T.r}${padTo(stRaw, inner)}${T.b}│${T.r}`,
    pad + `${T.d}└${'─'.repeat(inner)}┘${T.r}`,
  ];
}
function paletteBlock() {
  if (!state.palette) return [];
  const out = [centerIn(`  ${T.c}Comandos${T.r} ${T.d}(↑↓ · Enter · Esc)${T.r}`)];
  COMMANDS.forEach((cmd, i) => {
    const on = i === state.paletteSel;
    out.push(centerIn(`  ${on ? T.c + '▸' + T.r : ' '} ${T.d}${String(i + 1).padStart(2)}${T.r} ${cmd.label}`));
  });
  return out;
}
function hintLine() {
  return centerIn(`  ${T.d}shift+tab motor · ctrl+p comandos · enter ejecutar · esc cancelar/salir${T.r}`);
}

// ---------- render suave (sin clear brutal) ----------
let renderedLines = 0;
function render() {
  const logo = logoLines();
  const view = [
    '',
    ...logo.map((l, i) => centerIn((i < 4 ? T.gray : T.w) + l + T.r)),
    '',
    centerIn(`${T.d}fusión OpenCode + Claude + Qwen · todo corre dentro de OmniCode${T.r}`),
    '',
    ...activityBlock(),
    '',
    ...paletteBlock(),
    ...inputBox(),
    hintLine(),
    '',
  ];
  const text = view.join('\n') + '\n';
  const count = view.length;
  if (!isTTY) { process.stdout.write(text); renderedLines = count; return; }
  if (renderedLines > 0 && count > 0) {
    // suave: subir al inicio de la pantalla previa y reescribir línea a línea
    process.stdout.write(`\x1b[${renderedLines}F`);
    for (let i = 0; i < renderedLines; i++) process.stdout.write('\r\x1b[K' + (view[i] ?? '') + (i < renderedLines - 1 ? '\n' : ''));
    if (count > renderedLines) process.stdout.write('\n' + view.slice(renderedLines).join('\n') + '\n');
    if (count < renderedLines) process.stdout.write(`\x1b[${renderedLines - count}E`);
  } else {
    process.stdout.write(text);
  }
  renderedLines = count;
}
function hardClear() {
  if (isTTY) process.stdout.write('\x1b[2J\x1b[H');
  renderedLines = 0;
}

// ---------- ejecución SIEMPRE dentro del entorno ----------
function engineArgs(bin, prompt) {
  if (bin === 'opencode') return ['run', prompt];
  if (bin === 'claude') return ['-p', prompt];
  return [prompt]; // qwen: one-shot posicional
}
function killTree(child) {
  if (!child?.pid) return;
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else child.kill('SIGTERM');
}
let currentChild = null;
function runStream(cmd, args, label) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
    currentChild = child;
    state.running = true;
    state.runTask = label;
    state.runStartedAt = Date.now();
    state.runLines = [];
    render();
    let buf = '';
    const onChunk = (d) => {
      buf += d.toString();
      let i;
      while ((i = buf.search(/[\r\n]/)) !== -1) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 1);
        if (line.trim()) { state.runLines.push(plain(line).trim()); render(); }
      }
    };
    const finish = (code) => {
      if (buf.trim()) state.runLines.push(plain(buf).trim());
      state.running = false;
      pushLog([`fin · ${label} · exit ${code ?? '?'} · sigues en OmniCode`]);
      resolve(code ?? 0);
    };
    child.stdout.on('data', onChunk);
    child.stderr.on('data', onChunk);
    child.on('error', (e) => { pushLog(['No se pudo lanzar: ' + e.message]); state.running = false; currentChild = null; resolve(1); });
    child.on('exit', (code) => { currentChild = null; finish(code); });
  });
}
async function runEnginePrompt(prompt) {
  const bin = state.engine === 'auto'
    ? (state.doctor?.engines?.opencode_cli ? 'opencode' : state.doctor?.engines?.claude_cli ? 'claude' : state.doctor?.engines?.qwen_cli ? 'qwen' : null)
    : state.engine;
  if (!bin) { pushLog(['No hay motor instalado (opencode/claude/qwen).']); return; }
  if (bin === 'claude' && state.doctor && !state.doctor.claude_auth?.loggedIn && !process.env.ANTHROPIC_API_KEY) {
    pushLog(['AVISO Claude sin sesión: pedirá /login (una vez) o exporta ANTHROPIC_API_KEY.']);
  }
  const code = await runStream(bin, engineArgs(bin, prompt), `${bin}: ${fit(prompt, 42)}`);
  pushHistory(`${bin}: ${fit(prompt, 30)}`, `exit ${code}`);
  state.doctor = doctorSnapshot();
}
function setProfile(name) {
  if (!PROFILE_NOTE[name]) { pushLog([`Perfil desconocido: ${name}. Usa: ${Object.keys(PROFILE_NOTE).join(', ')}`]); return; }
  const p = path.join(root, '.omnicode', 'model-profiles.yaml');
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/^default:\s*\S+.*$/m, `default: ${name}`));
  state.profile = name;
  pushLog([`Perfil de consumo -> ${name} (${PROFILE_NOTE[name]})`]);
  pushHistory(`Perfil -> ${name}`, 'ok');
}
function runCapture(cmd, args, label) {
  pushLog([`${label}…`]);
  render();
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: 120000, shell: process.platform === 'win32', maxBuffer: 1024 * 512 });
  const out = ((r.stdout || '') + (r.stderr || '')).trim().split(/\r?\n/).filter(Boolean);
  if (r.status !== 0 && !out.length) out.push(`error (exit ${r.status})`);
  pushLog(out.slice(-5));
  pushHistory(label, r.status === 0 ? (out[0] || 'ok').slice(0, 40) : `exit ${r.status}`);
}
async function runCommand(id) {
  if (id.startsWith('engine:')) {
    state.engine = id.slice(7);
    pushLog([`Motor activo: ${state.engine} (todo corre aquí dentro)`]);
    pushHistory(`Motor -> ${state.engine}`, 'ok');
    return;
  }
  switch (id) {
    case 'exit': hardClear(); process.exit(0); break;
    case 'sync': runCapture(process.execPath, [path.join(root, 'core', 'src', 'sync.mjs'), '--path', cwd], 'Sincronizando pack'); break;
    case 'doctor': runCapture(process.execPath, [path.join(root, 'core', 'src', 'doctor.mjs')], 'Doctor'); break;
    case 'test': runCapture(process.execPath, [path.join(root, 'tests', 'smoke.mjs')], 'Tests smoke'); break;
    case 'route': runCapture(process.execPath, [path.join(root, 'core', 'src', 'router.mjs'), '--task', 'coding_deep'], 'Route'); break;
    case 'plan': case 'build': case 'review': await runEnginePrompt(WORKFLOWS[id]); break;
    case 'perfil': pushLog([`Perfil actual: ${state.profile}. Escribe: perfil local_ollama|low_cost|balanced|max_quality`]); break;
    case 'help': pushLog(['Escribe: motor (opencode/claude/qwen/auto) · comando (sync/plan/build/review/doctor/test/route) · "perfil X" · o tu tarea libre']); break;
  }
}
async function submit() {
  const raw = state.buffer.trim();
  state.buffer = '';
  if (!raw) { render(); return; }
  const low = raw.toLowerCase();
  if (['salir', 'exit', 'quit'].includes(low)) { await runCommand('exit'); return; }
  if (low === 'perfil' || low.startsWith('perfil ')) {
    const parts = low.split(/\s+/);
    if (parts.length === 1) await runCommand('perfil');
    else setProfile(parts[1]);
    render(); return;
  }
  if (['sync', 'plan', 'build', 'review', 'doctor', 'test', 'route', 'help'].includes(low)) {
    await runCommand(low); render(); return;
  }
  if (ENGINES.includes(low)) {
    state.engine = low;
    pushLog([`Motor activo: ${low} (todo corre aquí dentro)`]);
    pushHistory(`Motor -> ${low}`, 'ok');
    render(); return;
  }
  await runEnginePrompt(raw);
  render();
}

// ---------- headless / preview ----------
if (headless) {
  console.log(JSON.stringify({
    ok: true, tui: 'omnicode-menu', layout: 'opencode-welcome', execution: 'in-environment-headless',
    render: { centered: true, smooth: true, activity: 'spinner+elapsed+history+suggestions', historyPersistent: true },
    engines: { opencode: 'opencode run <msg>', claude: 'claude -p <msg>', qwen: 'qwen <msg>' },
    menus: { main: COMMANDS.map((c) => c.id), engine: ENGINES, profile: Object.keys(PROFILE_NOTE) },
    footerGroups: ['input', 'comandos', 'motor'],
    workflows: Object.keys(WORKFLOWS),
    status: { profile: state.profile, engine: state.engine, engines: state.doctor?.engines ?? null, claudeAuth: state.doctor?.claude_auth ?? null, problems: state.doctor?.problems ?? null, historyCount: state.history.length },
    note: 'Interactivo: node core/src/menu.mjs (TTY). Preview: --preview',
  }, null, 2));
  process.exit(0);
}
if (!isTTY) { render(); process.exit(0); }

// ---------- input ----------
readline.emitKeypressEvents(process.stdin);
process.stdin.setRawMode(true);
let spinTimer = null;
function ensureSpin() {
  if (spinTimer) return;
  spinTimer = setInterval(() => { if (state.running) render(); }, 120);
}
process.stdin.on('keypress', (str, key) => {
  if (!key) return;
  if (state.running) {
    if (key.name === 'escape') { pushLog(['cancelado por el usuario']); killTree(currentChild); }
    return;
  }
  if (key.ctrl && str === 'p') { state.palette = !state.palette; state.paletteSel = 0; render(); return; }
  if (key.name === 'tab' && (key.shift || str === '\x1b[Z')) {
    state.engine = ENGINES[(ENGINES.indexOf(state.engine) + 1) % ENGINES.length];
    pushLog([`Motor activo: ${state.engine}`]);
    render(); return;
  }
  if (state.palette) {
    const len = COMMANDS.length;
    if (key.name === 'up') { state.paletteSel = (state.paletteSel - 1 + len) % len; render(); }
    else if (key.name === 'down') { state.paletteSel = (state.paletteSel + 1) % len; render(); }
    else if (key.name === 'return') { state.palette = false; runCommand(COMMANDS[state.paletteSel].id).then(render); }
    else if (key.name === 'escape') { state.palette = false; render(); }
    else if (/^[1-9]$/.test(str) && Number(str) <= COMMANDS.length) {
      state.palette = false; runCommand(COMMANDS[Number(str) - 1].id).then(render);
    }
    return;
  }
  if (key.name === 'return') { submit(); return; }
  if (key.name === 'backspace') { state.buffer = state.buffer.slice(0, -1); render(); return; }
  if (key.name === 'escape') {
    if (state.buffer) { state.buffer = ''; render(); }
    else { hardClear(); process.exit(0); }
    return;
  }
  if (!key.ctrl && !key.meta && typeof str === 'string' && str.length === 1 && str >= ' ') {
    state.buffer += str; render();
  }
});
process.stdout.on('resize', () => { hardClear(); render(); });
process.stdin.on('end', () => process.exit(0));

render();
ensureSpin();
