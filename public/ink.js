// Dead Set: Criminal Sketches — the ink (design/NEXT-SIX-MODES.md §3.6).
//
// One continuous stroke per turn, drawn with a finger on the phone, streamed live to every screen in chunks
// (POST /api/rooms/:code/ink → SSE `event: ink`), then sent whole as the command `d.stroke`, the only copy kept.
// Every sketch is an SVG in a 0–1000 square: one path per stroke, in its artist's ink, under a pencil filter.
//
// The live stroke (the one being drawn now) lives here, outside the view: `liveFor(v)` gives it to the renderer,
// and arriving chunks write straight into the path marked [data-ink-live], so no render runs per chunk.

import { esc } from './kit.js';

/** Ten muted inks, one per seat in seat order (the ring's halos use the same). */
export const INKS = ['#7d2a2c', '#2f4f86', '#2f7464', '#a87a22', '#6a3c70', '#4b5a6b', '#a24d28', '#56692e', '#80583a', '#6d6964'];
export const STROKE_W = 9;

const seated = (v) => [...v.players].sort((a, b) => a.seat - b.seat).map((p) => p.id);
export const inkOf = (v, id) => INKS[Math.max(0, seated(v).indexOf(id)) % INKS.length];

/** A smooth path through flat [x, y, …] points: quadratic curves through the midpoints. A single point is a dot. */
export function pathD(pts) {
  const n = (pts?.length ?? 0) >> 1;
  if (!n) return '';
  if (n === 1) return `M${pts[0]} ${pts[1]}l.1 0`;
  let d = `M${pts[0]} ${pts[1]}`;
  if (n === 2) return `${d}L${pts[2]} ${pts[3]}`;
  for (let i = 1; i < n - 1; i++) {
    const x = pts[2 * i]; const y = pts[2 * i + 1];
    d += `Q${x} ${y} ${((x + pts[2 * i + 2]) / 2).toFixed(1)} ${((y + pts[2 * i + 3]) / 2).toFixed(1)}`;
  }
  return `${d}L${pts[2 * n - 2]} ${pts[2 * n - 1]}`;
}

/** Ramer–Douglas–Peucker on flat points. */
export function simplify(pts, eps) {
  const n = pts.length >> 1;
  if (n < 3) return pts.slice();
  const keep = new Uint8Array(n); keep[0] = 1; keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const ax = pts[2 * a]; const ay = pts[2 * a + 1]; const bx = pts[2 * b]; const by = pts[2 * b + 1];
    const dx = bx - ax; const dy = by - ay; const len = Math.hypot(dx, dy) || 1;
    let far = -1; let best = eps;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[2 * i] - dx * pts[2 * i + 1] + bx * ay - by * ax) / len;
      if (d > best) { best = d; far = i; }
    }
    if (far >= 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push(pts[2 * i], pts[2 * i + 1]);
  return out;
}

// ── The live stroke ────────────────────────────────────────────────────────
const LIVE = { turn: -1, by: null, pts: [] };
let H = null; // { post(chunk), finish(pts), me(), sound(n) }

/** The stroke being drawn right now in this view's turn, or none. */
export function liveFor(v) {
  const st = v.sketches;
  if (!st || v.phase !== 'D_DRAW' || LIVE.turn !== st.turnSeq) return null;
  return LIVE.pts.length ? { by: LIVE.by, pts: LIVE.pts } : null;
}

function paintLive() {
  const d = pathD(LIVE.pts);
  for (const el of document.querySelectorAll('[data-ink-live]')) el.setAttribute('d', d);
}

/** A chunk from the room's live channel. My own chunks are already on my screen. */
export function onInk(msg, v) {
  if (!msg || !Array.isArray(msg.pts) || msg.by === H?.me?.()) return;
  if (v?.sketches && msg.turn < v.sketches.turnSeq) return; // a turn already closed
  if (LIVE.turn !== msg.turn) { LIVE.turn = msg.turn; LIVE.by = msg.by; LIVE.pts = []; }
  LIVE.pts.push(...msg.pts);
  paintLive();
  H?.sound?.(msg.pts.length >> 1);
}

// ── Capture (the artist's phone) ───────────────────────────────────────────
const bound = new WeakSet();
const CAP = { on: false, turn: -1, done: -1, sent: 0, seq: 0, t0: 0, timer: 0, flush: 0, el: null };

export function initInk(h) { H = h; }

/** Attach the pen to every drawable sheet just rendered (call after each render). */
export function mountInk(root = document) {
  for (const svg of root.querySelectorAll('svg[data-ink-draw]')) {
    if (bound.has(svg)) continue;
    bound.add(svg);
    svg.addEventListener('pointerdown', down);
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
    svg.addEventListener('lostpointercapture', up);
  }
}

const toPt = (svg, e) => {
  const r = svg.getBoundingClientRect();
  const x = Math.round(((e.clientX - r.left) / r.width) * 1000);
  const y = Math.round(((e.clientY - r.top) / r.height) * 1000);
  return [Math.max(0, Math.min(1000, x)), Math.max(0, Math.min(1000, y))];
};

function down(e) {
  const svg = e.currentTarget;
  const turn = Number(svg.dataset.inkDraw);
  if (!e.isPrimary || e.button > 0 || CAP.on || CAP.done === turn) return;
  e.preventDefault();
  try { svg.setPointerCapture(e.pointerId); } catch { /* synthetic */ }
  Object.assign(CAP, { on: true, turn, sent: 0, seq: 0, t0: performance.now(), el: svg });
  LIVE.turn = turn; LIVE.by = H?.me?.() ?? null; LIVE.pts = [...toPt(svg, e)];
  svg.closest('.d-sheet')?.classList.add('inking');
  const bar = svg.closest('.d-sheet')?.querySelector('.d-inkbar');
  if (bar) bar.style.setProperty('--ink-ms', `${Number(svg.dataset.inkMs) || 6000}ms`);
  CAP.timer = setTimeout(() => end(), Number(svg.dataset.inkMs) || 6000);
  CAP.flush = setInterval(flush, 80);
  paintLive();
}

function move(e) {
  if (!CAP.on || !e.isPrimary) return;
  const evs = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [e];
  for (const ev of evs.length ? evs : [e]) {
    const [x, y] = toPt(CAP.el, ev);
    const n = LIVE.pts.length;
    if (Math.hypot(x - LIVE.pts[n - 2], y - LIVE.pts[n - 1]) < 2) continue;
    LIVE.pts.push(x, y);
  }
  if (LIVE.pts.length >= 4000) { end(); return; }
  paintLive();
}

function up(e) { if (CAP.on && (!e || e.isPrimary !== false)) end(); }

/** Send what was drawn since the last chunk (the live channel; losing one is harmless). */
function flush() {
  // Watchers append each chunk to the last, so the chunks carry consecutive points.
  const pts = LIVE.pts.slice(CAP.sent, CAP.sent + 480);
  if (pts.length < 2) return;
  CAP.sent += pts.length;
  H?.post?.({ turn: CAP.turn, seq: CAP.seq++, pts });
  H?.sound?.(pts.length >> 1);
}

function end() {
  if (!CAP.on) return;
  clearTimeout(CAP.timer); clearInterval(CAP.flush);
  while (LIVE.pts.length > CAP.sent) flush();
  CAP.on = false; CAP.done = CAP.turn;
  CAP.el?.closest('.d-sheet')?.classList.remove('inking');
  // The kept stroke: simplified until it fits the engine's cap.
  let eps = 1.5;
  let pts = simplify(LIVE.pts, eps);
  while (pts.length > 1200) { eps *= 1.6; pts = simplify(LIVE.pts, eps); }
  LIVE.pts = pts;
  paintLive();
  H?.finish?.(pts, CAP.turn);
}

/** Has this phone already drawn its stroke for this turn (waiting for the table to catch up)? */
export const drawnThisTurn = (turn) => CAP.done === turn;

// ── Rendering ──────────────────────────────────────────────────────────────
const pencil = (id) => `<filter id="${id}" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="2.2" numOctaves="1" seed="31"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2 1.7" result="g"/><feComposite in="d" in2="g" operator="in"/></filter>`;

/**
 * A sketch. `strokes`: [{ by, pts }]. `live`: the stroke being drawn ({ by, pts } or null). `draw`: the turn
 * number when this phone holds the pen. `replay`: strokes are drawn in again one after another (the reveal).
 * `last`: the newest stroke is marked (a faint halo, so everyone sees what was just added).
 */
export function sketchSvg(v, { strokes = [], live = null, key = 'dsk', draw = null, inkMs = 6000, replay = false, last = true, artist = null } = {}) {
  const fid = `${key}-pencil`;
  const n = strokes.length;
  const paths = strokes.map((s, i) => `<path class="${last && i === n - 1 && !replay ? 'last' : ''}" style="--pen:${s.ink ?? inkOf(v, s.by)};--i:${i};--n:${n}" d="${pathD(s.pts)}" ${replay ? 'pathLength="1"' : ''}/>`).join('');
  const liveInk = inkOf(v, live?.by ?? artist ?? '');
  return `<svg class="d-ink ${replay ? 'replay' : ''}" viewBox="0 0 1000 1000" data-key="${esc(key)}" ${draw != null ? `data-ink-draw="${draw}" data-ink-ms="${inkMs}"` : ''} role="img" aria-label="">
    <defs>${pencil(fid)}</defs><g class="d-strokes" filter="url(#${fid})" stroke-width="${STROKE_W}">${paths}<path class="d-live" data-ink-live data-key="${esc(key)}-live" style="--pen:${liveInk}" d="${pathD(live?.pts ?? [])}"/></g></svg>`;
}
