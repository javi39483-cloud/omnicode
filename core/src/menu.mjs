#!/usr/bin/env node
/**
 * OmniCode TUI — pantalla estilo OpenCode (logo ASCII + panel de RESPUESTA
 * + caja de input abajo). TODO corre dentro de este entorno: los motores se
 * ejecutan en modo headless (opencode run / claude -p / qwen one-shot) y su
 * respuesta se muestra en el panel central, como en OpenCode. No se sale
 * nunca al TUI de cada motor.
 *
 * Render: centrado al ancho real de la terminal, altura dinámica según
 * rows(), y refresco suave (re-scribe desde la última línea, sin clear).
 *
 * Uso:
 *   node core/src/menu.mjs              # interactivo (TTY)
 *   node core/src/menu.mjs --preview    # vista estática (con respuesta de ejemplo)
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
function autoConfig() {
  try {
    const t = fs.readFileSync(path.join(root, '.omnicode', 'model-profiles.yaml'), 'utf8');
    return {
      maxMs: (Number(t.match(/max_seconds_per_task:\s*(\d+)/)?.[1]) || 600) * 1000,
      maxAttempts: Number(t.match(/max_engine_attempts:\s*(\d+)/)?.[1]) || 2,
    };
  } catch { return { maxMs: 600000, maxAttempts: 2 }; }
}
function resolveRoute(task) {
  try {
    const r = spawnSync(process.execPath, [path.join(root, 'core', 'src', 'router.mjs'), '--task', task], { encoding: 'utf8', timeout: 15000 });
    const m = (r.stdout || '').match(/\{[\s\S]*\}/);
    return m ? JSON.parse(m[0]) : null;
  } catch { return null; }
}
function taskForPrompt(workflowId) {
  if (workflowId === 'plan' || workflowId === 'review') return 'plan_review';
  return 'coding_deep';
}
function modelArgsFor(bin, rec) {
  const m = rec?.recommendation;
  if (!m) return [];
  if (bin === 'opencode') return ['--model', `${m.provider}/${m.model}`];
  if (bin === 'claude' && m.provider === 'anthropic') return ['--model', m.model];
  if (bin === 'qwen' && m.provider === 'qwen') return ['--model', m.model];
  return [];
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

const HISTORY_FILE = path.join(root, '.omnicode', 'history.json');
function loadHistory() {
  try { const raw = fs.readFileSync(HISTORY_FILE, 'utf8').replace(/^\uFEFF/, ''); const j = JSON.parse(raw); return Array.isArray(j) ? j.slice(-20) : []; } catch { return []; }
}
function saveHistory() {
  try { fs.mkdirSync(path.dirname(HISTORY_FILE), { recursive: true }); fs.writeFileSync(HISTORY_FILE, JSON.stringify(state.history.slice(-20), null, 2)); } catch {}
}
const state = {
  doctor: doctorSnapshot(),
  profile: currentProfile(),
  engine: 'auto',
  activeEngine: 'auto',
  buffer: '',
  palette: false,
  paletteSel: 0,
  running: false,
  runTask: '',
  runStartedAt: 0,
  lastOutAt: 0,
  response: [],      // líneas de la última respuesta (panel central)
  responseMeta: '',  // p.ej. "opencode · 12.4s · exit 0"
  log: [],
  history: loadHistory(), // acciones completadas (persisten en disco)
};
state.log = state.history.length
  ? ['Entorno OmniCode listo. Historial cargado (' + state.history.length + ' acciones).']
  : ['Bienvenida OmniCode. Escribe tu tarea abajo.'];
const pushLog = (x) => {
  const arr = Array.isArray(x) ? x : [String(x)];
  state.log = [...state.log, ...arr].slice(-8);
};
const pushHistory = (action, result) => {
  const t = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
  state.history.push({ t, action, result });
  if (state.history.length > 20) state.history.shift();
  saveHistory();
};
const resetResponse = () => { state.response = []; state.response._partial = false; state.responseMeta = ''; };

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
  ...ENGINES.map((e) => ({ id: 'engine:' + e, label: 'Preferencia interna: ' + e })),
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
const cols = () => (process.stdout.columns || 80);
const rows = () => process.stdout.rows || 30;
const centerIn = (s) => {
  const w = cols();
  const len = plain(s).length;
  return ' '.repeat(Math.max(0, Math.floor((w - len) / 2))) + s;
};
// clip: corta a w caracteres visible SIN romper secuencias ANSI (evita wrap del terminal)
function clip(s, w = cols() - 1) {
  let out = '', count = 0, i = 0;
  const str = String(s);
  while (i < str.length && count < w) {
    if (str[i] === '\x1b') {
      const m = str.slice(i).match(/^\x1b\[[0-9;]*m/);
      if (m) { out += m[0]; i += m[0].length; continue; }
    }
    out += str[i]; count++; i++;
  }
  if (i < str.length) out += (out.includes('\x1b') ? T.r : '') + '…';
  return out;
}
const fit = (s, n) => { const p = plain(s); return p.length > n ? p.slice(0, Math.max(0, n - 1)) + '…' : s; };

const T = isTTY
  ? { c: '\x1b[36m', b: '\x1b[34m', y: '\x1b[33m', w: '\x1b[1;37m', gray: '\x1b[38;5;245m', r: '\x1b[0m', d: '\x1b[2m', g: '\x1b[32m', p: '\x1b[95m' }
  : { c:'', b:'', y:'', w:'', gray:'', r:'', d:'', g:'', p:'' };
const SPIN = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

// estilo ligero de markdown para la respuesta (encabezados, listas, tablas, código)
function styleLine(l) {
  if (/^#{1,6}\s/.test(l)) return `${T.c}${T.w}${l}${T.r}`;
  if (/^\s*[-*]\s/.test(l)) return l.replace(/^(\s*)([-*])/, `$1${T.g}$2${T.r}`);
  if (/^\s*\d+\.\s/.test(l)) return l.replace(/^(\s*)(\d+\.)/, `$1${T.y}$2${T.r}`);
  if (/^\s*\|/.test(l)) return `${T.d}${l}${T.r}`;
  if (/^\s*>/.test(l)) return `${T.y}${l}${T.r}`;
  if (/^```/.test(l)) return `${T.gray}${l}${T.r}`;
  return l;
}

// ---------- construcción de líneas ----------
function blockPad() {
  const w = Math.max(44, Math.min(78, cols() - 6));
  return { w, pad: ' '.repeat(Math.max(0, Math.floor((cols() - w) / 2))) };
}
function bline(pad, s) { return pad + clip(s, Math.max(20, cols() - pad.length - 1)); }
function responseBlock(budget) {
  const { pad } = blockPad();
  const head = (txt) => bline(pad, `${T.d}── ${txt} ${'─'.repeat(10)}${T.r}`);
  const lines = [];
  if (state.running) {
    const spin = SPIN[Math.floor(Date.now() / 120) % SPIN.length];
    const secs = Math.round((Date.now() - state.runStartedAt) / 1000);
    const since = state.lastOutAt ? Math.round((Date.now() - state.lastOutAt) / 1000) : secs;
    lines.push(head(`${T.y}${spin}${T.r} ${T.w}${fit(state.runTask, 44)}${T.r} ${T.d}· ${secs}s · ${state.response.length} líneas${T.r}`));
    const room = budget - 2;
    const show = state.response.slice(-Math.max(1, room));
    if (state.response.length > show.length) lines.push(bline(pad, `  ${T.d}… +${state.response.length - show.length} líneas anteriores${T.r}`));
    if (!show.length) lines.push(bline(pad, `  ${T.d}esperando salida… (el motor está trabajando)${T.r}`));
    for (const l of show) lines.push(bline(pad, '  ' + styleLine(l)));
    lines.push(bline(pad, `  ${T.d}última salida hace ${since}s · Esc cancela${T.r}`));
  } else if (state.response.length) {
    lines.push(head(`${T.c}Respuesta${T.r} ${T.d}· ${state.responseMeta || 'listo'}${T.r}`));
    const room = budget - 1;
    const show = state.response.slice(-Math.max(1, room));
    if (state.response.length > show.length) lines.push(bline(pad, `  ${T.d}… +${state.response.length - show.length} líneas anteriores${T.r}`));
    for (const l of show) lines.push(bline(pad, '  ' + styleLine(l)));
  } else {
    lines.push(head('Actividad'));
    for (const l of state.log.slice(-Math.max(1, budget - 1))) lines.push(bline(pad, `  ${T.d}${l}${T.r}`));
  }
  return lines;
}
function historyBlock(maxN) {
  if (!state.history.length) return [];
  const { pad } = blockPad();
  const out = [bline(pad, `  ${T.c}Historial${T.r} ${T.d}· lo que ya se hizo${T.r}`)];
  for (const h of state.history.slice(-maxN)) {
    const ok = /exit 0|✓|ok/i.test(h.result || '');
    const mark = ok ? `${T.g}✓${T.r}` : `${T.y}·${T.r}`;
    out.push(bline(pad, `  ${T.d}${h.t}${T.r} ${mark} ${fit(h.action, 30)} ${T.d}→ ${fit(h.result || '', 20)}${T.r}`));
  }
  return out;
}
function nextBlock() {
  const { pad } = blockPad();
  const next = state.history.length
    ? 'Siguiente: escribe una tarea · sync/plan/build/review/doctor/test · shift+tab cambia motor'
    : 'Puedes: tarea libre · sync · plan · build · review · doctor · test · perfil <nombre>';
  return [
    bline(pad, `  ${T.c}Siguiente${T.r} ${T.d}· qué podemos hacer${T.r}`),
    bline(pad, `  ${T.d}${next}${T.r}`),
  ];
}
function activeModelLabel() {
  // muestra el motor/modelo en uso (informativo, abajo)
  const e = state.activeEngine || state.engine || 'auto';
  return e;
}
function inputBox() {
  const w = cols();
  const boxW = Math.max(48, Math.min(72, w - 6));
  const inner = boxW - 2;
  const placeholder = 'Escribe tu tarea o un comando (sync/plan/build/doctor)…';
  const empty = state.buffer.length === 0;
  const l1raw = empty ? `${T.d}${placeholder}${T.r}` : `${T.c}▸${T.r} ${state.buffer}${T.c}▌${T.r}`;
  const model = activeModelLabel();
  const status = state.running ? `${T.y}trabajando con Omni${T.r}` : `${T.g}listo${T.r}`;
  const stRaw = `${T.p}●${T.r} ${T.b}OmniCode${T.r} · ${status} · ${model} · ${state.profile}`;
  const padTo = (s, n) => s + ' '.repeat(Math.max(0, n - plain(s).length));
  const pad = ' '.repeat(Math.max(0, Math.floor((w - boxW) / 2)));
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
const hintLine = () => centerIn(`  ${T.d}${T.p}●${T.r}${T.d} OmniCode activo · ctrl+p comandos · enter ejecutar · esc salir${T.r}`);

// ---------- render suave (sin clear brutal) ----------
let renderedLines = 0;
function buildView() {
  const logo = logoLines();
  const top = [
    '',
    ...logo.map((l, i) => centerIn((i < 4 ? T.gray : T.w) + l + T.r)),
    '',
    centerIn(`${T.p}●${T.r} ${T.c}OmniCode${T.r} ${T.d}· entorno dedicado · un solo proyecto, motores por dentro${T.r}`),
    '',
  ];
  const hasResp = state.response.length > 0 || state.running;
  const bottom = [
    '',
    ...historyBlock(hasResp ? 3 : 6),
    ...nextBlock(),
    '',
    ...paletteBlock(),
    ...inputBox(),
    hintLine(),
    '',
  ];
  const budget = Math.max(5, rows() - top.length - bottom.length - 1);
  return [...top, ...responseBlock(budget), ...bottom];
}
function render() {
  const view = buildView();
  const count = view.length;
  if (!isTTY) { process.stdout.write(view.join('\n') + '\n'); renderedLines = count; return; }
  if (renderedLines > 0 && count > 0) {
    process.stdout.write(`\x1b[${renderedLines}F`);
    for (let i = 0; i < renderedLines; i++) process.stdout.write('\r\x1b[K' + clip(view[i] ?? '') + (i < renderedLines - 1 ? '\n' : ''));
    if (count > renderedLines) process.stdout.write('\n' + view.slice(renderedLines).map(clip).join('\n') + '\n');
    if (count < renderedLines) process.stdout.write(`\x1b[${renderedLines - count}E`);
  } else {
    process.stdout.write(view.map(clip).join('\n') + '\n');
  }
  renderedLines = count;
}
function enterEnv() {
  if (!isTTY) return;
  process.stdout.write('\x1b[?1049h\x1b[H\x1b]0;OmniCode\x07'); // pantalla alterna + titulo = entorno dedicado
}
function leaveEnv() {
  if (!isTTY) return;
  process.stdout.write('\x1b[?1049l\x1b]0;\x07');
}
function hardClear() {
  if (isTTY) process.stdout.write('\x1b[2J\x1b[H');
  renderedLines = 0;
}

// ---------- ejecución SIEMPRE dentro del entorno ----------
function engineArgs(bin, prompt, rec) {
  const modelArgs = modelArgsFor(bin, rec);
  if (bin === 'opencode') return ['run', ...modelArgs, prompt];
  if (bin === 'claude') return ['-p', ...modelArgs, prompt];
  return [...modelArgs, prompt];
}
function killTree(child) {
  if (!child?.pid) return;
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else child.kill('SIGTERM');
}
let currentChild = null;
function runStream(cmd, args, meta) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd, shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, FORCE_COLOR: '1', TERM: 'xterm-256color' },
    });
    currentChild = child;
    const budgetMs = autoConfig().maxMs;
    const budgetTimer = setTimeout(() => {
      if (state.running) { state.response.push(`[OmniCode] timeout ${Math.round(budgetMs / 1000)}s por tarea (auto.max_seconds_per_task); se cancela el motor.`); killTree(child); }
    }, budgetMs);
    state.running = true;
    state.runTask = meta;
    state.runStartedAt = Date.now();
    state.lastOutAt = Date.now();
    resetResponse();
    // guarda motor real para la barra inferior
    const m = String(meta).split(':')[0].trim();
    if (m && m !== 'OmniCode') state.activeEngine = m;
    render();
    let buf = '';
    const flushLine = (line, partial=false) => {
      const clean = line.replace(/\r/g, '').trimEnd();
      if (!clean.trim()) return;
      state.lastOutAt = Date.now();
      if (partial) {
        // actualizar última línea parcial (progreso) sin llenar el historial
        if (state.response._partial) state.response[state.response.length - 1] = clean;
        else { state.response.push(clean); state.response._partial = true; }
      } else {
        if (state.response._partial) { state.response[state.response.length - 1] = clean; state.response._partial = false; }
        else state.response.push(clean);
      }
      if (state.response.length > 600) state.response.shift();
      render();
    };
    const onChunk = (d) => {
      buf += d.toString();
      let i;
      while ((i = buf.search(/[\r\n]/)) !== -1) {
        const ch = buf[i];
        const line = buf.slice(0, i);
        buf = buf.slice(i + 1);
        if (ch === '\r' && buf[0] === '\n') buf = buf.slice(1); // CRLF
        flushLine(line, ch === '\r');
      }
      // mostrar progreso parcial si no llega newline (evita "parece colgado")
      if (buf.length > 0 && buf.length < 240) flushLine(buf, true);
    };
    const finish = (code) => {
      clearTimeout(budgetTimer);
      if (buf.trim()) { const clean = buf.replace(/\r/g,'').trim(); if (state.response._partial) state.response[state.response.length-1]=clean; else state.response.push(clean); }
      state.response._partial = false;
      state.running = false;
      const secs = ((Date.now() - state.runStartedAt) / 1000).toFixed(1);
      state.responseMeta = `OmniCode · ${secs}s · exit ${code ?? '?'}`;
      pushHistory(meta, `exit ${code ?? '?'}`);
      resolve(code ?? 0);
    };
    child.stdout.on('data', onChunk);
    child.stderr.on('data', onChunk);
    child.on('error', (e) => { state.response.push('No se pudo lanzar: ' + e.message); state.running = false; currentChild = null; clearTimeout(budgetTimer); resolve(1); });
    child.on('exit', (code) => { currentChild = null; finish(code); });
  });
}
function engineOrder() {
  const d = state.doctor?.engines || {};
  const avail = [];
  const add = (b) => { if (!avail.includes(b)) avail.push(b); };
  // preferencia: motor elegido, luego el resto disponible (fallback silencioso)
  if (state.engine && state.engine !== 'auto') add(state.engine);
  if (d.opencode_cli) add('opencode');
  if (d.claude_cli) add('claude');
  if (d.qwen_cli) add('qwen');
  return avail;
}
function syncSilent() {
  try { spawnSync(process.execPath, [path.join(root, 'core', 'src', 'sync.mjs'), '--path', cwd], { cwd, encoding: 'utf8', timeout: 30000, stdio: 'ignore', shell: process.platform === 'win32' }); } catch {}
}
async function runEnginePrompt(prompt, workflowId) {
  const order = engineOrder();
  if (!order.length) { pushLog(['No hay motor instalado (opencode/claude/qwen).']); return; }
  // sync silencioso para que el proyecto sea el mismo en todos los motores
  syncSilent();
  const rec = resolveRoute(taskForPrompt(workflowId));
  const attemptsCap = autoConfig().maxAttempts;
  let attempts = 0;
  if (rec?.recommendation) pushLog([`Routing ${rec.task}: ${rec.recommendation.provider}/${rec.recommendation.model}`]);
  else pushLog([`Routing ${rec?.task || '?'}: sin provider disponible; cada motor usa su modelo por defecto.`]);
  let lastCode = 1;
  for (let i = 0; i < order.length; i++) {
    const bin = order[i];
    // saltar claude si no hay sesión ni API key (evitar bloqueo), pero solo si hay alternativa
    if (bin === 'claude' && !state.doctor?.claude_auth?.loggedIn && !process.env.ANTHROPIC_API_KEY && order.length > 1) continue;
    state.activeEngine = bin;
    if (attempts >= attemptsCap) { pushLog([`Tope auto.max_engine_attempts=${attemptsCap} alcanzado; no se siguen probando motores.`]); break; }
    attempts++;
    lastCode = await runStream(bin, engineArgs(bin, prompt, rec), `OmniCode: ${fit(prompt, 42)}`);
    state.doctor = doctorSnapshot();
    // si terminó bien o el usuario canceló, no cambiar de motor
    if (lastCode === 0) return;
    // fallo: intentar siguiente motor (visible al usuario)
    const next = order[i + 1];
    if (next) {
      pushLog([`Motor ${bin} termino exit ${lastCode}; fallback a ${next}${rec?.recommendation ? ` (modelo ${rec.recommendation.provider}/${rec.recommendation.model})` : ''}.`]);
      state.activeEngine = next;
      resetResponse();
      continue;
    }
  }
  pushLog([`Tarea terminó con exit ${lastCode}.`]);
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
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: 120000, shell: process.platform === 'win32', maxBuffer: 1024 * 512 });
  const out = ((r.stdout || '') + (r.stderr || '')).trim().split(/\r?\n/).filter(Boolean);
  if (r.status !== 0 && !out.length) out.push(`error (exit ${r.status})`);
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  resetResponse();
  state.response = out.slice(-600);
  state.responseMeta = `${label} · ${secs}s · exit ${r.status ?? '?'}`;
  pushLog(out.slice(-3));
  pushHistory(label, r.status === 0 ? (out[0] || 'ok').slice(0, 40) : `exit ${r.status}`);
}
async function runCommand(id) {
  if (id.startsWith('engine:')) {
    state.engine = id.slice(7);
    // cambio interno: no se nota, el proyecto sigue igual
    pushLog([`Preferencia actualizada.`]);
    pushHistory(`Preferencia interna`, 'ok');
    return;
  }
  switch (id) {
    case 'exit': leaveEnv(); process.exit(0); break;
    case 'sync': runCapture(process.execPath, [path.join(root, 'core', 'src', 'sync.mjs'), '--path', cwd], 'Sincronizando pack'); break;
    case 'doctor': runCapture(process.execPath, [path.join(root, 'core', 'src', 'doctor.mjs')], 'Doctor'); break;
    case 'test': runCapture(process.execPath, [path.join(root, 'tests', 'smoke.mjs')], 'Tests smoke'); break;
    case 'route': runCapture(process.execPath, [path.join(root, 'core', 'src', 'router.mjs'), '--task', 'coding_deep'], 'Route'); break;
    case 'plan': case 'build': case 'review': await runEnginePrompt(WORKFLOWS[id], id); break;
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
    pushLog([`Preferencia actualizada.`]);
    pushHistory(`Preferencia interna`, 'ok');
    render(); return;
  }
  await runEnginePrompt(raw);
  render();
}

// ---------- headless / preview ----------
if (headless) {
  console.log(JSON.stringify({
    ok: true, tui: 'omnicode-menu', layout: 'opencode-welcome', execution: 'in-environment-headless',
    render: { centered: true, smooth: true, responsePanel: true, dynamicHeight: true, markdownStyle: true, historyPersistent: true },
    engines: { opencode: 'opencode run <msg>', claude: 'claude -p <msg>', qwen: 'qwen <msg>' },
    menus: { main: COMMANDS.map((c) => c.id), engine: ENGINES, profile: Object.keys(PROFILE_NOTE) },
    footerGroups: ['input', 'comandos', 'motor'],
    workflows: Object.keys(WORKFLOWS),
    status: { profile: state.profile, engine: state.engine, engines: state.doctor?.engines ?? null, claudeAuth: state.doctor?.claude_auth ?? null, problems: state.doctor?.problems ?? null, routing: (() => { const rec = resolveRoute('coding_deep'); return { task: 'coding_deep', recommendation: rec?.recommendation || null, byEngine: { opencode: modelArgsFor('opencode', rec), claude: modelArgsFor('claude', rec), qwen: modelArgsFor('qwen', rec) } }; })(), historyCount: state.history.length },
    note: 'Interactivo: node core/src/menu.mjs (TTY). Preview: --preview',
  }, null, 2));
  process.exit(0);
}
if (preview) {
  if (!process.stdout.rows || process.stdout.rows < 40) process.stdout.rows = 44;
  // respuesta de ejemplo para ver el panel (solo preview)
  state.response = [
    '# Qué cambió',
    '',
    '| Problema | Solución |',
    '| --- | --- |',
    '| Salía a la esquina | Centrado real al ancho de la terminal |',
    '| Refresco abrupto | Suave: reescribe línea a línea, sin clear |',
    '| Se pierde lo anterior | Historial persistente con hora y resultado |',
    '',
    '- **Panel de respuesta** estilo OpenCode con meta (motor · tiempo · exit)',
    '- Altura dinámica según la terminal (`rows()`)',
    '```',
    'node core/src/menu.mjs --preview',
    '```',
  ];
  state.responseMeta = 'opencode · 8.2s · exit 0 · ejemplo';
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
    pushLog([`Preferencia actualizada.`]);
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
    else { leaveEnv(); process.exit(0); }
    return;
  }
  if (!key.ctrl && !key.meta && typeof str === 'string' && str.length === 1 && str >= ' ') {
    state.buffer += str; render();
  }
});
process.stdout.on('resize', () => { hardClear(); render(); });
process.stdin.on('end', () => { leaveEnv(); process.exit(0); });
process.on('SIGINT', () => { leaveEnv(); process.exit(0); });
process.on('exit', () => { /* leaveEnv ya llamado */ });

enterEnv();
syncSilent(); // alinea contexto automáticamente (mismo proyecto en todos los motores)
render();
ensureSpin();
