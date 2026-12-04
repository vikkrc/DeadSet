// Dead Set client. Renders whatever filtered view the server sends; never
// decides outcomes, never holds anyone else's secrets.
import { glyph, dreamGlyph } from './icons.js';
import { qrSvg } from './qr.js';
import { renderGuide } from './guide.js';
import { sound, score, haptic, burstAt, celebrate, ambient, cue, setCueRoute } from './fx.js';
import { boardScreen, activeRuleNotes, moodFor, tenseFor, ruleGlyph } from './board.js';
import { seatMarks } from './tvframe.js';
import { seatLayout, turnBead } from './layout.js';
import { cover, modeTitle, modePitch, modeMeta } from './covers.js';
import { didIWin } from './outcome.js';
import { shareCard } from './share.js';
import { sceneMs, scenesFor, sceneSize, paceScale } from './interludes.js';
import { MODES, MODE_IDS, FAMILIES, COLLECTION, modeOfPhase, modeInfo } from './modes.js';
import { explainer, waitText, waxSeal } from './kit.js';
import { cardArt, roleEmblemId, roleNumber } from './cards.js';
import { emblem } from './emblems.js';
import { isGravePhase, graveMain, graveDock, graveActs, graveMoment, graveMomentHtml, G_MOMENT_TIME, graveEndHtml, graveLobbyDeck, GRAVE_QUIET, graveTitle, graveKicker, lobbyCrews, graveLobbyCenter, explainerHtml as how_graverobbers } from './graverobbers.js';
import { isOmenPhase, omenMain, omenDock, omenActs, omenMoment, omenMomentHtml, O_MOMENT_TIME, omenEndHtml, omenLobbyDeck, OMEN_QUIET, omenTitle, explainerHtml as how_omen } from './omen.js';
import { caseClosedArt, sketchesMain, sketchesDock, sketchesActs, sketchesMoment, sketchesMomentHtml, D_MOMENT_TIME, sketchesEndHtml, sketchesLobbyDeck, SKETCHES_QUIET, sketchesTitle, explainerHtml as how_sketches } from './sketches.js';
import { initInk, mountInk, onInk } from './ink.js';
import { reliquaryArt } from './curseart.js';
import { ritualMain, ritualDock, ritualActs, ritualMoment, ritualMomentHtml, R_MOMENT_TIME, ritualEndHtml, ritualLobbyDeck, RITUAL_QUIET, ritualTitle, explainerHtml as how_ritual } from './ritual.js';
import { huntMain, huntDock, huntActs, huntMoment, huntMomentHtml, H_MOMENT_TIME, huntEndHtml, huntLobbyDeck, HUNT_QUIET, huntTitle, explainerHtml as how_treasure } from './treasure.js';
import { curseMain, curseDock, curseActs, curseMoment, curseMomentHtml, U_MOMENT_TIME, curseEndHtml, curseLobbyDeck, CURSE_QUIET, curseTitle, explainerHtml as how_curse } from './curse.js';
import { isMirrorPhase, mirrorMain, mirrorDock, mirrorActs, mirrorMoment, mirrorMomentHtml, W_MOMENT_TIME, mirrorEndHtml, mirrorLobbyDeck, MIRROR_QUIET, mirrorTitle, explainerHtml as how_mirror } from './mirror.js';
import { isMimicPhase, mimicMain, mimicDock, mimicActs, mimicMoment, mimicMomentHtml, Q_MOMENT_TIME, mimicEndHtml, mimicLobbyDeck, MIMIC_QUIET, mimicTitle, explainerHtml as how_mimic } from './mimic.js';
import { isSeancePhase, seanceMain, seanceDock, seanceActs, seanceMoment, seanceMomentHtml, S_MOMENT_TIME, seanceEndHtml, seanceLobbyDeck, boardSheet as seanceSheet, SEANCE_QUIET, seanceTitle, explainerHtml as how_seance, scard as seanceCard } from './seance.js';
import { isMidnightPhase, midnightMain, midnightDock, midnightActs, midnightMoment, midnightMomentHtml, N_MOMENT_TIME, midnightEndHtml, midnightLobbyDeck, cardsSheet, MIDNIGHT_QUIET, explainerHtml as how_midnight, NPOWER } from './midnight.js';
import { isCarnivalPhase, carnivalMain, carnivalDock, carnivalActs, carnivalMoment, carnivalMomentHtml, lookMoments, K_MOMENT_TIME, carnivalEndHtml, carnivalLobbyDeck, masksSheet, CARNIVAL_QUIET, explainerHtml as how_carnival, POWER as K_POWER } from './carnival.js';
import { isCoffinsPhase, coffinsMain, coffinsDock, coffinsActs, coffinsMoment, coffinsMomentHtml, lanternMoments, C_MOMENT_TIME, coffinsEndHtml, coffinsLobbyDeck, COFFINS_QUIET, explainerHtml as how_coffins } from './coffins.js';
import { lobbyOrb, endOrb, isExorcismPhase, exorcismMain, exorcismPicks, exorcismDock, exorcismActs, exorcismMoment, exorcismMomentHtml, X_MOMENT_TIME, exorcismEndHtml, exorcismLobbyDeck, setExorcismContent, mountBalls, explainerHtml as how_exorcism } from './exorcism.js';
import { avatarSvg, randomAvatar, PARTS, COLORS } from './avatar.js';
import { giftHtml, productIndex } from './gifts.js';
import { gazetteHtml, frontPageHtml } from './gazette.js';
import { isMissionPhase, missionMain, missionPicks, missionCenter, missionDock, missionActs, missionMoment, missionMomentHtml, MISSION_MOMENT_TIME, revealTime, missionEndHtml, knowledgeHtml, trackHtml, gridHtml, missionMarks, hunchArrowsSvg, hunchLegend } from './missions.js';
import { LANGS, t, th, tp, tm, tmh, entryMsg, stamp, roleF, dreamF, ruleF, presetF, mcardF, scen, scenIdx, optLabel, list as tlist, loadLang, setContent, browserLang, isLang, getLang, extra as tx } from './i18n.js';

/** Each mode's client hooks, keyed by the registry's mode id (B7). Phases find their mode by prefix. */
const CLIENT = {
  missions: { main: missionMain, dock: missionDock, picks: missionPicks },
  exorcism: { main: exorcismMain, dock: exorcismDock, picks: exorcismPicks },
  coffins: { main: coffinsMain, dock: coffinsDock },
  carnival: { main: carnivalMain, dock: carnivalDock },
  midnight: { main: midnightMain, dock: midnightDock },
  seance: { main: seanceMain, dock: seanceDock },
  graverobbers: { main: graveMain, dock: graveDock },
  mimic: { main: mimicMain, dock: mimicDock },
  omen: { main: omenMain, dock: omenDock },
  mirror: { main: mirrorMain, dock: mirrorDock },
  sketches: { main: sketchesMain, dock: sketchesDock },
  curse: { main: curseMain, dock: curseDock },
  fragments: { main: curseMain, dock: curseDock },
  treasure: { main: huntMain, dock: huntDock },
  ritual: { main: ritualMain, dock: ritualDock },
};

const app = document.getElementById('app');
const S = {
  route: null, code: null, token: null, pid: null,
  view: null, conn: 'idle', es: null, content: null,
  pending: false, drafts: {}, sel: {}, selPhase: null,
  moments: [], moment: null, momentTimer: null, notes: [],
  seenLog: null, seenPriv: null, peek: null, board: { key: null, audio: false },
  ui: { sheet: null, veiled: {}, flipped: {}, chat: null, recover: false, moderated: false, tab: null, holding: null, homeTab: 'host', invite: false, gview: localStorage.getItem('deadset:record') === 'gazette' ? 'front' : 'timeline', gfilter: 'all' },
};

// ── Utilities ──────────────────────────────────────────────────────────────
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
/**
 * Roman numerals (C5) only for counts that stay small and belong to the story: Day, Night, Mission, chapters and
 * card numbers up to XXI. Turn, round, question and dilemma counters can run high, so they use plain figures.
 */
const roman = (n) => ROMAN[n] ?? String(n);
const V = () => S.view;
const player = (id) => V()?.players.find((p) => p.id === id);
const pname = (id) => esc(player(id)?.name ?? t('Someone'));
const rawName = (id) => player(id)?.name ?? t('Someone');
const isNight = (phase) => phase === 'NIGHT_0_REVEAL' || phase === 'NIGHT_DREAM_SWAP' || phase === 'NIGHT_ACTIONS' || phase === 'M_REVEAL' || phase === 'M_NIGHT' || phase === 'X_REVEAL';
const sessionKey = (code) => `deadset:${code}`;
const saveSession = (code, data) => localStorage.setItem(sessionKey(code), JSON.stringify(data));
const loadSession = (code) => { try { return JSON.parse(localStorage.getItem(sessionKey(code))); } catch { return null; } };
const clearSession = (code) => localStorage.removeItem(sessionKey(code));
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const maxI = (arr) => (arr?.length ? arr[arr.length - 1].i ?? arr.length - 1 : -1);
let clockSkew = 0;

function initials(name) {
  const w = String(name).trim().split(/\s+/);
  return esc((w.length > 1 ? w[0][0] + w[1][0] : w[0][0] || '?').toUpperCase());
}
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function sigil(id) {
  const h = hash(id);
  const a = 2 + (h % 7); const b = 2 + ((h >> 4) % 9); const rot = (h >> 8) % 360;
  return `<svg class="sigil" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" stroke-dasharray="${a} ${b}" transform="rotate(${rot} 50 50)"/></svg>`;
}
function moon(f, cls = '') {
  // f = lit fraction 0..1 (waxing). Terminator ellipse trick.
  const r = 40; const cx = 50; const cy = 50;
  const rx = Math.abs(1 - 2 * f) * r;
  const sweep = f < 0.5 ? 0 : 1;
  const lit = f <= 0.001 ? '' : f >= 0.999 ? `<circle cx="50" cy="50" r="${r}" class="lit"/>`
    : `<path class="lit" d="M${cx} ${cy - r} A${r} ${r} 0 0 1 ${cx} ${cy + r} A${rx.toFixed(2)} ${r} 0 0 ${sweep} ${cx} ${cy - r}Z"/>`;
  return `<svg class="moon ${cls}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" class="dark"/>${lit}</svg>`;
}
function tally(n, total) {
  const groups = [];
  for (let g = 0; g < Math.ceil(Math.max(n, 1) / 5); g++) {
    const k = Math.min(5, n - g * 5);
    let d = '';
    for (let i = 0; i < Math.min(k, 4); i++) d += `<line x1="${4 + i * 5}" y1="3" x2="${4 + i * 5}" y2="21"/>`;
    if (k === 5) d += '<line x1="1" y1="18" x2="22" y2="6"/>';
    groups.push(`<svg viewBox="0 0 24 24" class="tally-g">${d}</svg>`);
  }
  return `<span class="tally" aria-label="${esc(t('{n} of {total}', { n, total }))}">${n ? groups.join('') : '<span class="muted small">—</span>'}</span>`;
}
function letters(text) {
  let i = 0;
  // Each word knows its length, so a long one shrinks to fit the screen instead of spilling past the edge.
  // DS-009: the animated letters are decoration; the heading's name is the whole text, read once.
  return `<span class="sr-only">${esc(text)}</span><span aria-hidden="true">${text.split(' ').map((w) => `<span class="w" style="--wl:${[...w].length}">${[...w].map((c) => `<span class="l" style="--i:${i++}">${esc(c)}</span>`).join('')}</span>`).join(' ')}</span>`;
}

/**
 * J: the herald. One place for every instant notice: a slip that drops over the move strip (phones) and the TV's
 * notice strip. Kinds: 'turn' (it became your move), 'public', 'bad' (a death, a failure, an error), 'private'
 * (yours alone: shown only while held). A slip holds 2.5 s (4 s for bad news); a newer one replaces it after at
 * least 1.2 s; three or more waiting collapse to one line pointing at the Gazette, which keeps everything anyway.
 * During discussion (quiet hours) only bad news drops a slip. The latest line stays in the header for 10 s.
 */
const TALK = new Set(['DAY_DISCUSSION', 'N_DAY', 'X_DISCUSS', 'W_PROMPT', 'Q_ASK', 'S_HANDS']);
const herald = { cur: null, shownAt: 0, queue: [], timer: null };
function notify(text, kind = '') {
  kind = kind === 'err' ? 'bad' : kind === 'accuse' ? 'public accuse' : kind || 'public';
  const v = V();
  if (v && TALK.has(v.phase) && !/\b(bad|private)\b/.test(kind) && S.route?.name === 'room') return;
  const n = { id: uid(), text, kind };
  const since = Date.now() - herald.shownAt;
  if (!herald.cur || since >= 1200) return heraldShow(n);
  herald.queue.push(n);
  clearTimeout(herald.timer);
  herald.timer = setTimeout(heraldNext, 1200 - since);
}
/** J2: when it becomes your move in the middle of a phase (a turn passes to you), a gold slip and one short buzz.
 *  Never on secret steps, where a buzz could tell a role apart. */
const SECRET = (v) => isNight(v.phase) || ['N_NIGHT', 'N_DEAL', 'M_NIGHT'].includes(v.phase);
function heraldTurn(v) {
  const m = S.moveNow;
  if (!v || !m || S.route?.name !== 'room') return;
  const was = S.movePrev;
  S.movePrev = m;
  if (m.act && was && !was.act && was.phaseId === m.phaseId && !SECRET(v) && !S.moment) {
    notify(m.main, 'turn');
    cue('pass', { mine: true });
  }
}
function heraldShow(n) {
  herald.cur = n; herald.shownAt = Date.now();
  S.notes = [n];
  if (!/\bprivate\b/.test(n.kind)) { S.heraldLast = { text: n.text, until: Date.now() + 10000 }; setTimeout(() => { if (S.heraldLast && Date.now() >= S.heraldLast.until) { S.heraldLast = null; render(); } }, 10050); }
  else S.trayDot = true;
  clearTimeout(herald.timer);
  herald.timer = setTimeout(heraldNext, /\bbad\b/.test(n.kind) ? 4000 : /\bprivate\b/.test(n.kind) ? 6000 : 2500);
  render();
}
function heraldNext() {
  const q = herald.queue;
  if (q.length >= 3) { herald.queue = []; return heraldShow({ id: uid(), text: tp('{n} new · see the Gazette', '{n} new · see the Gazette', q.length), kind: 'public more' }); }
  if (q.length) return heraldShow(q.shift());
  herald.cur = null; S.notes = []; render();
}
/** DS-014: unread notes are counted per game, with the same filter the badge shows. */
const seenKey = (v) => `${v.code}:${v.gameSeq ?? 0}`;
function noteCount(v) {
  const u = MODES[v.mode]?.utility ?? {};
  return (v.private || []).filter((e) => u.notes === '*' || e.kind === u.notes).length;
}
function clearHerald() {
  clearTimeout(herald.timer);
  herald.cur = null; herald.queue = []; S.notes = []; S.heraldLast = null; S.trayDot = false;
}
/**
 * DS-018: a form error sits under its own field (and is announced), the field is marked invalid and gets the focus;
 * the notice still shows too. Typing in the field clears it.
 */
const ferr = (k) => (S.ui.ferr?.[k] ? `aria-invalid="true" aria-describedby="err-${k}"` : '');
const ferrMsg = (k) => (S.ui.ferr?.[k] ? `<span class="field-err" id="err-${k}" role="alert">${esc(S.ui.ferr[k])}</span>` : '');
function fieldError(k, text, translated = false) {
  const msg = translated ? text : t(text);
  (S.ui.ferr ||= {})[k] = msg;
  notify(msg, 'err');
  render();
  document.querySelector(`[data-draft="${k}"]`)?.focus();
}
const toast = (text, kind = '') => notify(t(text), kind === 'err' ? 'err' : kind);

// Language: the player's own choice, else the table's default, else the browser's.
const LANG_KEY = 'deadset:lang';
const wantedLang = () => {
  const pref = localStorage.getItem(LANG_KEY);
  const table = S.view?.table?.lang ?? S.peek?.lang;
  // Exorcism is a word game: the table's language is forced on every phone so the words match.
  if (['exorcism', 'graverobbers', 'sketches'].includes(S.view?.mode) && isLang(table)) return table;
  if (isLang(pref)) return pref;
  return isLang(table) ? table : browserLang();
};
let langLoading = null;
function syncLang() {
  const want = wantedLang();
  if (want === getLang() || langLoading === want) return;
  langLoading = want;
  loadLang(want).then(() => { langLoading = null; render(); });
}

// Sound policy. Public-event sounds: the TV board carries them when it's open
// and unmuted; phones then stay quiet. Interaction sounds: never at night (or
// for role-revealing taps), so nobody can be identified by what their phone does.
const onBoard = () => S.route?.name === 'board';
function pubSound(name, arg) {
  if (onBoard()) { if (S.board.audio) sound.play(name, arg); return; }
  if (V()?.boardAudio) return;
  sound.play(name, arg);
}
const secretPhase = () => { const v = V(); return !!v && isNight(v.phase); };
function uiSound(name) { if (!secretPhase()) sound.play(name); }
function uiHaptic(p) { if (!secretPhase()) haptic(p); }
// M4: verb cues follow the table's sound route and stay silent on night and secret screens.
setCueRoute({ play: (n) => pubSound(n), quiet: () => !onBoard() && !!V() && SECRET(V()) });

// The artist's pen: chunks go out on the live channel (best effort), the finished stroke as a command.
let quillAt = 0;
initInk({
  post: (c) => { api(`/api/rooms/${S.code}/ink`, { t: S.token, ...c }).catch(() => {}); },
  finish: (pts, turn) => { send('d.stroke', { turn, pts }, { quiet: true }).then(() => render()); },
  me: () => S.view?.me?.id ?? null,
  // A quill scratch while ink flows, paced by the stroke's length only (never by what is drawn).
  sound: (n) => { const now = Date.now(); if (n > 2 && now - quillAt > 220) { quillAt = now; pubSound('quill'); } },
});

async function api(path, body) {
  const res = await fetch(path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.msg ? tm(data.msg) : data.error ? t(data.error) : t('Request failed ({n})', { n: res.status })), { status: res.status, code: data.code });
  return data;
}

let lastPressed = null;
document.addEventListener('pointerdown', (e) => { lastPressed = e.target.closest?.('button, [data-act]') ?? null; }, true);
function shakeLast() {
  const el = lastPressed;
  if (!el?.isConnected) return;
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 450);
}
async function send(type, payload = {}, { quiet = false } = {}) {
  if (!S.token) return false;
  S.pending = true; render();
  try {
    await api(`/api/rooms/${S.code}/cmd`, { t: S.token, type, payload, phaseId: V()?.phaseId, key: uid() });
    return true;
  } catch (e) {
    // U10: a scene still playing or a phase that just moved on is not the player's mistake: shake the button
    // they pressed instead of a red notice.
    if (e.code === 'HOLD' || e.code === 'STALE') shakeLast();
    else if (!quiet) { toast(e.message, 'err'); haptic([20, 40, 20]); }
    return false;
  } finally {
    S.pending = false; render();
  }
}

// ── Routing & connection ───────────────────────────────────────────────────
function parseRoute() {
  const p = location.pathname.replace(/\/+$/, '') || '/';
  let m;
  if ((m = p.match(/^\/r\/([A-Za-z0-9]{6})$/))) return { name: 'room', code: m[1].toUpperCase() };
  if ((m = p.match(/^\/board\/([A-Za-z0-9]{6})$/))) return { name: 'board', code: m[1].toUpperCase() };
  if (p === '/guide') return { name: 'guide', chapter: 'basics' };
  if ((m = p.match(/^\/guide\/([a-z]+)$/))) return { name: 'guide', chapter: MODES[m[1]] ? m[1] : 'basics' };
  return { name: 'home' };
}
function go(path) {
  history.pushState({}, '', path); boot();
  // U7: a chapter link may carry a section (/guide/classic#c-rules); otherwise a new page starts at the top.
  requestAnimationFrame(() => { const h = location.hash.slice(1); const el = h && document.getElementById(h); if (el) el.scrollIntoView({ block: 'start' }); else if (S.route?.name === 'guide') window.scrollTo(0, 0); });
}
window.addEventListener('popstate', boot);

function disconnect() {
  S.es?.close();
  S.es = null; S.view = null; S.conn = 'idle';
  S.seenLog = null; S.seenPriv = null; S.moments = []; S.moment = null;
}

function boot() {
  S.route = parseRoute();
  const r = S.route;
  S.ui.sheet = null;
  if (r.name === 'room') {
    if (S.code !== r.code || !S.es) {
      disconnect();
      S.code = r.code; S.conn = null;
      const sess = loadSession(r.code);
      S.token = sess?.token ?? null;
      S.pid = sess?.playerId ?? null;
      S.ui.invite = false; S.peek = null;
      if (S.token) connect(); else loadPeek();
    }
  } else if (r.name === 'board') {
    if (S.code !== r.code || !S.es) { disconnect(); S.code = r.code; S.token = null; connect(true); }
  } else {
    disconnect();
    S.code = null;
  }
  if (!S.content) loadContent();
  render();
}

async function reportBoardAudio(on) {
  if (!S.board.key) return;
  try { await api(`/api/rooms/${S.code}/board`, { key: S.board.key, audio: on }); } catch { /* best effort */ }
}

async function loadContent() {
  try { S.content = await api('/api/content'); setContent(S.content); setExorcismContent(S.content); render(); } catch { /* offline */ }
}

function connect(board = false) {
  const url = board ? `/api/rooms/${S.code}/events?board=1` : `/api/rooms/${S.code}/events?t=${encodeURIComponent(S.token)}`;
  S.conn = 'connecting';
  const es = new EventSource(url);
  S.es = es;
  // Criminal Sketches: the live stroke arrives between snapshots and is painted straight onto the sheet.
  es.addEventListener('ink', (ev) => { try { onInk(JSON.parse(ev.data), S.view); } catch { /* a bad chunk is skipped */ } });
  es.addEventListener('state', (ev) => {
    const v = JSON.parse(ev.data);
    clockSkew = v.serverNow - Date.now();
    if (S.selPhase !== v.phaseId) { S.sel = {}; S.selPhase = v.phaseId; S.ui.tab = null; }
    const prev = S.view;
    // DS-027: keep the last result (verdict and honours) so it can still be read back in the lobby.
    if (v.phase === 'ENDED' && v.winner && v.winner !== 'ABORTED') { const vd = verdict(v); S.lastResult = { code: v.code, seq: v.gameSeq, mode: v.mode, kicker: vd.kicker, title: vd.title, reason: v.endReason, awards: v.awards ?? [] }; }
    // DS-013: a new game, a return to the lobby or another room drops every notice from before.
    if (prev && (prev.code !== v.code || prev.gameSeq !== v.gameSeq || (v.phase === 'LOBBY' && prev.phase !== 'LOBBY'))) clearHerald();
    // TV-L10: back in the lobby, the TV drops a lingering end scene so the room sees the table and the last result.
    if (onBoard() && v.phase === 'LOBBY' && prev && prev.phase !== 'LOBBY' && S.moment?.type === 'end') { S.moments = []; nextMoment(); }
    detectMoments(v);
    if (board && prev && v.phase === 'LOBBY' && v.players.length > prev.players.length) pubSound('thud');
    S.view = v;
    S.conn = 'live';
    render();
  });
  es.addEventListener('board', (ev) => {
    S.board.key = JSON.parse(ev.data).key;
    if (S.board.audio) reportBoardAudio(true); // reconnected: tell the server again
  });
  es.addEventListener('revoked', (e) => {
    es.close();
    clearSession(S.code);
    S.token = null; S.view = null; S.es = null;
    let why = {}; try { why = JSON.parse(e.data || '{}'); } catch { /* old server */ }
    // Z6: removed by the host — a quiet page of its own, no reason given.
    if (why.reason === 'kicked') S.conn = 'kicked';
    else toast(t('This seat was opened on another device.'), 'err');
    render();
  });
  es.onerror = async () => {
    if (es.readyState === EventSource.CLOSED) {
      S.es = null;
      try {
        const peek = await api(`/api/rooms/${S.code}/peek`);
        if (!peek.exists) { S.conn = 'gone'; S.view = null; clearSession(S.code); }
        else if (!board) { clearSession(S.code); S.token = null; S.view = null; S.conn = 'idle'; toast(t('Your session for this room has expired. Rejoin or recover your seat.'), 'err'); }
      } catch { S.conn = 'lost'; setTimeout(() => { if (!S.es && S.code) connect(board); }, 3000); }
      render();
    } else {
      S.conn = 'lost';
      render();
    }
  };
}

// ── Moments: cinematic interstitials driven by public events ───────────────
function detectMoments(v) {
  const top = maxI(v.log);
  const ptop = maxI(v.private);
  if (S.seenLog === null) {
    // Fresh load: no replay, except a shared scene sequence still playing, which this screen joins mid-way.
    S.seenPriv = ptop;
    S.inkPriv = ptop;
    const live = v.log.find((l) => l.mAt && l.mAt + l.mDur > v.serverNow);
    S.seenLog = live ? live.i - 1 : top;
    if (!live) return;
  }
  if (top < S.seenLog) S.seenLog = -1; // a rematch reset the record
  if (ptop < S.seenPriv) S.seenPriv = -1;
  const fresh = v.log.filter((l) => l.i > S.seenLog);
  const freshPriv = (v.private || []).filter((l) => l.i > S.seenPriv);
  S.seenLog = top; S.seenPriv = ptop;
  const sharedFrom = (l, start) => {
    // Moments this entry produced that the server runs as shared scenes get its window; the rest stay personal.
    if (!l.mAt) return;
    const types = scenesFor(l, fresh, { doomsday: v.doomsday }).filter(([type, d]) => sceneSize(type, d) === 'full').map(([type]) => type);
    let at = l.mAt;
    const end = l.mAt + l.mDur;
    for (const m of out.slice(start)) {
      if (!types.includes(m.type)) continue;
      const dur = Math.min(Math.round(sceneMs(m.type, sceneData(m)) * paceScale(v.table?.pace)), end - at);
      if (dur <= 0) continue;
      Object.assign(m, { at, dur, tapOnly: false });
      at += dur;
    }
  };
  const name = (id) => v.players.find((p) => p.id === id)?.name ?? t('Someone');
  const meId = v.me?.id;
  const out = [];
  // Private: your Dream was swapped by a Snatcher. Shown only on your phone,
  // silently, as night actions open (everyone's actions open at the same time).
  if (v.phase === 'NIGHT_ACTIONS' && v.me?.dreamFrom && v.me?.dream && !S.swapShown?.[v.phaseId]) {
    (S.swapShown ||= {})[v.phaseId] = true;
    out.push({ type: 'dreamswap', from: v.me.dreamFrom.id, to: v.me.dream.id, stole: !!v.me.dreamStole, sound: null });
  }
  for (const l of fresh) {
    const start = out.length;
    entryMoments(l);
    // P1: a banner-sized scene becomes a public herald slip with the entry's own line; the table stays in play.
    const banners = scenesFor(l, fresh, { doomsday: v.doomsday }).filter(([type, d]) => sceneSize(type, d) === 'banner').map(([type]) => type);
    if (banners.length) {
      for (let k = out.length - 1; k >= start; k--) {
        const m = out[k];
        if (!banners.includes(m.type)) continue;
        out.splice(k, 1);
        const snd = m.sound ?? MOMENT_SOUND[m.type];
        if (snd) pubSound(snd);
        if (v.table?.pace === 'brisk') continue; // P3: Brisk keeps banners inline (the table and its sound only)
        const label = l.ev === 'g-dig' && l.label && !l.icon ? `${l.label} · ` : '';
        notify(`${label}${tm(entryMsg(l))}`, 'public');
      }
    }
    sharedFrom(l, start);
  }
  if (v.mode === 'coffins' && v.me && !v.me.moderator) out.push(...lanternMoments(freshPriv, name));
  // Side Missions: the owner learns at once (personal, queued behind any shared scene).
  if (v.mode === 'missions' && v.me && !v.me.moderator) for (const x of freshPriv.filter((e) => e.kind === 'side' && e.state)) out.push({ type: 'mside', side: x.side, state: x.state, sound: x.state === 'done' ? 'approve' : 'unpick', tapOnly: true });
  function entryMoments(l) {
    if (v.mode === 'omen' && l.ev?.startsWith('o-')) { const mm = omenMoment(l, v); if (mm) out.push(mm); return; }
    if ((v.mode === 'curse' || v.mode === 'fragments') && l.ev?.startsWith('u-')) { const mm = curseMoment(l, v, { sound: pubSound }); if (mm) out.push(...[].concat(mm)); return; }
    if (v.mode === 'ritual' && l.ev?.startsWith('r-')) { const mm = ritualMoment(l, v, { sound: pubSound }); if (mm) out.push(mm); return; }
    if (v.mode === 'treasure' && l.ev?.startsWith('h-')) { const mm = huntMoment(l, v, { sound: pubSound }); if (mm) out.push(mm); return; }
    if (v.mode === 'sketches' && l.ev?.startsWith('d-')) { const mm = sketchesMoment(l, v); if (mm) out.push(mm); return; }
    if (v.mode === 'mirror' && l.ev?.startsWith('w-')) { const mm = mirrorMoment(l, v); if (mm) out.push(mm); return; }
    if (v.mode === 'mimic' && l.ev?.startsWith('q-')) { const mm = mimicMoment(l, v, fresh, { notify, name }); if (mm) out.push(...[].concat(mm)); return; }
    if (v.mode === 'graverobbers' && l.ev?.startsWith('g-')) { const mm = graveMoment(l, v, fresh, { notify, name }); if (mm) out.push(...[].concat(mm)); return; }
    if (v.mode === 'seance' && l.ev?.startsWith('s-')) { const mm = seanceMoment(l, v, fresh, { notify, name }); if (mm) out.push(...[].concat(mm)); return; }
    if (v.mode === 'midnight' && l.ev?.startsWith('n-')) { const mm = midnightMoment(l, v, fresh, { notify, name }); if (mm) out.push(...[].concat(mm)); return; }
    if (v.mode === 'carnival' && l.ev?.startsWith('k-')) { const mm = carnivalMoment(l, v, fresh, { notify, name, sound: pubSound }); if (mm) out.push(...[].concat(mm)); return; }
    if (v.mode === 'coffins' && l.ev?.startsWith('c-')) { const mm = coffinsMoment(l, v, fresh, { notify, name, sound: pubSound }); if (mm) out.push(...[].concat(mm)); return; }
    if (v.mode === 'exorcism' && l.ev?.startsWith('x-')) { const mm = exorcismMoment(l, v, fresh, { notify, name }); if (mm) out.push(...[].concat(mm)); return; }
    if (v.mode === 'missions') {
      if (l.ev === 'm-start') { const sc = fresh.find((x) => x.ev === 'scenario'); out.push({ type: 'night0', scenario: sc ? entryMsg(sc) : '', sc: v.scenario, rules: [], tapOnly: false }); return; }
      if (l.ev === 'm-dawn' && v.me && !v.me.moderator) {
        // The Candle gets its own reveal; everything else goes on the private card.
        for (const c of freshPriv.filter((x) => x.kind === 'candle' && x.target)) out.push({ type: 'mcandle', name: name(c.target), death: !!c.death, sound: 'candleLight', tapOnly: true });
        const reports = freshPriv.filter((x) => ['witness', 'clue', 'undertaker'].includes(x.kind) || (x.kind === 'candle' && !x.target));
        out.push({ type: 'private', reports: reports.map((x) => ({ msg: entryMsg(x), lines: x.lines, kind: x.kind })), tapOnly: true });
        return;
      }
      if (l.ev?.startsWith('m-')) { const mm = missionMoment(l, v, fresh, { notify, name, content: S.content }); if (mm) out.push(...[].concat(mm)); return; }
    }
    switch (l.ev) {
      case 'night0': {
        const sc = fresh.find((x) => x.ev === 'scenario');
        out.push({ type: 'night0', scenario: sc ? entryMsg(sc) : '', sc: v.scenario, rules: v.activeRules.map((r) => ({ id: r.id })), tapOnly: false });
        break;
      }
      case 'day1': out.push({ type: 'day1' }); if (v.doomsday) out.push({ type: 'doom', day: 1, of: v.doomsday }); break;
      case 'nightfall': out.push({ type: 'nightfall', n: l.n }); break;
      case 'bloodmoon': out.push({ type: 'bloodmoon', n: l.n }); break;
      case 'dawn': {
        const rev = fresh.find((x) => x.ev === 'revive' && x.i > l.i);
        out.push({ type: 'dawn', day: l.day, ids: [...(l.killed ?? []), ...(l.expired ?? [])], killed: (l.killed ?? []).map(name), expired: (l.expired ?? []).map(name), revived: (rev?.ids ?? []).map(name), meDied: (l.victims ?? []).includes(meId) });
        if (v.doomsday && l.day <= v.doomsday && !fresh.some((x) => x.ev === 'end')) out.push({ type: 'doom', day: l.day, of: v.doomsday });
        if (v.me && !v.me.moderator && v.me.alive) {
          const reports = freshPriv.filter((x) => (x.at === `Night ${l.day - 1}` || x.at === `Day ${l.day}`) && !['dreamdraw', 'surge', 'chat', 'role'].includes(x.kind));
          for (const g of reports.filter((x) => x.kind === 'gift')) {
            const prod = Array.isArray(g.msg) ? g.msg[1]?.product : null;
            if (prod) out.push({ type: 'gift', product: prod, idx: productIndex(S.content?.products ?? [], prod), sound: null, tapOnly: true });
          }
          out.push({ type: 'private', reports: reports.map((x) => ({ msg: entryMsg(x), lines: x.lines, kind: x.kind })), tapOnly: true });
          S.inkPriv = Math.max(S.inkPriv ?? -1, ...reports.map((x) => x.i)); // they ink in the moment, so Notes shows them dry
        }
        break;
      }
      case 'revive': if (!fresh.some((x) => x.ev === 'dawn')) out.push({ type: 'revive', ids: l.ids ?? [], names: (l.ids ?? []).map(name) }); break;
      case 'vote-open': out.push({ type: 'call', kicker: ['Day {n}', { n: roman(v.dayNumber) }], title: 'The vote', sub: 'Cast your ballot in secret. You can change it until it locks.', sound: 'knock' }); break;
      case 'tally': {
        // Two scenes: the count, then the verdict on its own screen (after a tie, the coin comes between).
        const totals = Object.entries(l.totals || {}).map(([id, w]) => ({ name: name(id), w, id })).sort((a, b) => b.w - a.w);
        const coin = fresh.find((x) => x.i > l.i && x.ev === 'coinflip');
        const outcomeEv = fresh.find((x) => x.i > l.i && ['sentence', 'nosentence', 'cancelled', 'scapegoat'].includes(x.ev));
        const goat = fresh.find((x) => x.i > l.i && x.ev === 'scapegoat');
        const sentence = fresh.find((x) => x.i > l.i && x.ev === 'sentence');
        out.push({ type: 'tally', totals, threshold: l.threshold, tie: !!coin, top: sentence?.victims?.[0] ?? null });
        if (!coin) out.push({ type: 'verdict', outcome: outcomeEv?.ev ?? 'nosentence', reason: outcomeEv ? entryMsg(outcomeEv) : '', sentenced: sentence ? name(sentence.victims[0]) : null, sentencedId: sentence?.victims?.[0] ?? null,
          meSentenced: !!sentence?.victims?.includes(meId), goat: goat ? name(goat.victims[0]) : null });
        break;
      }
      case 'coinflip':
        out.push({ type: 'coin', tied: (l.tied ?? []).map(name), winner: name(l.winner), sound: 'coin' });
        out.push({ type: 'verdict', outcome: 'sentence', reason: '', sentenced: name(l.winner), sentencedId: l.winner, meSentenced: l.winner === meId, goat: null, named: V()?.mode === 'missions' });
        break;
      case 'heartbreak': out.push({ type: 'death', sound: 'death', art: 'heart', title: 'A broken heart', ids: l.victims ?? [], names: (l.victims ?? []).map(name), sub: 'Love would not let them stay.' }); break;
      case 'scapegoat':
        if (!fresh.some((x) => x.ev === 'tally')) out.push({ type: 'death', sound: 'scapegoat', title: 'The Scapegoat pays', ids: l.victims ?? [], names: (l.victims ?? []).map(name), sub: 'No one was sentenced.' });
        break;
      case 'shot': out.push({ type: 'death', sound: 'shot', title: 'A shot rings out', ids: l.victims ?? [], names: (l.victims ?? []).map(name), sub: l.victims?.length ? 'Nobody saw who pulled the trigger.' : 'The bullet found no one.' }); break;
      case 'final-act': out.push({ type: 'call', kicker: ruleF('EQUAL_EXCHANGE', 'name'), title: 'A final act', sub: 'The condemned may take one more with them.', sound: 'knock' }); break;
      case 'exchange': out.push({ type: 'death', title: 'An equal exchange', ids: l.victims ?? [], names: (l.victims ?? []).map(name), sub: 'The condemned did not go alone.' }); break;
      case 'end': out.push({ type: 'end', winner: l.winner, reason: l.reason, who: l.pid ? name(l.pid) : '', whos: (l.pids ?? []).map(name), pids: l.pids ?? null, sides: l.sides, result: l.result ?? l.side, tapOnly: true, cls: l.winner === 'CURSE' && !(l.pids ?? []).length ? 'u-lost' : '' }); break;
      case 'discussion': notify(t('Day {n} · the floor is open', { n: roman(v.dayNumber) })); break;
      case 'defense': notify(t('Defence: each nominee speaks in turn')); pubSound('spot'); break;
      case 'novote': notify(t('Nobody was nominated. No vote today.')); break;
      case 'nominate': {
        notify(t(l.first ? '{a} accuses {b}' : '{a} seconds {b}', { a: name(l.by), b: name(l.target) }), 'accuse');
        const k = v.log.filter((x) => x.ev === 'nominate' && x.target === l.target && x.at === l.at && x.i <= l.i).length;
        pubSound('accuse', k);
        break;
      }
      case 'immunity': notify(t('{a} claims diplomatic immunity', { a: name(l.who) })); pubSound('immunity'); break;
      case 'exchange-none': notify(t('The condemned went quietly.')); break;
      default: break;
    }
  }
  if (out.length) {
    // The TV has no one to tap it: every scene there plays out on its own.
    S.moments.push(...out.map((m) => ({ ...m, id: uid(), ...(onBoard() ? { tapOnly: false } : {}) })));
    if (!S.moment) nextMoment();
    else if (!S.moment.at && out.some((m) => m.at)) { S.moments.unshift(S.moment); S.moment = null; nextMoment(); } // a shared scene pre-empts a personal one
  }
}
const sceneData = (m) => ({ coin: m.coin ?? null, rules: m.rules?.length ?? 0, dead: (m.killed?.length ?? 0) + (m.expired?.length ?? 0), n: m.cards ? m.cards.length : m.count ?? 0 });

const MOMENT_SOUND = { night0: 'night', day1: 'dawn', nightfall: 'night', dawn: 'dawn', tally: 'knock', death: 'death', revive: 'revive', bloodmoon: 'bloodmoon' };
const END_THEME = { CURSE: 'winLiving', OMEN: 'winLiving', MIRROR: 'winLiving', SKETCHES: 'winLiving', MIMIC: 'winLiving', GRAVEROBBERS: 'winLiving', SEANCE: 'winLiving', MIDNIGHT: 'winLiving', CARNIVAL: 'winJester', COFFINS: 'winLiving', DEMON: 'winDeath', DEATH: 'winDeath', NON_DEATH: 'winLiving', JESTER: 'winJester', LOVERS: 'winLovers', CULT: 'winCult', RIPPER: 'winRipper' };
const MOMENT_TIME = { doom: 4800, end: 9000, private: 6000, gift: 5600, mside: 5200, coin: 4400, verdict: 3400, night0: 7600, day1: 3200, nightfall: 3000, dawn: 4200, tally: 3000, death: 3600, revive: 3000, call: 2200, bloodmoon: 4600, dreamswap: 3800 };
const momentBase = (m) => (m.type === 'mreveal' ? revealTime(m) : O_MOMENT_TIME[m.type] ? O_MOMENT_TIME[m.type] : W_MOMENT_TIME[m.type] ? W_MOMENT_TIME[m.type] : D_MOMENT_TIME[m.type] ? D_MOMENT_TIME[m.type] : U_MOMENT_TIME[m.type] ? U_MOMENT_TIME[m.type] : H_MOMENT_TIME[m.type] ? H_MOMENT_TIME[m.type] : R_MOMENT_TIME[m.type] ? R_MOMENT_TIME[m.type] : Q_MOMENT_TIME[m.type] ? Q_MOMENT_TIME[m.type] : S_MOMENT_TIME[m.type] ? S_MOMENT_TIME[m.type] : G_MOMENT_TIME[m.type] ? G_MOMENT_TIME[m.type] : N_MOMENT_TIME[m.type] ? N_MOMENT_TIME[m.type] : K_MOMENT_TIME[m.type] ? K_MOMENT_TIME[m.type] : C_MOMENT_TIME[m.type] ? C_MOMENT_TIME[m.type] : X_MOMENT_TIME[m.type] ? X_MOMENT_TIME[m.type] : MISSION_MOMENT_TIME[m.type] ? MISSION_MOMENT_TIME[m.type] : !onBoard() && m.type === 'nightfall' ? 1800 : onBoard() && m.type === 'dawn' ? (m.ids?.length ? 12000 : 8000) : (MOMENT_TIME[m.type] ?? 6000) + (m.type === 'dawn' ? 600 * (m.killed.length + m.expired.length) : 0)) + (m.type === 'night0' ? m.rules.length * 700 : 0);

// ── M3: Gain — things that count move ───────────────────────────────────
// A number marked data-gain="<key>" data-n="<value>" that rises between renders ticks up, its row glows, and a
// small "+n" token flies in from the table (data-gain-from on any ancestor names the source; else the main
// table). One chink per pass. Web Animations, so the DOM morph cannot cut them short.
const gainSeen = new Map();
function gainPass(root) {
  if (S.moment) return; // count after the scene, when the table is in view again
  const els = root.querySelectorAll('[data-gain]');
  if (!els.length) return;
  let any = false;
  for (const el of els) {
    const k = el.dataset.gain;
    const n = Number(el.dataset.n);
    const was = gainSeen.get(k);
    gainSeen.set(k, n);
    if (was === undefined || !(n > was)) continue;
    any = true;
    if (calm.matches) continue;
    const row = el.closest('li, .g-altar') ?? el;
    row.animate([{ boxShadow: '0 0 0 0 transparent' }, { boxShadow: '0 0 0 2px var(--gilt), 0 0 18px rgba(201, 163, 90, 0.45)', offset: 0.3 }, { boxShadow: '0 0 0 0 transparent' }], { duration: 640, easing: 'ease-out' });
    el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 400, delay: 500, easing: 'ease-out' });
    tickNumber(el, was, n);
    flyGain(el, `+${n - was}`);
  }
  if (any) cue('gain');
}
function tickNumber(el, from, to) {
  const node = [...el.childNodes].find((c) => c.nodeType === 3 && c.nodeValue.trim() !== '');
  if (!node) return;
  const t0 = performance.now() + 500;
  const step = (now) => {
    const k = Math.min(1, Math.max(0, (now - t0) / 400));
    node.nodeValue = String(Math.round(from + (to - from) * k));
    if (k < 1) requestAnimationFrame(step);
  };
  node.nodeValue = String(from);
  requestAnimationFrame(step);
}
function flyGain(el, label) {
  const to = el.getBoundingClientRect();
  if (!to.width) return;
  const src = el.closest('[data-gain-from]')?.dataset.gainFrom;
  const fromEl = (src && document.querySelector(src)) || document.querySelector('.ring, .k-main, .c-yard, .g-grid, .ot-wheel, main');
  const f = fromEl?.getBoundingClientRect() ?? { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
  const tok = document.createElement('div');
  tok.className = 'gain-fly';
  tok.textContent = label;
  tok.style.left = `${to.left + to.width / 2}px`;
  tok.style.top = `${to.top + to.height / 2}px`;
  document.body.append(tok);
  const dx = f.left + f.width / 2 - (to.left + to.width / 2);
  const dy = f.top + f.height / 2 - (to.top + to.height / 2);
  tok.animate([{ transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(1.4)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.85 }, { transform: 'translate(-50%, -50%) scale(0.8)', opacity: 0 }], { duration: 600, easing: 'cubic-bezier(.2,.7,.2,1)' }).finished.then(() => tok.remove(), () => tok.remove());
}
// M2: on the TV the passing bell rings each time the bead moves on (phones ring only for their own turn).
let beadAt = null;
function beadPass(root) {
  const arm = root.querySelector('.bead-arm');
  const a = arm?.style.getPropertyValue('--a') ?? null;
  if (a && beadAt && a !== beadAt && onBoard()) cue('pass', { mine: true });
  beadAt = a;
}
// TV ledgers re-sort with a 400 ms FLIP so a lead change is visible (lists marked data-flip).
function flipFirst(root) {
  if (!onBoard() || calm.matches) return null;
  const m = new Map();
  for (const li of root.querySelectorAll('[data-flip] > li[data-key]')) m.set(li.dataset.key, li.getBoundingClientRect().top);
  return m;
}
function flipPlay(root, before) {
  if (!before?.size) return;
  for (const li of root.querySelectorAll('[data-flip] > li[data-key]')) {
    const was = before.get(li.dataset.key);
    if (was === undefined) continue;
    const dy = was - li.getBoundingClientRect().top;
    if (Math.abs(dy) > 2) li.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }
}

/** P2: on the TV a scene fills the frame — its body is scaled up to the largest size that fits (at most 1.8×). */
function fitMoment() {
  if (!onBoard()) return;
  const body = document.querySelector('.moment .m-body');
  if (!body) return;
  const fit = () => {
    body.style.zoom = '1';
    const r = body.getBoundingClientRect();
    if (!r.height) return;
    const z = Math.max(1, Math.min(1.8, (innerHeight * 0.8) / r.height, (innerWidth * 0.86) / r.width));
    body.style.zoom = z.toFixed(3);
  };
  fit();
  clearTimeout(fitMoment.t);
  fitMoment.t = setTimeout(fit, 900); // again once the scene's cards have been dealt
}
/** P3: the table's pace as a scale on scene time (1 cinematic, 0.6 brisk). */
const pace = () => paceScale(V()?.table?.pace);
/**
 * The TV's ledger never runs under the band. When it is too long, panels give way: first those marked data-fit
 * (repeats of what the screen already says), then from the bottom up; the Now card always stays.
 */
function fitLedger() {
  const L = document.querySelector('.tvx-ledger');
  if (!L) return;
  const kids = [...L.children];
  for (const k of kids) k.classList.remove('fit-out');
  const over = () => L.scrollHeight > L.clientHeight + 1;
  if (!over()) return;
  const order = [...kids.filter((k) => k.dataset.fit), ...kids.filter((k) => !k.dataset.fit).reverse()].filter((k) => k !== kids[0]);
  for (const k of order) { if (!over()) break; k.classList.add('fit-out'); }
}

/** P3: play the open scene's animations at the table's pace (its timer bar already runs on the scaled window). */
function paceMoment() {
  const k = pace();
  const el = document.querySelector('.moment');
  if (!el || k === 1 || !el.getAnimations) return;
  for (const a of el.getAnimations({ subtree: true })) {
    if (a.effect?.target?.closest?.('.m-timer')) continue;
    if (a.playbackRate !== 1 / k) a.playbackRate = 1 / k;
  }
}
const momentTime = (m) => Math.round(momentBase(m) * pace());
function nextMoment() {
  clearTimeout(S.momentTimer);
  const prev = S.moment;
  const now = Date.now() + clockSkew;
  // Shared scenes run on the server's clock: drop any that already ended, and play them before personal ones.
  S.moments = S.moments.filter((x) => !x.at || x.at + x.dur > now);
  const k = S.moments.findIndex((x) => x.at);
  S.moment = (k >= 0 ? S.moments.splice(k, 1)[0] : S.moments.shift()) ?? null;
  const m = S.moment;
  // P3: on a Brisk table every cue inside the scene comes sooner, in step with its sped-up animations.
  const k2 = pace();
  const setTimeout = (fn, ms) => window.setTimeout(fn, ms * k2);
  // R5: a scene that follows another keeps its ground; only its content fades in (no black frame between).
  if (m) m.chained = !!prev;
  if (m) {
    const snd = m.sound ?? MOMENT_SOUND[m.type];
    if (snd) pubSound(snd);
    if (m.type === 'dawn' && onBoard()) setTimeout(() => pubSound('page'), 300);
    if (m.type === 'dawn' && (m.killed.length || m.expired.length)) setTimeout(() => { pubSound('death'); cue('fall', { silent: true }); }, 900);
    if (m.type === 'verdict') setTimeout(() => { pubSound(m.sentenced || m.goat ? 'gavel' : 'tap'); if (m.sentenced) cue('stamp', { silent: true }); }, 700);
    if (m.type === 'death') cue('fall', { silent: true }); // the scene's own sound carries it; Fall has no buzz
    if (m.type === 'mreveal') {
      const n = m.cards ? m.cards.length : m.count;
      pubSound('heart');
      for (let i = 0; i < n; i++) setTimeout(() => { if (m.cards) pubSound(m.cards[i] === 'F' ? 'badCard' : 'goodCard'); else cue('turn'); }, (2.2 + i * 1.15) * 1000 + 350);
      setTimeout(() => { pubSound(m.failed ? 'missionFail' : 'missionOk'); cue('stamp', { silent: true }); }, (2.2 + n * 1.15 + 0.4) * 1000);
    }
    if (m.type === 'mlottery') {
      // A tick for every seat the lantern passes, slowing down as it settles.
      const n = m.order.length; const steps = m.spins * n + m.idx; const dur = 5600;
      const ease = (x) => 1 - (1 - x) ** 3;
      let prev = 0;
      for (let k = 1; k <= steps; k++) {
        // invert the ease: when has the hand passed k of `steps` seats?
        let lo = 0, hi = 1; for (let it = 0; it < 18; it++) { const mid = (lo + hi) / 2; if (ease(mid) * steps < k) lo = mid; else hi = mid; }
        const at = 400 + hi * dur; if (at - prev < 45) continue; prev = at;
        setTimeout(() => pubSound('tick'), at);
      }
      setTimeout(() => { pubSound('approve'); haptic([30, 40, 30]); }, 400 + dur + 150);
    }
    if (m.type === 'mvotes') setTimeout(() => pubSound(m.approved ? 'approve' : m.goes ? 'knock' : 'unpick'), 1300);
    if (m.type === 'mcard') setTimeout(() => cue('turn'), 700);
    if (m.type === 'mnamed') setTimeout(() => pubSound(m.death ? 'gavel' : 'death'), 2400);
    if (m.type === 'mreckon') setTimeout(() => pubSound(m.hit ? 'death' : 'gavel'), 2800);
    if (m.type === 'nightfall' || m.type === 'night0') haptic(20);
    if (m.type === 'end') {
      const won = didIWin(V(), m.winner);
      setTimeout(() => {
        const curseLost = m.winner === 'CURSE' && !(m.pids ?? []).length;
        celebrate(m.winner === 'ABORTED' || m.winner === 'DRAW' ? 'neutral' : m.winner === 'DEMON' || curseLost ? 'DEATH' : m.winner);
        pubSound(curseLost ? 'winDeath' : END_THEME[m.winner] ?? 'draw');
        // Your own result follows the table's theme, on your own phone only.
        if (!onBoard() && won !== null && !V()?.boardAudio) setTimeout(() => sound.play(won ? 'win' : 'lose'), 3200);
        cue('stamp', { silent: true });
      }, 500);
    }
    if (m.at) S.momentTimer = window.setTimeout(nextMoment, Math.max(50, m.at + m.dur - now));
    else if (!m.tapOnly) S.momentTimer = window.setTimeout(nextMoment, calm.matches ? Math.min(momentTime(m), 2500) : momentTime(m));
  }
  render();
}

/** A private report, with Insomnia's chronological lines when present. */
function reportHtml(msg, lines) {
  return `${tmh(msg)}${lines?.length ? `<ul class="ins-lines">${lines.map((l) => `<li>${tmh(l)}</li>`).join('')}</ul>` : ''}`;
}

// a vote total as lozenge beads (capped so a long row never wraps; the figure carries the exact count)
const beads = (w) => `<span class="beads" aria-hidden="true">${'<i></i>'.repeat(Math.max(0, Math.min(12, Math.round(w))))}</span>`;
// the sentenced player's medallion: their portrait if they have one, else the initial in blackletter
/** The tie-break coin: an engraved gilt piece drawn in pencil (beaded rim, rays, four lozenges), the name at its heart. */
const COIN_FACE = '<svg class="coin-art" viewBox="0 0 100 100" aria-hidden="true"><g class="emb-ink"><circle cx="50" cy="50" r="48.5"/><circle cx="50" cy="50" r="43" stroke-width=".6"/><circle cx="50" cy="50" r="39.5"/><circle cx="50" cy="50" r="29" stroke-width=".7"/><circle cx="95.5" cy="50.0" r=".9"/><circle cx="95.1" cy="55.9" r=".9"/><circle cx="93.9" cy="61.8" r=".9"/><circle cx="92.0" cy="67.4" r=".9"/><circle cx="89.4" cy="72.8" r=".9"/><circle cx="86.1" cy="77.7" r=".9"/><circle cx="82.2" cy="82.2" r=".9"/><circle cx="77.7" cy="86.1" r=".9"/><circle cx="72.8" cy="89.4" r=".9"/><circle cx="67.4" cy="92.0" r=".9"/><circle cx="61.8" cy="93.9" r=".9"/><circle cx="55.9" cy="95.1" r=".9"/><circle cx="50.0" cy="95.5" r=".9"/><circle cx="44.1" cy="95.1" r=".9"/><circle cx="38.2" cy="93.9" r=".9"/><circle cx="32.6" cy="92.0" r=".9"/><circle cx="27.3" cy="89.4" r=".9"/><circle cx="22.3" cy="86.1" r=".9"/><circle cx="17.8" cy="82.2" r=".9"/><circle cx="13.9" cy="77.7" r=".9"/><circle cx="10.6" cy="72.8" r=".9"/><circle cx="8.0" cy="67.4" r=".9"/><circle cx="6.1" cy="61.8" r=".9"/><circle cx="4.9" cy="55.9" r=".9"/><circle cx="4.5" cy="50.0" r=".9"/><circle cx="4.9" cy="44.1" r=".9"/><circle cx="6.1" cy="38.2" r=".9"/><circle cx="8.0" cy="32.6" r=".9"/><circle cx="10.6" cy="27.3" r=".9"/><circle cx="13.9" cy="22.3" r=".9"/><circle cx="17.8" cy="17.8" r=".9"/><circle cx="22.3" cy="13.9" r=".9"/><circle cx="27.2" cy="10.6" r=".9"/><circle cx="32.6" cy="8.0" r=".9"/><circle cx="38.2" cy="6.1" r=".9"/><circle cx="44.1" cy="4.9" r=".9"/><circle cx="50.0" cy="4.5" r=".9"/><circle cx="55.9" cy="4.9" r=".9"/><circle cx="61.8" cy="6.1" r=".9"/><circle cx="67.4" cy="8.0" r=".9"/><circle cx="72.8" cy="10.6" r=".9"/><circle cx="77.7" cy="13.9" r=".9"/><circle cx="82.2" cy="17.8" r=".9"/><circle cx="86.1" cy="22.3" r=".9"/><circle cx="89.4" cy="27.2" r=".9"/><circle cx="92.0" cy="32.6" r=".9"/><circle cx="93.9" cy="38.2" r=".9"/><circle cx="95.1" cy="44.1" r=".9"/><g stroke-width=".5" opacity=".7"><path d="M80.0 50.0L88.0 50.0"/><path d="M79.5 55.2L87.4 56.6"/><path d="M78.2 60.3L85.7 63.0"/><path d="M76.0 65.0L82.9 69.0"/><path d="M73.0 69.3L79.1 74.4"/><path d="M69.3 73.0L74.4 79.1"/><path d="M65.0 76.0L69.0 82.9"/><path d="M60.3 78.2L63.0 85.7"/><path d="M55.2 79.5L56.6 87.4"/><path d="M50.0 80.0L50.0 88.0"/><path d="M44.8 79.5L43.4 87.4"/><path d="M39.7 78.2L37.0 85.7"/><path d="M35.0 76.0L31.0 82.9"/><path d="M30.7 73.0L25.6 79.1"/><path d="M27.0 69.3L20.9 74.4"/><path d="M24.0 65.0L17.1 69.0"/><path d="M21.8 60.3L14.3 63.0"/><path d="M20.5 55.2L12.6 56.6"/><path d="M20.0 50.0L12.0 50.0"/><path d="M20.5 44.8L12.6 43.4"/><path d="M21.8 39.7L14.3 37.0"/><path d="M24.0 35.0L17.1 31.0"/><path d="M27.0 30.7L20.9 25.6"/><path d="M30.7 27.0L25.6 20.9"/><path d="M35.0 24.0L31.0 17.1"/><path d="M39.7 21.8L37.0 14.3"/><path d="M44.8 20.5L43.4 12.6"/><path d="M50.0 20.0L50.0 12.0"/><path d="M55.2 20.5L56.6 12.6"/><path d="M60.3 21.8L63.0 14.3"/><path d="M65.0 24.0L69.0 17.1"/><path d="M69.3 27.0L74.4 20.9"/><path d="M73.0 30.7L79.1 25.6"/><path d="M76.0 35.0L82.9 31.0"/><path d="M78.2 39.7L85.7 37.0"/><path d="M79.5 44.8L87.4 43.4"/></g><path transform="translate(50.0 8.5) rotate(0)" d="M0-2.4L1.3 0L0 2.4L-1.3 0Z" class="cf-fill"/><path transform="translate(91.5 50.0) rotate(90)" d="M0-2.4L1.3 0L0 2.4L-1.3 0Z" class="cf-fill"/><path transform="translate(50.0 91.5) rotate(180)" d="M0-2.4L1.3 0L0 2.4L-1.3 0Z" class="cf-fill"/><path transform="translate(8.5 50.0) rotate(270)" d="M0-2.4L1.3 0L0 2.4L-1.3 0Z" class="cf-fill"/><path d="M71 66a29 29 0 0 1-38 9" stroke-width="5" opacity=".18"/></g></svg>';
function verdictMedal(id, nm) {
  const p = V()?.players?.find((x) => x.id === id);
  const inner = p?.avatar ? avatarSvg(p.avatar, 'tok-av') : `<span class="vm-ini">${esc([...(nm ?? '?')][0] ?? '?')}</span>`;
  return `<span class="v-medal" aria-hidden="true"><span class="v-disc">${inner}</span></span>`;
}
const WIN_GLYPH = { RITUAL: 'cult', TREASURE: 'coin', CURSE: 'curse', OMEN: 'oracle', MIRROR: 'maskedvote', SKETCHES: 'witness', MIMIC: 'mimic', GRAVEROBBERS: 'undertaker', SEANCE: 'shade', MIDNIGHT: 'moon', CARNIVAL: 'veiled', COFFINS: 'undertaker', DEMON: 'death', DEATH: 'death', JESTER: 'jester', NON_DEATH: 'innocent', LOVERS: 'heart', CULT: 'cult', RIPPER: 'ripper' };
const WIN_CLASS = { NON_DEATH: 'living', LOVERS: 'lovers', CULT: 'cult', RIPPER: 'ripper' };

/** Midnight's verdict, from the winning sides. */
function midnightTitle(sides = []) {
  if (!sides?.length) return 'Nobody wins.';
  if (sides.includes('JESTER') && sides.includes('LIVING')) return 'The Jester and the Living win.';
  return { LIVING: 'The Living win.', DEATH: 'Death wins.', JESTER: 'The Jester wins.' }[sides[0]];
}
const noStop = (x) => String(x ?? '').replace(/[.。]\s*$/, '');
/** Scores for the rank-based modes (C6), by player id: the viewer's place replaces 'Defeat'. */
function rankScores(v) {
  if (v.mode === 'omen') return v.omen?.scores;
  if (v.mode === 'mirror') return v.mirror?.scores;
  if (v.mode === 'sketches') return v.sketches?.scores;
  if (v.mode === 'treasure') return v.treasure?.banked;
  if (v.mode === 'carnival') return Object.fromEntries((v.carnival?.seats ?? []).filter((x) => !x.chair).map((x) => [x.id, x.souls ?? 0]));
  if (v.mode === 'coffins') return Object.fromEntries((v.coffins?.plots ?? []).map((x) => [x.id, x.wins ?? 0]));
  return null;
}
/**
 * One verdict for every mode (C6): the title is '{side or name} win(s)' with no full stop; a special outcome rides
 * in the kicker; the stamp is the viewer's Victory or Defeat (or their place, in rank-based modes); no stamp for
 * spectators and the TV.
 */
function verdict(v, { winner = v?.winner, result = null, sides = null, whos = null, who = null, pids = null } = {}) {
  const names = (ids) => (ids ?? []).map((id) => v?.players.find((p) => p.id === id)?.name ?? '');
  let kicker = t('The verdict');
  let title;
  let emb = null;
  switch (winner) {
    case 'OMEN': title = whos?.length ? tp('{names} wins', '{names} win', whos.length, { names: whos }) : omenTitle(v); break;
    case 'MIRROR': title = whos?.length ? tp('{names} wins', '{names} win', whos.length, { names: whos }) : mirrorTitle(v); break;
    case 'CURSE': title = curseTitle(v); break;
    case 'RITUAL': {
      const side = result ?? v?.ritual?.side;
      title = ritualTitle(v, side);
      emb = side === 'LIVING' ? 'living' : 'cult';
      break;
    }
    case 'TREASURE': title = whos?.length ? tp('{names} wins', '{names} win', whos.length, { names: whos }) : huntTitle(v); break;
    case 'SKETCHES': title = whos?.length ? tp('{names} wins', '{names} win', whos.length, { names: whos }) : sketchesTitle(v); break;
    case 'MIMIC': title = mimicTitle(v?.mimic); break;
    case 'GRAVEROBBERS': title = graveTitle(v?.graverobbers); kicker = noStop(graveKicker(v?.graverobbers)) || kicker; break;
    case 'SEANCE': {
      const r = result ?? v?.seance?.result;
      title = t({ full: 'The table wins', hollow: 'The Deceiver walks free', deceiver: 'The Deceiver wins', lost: 'Nobody wins' }[r] ?? 'The End');
      kicker = noStop(t(seanceTitle(r)));
      break;
    }
    case 'MIDNIGHT': title = noStop(t(midnightTitle(sides ?? v?.midnight?.winners?.sides))); break;
    case 'CARNIVAL': { const w = whos?.length ? whos : names(v?.carnival?.winners); title = tp('{names} wins', '{names} win', w.length, { names: w }); break; }
    case 'COFFINS': title = th('{a} wins', { a: who || names([v?.coffins?.winner])[0] }); break;
    case 'DEMON': {
      // Exorcism names its Demon: "Hollis, the Demon, wins".
      const ds = names(v?.exorcism?.demons);
      title = ds.length ? tp('{names}, the Demon, wins', '{names}, the Demons, win', ds.length, { names: ds }) : t('The Demon wins');
      break;
    }
    default: title = t({ DEMON: 'The Demon wins', DEATH: 'Death wins', NON_DEATH: 'The living win', JESTER: 'The Jester wins', DRAW: 'A draw', ABORTED: 'Abandoned', LOVERS: 'The Lovers win', CULT: 'The Cult wins', RIPPER: 'The Ripper wins' }[winner] ?? 'The End');
  }
  // When the Living win Exorcism, the kicker names who was cast out.
  if (winner === 'NON_DEATH' && v?.mode === 'exorcism' && v.exorcism?.demons?.length) kicker = noStop(tp('The Demon was {names}', 'The Demons were {names}', v.exorcism.demons.length, { names: names(v.exorcism.demons) }));
  const me = v?.me;
  let won = didIWin(v, winner);
  if (won == null && pids && me && !me.moderator) won = pids.includes(me.id);
  let stamp = null;
  if (won === true) stamp = { cls: 'win', text: t('Victory') };
  else if (won === false) {
    const sc = rankScores(v);
    if (sc && me && sc[me.id] != null) {
      const ids = Object.keys(sc);
      const place = 1 + ids.filter((id) => sc[id] > sc[me.id]).length;
      stamp = { cls: 'place', text: t('Place {n} of {total}', { n: place, total: ids.length }) };
    } else stamp = { cls: 'loss', text: t('Defeat') };
  }
  return { kicker, title, stamp, emblem: emb ?? WIN_GLYPH[winner] ?? 'scroll' };
}
const stampHtml = (st) => (st ? `<div class="result-stamp ${st.cls}">${esc(st.text)}</div>` : '');

function momentHtml(m) {
  // II · the same hand-drawn stroke as the table, one hand per name
  const names = (list, cls = '') => list.map((n, i) => `<li class="victim ${cls} sv${[...String(n)].reduce((a, c) => a + c.charCodeAt(0), 0) % 4}" style="--d:${0.9 + i * 0.5}s"><span>${esc(n)}</span></li>`).join('');
  let body = '';
  switch (m.type) {
    case 'night0': {
      // 19 · The opening ceremony: the story cards are dealt and turned, then the rules.
      const sc = m.sc ?? { who: '?', where: '?', why: '?' };
      if (onBoard() && m.sc) { body = night0Tv(m); break; }
      const cards = [['Who', 'mentalist', scen('WHO', sc.who)], ['Where', 'necro', scen('WHERE', sc.where)], ['Why', 'scroll', scen('WHY', sc.why)]];
      body = `<span class="kicker">${t('Night 0 · the story is dealt')}</span><h1 class="m-title">${letters(t('The game begins'))}</h1>
        <div class="cer-cards">${cards.map(([k, g, txt], i) => `<div class="cer-card" style="--d:${0.9 + i * 0.85}s"><div class="cer-in"><div class="cer-face back tarot back" aria-hidden="true"><span class="sig">DS</span></div><div class="cer-face front tarot"><span class="arc-num">${['I', 'II', 'III'][i]}</span><span class="k">${t(k)}</span><b>${esc(txt)}</b></div></div></div>`).join('')}</div>
        <p class="m-sub cer-line" style="--d:3.6s">${tmh(m.scenario)}</p>
        ${m.rules.length ? `<div class="cer-rules">${m.rules.map((r, i) => `<div class="cer-rule edict" style="--d:${4.2 + i * 0.7}s"><i class="ed-ini" aria-hidden="true">${esc([...ruleF(r.id, 'name')][0] ?? '')}</i><span><span class="k">${t('Rule card')}</span><b>${esc(ruleF(r.id, 'name'))}</b><small>${esc(ruleF(r.id, 'text'))}</small></span><span class="ed-wax" aria-hidden="true">DS</span></div>`).join('')}</div>` : ''}
        <p class="m-sub small cer-line" style="--d:${4.6 + m.rules.length * 0.7}s">${onBoard() ? t('Players: look only at your own screen.') : t('Next: your role card, face down. Look only at your own screen.')}</p>`;
      break;
    }
    case 'day1':
      body = `<div class="m-art sunrise">${glyph('sun')}</div><span class="kicker">${t('Day {n}', { n: 'I' })}</span><h1 class="m-title">${letters(t('Morning'))}</h1><p class="m-sub">${t('Nobody has died — yet.')}</p>`;
      break;
    case 'doom': {
      // The Doomsday Clock: an engraved dial of the days, its hand moving to today; the days left are counted out.
      const left = m.of - m.day + 1;
      const ticks = Array.from({ length: m.of }, (_, i) => {
        const a = ((i + 0.5) / m.of) * 2 * Math.PI - Math.PI / 2;
        return `<span class="dc-day ${i + 1 < m.day ? 'gone' : i + 1 === m.day ? 'now' : ''}" style="left:${(50 + 39 * Math.cos(a)).toFixed(2)}%;top:${(50 + 39 * Math.sin(a)).toFixed(2)}%">${roman(i + 1)}</span>`;
      }).join('');
      const from = ((m.day - 1.5) / m.of) * 360;
      const to = ((m.day - 0.5) / m.of) * 360;
      const final = left === 1;
      body = `<div class="doom-clock ${final ? 'final' : ''}" style="--from:${from}deg;--to:${to}deg">${astrolabe(0, '', 'dc-face')}${ticks}<i class="dc-hand" aria-hidden="true"></i><i class="dc-hub" aria-hidden="true"></i></div>
        <span class="kicker">${esc(final ? t('Dawn of the final day') : th('Dawn of Day {n}', { n: roman(m.day) }))}</span>
        <h1 class="m-title ${final ? 'blood' : ''}">${letters(final ? t('Until dusk') : th('{n} days remain', { n: left }))}</h1>
        <p class="m-sub">${esc(final ? t('When this day closes, Death wins.') : th('If no one has won when Day {n} closes, Death wins.', { n: roman(m.of) }))}</p>`;
      break;
    }
    case 'nightfall':
      if (onBoard()) { body = `${tvMedal('moon', 'silver')}<span class="kicker">${t('Night {n}', { n: roman(m.n) })}</span><h1 class="m-title">${letters(t('Night falls'))}</h1><p class="m-sub">${t('Close your eyes. Keep your screen to yourself.')}</p>`; break; }
      body = `<div class="m-art">${moon(0.35, 'rise')}<span class="stars"><i></i><i></i><i></i><i></i><i></i></span></div><span class="kicker">${t('Night {n}', { n: roman(m.n) })}</span><h1 class="m-title">${letters(t('Night falls'))}</h1><p class="m-sub">${t('Close your eyes. Keep your screen to yourself.')}</p>`;
      break;
    case 'bloodmoon':
      if (onBoard()) { body = `${tvMedal('moon', 'oxblood')}<span class="kicker blood">${t('Night {n}', { n: roman(m.n) })}</span><h1 class="m-title blood">${letters(t('Blood Moon'))}</h1><p class="m-sub">${t('No protection holds tonight.')}</p>`; break; }
      body = `<div class="m-art blood-moon-art">${moon(1, 'rise blood')}<span class="stars"><i></i><i></i><i></i></span></div><span class="kicker blood">${t('Night {n}', { n: roman(m.n) })}</span><h1 class="m-title blood">${letters(t('Blood Moon'))}</h1><p class="m-sub">${t('Two nights passed without a death. Tonight no protection holds, and nothing can stay Death\'s hand.')}</p>`;
      break;
    case 'dreamswap':
      body = `<span class="kicker">${m.stole ? esc(dreamF('DREAM_SNATCHER', 'name')) : t('A Dream Snatcher struck')}</span><h1 class="m-title">${letters(t(m.stole ? 'You stole a dream' : 'Your dream was stolen'))}</h1>
        <div class="swap-cards"><div class="swap-card gone tarot dreamsuit">${cardArt(DREAM_EMB[m.from] ?? 'moon')}<b>${esc(dreamF(m.from, 'name'))}</b></div><span class="swap-arrow">⟶</span><div class="swap-card new tarot dreamsuit">${cardArt(DREAM_EMB[m.to] ?? 'moon')}<b>${esc(dreamF(m.to, 'name'))}</b><small>${esc(dreamF(m.to, 'text'))}</small></div></div>
        <p class="m-sub small">${t('Tonight you dream this instead. Keep it to yourself.')}</p>`;
      break;
    case 'dawn': {
      if (onBoard()) {
        // TV-N2: with deaths, the dead come first as portraits with their roles, struck as the stamp lands; then the front page.
        const fp = frontPageHtml(V(), m, H);
        body = m.ids?.length ? `<div class="dw"><div class="dw-a"><span class="kicker">${t('Dawn · Day {n}', { n: roman(m.day) })}</span><h1 class="m-title">${letters(t('Found dead'))}</h1><div class="tvf-row">${m.ids.map((id, i) => tvFace(id, { cls: 'struck', role: true, i })).join('')}</div></div><div class="dw-b">${fp}</div></div>` : fp;
        break;
      }
      const dead = m.killed.length + m.expired.length;
      body = `<div class="m-art sunrise">${glyph('sun')}</div><span class="kicker">${t('Dawn · Day {n}', { n: roman(m.day) })}</span>
        <h1 class="m-title ${m.meDied ? 'blood' : ''}">${letters(t(m.meDied ? 'You did not wake' : dead ? 'Found dead' : 'Everyone woke'))}</h1>
        ${dead ? `<ul class="victims">${names(m.killed)}${names(m.expired, 'expired')}</ul>${m.expired.length ? `<p class="m-sub small">${t('Borrowed time ran out for some.')}</p>` : ''}` : `<p class="m-sub">${t('The night passed quietly.')}</p>`}
        ${m.revived.length ? `<p class="m-sub revive">${th(m.revived.length > 1 ? '{names} have returned from the grave.' : '{names} has returned from the grave.', { names: m.revived })}</p>` : ''}`;
      break;
    }
    case 'private':
      body = `<div class="m-art">${glyph('mentalist')}</div><span class="kicker">${t('Only you know')}</span><h1 class="m-title">${letters(t('Your night'))}</h1>
        <ul class="m-reports">${/* VIII: every report inks in together, in the same time, whatever it says */ ''}${m.reports.length ? m.reports.map((r) => `<li class="ink-in" style="--d:.5s">${reportHtml(r.msg, r.lines)}</li>`).join('') : `<li class="ink-in" style="--d:.5s">${t('You slept. Nothing reached you.')}</li>`}</ul>
        <p class="m-sub small">${t('Keep this to yourself — or don\'t.')}</p>`;
      break;
    case 'revive':
      if (onBoard() && m.ids?.length) { body = `<span class="kicker">${t('The grave opens')}</span><h1 class="m-title">${letters(t('Returned'))}</h1><div class="tvf-row">${m.ids.map((id, i) => tvFace(id, { cls: 'rises', i })).join('')}</div><p class="m-sub">${t('Until the next dawn.')}</p>`; break; }
      body = `<div class="m-art">${glyph('necro')}</div><span class="kicker">${t('The grave opens')}</span><h1 class="m-title">${letters(t('Returned'))}</h1><p class="m-sub">${th('{names} walk among you — until the next dawn.', { names: m.names })}</p>`;
      break;
    case 'call':
      body = `<span class="kicker">${tmh(m.kicker)}</span><h1 class="m-title">${letters(t(m.title))}</h1><p class="m-sub">${tmh(m.sub)}</p>`;
      break;
    case 'tally': {
      const max = Math.max(1, ...m.totals.map((x) => x.w));
      if (onBoard() && m.totals.length) { body = `<span class="kicker">${t('The ballots')}</span><h1 class="m-title">${letters(t('The town decides'))}</h1>${tallyColumns(m)}`; break; }
      body = `<span class="kicker">${t('The ballots')}</span><h1 class="m-title">${letters(t('The town decides'))}</h1>
        ${m.totals.length ? `<div class="ballot"><ul class="bars">${m.totals.map((x, i) => `<li class="${m.top && x.id === m.top ? 'top' : ''}" style="--w:${(x.w / max) * 100}%;--d:${0.3 + i * 0.15}s"><span class="b-name">${esc(x.name)}</span>${beads(x.w)}<span class="b-n">${x.w}</span></li>`).join('')}</ul>
        ${m.threshold != null ? `<p class="kicker t-foot">${t('Majority Rule: more than {n} needed.', { n: m.threshold })}</p>` : ''}</div>` : `<p class="m-sub">${t('No valid votes.')}</p>`}
        ${m.tie ? `<p class="m-sub">${t('A tie')} · ${t('Coin toss')}</p>` : ''}`;
      break;
    }
    case 'verdict': {
      const outcome = m.sentenced
        ? `<div class="verdict-stamp ${m.meSentenced ? 'me' : ''}">${verdictMedal(m.sentencedId, m.sentenced)}<span class="v-name">${esc(m.meSentenced ? t('You') : m.sentenced)}</span><span class="stamp">${t(m.named ? 'Named' : 'Sentenced')}</span></div>`
        : m.outcome === 'cancelled' ? `<div class="verdict-stamp"><span class="v-name">${t('Fate intervenes')}</span><span class="stamp soft">${t('Cancelled')}</span></div><p class="m-sub small">${t('A wager was won. Nobody hangs today.')}</p>`
          : `<div class="verdict-stamp"><span class="v-name">${t('No one')}</span><span class="stamp soft">${t('Spared')}</span></div><p class="m-sub small">${tmh(m.reason)}</p>`;
      body = `<span class="kicker">${t('The verdict')}</span><div class="m-outcome solo">${outcome}${m.goat ? `<p class="m-sub blood">${th('The Scapegoat pays: {a} dies.', { a: m.goat })}</p>` : ''}</div>`;
      break;
    }
    case 'coin': {
      const faces = m.tied.length === 2 ? m.tied : [m.winner, '?'];
      const lands = faces[0] === m.winner ? 0 : 1;
      const face = (nm, cls) => `<div class="coin-face ${cls}">${COIN_FACE}<span>${esc(nm)}</span></div>`;
      body = `<span class="kicker">${t('The vote is tied')}</span><h1 class="m-title">${letters(t('A coin decides'))}</h1>
        <div class="coin-stage"><div class="coin lands-${lands}">${face(faces[0], 'heads')}${face(faces[1], 'tails')}</div><div class="coin-shadow"></div></div>
        ${m.tied.length > 2 ? `<p class="m-sub small">${th('Tied: {names}', { names: m.tied })}</p>` : ''}`;
      break;
    }
    case 'xball': case 'xvotes': case 'xguess': body = exorcismMomentHtml(m, { letters, onBoard, V }); break;
    case 'cdig': case 'cresult': case 'crise': case 'clantern': body = coffinsMomentHtml(m, { letters, onBoard, V }); break;
    case 'nfall': case 'ndawn': body = midnightMomentHtml(m, { letters, onBoard, V }); break;
    case 'gstart': case 'gsign': case 'gcoin': case 'gdig': body = graveMomentHtml(m, { letters, onBoard, V }); break;
    case 'ospin': body = omenMomentHtml(m, { letters, onBoard, V }); break;
    case 'wprompt': case 'wreveal': body = mirrorMomentHtml(m, { letters, onBoard, V }); break;
    case 'dstart': case 'dvotes': case 'dreveal': body = sketchesMomentHtml(m, { letters, onBoard, V }); break;
    case 'ustart': case 'uend': body = curseMomentHtml(m, { letters, onBoard, V }); break;
    case 'hstart': body = huntMomentHtml(m, { letters, onBoard, V }); break;
    case 'rrite': case 'rreveal': body = ritualMomentHtml(m, { letters, onBoard, V }); break;
    case 'qstart': case 'qaccuse': case 'qverdict': case 'qunmask': case 'qguess': case 'qtime': body = mimicMomentHtml(m, { letters, onBoard, V }); break;
    case 'svisions': case 'scold': case 'sverdict': case 'sname': case 'snamed': body = seanceMomentHtml(m, { letters, onBoard, V }); break;
    case 'kintro': case 'kswap': case 'kclaim': case 'kreveal': case 'kpower': case 'klook': body = carnivalMomentHtml(m, { letters, onBoard, V }); break;
    case 'gift': body = giftHtml(m.idx, { t, th, esc, product: m.product }); break;
    case 'mside': case 'mlottery': case 'mlantern': case 'mintro': case 'mcandle': case 'mcard': case 'mvotes': case 'mreveal': case 'mnamed': case 'munmask': case 'mreckon': body = missionMomentHtml(m, { letters, avatarSvg, onBoard, mode: V()?.mode }); break;
    case 'death':
      // TV-N2: the portraits with the cause's etching between them.
      if (onBoard() && m.ids?.length) {
        const faces = m.ids.map((id, i) => tvFace(id, { cls: 'struck', role: true, i }));
        const art = `<span class="tvf-cause">${glyph(m.art || 'dagger')}</span>`;
        body = `<h1 class="m-title">${letters(t(m.title))}</h1><div class="tvf-row">${faces.length === 2 ? `${faces[0]}${art}${faces[1]}` : `${art}${faces.join('')}`}</div><p class="m-sub">${tmh(m.sub)}</p>`;
        break;
      }
      body = `<div class="m-art">${glyph(m.art || 'dagger')}</div><h1 class="m-title">${letters(t(m.title))}</h1>${m.names.length ? `<ul class="victims">${names(m.names)}</ul>` : ''}<p class="m-sub">${tmh(m.sub)}</p>`;
      break;
    case 'end': {
      // Freeze the verdict when the scene opens: the room may already be back in the lobby (A6).
      if (!m.frozen) m.frozen = verdict(V(), { winner: m.winner, result: m.result, sides: m.sides, whos: m.whos, who: m.who, pids: m.pids });
      const f = m.frozen;
      // The new games end on their own object: the reliquary (bound or taken), the closed case file.
      const art = m.winner === 'CURSE' ? reliquaryArt(!!(m.pids ?? []).length, `uendrel-${m.id}`) : m.winner === 'SKETCHES' ? caseClosedArt() : `<div class="m-art">${glyph(f.emblem)}</div>`;
      body = `${art}
        <span class="kicker">${esc(f.kicker)}</span><h1 class="m-title ${m.winner === 'DEATH' || darkWin(m) ? 'blood' : ''}">${letters(f.title)}</h1><p class="m-sub">${tmh(m.reason)}</p>${onBoard() ? endFaces(V(), m.winner, m) : stampHtml(f.stamp)}`;
      if (onBoard() && !['DRAW', 'ABORTED'].includes(m.winner)) body = `${endBeat(m)}${body}`;
      break;
    }
    default: break;
  }
  const auto = !m.tapOnly;
  const left = m.at ? Math.max(0, m.at + m.dur - (Date.now() + clockSkew)) : momentTime(m);
  return `<div class="moment ${m.cls ?? ''} ${m.chained ? 'chained' : ''} ${m.at ? 'shared' : ''} m-${m.type} ${m.winner === 'DEATH' || m.winner === 'DEMON' || m.type === 'death' || m.type === 'munmask' || (m.type === 'end' && darkWin(m)) ? 'grim' : ''} ${m.type === 'end' && onBoard() && darkWin(m) ? 'dark-end' : ''} ${m.type === 'end' ? WIN_CLASS[m.winner] ?? '' : ''} ${onBoard() && m.type === 'dawn' ? 'front' : ''}" data-key="moment-${m.id}" data-act="momentNext" role="dialog" aria-live="assertive">
    ${m.type === 'end' && WIN_CLASS[m.winner] ? '<div class="sunburst" aria-hidden="true"></div>' : ''}<div class="m-body">${body}</div>
    <div class="m-foot">${auto ? `<span class="m-timer" style="--t:${left}ms"><i></i></span>` : ''}${onBoard() ? '' : `<span class="kicker">${t(m.at ? 'Everyone sees this together' : auto ? 'Tap to skip' : 'Tap to continue')}${S.moments.length ? ` · ${t('{n} more', { n: S.moments.length })}` : ''}</span>`}</div>
  </div>`;
}

/** TV-N2: the game's etched object on a medallion (250 units): silver for night, oxblood for a blood moon. */
const tvMedal = (id, tone) => `<span class="tv-medal ${tone}" aria-hidden="true">${emblem(id)}</span>`;
/** A scene portrait on the TV (210 units): the face, the name, and the role where the table may know it. */
function tvFace(id, { cls = '', role = false, i = 0 } = {}) {
  const p = V()?.players?.find((x) => x.id === id);
  if (!p) return '';
  const r = role && p.role ? roleF(p.role.id, 'name') : '';
  return `<figure class="tvf ${cls}" style="--i:${i}" data-key="tvf-${p.id}"><span class="tvf-disc">${p.avatar ? avatarSvg(p.avatar, 'tok-av') : `<span class="tok-ini">${esc(initials(p.name))}</span>`}<i class="tvf-x" aria-hidden="true"></i></span><figcaption><b>${esc(p.name)}</b>${r ? `<small>${esc(r)}</small>` : ''}</figcaption></figure>`;
}

/**
 * TV-N1: Night 0 on the TV in beats. A, the story: Who, Where and Why deal in and turn one by one at 230 units with
 * their etchings, and the sentence the Gazette will use. B, tonight's rules: one row per rule (its card with the
 * rule's initial in rubric, the name in 40, the effect in 26), lit one at a time. Then the table returns (beat C,
 * the role reveal on the board) and the nightfall scene carries Night I (beat D).
 */
function night0Tv(m) {
  const sc = m.sc;
  // A host-written card has no etching: it turns up as plain vellum with its words.
  const face = (row, txt) => { const i = scenIdx(row, txt); return i >= 0 ? seanceCard(row, i, { cls: 'n0-sc' }) : `<span class="tarot scard n0-sc row-${row}"><span class="arc-num">${esc({ WHO: t('Who'), WHERE: t('Where'), WHY: t('Why') }[row])}</span><span class="nm">${esc(txt)}</span></span>`; };
  const story = [['WHO', sc.who], ['WHERE', sc.where], ['WHY', sc.why]].map(([row, txt], i) => `<div class="cer-card n0-card" style="--d:${0.6 + i * 0.6}s"><div class="cer-in"><div class="cer-face back tarot back" aria-hidden="true"><span class="sig">DS</span></div><div class="cer-face front">${face(row, txt)}</div></div></div>`).join('');
  const a = `<div class="n0-beat n0-a ${m.rules.length ? 'leaves' : ''}"><span class="kicker">${t('Night 0 · the story')}</span><h1 class="m-title">${letters(t('Who, where and why'))}</h1>
    <div class="cer-cards n0-cards">${story}</div><p class="m-sub cer-line" style="--d:2.6s">${tmh(m.scenario)}</p></div>`;
  const b = m.rules.length ? `<div class="n0-beat n0-b"><span class="kicker">${t('Night 0 · tonight\'s rules')}</span><h1 class="m-title">${esc(tp('One rule card', '{n} rule cards', m.rules.length))}</h1>
    <ol class="n0-rules">${m.rules.map((r, i) => `<li style="--d:${4.8 + i * 0.7}s"><span class="n0-rc" aria-hidden="true"><i>${esc([...ruleF(r.id, 'name')][0] ?? '')}</i></span><span><b>${esc(ruleF(r.id, 'name'))}</b><small>${esc(ruleF(r.id, 'text'))}</small></span></li>`).join('')}</ol></div>` : '';
  return `<div class="n0">${a}${b}</div>`;
}

/**
 * TV-S2: the ballot as columns. Each candidate: the medallion, a stack of wax lozenges dropping one every 350 ms,
 * and the count in blackletter; a dashed gilt majority line where a rule sets one; the leader in oxblood, tied
 * leaders pulsing gilt. Secret ballots show no voters.
 */
function tallyColumns(m) {
  const vp = V()?.players ?? [];
  const max = Math.max(1, ...m.totals.map((x) => x.w), m.threshold ?? 0);
  const top = Math.max(...m.totals.map((x) => x.w));
  const tied = m.totals.filter((x) => x.w === top).length > 1;
  // Ballots drop in a random order across the columns (so the lead changes while the room watches), all within the scene.
  const counts = m.totals.map((x) => Math.min(Math.round(x.w), 14));
  const total = counts.reduce((a, b) => a + b, 0);
  const order = Array.from({ length: total }, (_, i) => i).sort(() => Math.random() - 0.5);
  const step = Math.min(0.35, 2.1 / Math.max(1, total));
  let k = 0;
  const cols = m.totals.map((x, ci) => {
    const p = vp.find((q) => q.id === x.id);
    const lozenges = Array.from({ length: counts[ci] }, () => `<i style="--d:${(0.5 + step * order[k++]).toFixed(2)}s"></i>`).join('');
    const cls = x.w === top ? (tied ? 'tied' : 'lead') : '';
    return `<li class="tc-col ${cls}" style="--h:${(x.w / max) * 100}%"><b class="tc-n">${x.w}</b><span class="tc-stack">${lozenges}</span>
      <span class="tc-face">${p?.avatar ? avatarSvg(p.avatar, 'tok-av') : `<span class="tok-ini">${esc(initials(x.name))}</span>`}</span><span class="tc-name">${esc(x.name)}</span></li>`;
  }).join('');
  const line = m.threshold != null ? `<span class="tc-line" style="--th:${m.threshold}"><em>${esc(t('Majority Rule: more than {n} needed.', { n: m.threshold }))}</em></span>` : '';
  return `<div class="tally-cols"><ol>${cols}</ol>${line}</div>${tied ? `<p class="m-sub">${t('A tie')} · ${t('Coin toss')}</p>` : ''}`;
}

/** TV-C1: the peak shows faces, not only a title: the winners as portraits with names, everyone else smaller beneath. */
/** A dark ending: Death (or the Demon) took the table. */
const darkWin = (m) => ['DEATH', 'DEMON'].includes(m.winner) || (m.winner === 'CURSE' && !(m.pids ?? []).length) || (m.winner === 'MIDNIGHT' && (m.sides ?? []).includes('DEATH') && !(m.sides ?? []).includes('LIVING'));
/** When a player fell, in the table's words ("fell Day II"), or ''. */
function fellWhen(p) {
  const [k, n] = String(p.diedAt ?? '').split(' ');
  return k === 'Day' ? th('fell Day {n}', { n: roman(Number(n)) }) : k === 'Night' ? th('fell Night {n}', { n: roman(Number(n)) }) : '';
}
/**
 * TV-C: the peak of an ending. Faces, not a title (TV-C1). A town or shared win: the living winners large in gilt,
 * the fallen of the winning side smaller beneath with when they fell, and one line naming the losing side. A dark
 * win: the winners around the etched skull on an oxblood medallion, the rest of the table in a grey row, and one
 * line naming a winner nobody accused, if there was one.
 */
function endFaces(v, winner, m = {}) {
  if (!v || ['DRAW', 'ABORTED'].includes(winner)) return '';
  const seated = v.players.filter((p) => !p.moderator);
  const won = seated.filter((p) => didIWin({ ...v, me: p }, winner) === true);
  if (!won.length) return '';
  const face = (p, cls, i = 0, sub = '') => `<figure class="ef ${cls}" style="--i:${i}" data-key="ef-${p.id}"><span class="ef-disc">${p.avatar ? avatarSvg(p.avatar, 'tok-av') : `<span class="tok-ini">${esc(initials(p.name))}</span>`}</span><figcaption>${esc(p.name)}${sub ? `<small>${esc(sub)}</small>` : ''}</figcaption></figure>`;
  const rest = seated.filter((p) => !won.includes(p));
  if (darkWin({ ...m, winner })) {
    const accused = new Set(v.log.filter((l) => l.ev === 'nominate').map((l) => l.target));
    const unseen = won.find((p) => !accused.has(p.id));
    const half = Math.ceil(won.length / 2);
    const faces = won.map((p, i) => face(p, 'win', i));
    const skull = `<span class="ef-skull" aria-hidden="true">${emblem('death')}</span>`;
    return `<div class="end-faces dark" data-key="endfaces"><div class="ef-win">${faces.slice(0, half).join('')}${skull}${faces.slice(half).join('')}</div>
      ${unseen && v.mode === 'classic' ? `<p class="ef-line">${esc(th('Nobody suspected {name}', { name: unseen.name }))}</p>` : ''}
      ${rest.length ? `<div class="ef-rest">${rest.map((p, i) => face(p, 'rest', i, p.alive === false ? fellWhen(p) : '')).join('')}</div>` : ''}</div>`;
  }
  const standing = won.filter((p) => p.alive !== false);
  const fallen = won.filter((p) => p.alive === false);
  const big = standing.length ? standing : won;
  const losers = rest.filter((p) => v.mode === 'classic' && p.alignment === 'DEATH');
  return `<div class="end-faces" data-key="endfaces"><div class="ef-win">${big.map((p, i) => face(p, 'win', i)).join('')}</div>
    ${standing.length && fallen.length ? `<div class="ef-rest ef-fallen">${fallen.map((p, i) => face(p, 'rest', i, fellWhen(p))).join('')}</div>` : ''}
    ${losers.length ? `<p class="ef-line">${esc(th('Death was {names}', { names: losers.map((p) => p.name) }))}</p>` : rest.length && !fallen.length ? `<div class="ef-rest">${rest.map((p, i) => face(p, 'rest', i)).join('')}</div>` : ''}</div>`;
}
/** TV-C: the first beat of a dark ending: the candles go out one by one before the title. (A town win keeps its confetti.) */
const endBeat = (m) => (darkWin(m) ? `<div class="ec-candles" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<i class="scdl" style="--i:${i}">${emblem('innocent')}</i>`).join('')}</div>` : '');

// ── DOM morphing (keeps elements alive so transitions actually animate) ────
function morph(el, html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  morphChildren(el, tpl.content);
}
function sameNode(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return false;
  return a.nodeType !== 1 || a.getAttribute('data-key') === b.getAttribute('data-key');
}
function morphNode(a, b) {
  if (a.nodeType === 3 || a.nodeType === 8) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) {
    if (b.hasAttribute(name)) continue;
    if (name === 'style' || name === 'data-tiny' || (name === 'open' && a.tagName === 'DETAILS')) continue; // JS-driven / user-driven
    a.removeAttribute(name);
  }
  if (a.tagName === 'INPUT') {
    if (a.type === 'checkbox' || a.type === 'radio') { if (!(S.pending && a === document.activeElement)) a.checked = b.hasAttribute('checked'); }
    else if (a !== document.activeElement && a.value !== (b.getAttribute('value') ?? '')) a.value = b.getAttribute('value') ?? '';
    return;
  }
  if (a.tagName === 'TEXTAREA') { if (a !== document.activeElement) a.value = b.textContent; return; }
  morphChildren(a, b);
  if (a.tagName === 'SELECT' && a !== document.activeElement) {
    const o = [...b.querySelectorAll('option')].find((x) => x.hasAttribute('selected'));
    if (o) a.value = o.getAttribute('value') ?? o.textContent;
  }
}
function morphChildren(a, b) {
  const keyed = new Map();
  for (const c of a.children) { const k = c.getAttribute('data-key'); if (k) keyed.set(k, c); }
  let cur = a.firstChild;
  for (const nb of [...b.childNodes]) {
    const k = nb.nodeType === 1 ? nb.getAttribute('data-key') : null;
    let m = null;
    if (k) { m = keyed.get(k); if (m && m.nodeName !== nb.nodeName) m = null; if (m) keyed.delete(k); } else if (cur && sameNode(cur, nb)) m = cur;
    if (m) {
      if (m === cur) cur = cur.nextSibling; else a.insertBefore(m, cur);
      morphNode(m, nb);
    } else {
      a.insertBefore(nb, cur);
    }
  }
  while (cur) { const nx = cur.nextSibling; a.removeChild(cur); cur = nx; }
}

/**
 * II · Struck from the ledger: a death is struck through once, when it happens, for everyone at once. Deaths known
 * when a phone (re)joins are already struck and do not animate; a new one waits until the shared scene is over.
 */
function trackStrikes(v) {
  if (!v?.players) return;
  const key = `${v.code}:${v.gameSeq ?? 0}`;
  const dead = v.players.filter((p) => !p.alive).map((p) => p.id);
  if (S.strikeKey !== key) { S.strikeKey = key; S.struck = new Set(dead); S.strikeFresh = new Set(); return; }
  for (const id of S.struck) if (!dead.includes(id)) S.struck.delete(id); // brought back: a later death strikes again
  if (S.moment) return;
  for (const id of dead) {
    if (S.struck.has(id)) continue;
    S.struck.add(id); S.strikeFresh.add(id);
    setTimeout(() => S.strikeFresh.delete(id), 2500);
  }
}
/**
 * VII · Each game's fleuron is the emblem it already owns. In play it ends the section rules of that game's screens
 * and sheets, and turns slowly in the top bar while you wait. Covers, the picker and the lobby keep the large emblem.
 */
function syncFleuron(v) {
  const id = v && ['room', 'board'].includes(S.route?.name) && v.phase !== 'LOBBY' ? MODES[v.mode]?.emblem ?? null : null;
  if (S.fleuron === id && (!id || document.body.dataset.fleuron === id)) return;
  S.fleuron = id;
  const root = document.documentElement;
  if (!id) { delete document.body.dataset.fleuron; root.style.removeProperty('--fleuron'); return; }
  // A mask only reads shape: knock-out fills go clear, every line is ink.
  const svg = emblem(id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/var\(--paper[^)]*\)/g, 'none');
  root.style.setProperty('--fleuron', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  document.body.dataset.fleuron = id;
}

/** The stroke's hand: one of four wobbles, always the same for the same player. */
const strikeHand = (id) => `sv${[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % 4}`;
const strikeCls = (p) => (p.alive ? '' : `${strikeHand(p.id)} ${S.strikeFresh?.has(p.id) ? 'strike-new' : ''}`);

function render() {
  if (!S.route) return; // content can arrive before the first route is set
  syncLang();
  const bottoms = {};
  document.querySelectorAll('[data-scroll]').forEach((el) => { bottoms[el.dataset.scroll] = el.scrollHeight - el.scrollTop - el.clientHeight < 30; });
  const v = V();
  // TV-L11: the host's game picker is mirrored on the TV while it is open.
  const browsing = !!(v?.host && v.phase === 'LOBBY' && S.ui.sheet === 'modes');
  if (S.route?.name === 'room' && browsing !== !!S.browseSent) { S.browseSent = browsing; send('host.browse', { open: browsing }, { quiet: true }); }
  trackStrikes(v);
  syncFleuron(v);
  const night = !!v && isNight(v.phase) && ['room', 'board'].includes(S.route?.name);
  // Midnight's deal and night steps are eyes-shut steps too: they take the night palette (B1).
  const dark = night || (!!v && ['N_DEAL', 'N_NIGHT'].includes(v.phase) && ['room', 'board'].includes(S.route?.name));
  document.body.dataset.time = dark ? 'night' : 'day';
  document.body.classList.toggle('has-moment', !!S.moment);
  document.body.dataset.moment = S.moment?.type ?? '';
  document.body.classList.toggle('blood-moon', !!v?.bloodMoon && night);
  const ghost = !!v?.me && !v.me.moderator && v.me.alive === false && v.phase !== 'LOBBY' && v.phase !== 'ENDED' && S.route?.name === 'room';
  document.body.classList.toggle('is-dead', ghost);
  document.body.classList.toggle('is-board', onBoard());
  // One attribute carries the mode's colour mood (B1); the stylesheet keys every mood off it.
  document.body.dataset.mode = ['room', 'board'].includes(S.route?.name) ? (v?.mode ?? '') : '';
  // The score plays on the TV board, and on any phone whose owner switched it on (hamburger menu).
  const phoneMusic = !onBoard() && phoneMusicOn() && S.route?.name === 'room' && v && v.table?.score !== false;
  if (phoneMusic || (onBoard() && v && S.board.audio && v.table?.score !== false)) { score.setTheme(v.table?.scoreTheme ?? 'classic'); score.play(moodFor(v)); score.tension(tenseFor(v)); } else score.stop();
  document.body.classList.toggle('has-sheet', !!S.ui.sheet && (S.route?.name === 'room' || S.ui.sheet === 'lang' || S.ui.sheet === 'avatar'));
  ambient(night ? 'night' : null);
  const flips = flipFirst(app);
  morph(app, view());
  flipPlay(app, flips);
  mountBalls(app);
  mountInk(app);
  legibility();
  app.querySelectorAll('[data-scroll]').forEach((el) => { if (bottoms[el.dataset.scroll] !== false) el.scrollTop = el.scrollHeight; });
  tickClock();
  syncWake();
  paceMoment();
  if (onBoard()) { fitLedger(); runArch(); }
  fitMoment();
  gainPass(app);
  beadPass(app);
  heraldTurn(v);
  syncDockHeight();
  syncModal();
  syncTitle();
  if (onBoard()) requestAnimationFrame(boardAutoScroll);
  syncPageInk();
}

/** The page behind the bars (iPhone rubber-banding, the status-bar strip) takes the current mood's ink. */
let pageInk = '';
function syncPageInk() {
  const ink = getComputedStyle(document.body).getPropertyValue('--ink').trim();
  if (!ink || ink === pageInk) return;
  pageInk = ink;
  document.documentElement.style.backgroundColor = ink;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ink);
}

/**
 * The TV never needs a hand on it: any panel that holds more than fits (the Gazette, the seat list, a long deck)
 * scrolls itself slowly, rests at each end, and comes back. Nothing on the board asks to be scrolled by a person.
 */
const autoScrolled = new Set();
let autoScrollRaf = null;
function boardAutoScroll() {
  const board = document.querySelector('.board2');
  if (!board) return;
  board.querySelectorAll('.b-side, .b-atable, .b-attract, .b-join, .b-stage, [data-autoscroll], .b-cols > *, .b-lobby > *, .k-main, .k-side').forEach((el) => {
    if (el.scrollHeight > el.clientHeight + 8) { el.classList.add('auto-scroll'); autoScrolled.add(el); }
  });
  for (const el of autoScrolled) if (!el.isConnected) autoScrolled.delete(el);
  if (autoScrollRaf || !autoScrolled.size) return;
  let last = performance.now();
  const step = (now) => {
    const dt = Math.min(100, now - last); last = now;
    for (const el of autoScrolled) {
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 2) { el.scrollTop = 0; continue; }
      const st = (el._as ??= { dir: 1, rest: 3000, pos: el.scrollTop });
      if (st.rest > 0) { st.rest -= dt; continue; }
      st.pos = Math.max(0, Math.min(max, st.pos + st.dir * dt * 0.022)); // about 22 px a second
      el.scrollTop = st.pos;
      if (st.pos >= max || st.pos <= 0) { st.dir = -st.dir; st.rest = st.pos >= max ? 4000 : 6000; }
    }
    autoScrollRaf = autoScrolled.size ? requestAnimationFrame(step) : null;
  };
  autoScrollRaf = requestAnimationFrame(step);
}

/** DS-028: each page has its own title (a guide chapter, a room and its game, the TV board). */
function syncTitle() {
  const r = S.route ?? {};
  const v = V();
  const title = r.name === 'guide' ? `${r.chapter && MODES[r.chapter] ? modeTitle(r.chapter) : t('Rule book')} · Dead Set`
    : (r.name === 'room' || r.name === 'board') && v ? `${modeTitle(v.mode)} · ${v.code} · Dead Set`
      : 'Dead Set';
  if (document.title !== title) document.title = title;
}

/**
 * DS-008: one modal lifecycle for every sheet. On open, focus moves into the dialog (its first control) and the page
 * behind goes inert; on close, focus returns to whatever opened it (or the menu button if that is gone).
 */
let modalOpen = null; let modalReturn = null;
function syncModal() {
  const box = document.querySelector('.sheet[role="dialog"]');
  const key = box?.dataset.key ?? null;
  document.querySelectorAll('#app > .shell, #app > main, #app > .dock').forEach((el) => { el.inert = !!box; });
  if (key && key !== modalOpen) {
    if (!modalOpen) modalReturn = document.activeElement instanceof HTMLElement && !box.contains(document.activeElement) ? document.activeElement : null;
    modalOpen = key;
    box.setAttribute('aria-modal', 'true');
    const first = box.querySelector('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])');
    (first ?? box).focus?.({ preventScroll: true });
  } else if (!key && modalOpen) {
    modalOpen = null;
    const back = modalReturn?.isConnected ? modalReturn : document.querySelector('.tb-menu, .side-menu');
    modalReturn = null;
    back?.focus?.({ preventScroll: true });
  }
}

/** ST2 (DS-020): the stage ends above the fixed tray and dock, whatever their height, so nothing slides behind them. */
let dockRO = null; let dockEl = null;
const setDockHeight = () => document.documentElement.style.setProperty('--dock-h', `${dockEl?.isConnected ? Math.ceil(dockEl.getBoundingClientRect().height) : 0}px`);
function syncDockHeight() {
  const d = document.querySelector('.dock');
  if (d !== dockEl) {
    dockEl = d;
    if (typeof ResizeObserver !== 'undefined') {
      dockRO ||= new ResizeObserver(setDockHeight);
      dockRO.disconnect();
      if (d) dockRO.observe(d);
    }
  }
  setDockHeight();
}

/**
 * D2: card text too small to read is not shown. A card's name, number and monogram scale with the card (em) and
 * with any transform around it (fans, thumbnails); when one would render under the floor (11 px on a phone, 16 px
 * on the TV), it is hidden and the card shows its emblem alone. Runs after each render, once the layout settles.
 */
const TINY_TEXT = '.tarot .nm, .tarot .arc-num, .tarot .sig, .cf-o';
let legibilityRaf = 0;
function legibility() {
  cancelAnimationFrame(legibilityRaf);
  legibilityRaf = requestAnimationFrame(() => {
    // On the TV the floor scales with the board (TV units: 1600 × 900), as every other TV size does.
    const floor = onBoard() ? 16 * Math.min(1, innerWidth / 1600, innerHeight / 900) : 11;
    for (const el of app.querySelectorAll(TINY_TEXT)) {
      const h = el.offsetHeight;
      const scale = h ? el.getBoundingClientRect().height / h : 1;
      const fs = parseFloat(getComputedStyle(el).fontSize) * (scale || 1);
      el.toggleAttribute('data-tiny', fs > 0 && fs < floor);
    }
  });
}

/** J6: on the TV the herald is the caption band: news crosses the bottom of the screen as a ribbon in its kind's colour, holds, and goes. It never covers the table or the ledger. */
const ribbonHtml = () => `<div class="tv-ribbon-band" data-key="tv-ribbon" aria-live="polite">${S.notes.filter((n) => !/\bprivate\b/.test(n.kind)).map((n) => `<div class="tv-ribbon ${n.kind}" data-key="r-${n.id}"><span>${esc(n.text)}</span></div>`).join('')}</div>`;
const toastsHtml = (cls) => `<div class="${cls}" data-key="${cls}" aria-live="polite">${S.notes.map((n) => /\bprivate\b/.test(n.kind)
  ? `<div class="toast herald-slip ${n.kind}" data-key="n-${n.id}"><span class="h-only">${t('Only you · hold to read')}</span><span class="h-peek">${esc(n.text)}</span></div>`
  : `<button type="button" class="toast herald-slip ${n.kind}" data-act="sheet" data-id="record" data-key="n-${n.id}"><span>${esc(n.text)}</span></button>`).join('')}</div>`;
const inRoomView = () => S.route.name === 'room' && S.conn !== 'gone' && !!S.token && !!V();

/** The collection at a glance, for the home page (E1), from the registry. */
const HOME = COLLECTION;

function view() {
  const r = S.route;
  let html = '';
  if (r.name === 'home') html = homeScreen();
  else if (r.name === 'guide') html = guideScreen();
  else if (r.name === 'board') html = boardView();
  else if (r.name === 'room') {
    if (S.conn === 'gone') html = goneScreen();
    else if (S.conn === 'kicked') html = kickedScreen();
    else if (!S.token) html = joinScreen();
    else if (!V()) html = loadingScreen();
    else html = roomScreen();
  }
  if ((S.ui.sheet === 'lang' || S.ui.sheet === 'avatar') && !(r.name === 'room' && S.token && V())) html += sheet(V());
  if (S.ui.recap && V()?.recap) html += recapHtml(V());
  if (S.moment) html += momentHtml(S.moment);
  if (S.conn === 'lost' && S.code) html += `<div class="conn" data-key="conn" role="status"><span class="pulse-dot"></span>${t('Reconnecting… choices you already sent are kept; anything not sent yet was not.')}</div>`;
  // In a room, notices sit in their own slot under the header (they push the page down, never cover
  // it); elsewhere, and on the TV, they float in the toast column.
  if (onBoard()) html += ribbonHtml();
  else if (!inRoomView()) html += toastsHtml('toasts');
  return html;
}

// ── Timer ──────────────────────────────────────────────────────────────────
const fuseSpan = new Map();
let lastTick = null;
function tickClock() {
  const v = V();
  const now = Date.now() + clockSkew;
  const left = v?.deadline ? Math.max(0, v.deadline - now) : null;
  if (v?.deadline && !fuseSpan.has(v.phaseId)) fuseSpan.set(v.phaseId, Math.max(1000, left));
  const frac = left == null ? 1 : Math.min(1, left / (fuseSpan.get(v.phaseId) || 1));
  document.querySelectorAll('[data-fuse]').forEach((el) => {
    el.hidden = left == null;
    el.firstElementChild.style.width = `${frac * 100}%`;
    el.classList.toggle('low', left != null && left < 10000);
  });
  document.querySelectorAll('[data-ringfuse]').forEach((el) => {
    el.classList.toggle('off', left == null);
    el.classList.toggle('low', left != null && left < 10000);
    el.querySelector('.burn').style.strokeDashoffset = String(100 - frac * 100);
  });
  const secs = left == null ? null : Math.ceil(left / 1000);
  if (onBoard()) {
    // 2 · the sun / moon rides the table's own timer ring, at the burning end
    const orb = document.querySelector('[data-orb]');
    if (orb) {
      const a = (-90 + frac * 360) * (Math.PI / 180);
      orb.style.left = `calc(${50 + 49 * Math.cos(a)}% + ${(15.7 * Math.cos(a)).toFixed(2)}px)`;
      orb.style.top = `calc(${50 + 49 * Math.sin(a)}% + ${(15.7 * Math.sin(a)).toFixed(2)}px)`;
    }
    const pressure = secs != null && secs <= 10 && secs > 0;
    document.body.classList.toggle('pressure', pressure);
    if (pressure && secs !== lastTick && !S.moment) pubSound('heart');
  }
  document.querySelectorAll('[data-clock]').forEach((el) => {
    el.textContent = secs == null ? '' : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    el.classList.toggle('low', secs != null && secs <= 10);
  });
  document.querySelectorAll('[data-secs]').forEach((el) => { el.textContent = secs == null ? '' : String(secs); });
  // TV-L9: the start countdown, 3-2-1, on the TV and on every phone.
  document.querySelectorAll('[data-countdown]').forEach((el) => {
    const left = Math.max(1, Math.ceil((Number(el.dataset.countdown) - now) / 1000));
    if (el.textContent !== String(left)) { el.textContent = String(left); el.classList.remove('beat'); void el.offsetWidth; el.classList.add('beat'); if (onBoard()) pubSound('bell'); }
  });
  if (secs != null && secs <= 5 && secs > 0 && secs !== lastTick && S.route?.name === 'room' && !S.moment && v.phase !== 'NIGHT_DREAM_SWAP') pubSound('tick');
  // L5: ten seconds left — one buzz on each phone, once per phase, never on a secret screen.
  if (secs === 10 && lastTick !== 10 && S.route?.name === 'room' && !S.moment && !SECRET(v) && S.buzz10 !== v.phaseId) { S.buzz10 = v.phaseId; haptic(25); }
  lastTick = secs;
}
setInterval(tickClock, 250);
const fuse = () => '<div class="fuse" data-fuse data-key="fuse" hidden><i></i></div>';

// ── Labels ─────────────────────────────────────────────────────────────────
/**
 * The header's big word (C4): the unit of play and its number (Day II, Mission IV, Round 3, Turn 12, Dilemma 2),
 * set per mode in the registry. The step goes in the subtitle; the mode's name in the room menu and the TV wordmark.
 */
function phaseWord(v) {
  const dark = isNight(v.phase) || ['N_DEAL', 'N_NIGHT'].includes(v.phase);
  if (v.phase === 'LOBBY') return { word: t('Lobby'), num: '', night: false };
  if (v.phase === 'ENDED' || v.phase === 'M_LAST_STAND' || v.phase === 'M_RECKONING') return { word: t('The End'), num: '', night: false };
  if (v.phase === 'NIGHT_0_REVEAL') return { word: t('Night'), num: '0', night: true };
  if (isMidnightPhase(v.phase)) return { word: t(dark ? 'Midnight' : 'Dawn'), num: '', night: dark };
  const mode = modeOfPhase(v.phase);
  const info = mode && MODES[mode];
  if (info?.unit) {
    const raw = info.count.split('.').reduce((o, k) => o?.[k], v);
    const n = Math.max(1, (Number(raw) || 0) + (info.offset ?? 0));
    return { word: t(info.unit), num: info.roman ? roman(n) : String(n), night: dark };
  }
  if (dark || v.phase === 'NIGHT_RESOLVING') return { word: t('Night'), num: roman(v.nightNumber), night: true };
  return { word: t('Day'), num: v.doomsday ? `${roman(v.dayNumber)}/${roman(v.doomsday)}` : roman(v.dayNumber), night: false };
}
/** The mode's own name, for the room menu and the TV wordmark line (C4). */
const modeName = (v) => (MODES[v?.mode]?.name ? t(MODES[v.mode].name) : presetF(v?.mode, 'name'));
const STEP_EN = {
  LOBBY: 'Gathering', NIGHT_0_REVEAL: 'Role reveal', DAY_PREP: 'Morning', DAY_DISCUSSION: 'Discussion',
  DAY_DEFENSE: 'Defence', DAY_VOTING: 'Secret ballot', DAY_RESOLVING: 'Final act', NIGHT_DREAM_SWAP: 'Nightfall', NIGHT_ACTIONS: 'Night actions', ENDED: 'Match over',
  M_REVEAL: 'Role reveal', M_LOTTERY: 'The first leader', M_PROPOSE: 'The proposal', M_VOTE: 'Team vote', M_MISSION: 'On the mission', M_RESULT: 'The reveal',
  M_NIGHT: 'Night interlude', M_LAST_STAND: 'The Last Stand', M_RECKONING: 'The Reckoning',
  N_DEAL: 'Your card', N_NIGHT: 'The night', N_DAY: 'Discussion', N_VOTE: 'The vote',
  G_INTRO: 'The crews', G_SIGN: 'The sign', G_DIG: 'The dig',
  O_SHOW: 'The wheel', O_SECRET: 'Predict and turn', O_REVEAL: 'The wheel turns',
  W_PROMPT: 'Talk it over', W_CHOOSE: 'Seal your ballot', W_REVEAL: 'The reveal',
  RI_ROLES: 'Your allegiance', RI_COUNCIL: 'The council', RI_PICK: 'The Conductor chooses', RI_LAY: 'The stones are laid', RI_RESULT: 'The stones turn',
  H_REVEAL: 'The card turns', H_CHOICE: 'Deeper or climb out', H_SPLIT: 'The choices turn', H_TALLY: 'The tally',
  U_BRIEF: 'Before the clock', U_CURSE: 'Break the seals', U_END: 'The verdict', F_BRIEF: 'Before the clock', F_CURSE: 'Break the seals', F_END: 'The verdict',
  D_WORD: 'Read your word', D_DRAW: 'One stroke each', D_VOTE: 'Point at the Forger', D_GUESS: 'The Forger\'s guess', D_REVEAL: 'The reveal',
  Q_INTRO: 'Your card', Q_ASK: 'Questions', Q_VOTE: 'An accusation', Q_GUESS: 'The Mimic names the place', Q_FINAL: 'The final vote',
  S_INTRO: 'The Ghost', S_VISION: 'Visions', S_HANDS: 'Hands', S_NAMING: 'The naming',
  K_UNMASK: 'The unmasking', K_LOTTERY: 'The first dancer', K_TURN: 'Swap, peek or claim', K_CHALLENGE: 'Challenges', K_POWER: 'A power', K_LOOK: 'A look',
  C_LOTTERY: 'The first player', C_BURY: 'The burial', C_TURN: 'Bury or challenge', C_BID: 'The bidding', C_WAGER: 'Ghost wagers', C_DIG: 'The dig', C_LOSE: 'A coffin is lost',
  X_REVEAL: 'The crystal ball', X_LOTTERY: 'The first speaker', X_CLUES: 'One word each', X_DISCUSS: 'Talk it over', X_VOTE: 'Name the Demon', X_GUESS: 'The last guess',
};
const STEP = new Proxy(STEP_EN, { get: (o, k) => (o[k] ? t(o[k]) : undefined) });
// The phase label, aware of the Open Ballot rule (votes are public then).
const stepOf = (v) => (v.phase === 'DAY_VOTING' && v.day?.openBallots ? t('Open ballot') : STEP[v.phase] ?? '');
const ALIGN_EN = { DEATH: 'Death', NON_DEATH: 'Non-Death', INDEPENDENT: 'Independent', CULT: 'Cult', RIPPER: 'The Ripper' };
const ALIGN = new Proxy(ALIGN_EN, { get: (o, k) => (o[k] ? t(o[k]) : undefined) });
const wordmark = () => '<a class="wordmark" href="/" data-link data-key="wm">Dead<i>Set</i><span class="seal"></span></a>';

// ── Home / join / guide ────────────────────────────────────────────────────
const WHISPERS = [
  'Bo was found dead. Nobody saw the Whore leave.',
  'The town hanged the Jester. He laughed.',
  'The Mentalist knew. Nobody believed her.',
  'Two votes short. The Scapegoat paid.',
  'Fay swore she was the Guardian. So did Gus.',
  'The Necromancer raised the wrong friend.',
  'A bomb at the door. A coin, flipped.',
  'Everyone woke. Somehow that was worse.',
  'Death voted with the town. Of course it did.',
];
let whisperTimer = null;
// The Empty Table: role emblems take a chair one by one, then fade. Random roles (never the same twice in a row);
// Death-aligned roles in red. Decorative only.
const HOME_POOL_FALLBACK = ['death', 'innocent', 'mentalist', 'guardian', 'psycho', 'whore', 'agent', 'terrorist', 'mimic', 'double', 'diplomat', 'scapegoat', 'necro', 'conspirator', 'magistrate', 'oracle', 'gambler', 'vigilante', 'jester', 'bodyguard', 'bard', 'witch', 'cult', 'ripper'];
const homeSeats = { chairs: Array(7).fill(null), k: 0, last: null, timer: null };
function homeRolePool() {
  const red = new Set(['death']);
  const ids = [];
  for (const r of S.content?.roles ?? []) {
    const id = roleEmblemId(r);
    if (r.alignment === 'DEATH') red.add(id);
    if (!ids.includes(id)) ids.push(id);
  }
  return { ids: ids.length ? ids : HOME_POOL_FALLBACK, red };
}
function homeSeatTick() {
  if (S.route?.name !== 'home' || document.hidden) return;
  const now = Date.now();
  const free = homeSeats.chairs.map((c, i) => (!c || now - c.at > 6600 ? i : -1)).filter((i) => i >= 0);
  if (!free.length) return;
  const { ids, red } = homeRolePool();
  let id = ids[Math.floor(Math.random() * ids.length)];
  if (id === homeSeats.last && ids.length > 1) id = ids[(ids.indexOf(id) + 1 + Math.floor(Math.random() * (ids.length - 1))) % ids.length];
  homeSeats.last = id;
  homeSeats.chairs[free[Math.floor(Math.random() * free.length)]] = { id, red: red.has(id), n: ++homeSeats.k, at: now };
  render();
}
function seatXY(i, n, R) {
  const a = (-90 + (i * 360) / n) * (Math.PI / 180);
  return [(50 + R * Math.cos(a)).toFixed(2), (50 + R * Math.sin(a)).toFixed(2)];
}

// ── A · The Empty Table (home) ─────────────────────────────────────────────
/**
 * U6: a seat that is still waiting. On the home page, look for this device's saved seats (deadset:<code>) whose
 * room still exists, and offer the newest one back: "Your seat is waiting · Table HB4BR3 · Return".
 */
function scanRejoin() {
  if (S.rejoinScan) return;
  S.rejoinScan = true;
  const codes = [];
  for (let i = 0; i < localStorage.length; i++) { const m = /^deadset:([A-Z0-9]{6})$/.exec(localStorage.key(i) ?? ''); if (m) codes.push(m[1]); }
  Promise.all(codes.slice(0, 8).map(async (code) => { try { const p = await api(`/api/rooms/${code}/peek`); return p.exists ? { code, ...p, name: loadSession(code)?.name ?? '' } : null; } catch { return null; } }))
    .then((list) => { S.rejoin = list.filter(Boolean).sort((a, b) => (a.phase === 'LOBBY') - (b.phase === 'LOBBY')); if (S.rejoin.length && S.route?.name === 'home') render(); });
}
function rejoinCard() {
  scanRejoin();
  const r = S.rejoin?.[0];
  if (!r) return '';
  return `<a class="rejoin" href="/r/${esc(r.code)}" data-link data-key="rejoin-${esc(r.code)}">${cover(r.mode, { size: 'mini' })}<span><span class="kicker">${t('Your seat is waiting')}</span><b>${esc(th('Table {code}', { code: r.code }))}</b><small>${esc(modeTitle(r.mode))} · ${esc(r.phase === 'LOBBY' ? t('In the lobby') : t('In play'))}</small></span><em class="btn btn-sm btn-solid">${t('Return')}</em></a>`;
}

function homeScreen() {
  const d = S.drafts;
  const tab = S.ui.homeTab;
  if (!whisperTimer) whisperTimer = setInterval(() => { if (S.route?.name === 'home') { S.whisper = (S.whisper ?? 0) + 1; render(); } }, 6500);
  const lines = tx('whispers', WHISPERS);
  const line = lines[(S.whisper ?? 0) % lines.length];
  if (!homeSeats.timer) homeSeats.timer = setInterval(homeSeatTick, 1700);
  const chairs = Array.from({ length: 7 }, (_, i) => {
    const [x, y] = seatXY(i, 7, 41);
    const c = homeSeats.chairs[i];
    const art = c ? `<span class="ch-emb ${c.red ? 'red' : ''}" data-key="ch-${i}-${c.n}">${emblem(c.id, { cls: 'glyph' })}</span>` : '';
    return `<span class="chair ${c?.red && Date.now() - c.at < 6600 ? 'red' : ''}" style="left:${x}%;top:${y}%;--i:${i}" data-key="chair-${i}">${art}</span>`;
  }).join('');
  const code = (d.joinCode ?? '').toUpperCase();
  return `<main class="home2" data-key="home">
    <div class="h-top">${wordmark()}<div class="row" style="gap:6px">${langChip()}<button class="chip" data-act="sound" aria-label="${t(sound.on ? 'Mute' : 'Sound on')}">${glyph(sound.on ? 'bell' : 'bellOff')}</button><a class="chip" href="/guide" data-link>${t('Rule book')}</a></div></div>
    <div class="h-grid">
      <section class="h-table" aria-hidden="true">
        <div class="h-ring"><div class="h-tabletop"></div>${chairs}
          <div class="h-title"><h1>${letters('Dead')}<br><i>${letters('Set.')}</i></h1><p>${t('Death sits among you.')}</p></div>
        </div>
        <p class="whisper" data-key="wh-${S.whisper ?? 0}">“${esc(line)}”</p>
      </section>
      <section class="h-panel">
        ${rejoinCard()}
        <div class="seg" role="tablist"><button role="tab" data-act="homeTab" data-id="host" aria-pressed="${tab === 'host'}">${t('Host a table')}</button><button role="tab" data-act="homeTab" data-id="join" aria-pressed="${tab === 'join'}">${t('Join a table')}</button></div>
        ${tab === 'host' ? `<div class="stack" data-key="h-host">
          <label class="field"><span>${t('Your name')}</span><input class="input" maxlength="20" autocomplete="nickname" placeholder="${esc(t('e.g. Morgan'))}" data-draft="createName" ${ferr('createName')} value="${esc(d.createName ?? '')}">${ferrMsg('createName')}</label>
          ${S.ui.moderated ? '' : portraitRow(null)}
          <label class="check"><input type="checkbox" data-act="toggleModerated" ${S.ui.moderated ? 'checked' : ''}><span><b>${t('I\'ll moderate, not play')}</b><small>${t('Sees every secret, holds no seat. Everyone is told.')}</small></span></label>
          ${tutorialToggle()}
          <button class="btn btn-solid btn-wide btn-tall" data-act="create" ${S.pending ? 'disabled' : ''}>${t('Pull up a chair')}</button>
        </div>` : `<div class="stack" data-key="h-join">
          <label class="code-in" aria-label="${esc(t('Room code'))}">
            <input data-draft="joinCode" maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false" inputmode="text" value="${esc(code)}">
            ${Array.from({ length: 6 }, (_, i) => `<span class="${i === Math.min(code.length, 5) ? 'cur' : ''} ${code[i] ? 'on' : ''}">${esc(code[i] ?? '')}</span>`).join('')}
          </label>
          ${code.length === 6 ? `<a class="btn btn-sm tv-open" href="/board/${esc(code)}" data-key="tv-open">${t('Open TV table')}</a>` : ''}
          <button class="btn btn-wide btn-tall ${code.length === 6 ? 'btn-solid' : ''}" data-act="gotoRoom" ${code.length === 6 ? '' : 'disabled'}>${t('Find the table')}</button>
          <p class="foot">${t('Or scan the QR code on the host\'s screen')}</p>
        </div>`}
        <p class="foot">${t('{a}–{b} players · one phone each · no app to install', { a: HOME.min, b: HOME.max })}</p>
        <div class="h-games" data-key="hgames"><span class="kicker">${t('Tonight\'s games')}</span><div class="h-strip">${MODE_IDS.map((id) => `<a class="h-cover" href="/guide/${id}" data-link aria-label="${esc(modeTitle(id))}">${cover(id, { size: 'mini' })}<small>${esc(modeTitle(id).replace(/^Dead Set: /, ''))}</small></a>`).join('')}</div></div>
      </section>
    </div>
  </main>`;
}

// ── E · The Invitation (link or QR, no seat yet) ───────────────────────────
async function loadPeek() {
  try { S.peek = await api(`/api/rooms/${S.code}/peek`); if (!S.peek.exists) S.conn = 'gone'; } catch { S.peek = { exists: true, phase: 'LOBBY' }; }
  render();
}
function joinScreen() {
  const d = S.drafts;
  const pk = S.peek;
  const hostName = pk?.host ?? t('Someone');
  if (!S.ui.invite) {
    return `<main class="invite2" data-key="inv-sealed">
      <div class="h-top">${wordmark()}${langChip()}</div>
      <span class="kicker inv-kicker">${t('A letter for you')}</span>
      <div class="envelope"><div class="flap"></div>
        <button class="wax-btn ${S.ui.holding === 'seal' ? 'holding' : ''}" data-hold="openSeal" data-key="hold-seal" aria-label="${esc(t('Press and hold to break the seal'))}">
          <svg class="wax-ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="wr-track" cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="46" pathLength="100"/></svg><span class="wax"><span>D</span></span>
        </button>
        <div class="addr"><span class="kicker">${t('For whoever holds this link')}</span><b class="inv-code">${esc(S.code ?? '')}</b>${pk?.seated != null ? `<small>${t('{n} seated', { n: pk.seated })}</small>` : ''}</div></div>
      <div class="inv-hint"><p>${t('Press and hold the seal')}</p><span class="small muted">${th('{a} has saved you a seat.', { a: hostName })}</span></div>
      <button class="inv-recover" data-act="recoverInvite">${t('Already seated? Recover your seat')}</button>
    </main>`;
  }
  const started = pk && pk.phase !== 'LOBBY';
  const meta = pk ? `<div class="meta"><span>${esc(presetF(pk.preset, 'name'))}</span><span>${t('{n} of {max} seated', { n: pk.seated, max: pk.max })}</span><span>${t(pk.rules === 1 ? '{n} rule card' : '{n} rule cards', { n: pk.rules })}</span></div>` : '';
  let body;
  if (S.ui.recover) {
    body = `<span class="k">${th('Table {code} · recover your seat', { code: S.code })}</span><h2>${t('Back to <i>your chair.</i>')}</h2>
      <p>${t('Ask the host for a one-time recovery code. Your old device will be signed out.')}</p>
      <label class="sign"><input data-draft="recCode" ${ferr('recCode')} maxlength="8" autocomplete="off" placeholder="${esc(t('Recovery code'))}" value="${esc(d.recCode ?? '')}"><small>${t('Code')}</small>${ferrMsg('recCode')}</label>
      <button class="btn btn-blood btn-wide" data-act="recover">${t('Recover my seat')}</button>
      <button class="letter-link" data-act="toggleRecover">${t('Join as a new player instead')}</button>`;
  } else if (started) {
    body = `<span class="k">${th('Table {code}', { code: S.code })}</span><h2>${t('The table has <i>already begun.</i>')}</h2>
      <p>${t('New seats can\'t be added mid-game. If this is your seat, recover it with a code from the host.')}</p>${meta}
      <button class="btn btn-blood btn-wide" data-act="toggleRecover">${t('Recover my seat')}</button>`;
  } else {
    body = `<span class="k">${th('Table {code} · an invitation', { code: S.code })}</span>
      <h2>${th('<i>{a}</i> has saved you a seat.', { a: hostName })}</h2>
      <p>${t('You are invited to a table of strangers, with Death roaming amongst them in secret.')}</p>${meta}
      <label class="sign"><input data-draft="joinName" ${ferr('joinName')} maxlength="20" autocomplete="nickname" placeholder="${esc(t('Your name'))}" value="${esc(d.joinName ?? '')}"><small>${t('Sign your name')}</small>${ferrMsg('joinName')}</label>
 <button class="letter-portrait" data-act="avatarSheet">${avatarSvg(myAvatar(), 'lp-av')}<span>${t('Your portrait')}</span></button>
      <label class="letter-check"><input type="checkbox" data-act="tutorialToggle" ${tipsOn() ? 'checked' : ''}><span>${t('First game? Show me tips as we play')}</span></label>
      <button class="btn btn-blood btn-wide" data-act="join" ${S.pending ? 'disabled' : ''}>${t('Take my seat')}</button>
      <button class="letter-link" data-act="toggleRecover">${t('Already seated? Recover your seat')}</button>`;
  }
  return `<main class="invite2" data-key="inv-open">
    <div class="h-top">${wordmark()}${langChip()}</div>
    <div class="seal-shards" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="letter">${body}</div>
  </main>`;
}
/** The astrolabe table, the game's icon, as a still picture: ticked rim, gilt ring, ray disc, whatever sits at its centre. */
const astrolabe = (size, inner = '', cls = '') => `<div class="tseal astro ${cls}" style="--s:${size}px" aria-hidden="true"><div class="c">${inner}</div></div>`;
const loadingScreen = () => `<main class="main narrow" data-key="load">${wordmark()}<div class="loading astro-loading">${astrolabe(132, '', 'turning')}<span>${t('Finding your seat…')}</span></div></main>`;
// Z7, Z9: what happened, what happens next, one way forward. The code is shown in the TV's own tiles.
const goneScreen = () => `<main class="main narrow edge" data-key="gone">${wordmark()}${astrolabe(132, '', 'empty')}<header class="edge-head"><h1>${t('No such <i>table.</i>')}</h1>
    <p class="code-tiles">${codeTiles(S.code ?? '')}</p>
    <p class="muted">${t('No table has this code. Check the letters on the TV; if the table has closed, its candles are out.')}</p></header>
    <div class="stack"><button class="btn btn-solid" data-act="edgeHome" data-id="join">${t('Enter another code')}</button><button class="btn btn-ghost" data-act="edgeHome" data-id="host">${t('Start a new table')}</button></div></main>`;
const kickedScreen = () => `<main class="main narrow edge" data-key="kicked">${wordmark()}${astrolabe(132, '', 'empty')}<header class="edge-head"><h1>${t('You left the <i>table.</i>')}</h1>
    <p class="muted">${t('The host removed you from this table.')}</p></header><a class="btn" href="/" data-link>${t('Back to start')}</a></main>`;
/** A mode's "How it works" steps (the lobby's step 2), reused at the head of its guide chapter. */
const HOW = { carnival: how_carnival, coffins: how_coffins, midnight: how_midnight, seance: how_seance, graverobbers: how_graverobbers, mimic: how_mimic, omen: how_omen, mirror: how_mirror, sketches: how_sketches, curse: how_curse, fragments: () => how_curse('fragments'), treasure: how_treasure, ritual: how_ritual, exorcism: how_exorcism };
/** The guide's cast for the games whose cast is the whole deck: every Carnival mask, every Midnight card. */
const allOf = (powers) => ({ setup: { publicDeck: { exact: Object.fromEntries(Object.keys(powers).map((id) => [id, 1])) } } });
const guideCast = (id) => (id === 'carnival' ? masksSheet(allOf(K_POWER)) : id === 'midnight' ? cardsSheet(allOf(NPOWER)) : '');
const guideHow = (id, v = null) => (id === 'classic' || id === 'missions' ? howItWorks(v ?? { mode: id }) : HOW[id]?.(v) ?? '');
// E3: the guide closes with the room menu's own control (an icon button), not a diamond button.
const guideScreen = () => `<main class="main guide-main" data-key="guide"><div class="row between">${wordmark()}<div class="row">${langChip()}<button class="btn btn-ghost icon-btn" data-act="back" aria-label="${esc(t('Back'))}">${glyph('close')}</button></div></div>${renderGuide(S.content, { ...H, FAMILIES, MODES, howFor: guideHow, castFor: guideCast, chapter: S.route?.chapter ?? 'basics', cover })}</main>`;

/** Language picker chip (opens the language sheet). */
function langChip() {
  return `<button class="chip lang-chip" data-act="langSheet" aria-label="${esc(t('Language'))}">${glyph('whispers')}<span>${esc(getLang().toUpperCase())}</span></button>`;
}

// ── The table ring ─────────────────────────────────────────────────────────
/**
 * Seats drawn around a table in seating order. When `pick` is set, the
 * selectable seats become buttons: tapping a seat is how you target anyone.
 */
/**
 * Y1: the table seal. The same ornate table, small (104 px; 78 beside a large object), as an indicator only: whose
 * turn it is (the bright bead), who has sealed (gilt), the dead (dashed), you (bone with a gilt ring), crews (blue,
 * gold), the Séance Ghost (red). The centre shows `center` (the round, "4/7"), or, for 2.4 s after the turn passes,
 * the new player's letter and name (Y1b). One tap opens the full table, read-only. It never selects a player.
 */
function seal(v, { turn = null, sealed = [], center = '', marks = {}, size = 104, key = 'seal' } = {}) {
  const ps = v.players ?? [];
  const n = Math.max(ps.length, 1);
  const done = new Set(sealed);
  if (turn && S.sealTurn?.id !== turn) S.sealTurn = { id: turn, at: Date.now() };
  const flip = turn && S.sealTurn?.id === turn && Date.now() - S.sealTurn.at < 2400;
  if (flip && !S.sealTimer) S.sealTimer = setTimeout(() => { S.sealTimer = null; render(); }, 2450 - (Date.now() - S.sealTurn.at));
  const mine = v.me?.id;
  const dots = ps.map((p, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const cls = [p.id === turn ? 'n' : '', done.has(p.id) ? 'd' : '', p.alive === false ? 'x' : '', p.id === mine ? 'y' : '', marks[p.id] ?? ''].filter(Boolean).join(' ');
    return `<i class="${cls}" style="left:${50 + 50 * Math.cos(a)}%;top:${50 + 50 * Math.sin(a)}%" data-key="sd-${p.id}"></i>`;
  }).join('');
  const who = flip ? ps.find((p) => p.id === turn) : null;
  const mid = who
    ? `<span class="c who" data-key="sc-who-${who.id}">${esc([...(who.name ?? '?')][0] ?? '?')}</span><span class="nm">${esc(turn === mine ? t('You') : who.name)}</span>`
    : `<span class="c" data-key="sc-mid">${center}</span>`;
  return `<button type="button" class="tseal ${n >= 13 ? 'many' : ''} ${turn && turn === mine ? 'mine' : ''}" style="--s:${size}px" data-act="sheet" data-id="table" data-form="seal" data-key="${key}" aria-label="${esc(t('The table'))}">${mid}${dots}</button>`;
}

function ring(v, { pick = null, center = '', slots = 0, reveal = false, marks = {}, lobby = false, crack = false, extra = '', orb = '', crews = null, turn = undefined, acted = undefined } = {}) {
  const players = [...v.players].sort((a, b) => a.seat - b.seat);
  // TV-G4: on the TV, a gilt tick on every seat that has acted in this step, a dashed ring on the rest.
  const actedMarks = acted ?? (onBoard() && !lobby ? seatMarks(v) : {});
  const n = Math.max(players.length, slots);
  const { pos, tok, dense, step } = seatLayout(n);
  const crowded = step === 'crowded';
  const me = v.me;
  const d = v.day;
  const nomIdx = (id) => (d?.nominees ?? []).indexOf(id);
  const sel = new Set(pick?.selected?.filter(Boolean) ?? []);
  const can = new Set(pick?.ids ?? []);
  const seats = [];
  for (let i = 0; i < n; i++) {
    const x = pos[i].x.toFixed(2);
    const y = pos[i].y.toFixed(2);
    const p = players[i];
    if (!p) { seats.push(`<div class="tok empty" data-key="slot-${i}" style="left:${x}%;top:${y}%"><span class="tok-disc"></span><span class="tok-name">${t('empty')}</span></div>`); continue; }
    const selectable = can.has(p.id);
    const isSel = sel.has(p.id);
    const ni = nomIdx(p.id);
    const cls = ['tok',
      p.alive ? '' : `dead ${strikeCls(p)}`, p.id === me?.id ? 'me' : '', p.connected ? '' : 'away',
      isSel ? 'sel' : '', selectable ? 'can' : pick && !pick.keep && !(isSel && !pick.act) ? 'mute' : '', isSel && pick && !pick.act ? 'team' : '', pick?.tone === 'kill' ? 'kill' : '',
      ni >= 0 ? 'accused' : '', d?.speaking === p.id ? 'speaking' : '', p.immune ? 'immune' : '',
      lobby ? (p.ready ? 'ready' : 'unready') : '', reveal && p.alignment === 'DEATH' ? 'death' : '',
      me?.teammates?.some((t) => t.id === p.id) ? 'mate' : '', pos[i].inner ? 'inner' : dense && pos[i].y < 50 ? 'up' : '',
      // What this phone privately knows (Missions): Death seen by the Medium or by Candlelight, the Believer's candles.
      me?.seesDeath?.some((x) => x.id === p.id) || me?.candleSeen?.some((x) => x.id === p.id && x.death) ? 'known-death' : '',
      me?.candleSeen?.some((x) => x.id === p.id && !x.death) || me?.twin?.id === p.id ? 'known-living' : '',
      me?.candles?.some((x) => x.id === p.id) ? 'known-candle' : '',
      crews?.[p.id] ? `crew c-${crews[p.id]}` : '',
      !onBoard() && !lobby && myNotes(v)[p.id]?.mark ? `mk-${myNotes(v)[p.id].mark}` : '',
    ].filter(Boolean).join(' ');
    const badges = [];
    if (ni >= 0) badges.push(`<b class="bdg b-nom" data-key="nom">${roman(ni + 1)}</b>`);
    if (p.immune) badges.push(`<b class="bdg b-imm" data-key="imm">${glyph('diplomat')}</b>`);
    if (p.revived) badges.push(`<b class="bdg b-rev" data-key="rev">${glyph('necro')}</b>`);
    if (p.id === v.hostId && v.phase === 'LOBBY') badges.push('<b class="bdg b-host" data-key="host"></b>');
    if (lobby && p.ready) badges.push(`<b class="bdg b-ok" data-key="ok">${glyph('check')}</b>`);
    if (crews?.[p.id]) badges.push(`<b class="bdg b-crew" data-key="crew-${crews[p.id]}">${glyph(crews[p.id] === 'B' ? 'moon' : 'sun')}</b>`);
    if (marks[p.id]) badges.push(`<b class="bdg b-mark" data-key="mark">${marks[p.id]}</b>`);
    if (pick?.stamp === p.id) badges.push(`<b class="bdg b-stamp" data-key="stamp-${p.id}">${glyph('check')}</b>`);
    // TV-N1 beat 3: at a role reveal each seat holds a card face down at its medallion's edge; it tips away once looked at.
    if (onBoard() && /REVEAL$/.test(v.phase) && actedMarks[p.id]) badges.push(`<i class="tv-rc ${actedMarks[p.id] === 'tv-ok' ? 'seen' : ''}" data-key="tvrc" aria-hidden="true"><span class="sig">DS</span></i>`);
    // TV-Z2: a player reconnecting: the seat dashed, with a slow bead circling it (never red).
    if (onBoard() && !lobby && p.connected === false && !p.bot) badges.push('<i class="tv-away" aria-hidden="true"></i>');
    if (actedMarks[p.id]) badges.push(`<i class="tv-mk ${actedMarks[p.id]}" data-key="tvmk">${actedMarks[p.id] === 'tv-ok' ? glyph('check') : ''}</i>`);
    // Y-scale: from 19 seats the medallions carry letters; the lens shows the portrait and name.
    const inner = reveal && p.role ? glyph(p.role.glyph) : p.avatar && !(crowded && !onBoard()) ? avatarSvg(p.avatar, 'tok-av') : `<span class="tok-ini">${initials(p.name)}</span>`;
    if (p.bot && (lobby || v.phase === 'LOBBY')) badges.push(`<b class="bdg b-bot" data-key="bot">${glyph('bot')}</b>`);
    const label = `${esc(p.name)}${p.alive ? '' : `, ${t('dead')}`}${isSel ? `, ${t('selected')}` : ''}`;
    // TV-P: the TV has no buttons; a seat there is a figure, not a control.
    const stag = onBoard() && !selectable ? 'div' : 'button';
    seats.push(`<${stag} ${stag === 'button' ? 'type="button"' : 'role="img"'} class="${cls}" data-key="tok-${p.id}" style="left:${x}%;top:${y}%" ${selectable ? `data-act="${pick.act}" data-id="${p.id}"` : stag === 'button' ? 'tabindex="-1"' : ''} ${stag === 'button' ? `aria-pressed="${isSel}"` : ''} aria-label="${label}">
      <span class="tok-disc">${sigil(p.id)}${crack && !p.alive ? CRACK : ''}${inner}${badges.join('')}</span><span class="tok-name">${esc(p.name)}</span></${stag}>`);
  }
  // Crews around the table (Graverobbers lobby): the starburst takes each seat's crew colour in its sector.
  const crewRays = crews ? crewSectors(pos, n, players, crews) : '';
  // the orbit line runs through the seat centres; small seats drop their bead ring
  const orbitInset = dense ? 0 : (50 - Math.hypot(pos[0].x - 50, pos[0].y - 50)).toFixed(2);
  // M2: the turn bead (Classic: the accused who is speaking; other modes pass `turn`).
  const turnId = turn !== undefined ? turn : v.phase === 'DAY_DEFENSE' ? d?.speaking : null;
  const beadFor = turnId ? turnBead(pos[players.findIndex((p) => p.id === turnId)]) : '';
  // Y7: the lens — press and slide over a crowded table; the seat under the finger rises with its name.
  const lensP = crowded && S.ui.lens ? players.find((p) => p.id === S.ui.lens) : null;
  const lensI = lensP ? players.indexOf(lensP) : -1;
  const lens = lensP ? `<div class="lens" data-key="lens" style="left:clamp(46px, ${pos[lensI].x.toFixed(2)}%, calc(100% - 46px));top:${pos[lensI].y.toFixed(2)}%" aria-hidden="true"><span class="lens-disc">${lensP.avatar ? avatarSvg(lensP.avatar, 'tok-av') : `<span class="tok-ini">${initials(lensP.name)}</span>`}</span><b>${esc(lensP.name)}</b></div>` : '';
  return `<div class="ring-wrap" data-key="ring-wrap" data-form="${lobby ? 'seat' : 'play'}"><div class="ring step-${step} ${dense ? 'dense' : ''} ${tok < 44 ? 'small-tok' : ''} ${pick ? 'picking' : ''} ${pick?.tone === 'kill' ? 'kill' : ''} ${orb ? 'orb' : ''} ${crewRays ? 'crewed' : ''}" style="--tok:${tok}px;--orbit:${orbitInset}%${crewRays ? `;--crewrays:${crewRays}` : ''}" data-key="ring">
    <svg class="ring-fuse off" viewBox="0 0 100 100" data-ringfuse aria-hidden="true"><circle class="track" cx="50" cy="50" r="49"/><circle class="burn" cx="50" cy="50" r="49" pathLength="100"/></svg>
    <div class="ring-table" aria-hidden="true"></div>
    ${orb ? `<div class="ring-orb" data-key="ring-orb">${orb}</div>` : ''}
    ${lobby ? '' : threadsSvg(v, players, pos)}${extra}
    ${seats.join('')}
    ${beadFor}
    <div class="ring-center" data-key="center">${center}</div>
    ${lens}
  </div></div>`;
}

/**
 * Threads of suspicion: who accused whom, drawn on every table (TV and phones) when the setting is on. Each thread
 * curves from the accuser to the accused through the middle of the table, over the table's disc but under the
 * disc's count and symbols; today's threads are bold, older ones fade, and a pair accused more often draws thicker.
 */
function threadsSvg(v, players, pos) {
  if (!v.table?.threads || v.phase === 'LOBBY') return '';
  const pairs = new Map();
  for (const l of v.log ?? []) {
    if (l.ev !== 'nominate' || l.by === l.target) continue;
    const k = `${l.by}>${l.target}`;
    const day = Number(String(l.at).split(' ')[1]) || 0;
    const e = pairs.get(k) ?? { by: l.by, target: l.target, n: 0, day: 0 };
    e.n++; e.day = Math.max(e.day, day);
    pairs.set(k, e);
  }
  if (!pairs.size) return '';
  const at = (id) => pos[players.findIndex((p) => p.id === id)];
  const today = v.dayNumber;
  const paths = [...pairs.values()].map((e) => {
    const a = at(e.by); const b = at(e.target);
    if (!a || !b) return '';
    const mx = ((a.x + b.x) / 2) * 0.62 + 50 * 0.38; const my = ((a.y + b.y) / 2) * 0.62 + 50 * 0.38;
    const age = today - e.day;
    const op = age <= 0 ? 0.85 : age === 1 ? 0.5 : 0.25;
    const w = 1.2 + Math.min(4, e.n) * 1.1;
    return `<path d="M${a.x.toFixed(2)} ${a.y.toFixed(2)} Q${mx.toFixed(2)} ${my.toFixed(2)} ${b.x.toFixed(2)} ${b.y.toFixed(2)}" stroke-width="${w.toFixed(1)}" opacity="${op}"/>`;
  }).join('');
  return `<svg class="b-threads" viewBox="0 0 100 100" data-key="threads" aria-hidden="true">${paths}</svg>`;
}

const CREW_RAY = { B: 'var(--lapis)', G: 'var(--gilt-hi)', V: 'var(--amethyst)' };
/**
 * A conic gradient that gives every seat's sector of the table its crew's colour: each sector runs
 * halfway to the neighbouring seats on either side. Empty seats keep the plain gilt.
 */
function crewSectors(pos, n, players, crews) {
  if (n < 2) return '';
  const seats = Array.from({ length: n }, (_, i) => ({ a: (Math.atan2(pos[i].x - 50, 50 - pos[i].y) * 180 / Math.PI + 360) % 360, c: CREW_RAY[crews[players[i]?.id]] ?? 'var(--gilt)' }))
    .sort((x, y) => x.a - y.a);
  const mid = (k) => (k < n - 1 ? (seats[k].a + seats[k + 1].a) / 2 : (seats[n - 1].a + seats[0].a + 360) / 2);
  const from = mid(n - 1) - 360;
  const stops = seats.map((x, k) => `${x.c} ${(k ? mid(k - 1) - from : 0).toFixed(1)}deg ${(mid(k) - from).toFixed(1)}deg`);
  return `conic-gradient(from ${from.toFixed(1)}deg, ${stops.join(', ')})`;
}

function centerFor(v, pick) {
  const hint = pick?.hint ? `<span class="c-hint">${esc(pick.hint)}</span>` : '';
  const clock = '<span class="c-clock clock" data-clock></span>';
  const prog = v.progress;
  if (isMissionPhase(v.phase)) return missionCenter(v, pick);
  switch (v.phase) {
    case 'LOBBY': {
      const need = Math.max(0, 5 - v.players.length);
      return `<span class="c-big">${v.players.length}</span><span class="c-sub">${need ? t('{n} more needed', { n: need }) : t('{n}/{total} ready', { n: prog.done, total: prog.total })}</span>`;
    }
    // TV-N1 beat 3: on the TV the moon waxes as phones look; the count is the band's beads, not words in the disc.
    case 'NIGHT_0_REVEAL': if (onBoard()) return moon(prog.done / Math.max(1, prog.total), 'c-moon');
      return `${moon(prog.done / Math.max(1, prog.total), 'c-moon')}<span class="c-sub">${t('{n}/{total} have seen their role', { n: prog.done, total: prog.total })}</span>`;
    case 'DAY_PREP': return `<span class="c-emblem sun">${glyph('sun')}</span>${onBoard() ? `<span class="c-sub">${t('Morning')}</span>` : ''}${hint}${clock}`;
    case 'DAY_DISCUSSION': return `<span class="c-big">${v.day.nominees.length}</span><span class="c-sub">${t('accused')}</span>${hint}${clock}`;
    case 'DAY_DEFENSE': return `<span class="c-sub">${t('Speaking')}</span><span class="c-name">${v.day.speaking ? pname(v.day.speaking) : '—'}</span>${clock}`;
    case 'DAY_VOTING': return `${tally(prog.done, prog.total)}<span class="c-sub">${t('{n}/{total} voted', { n: prog.done, total: prog.total })}</span>${hint}${clock}`;
    case 'DAY_RESOLVING': return `<span class="c-emblem">${glyph('dagger')}</span><span class="c-sub">${t('A final act')}</span>${hint}${clock}`;
    case 'NIGHT_DREAM_SWAP': return `${moon(0.08, 'c-moon')}<span class="c-sub">${t('Nightfall')}</span>${hint}${clock}`;
    case 'NIGHT_ACTIONS': if (pick?.key === 'role' && V()?.me?.role?.glyph) return `<span class="c-emblem">${glyph(V().me.role.glyph)}</span>${hint}${clock}`;
      // TV-R10: the TV never counts who is asleep (it hints at how many are acting): the moon alone, and the night's steps in the ledger.
      if (onBoard()) return moon(0.5, 'c-moon'); // the Now card says it, the header keeps the time
      return `${moon(prog ? prog.done / Math.max(1, prog.total) : 0, 'c-moon')}<span class="c-sub">${prog ? t('{n}/{total} asleep', { n: prog.done, total: prog.total }) : ''}</span>${hint}${clock}`;
    case 'ENDED': return `<span class="c-emblem">${glyph(WIN_GLYPH[v.winner] ?? 'scroll')}</span><span class="c-sub">${t({ DEATH: 'Death wins', NON_DEATH: 'The living win', JESTER: 'Jester wins', DRAW: 'Draw', ABORTED: 'Abandoned', LOVERS: 'The Lovers win', CULT: 'The Cult wins', RIPPER: 'The Ripper wins' }[v.winner] ?? '')}</span>`;
    default: return '';
  }
}

const CRACK = '<svg class="crack" viewBox="0 0 100 100" aria-hidden="true"><path d="M52 6 L46 30 L58 42 L44 60 L54 76 L48 96"/><path d="M58 42 L76 47"/><path d="M44 60 L26 57"/></svg>';

/** What, if anything, tapping a seat does right now. */
function pickContexts(v) {
  const a = v.action;
  const me = v.me;
  if (!a || !me || me.moderator) return [];
  const mode = modeOfPhase(v.phase);
  if (mode) return CLIENT[mode]?.picks ? CLIENT[mode].picks(v, S) : [];
  const out = [];
  switch (v.phase) {
    case 'DAY_PREP':
      for (const ab of a.abilities || []) {
        if (ab.kind === 'shoot') out.push({ key: 'shoot', label: roleF('VIGILANTE', 'name'), act: 'shoot', ids: ab.targets, selected: [ab.choice], tone: 'kill', hint: t(ab.choice ? 'Aimed · tap to holster' : 'Tap to aim') });
      }
      break;
    case 'DAY_DISCUSSION':
      if (a.type === 'nominate' && !a.mine) out.push({ key: 'nom', label: t('Nominate'), act: 'pickNominate', ids: a.targets, selected: [S.sel.nominate], hint: t('Tap to accuse') });
      break;
    case 'DAY_VOTING':
      if (a.type === 'ballot') {
        const cands = a.candidates.filter((id) => a.selfVote || id !== me.id || a.ghost);
        const sel = S.sel.vote ?? a.choice;
        out.push({ key: 'vote', label: t('Vote'), act: 'pickVote', ids: cands, selected: [sel], tone: 'kill', stamp: a.choice !== 'ABSTAIN' ? a.choice : null, hint: t(a.choice ? 'Recorded · tap to change' : 'Tap to vote') });
      }
      break;
    case 'DAY_RESOLVING':
      if (a.type === 'retaliate') out.push({ key: 'ret', label: t('Final act'), act: 'pickRetaliate', ids: a.targets, selected: [S.sel.retaliate], tone: 'kill', hint: t('Take one with you') });
      break;
    case 'NIGHT_DREAM_SWAP':
      if (a.type === 'swap' && a.snatcher) out.push({ key: 'swap', label: t('Swap'), act: 'pickSwap', ids: a.targets, selected: [S.sel.swap !== undefined ? S.sel.swap : a.choice], hint: t('Steal a dream') });
      break;
    case 'NIGHT_ACTIONS': {
      if (a.type !== 'night' || a.done) break;
      if (a.death) {
        const mine = S.sel.death ?? a.death.proposals[me.id] ?? [];
        out.push({ key: 'death', label: t('The kill'), act: 'pickDeath', ids: a.death.targets, selected: mine, tone: 'kill', hint: t('Choose up to {n}', { n: a.death.capacity }) });
      }
      const s = a.schema;
      if (s && !s.blocked) {
        if (s.kind === 'target' || s.kind === 'dead') {
          out.push({ key: 'role', label: roleF(s.role.id, 'name'), act: 'pickTarget', ids: s.targets, selected: (S.sel.uses ?? []).map((u) => u.target), tone: ['TERRORIST', 'PSYCHO'].includes(s.role.id) ? 'kill' : null, hint: s.kind === 'dead' ? t('Tap the dead') : s.uses > 1 ? t('Pick two seats') : `${t(s.verb ?? 'Choose')}…` });
        }
        if (s.kind === 'chat' && !a.conspire && !v.chats?.some((c) => c.id.startsWith(`consp:${v.nightNumber}:${me.id}`))) {
          out.push({ key: 'role', label: t('Whisper'), act: 'pickConspire', ids: s.targets, selected: [S.sel.conspire], hint: t('Whisper to…') });
        }
      }
      if (a.nightmare) out.push({ key: 'dream', label: t('Dream partner'), act: 'pickNightmare', ids: a.nightmare.targets, selected: [S.sel.nightmare ?? a.nightmare.choice], hint: t('Bind your dream') });
      break;
    }
    default: break;
  }
  return out;
}

function activePick(v) {
  const ctx = pickContexts(v);
  if (!ctx.length) return { ctx, pick: null };
  const pick = ctx.find((c) => c.key === S.ui.tab) ?? ctx[0];
  return { ctx, pick };
}

function pickTabs(ctx, pick) {
  if (ctx.length < 2) return '';
  return `<div class="seg tabs" role="tablist" data-key="tabs">${ctx.map((c) => `<button role="tab" data-act="tab" data-id="${c.key}" aria-pressed="${c.key === pick.key}">${esc(c.label)}</button>`).join('')}</div>`;
}

// ── Room shell ─────────────────────────────────────────────────────────────
function roomScreen() {
  const v = V();
  const pw = phaseWord(v);
  const aliveCount = v.players.filter((p) => p.alive).length;
  const side = `<aside class="side" aria-label="${esc(t('Match'))}" data-key="side">
      ${wordmark()}
      <div class="count">
        <div><b>${esc(pw.word)} ${esc(pw.num)}</b><span>${esc(stepOf(v))}</span></div>
        <div>${v.phase === 'LOBBY' || !modeInfo(v.mode).aliveCount ? `<b>${v.players.length}</b><span>${v.phase === 'LOBBY' ? t('Seated') : t('Players')}</span>` : `<b>${aliveCount}<span class="muted">/${v.players.length}</span></b><span>${t('Alive')}</span>`}</div>
      </div>
      <div class="row between"><span class="kicker">${t('Room')} <span class="mono">${esc(v.code)}</span></span><span class="clock" data-clock></span></div>
      ${fuse()}
      ${hostBox()}
      <div class="timeline" data-scroll="side-tl"><div class="rule">${t('Public record')}</div>${timelineHtml(v)}</div>
      <div class="row side-foot">${langChip()}<button class="btn btn-ghost btn-sm" data-act="sound">${glyph(sound.on ? 'bell' : 'bellOff')} ${t(sound.on ? 'Sound on' : 'Sound off')}</button>
        <button class="btn btn-sm side-menu" data-act="sheet" data-id="record" data-key="side-menu" aria-label="${esc(t('Open match record'))}">${glyph('menu')} ${t('Menu')}</button></div>
    </aside>`;
  const move = moveBand(v, mainFor(v, v.me));
  const top = `<header class="topbar" data-key="top">
      <span class="tb-emblem">${isNight(v.phase) ? glyph('moon') : glyph('sun')}</span>
      ${move.line ? `<div class="phase-mini with-move ${move.line.act ? 'act' : 'wait'}" role="status" aria-live="polite">
        <span class="pm-kick">${v.paused ? `<span class="pm-paused">${esc(th('Paused by {a}', { a: v.paused.by }))}</span> · ` : ''}<b>${esc(pw.word)}${pw.num ? ` ${esc(pw.num)}` : ''}</b>${kickExtra(v, pw)}</span>
        <span class="pm-move ${plainLen(move.line.main) > 30 ? 'long' : ''}"><i class="move-dot" aria-hidden="true"></i><span title="${esc(plainText(move.line.main))}">${move.line.main}</span></span></div>
      <span class="clock tb-clock" data-clock></span>` : `<div class="phase-mini"><strong class="${pw.night ? 'night' : ''}">${esc(pw.word)}${pw.num ? `<span class="num">${esc(pw.num)}</span>` : ''}</strong>${S.heraldLast && !herald.cur && Date.now() < S.heraldLast.until ? `<span class="herald-echo">${esc(S.heraldLast.text)}</span>` : `<span>${esc(stepOf(v))}${v.phase === 'LOBBY' ? ` · ${t('{n} seated', { n: v.players.length })}` : !modeInfo(v.mode).aliveCount ? '' : ` · ${t('{n}/{total} alive', { n: aliveCount, total: v.players.length })}`}</span>`}</div>`}
      <button class="btn btn-ghost icon-btn tb-menu ${v.host ? 'is-host' : ''}" data-act="sheet" data-id="record" aria-label="${esc(v.host ? t('Room menu (you are the host)') : t('Open match record'))}">${glyph('menu')}</button>
      ${fuse()}
    </header>`;
  // TV-L9: while the TV counts down, every phone looks up.
  const countdown = v.phase === 'LOBBY' && v.countdown ? `<div class="countdown-veil" data-key="cdveil" role="status"><span class="kicker">${t('The game begins')}</span><b data-countdown="${v.countdown.at}">3</b><p>${t('Look at the TV')}</p></div>` : '';
  return `<div class="shell" data-key="shell">${side}<div class="col">${top}${move.strip}${toastsHtml('notes-slot')}<main class="main ${move.strip ? 'has-move' : ''}" id="main" data-key="main-${v.phase === 'LOBBY' ? 'lobby' : 'game'}">${coachCard(v)}${move.html}</main></div></div>${countdown}${dock(v)}${sheet(v)}`;
}

/** TB1: what follows the phase in the kicker, said once: a recent notice's echo or the step, minus any repeat of the phase. */
function kickExtra(v, pw) {
  const echo = S.heraldLast && !herald.cur && Date.now() < S.heraldLast.until ? S.heraldLast.text : null;
  let x = echo ?? stepOf(v);
  if (!x || x === S.moveNow?.main) return '';
  const head = [pw.word, pw.num].filter(Boolean).join(' ');
  if (head && x.toLowerCase().startsWith(head.toLowerCase())) x = x.slice(head.length).replace(/^\s*[·:,-]\s*/, '');
  if (!x) return '';
  return ` · ${echo ? `<span class="herald-echo">${esc(x)}</span>` : esc(x)}`;
}
const plainText = (html) => String(html ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const plainLen = (html) => plainText(html).length;

function hostBox() {
  const v = V();
  if (!v.host) {
    if (v.hostAway) {
      return `<div class="host-box" data-key="hostbox"><div class="rule">${t('Host away')}</div><p class="small muted">${t('The host has been gone for over a minute. A majority of connected players can hand the public controls to someone else.')}</p>
        <button class="btn btn-sm" data-act="claim" ${v.claimVoted ? 'disabled' : ''}>${t(v.claimVoted ? 'Vote cast' : 'Vote to take over')}</button></div>`;
    }
    return '';
  }
  const h = v.host;
  const rec = `<details class="more" data-key="recover"><summary>${t('Recover a player\'s seat')}</summary><div>
      <p class="small muted">${t('If someone\'s phone dies, issue a one-time code. They open the room link, choose "Already seated?" and enter it.')}</p>
      <select class="input" data-draft="recPick">${v.players.filter((p) => p.id !== v.me?.id).map((p) => `<option value="${p.id}" ${S.drafts.recPick === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
      <button class="btn btn-sm" data-act="issueRecovery">${t('Issue code')}</button>
      ${h.recovery ? `<p>${th('Code for <b>{a}</b>:', { a: rawName(h.recovery.playerId) })} <span class="mono code-sm">${esc(h.recovery.code)}</span><br><span class="small muted">${t('Valid 15 minutes, once.')}</span></p>` : ''}
    </div></details>`;
  if (v.phase === 'LOBBY') return `<div class="host-box" data-key="hostbox"><div class="rule">${t('Host')}</div><p class="small muted">${t('You see only what everyone sees.')}</p>${rec}</div>`;
  return `<div class="host-box" data-key="hostbox"><div class="rule">${t('Host controls')}</div>
    ${/* DS-021: the host's override is a quieter, labelled control; the player's own move stays the main button. */ ''}${h.advance ? holdBtn('advance', `${t('Host')} · ${t(h.advance)}`, 'btn-sm btn-wide host-adv', { key: 'side-adv' }) : ''}
    ${h.advance && v.progress?.total ? `<p class="small muted">${esc(th('{done} of {total} in so far.', v.progress))}</p>` : ''}
    ${h.skipAll ? `<button class="btn btn-sm" data-act="advance" data-skip="1">${esc(t(h.skipAll))}</button>` : ''}
    <div class="row">${h.extend ? `<button class="btn btn-sm" data-act="extend">${t('+30 s')}</button>` : ''}
    ${h.end ? `<button class="btn btn-sm btn-ghost" data-act="end">${t('End match')}</button>` : ''}
    ${h.rematch ? `<button class="btn btn-sm btn-solid" data-act="rematch">${t('New match, same table')}</button>` : ''}</div>
    ${h.advance ? `<p class="small muted">${t('Hold to move on now. It does what running out of time would do.')} ${h.note ? t(h.note) : ''}</p>` : ''}
    ${h.redraw ? `<div class="x-redraw" data-key="xredraw">${holdBtn('xRedraw', t('Hold to draw another word'), 'btn-sm', { key: 'xredraw' })}<p class="small muted">${t('Too many people do not know this word? The round is dealt again with a new word and new roles. Nothing is scored.')}</p></div>` : ''}
    ${rec}
  </div>`;
}

/**
 * C1: the one way to commit a choice. 'public' is a hold on the wax button, for acts that are public and
 * irreversible (accusing, naming, unmasking, a raise others must answer). 'secret' is a tap, for a secret choice
 * that stays private (votes, ballots, night actions, predictions, plays); the dock then shows a stamped note.
 */
function commitBtn(kind, act, label, { cls = '', dis = false, key = act, extra = '' } = {}) {
  if (kind === 'public') return holdBtn(act, label, `btn-blood ${cls}`, { dis, key });
  return `<button class="btn btn-solid ${cls}" data-act="${act}" data-key="d-${key}" ${extra} ${dis ? 'disabled' : ''} ${S.pending ? 'data-pending' : ''}>${esc(label)}</button>`;
}
/** The stamped note after a secret choice is in. */
const sealedNote = (text, key = 'sealed') => `<span class="dock-note stamped" data-key="${key}">${waxSeal()} ${esc(text)}</span>`;

function holdBtn(act, label, cls = '', { dis = false, key = act } = {}) {
  return `<button class="btn hold ${cls} ${S.ui.holding === key ? 'holding' : ''}" data-hold="${act}" data-key="hold-${key}" ${dis ? 'disabled' : ''} ${S.pending ? 'data-pending' : ''}><span class="hold-fill"></span><span class="hold-label">${esc(label)}</span></button>`;
}

function feed(log, cls = '') {
  if (!log?.length) return `<p class="small muted">${t('Nothing yet.')}</p>`;
  // VIII: in your Notes, what arrived since you last looked inks in; what you have seen is dry.
  const ink = (l) => (cls === 'feed-private' && l.i > (S.inkPriv ?? Infinity) ? 'ink-in' : '');
  return `<ul class="feed ${cls}">${log.map((l) => `<li class="k-${esc(l.kind)} ${ink(l)}" data-key="f-${l.i}"><span class="at">${esc(stamp(l.at))}</span><span class="txt">${reportHtml(entryMsg(l), l.lines)}</span></li>`).join('')}</ul>`;
}

function head(v, extra = '') {
  const pw = phaseWord(v);
  return `<header class="phase-head" data-key="head-${v.phase}">
    <div class="ph-row"><h1>${pw.night ? `<i>${esc(pw.word)}</i>` : esc(pw.word)}${pw.num ? `<span class="num">${esc(pw.num)}</span>` : ''}</h1>
    <span class="kicker"><span class="ph-step">${esc(stepOf(v))}</span>${v.bloodMoon && isNight(v.phase) ? `<span class="ph-x blood">${t('Blood Moon')}</span>` : ''}</span>${v.me && v.me.alive === false && !v.me.moderator && v.phase !== 'ENDED' ? `<span class="ghost-tag" data-key="ghosttag">${t(isGhostTable(v) ? 'Ghost' : 'Dead')}</span>` : ''}${extra}</div>
  </header>`;
}

/** The board sheet of each mode: its icon and the count on its badge. */
const BOARD_SHEET = {
  masks: { glyph: 'mask', count: (v) => v.carnival?.inPlay?.length },
  ncards: { glyph: 'moon', count: (v) => v.midnight?.deck?.reduce((s, x) => s + x.n, 0) },
  sboard: { glyph: 'p_candle', count: () => 0 },
};
/**
 * One utility row under the table (C3): My card · The board · Notes · Story (· Rules in Classic), the same icons,
 * height and place in every mode; the registry says which slots a mode has.
 */
function utilityRow(v) {
  const me = v.me;
  if (!me || me.moderator || v.phase === 'LOBBY') return '';
  const u = MODES[v.mode]?.utility;
  if (!u) return '';
  const slot = (id, icon, label, n = 0, cls = '') => `<button class="chip util ${cls}" data-act="sheet" data-id="${id}" data-key="u-${id}">${icon}<span>${label}</span>${n ? `<b>${n}</b>` : ''}</button>`;
  const out = [];
  if (u.card && me.role) out.push(slot('role', glyph(me.role.glyph), t('My card')));
  if (u.board) { const b = BOARD_SHEET[u.board]; out.push(slot(u.board, glyph(b.glyph), t('The board'), b.count(v))); }
  const notesOn = !u.notesIf || u.notesIf.split('.').reduce((o, k) => o?.[k], v);
  if (u.notes && notesOn) out.push(slot('notes', glyph('scroll'), t('Notes'), (v.private || []).filter((e) => u.notes === '*' || e.kind === u.notes).length));
  if (u.story && v.scenario) out.push(slot('story', glyph('whispers'), t('Story')));
  if (u.rules && v.activeRules?.length) out.push(slot('rules', glyph('magistrate'), t('Rules'), v.activeRules.length, Object.keys(activeRuleNotes(v)).length ? 'live' : ''));
  return out.length ? `<nav class="chips util-row" data-key="chips">${out.join('')}</nav>` : '';
}
const chips = () => ''; // U2: the tray (above the dock) replaced the per-screen utility row

/** N3: waiting is information. Names who the table waits for, never just "please wait". */
function waitingFor(v) { return waitText(v); }
/**
 * Classic's move strip (U1). Night lines are the same for every role, so the strip never tells a role apart.
 */
function classicMove(v) {
  if (v.mode !== 'classic' || CLIENT[modeOfPhase(v.phase)]) return null;
  const a = v.action ?? {};
  const me = v.me;
  const dead = me && !me.alive;
  const L = (act, main, sub = '') => ({ act, main, sub });
  switch (v.phase) {
    case 'NIGHT_0_REVEAL': return me.acknowledged ? L(false, waitingFor(v), '') : L(true, t('Turn your card and read it'), '');
    case 'DAY_PREP': {
      const ab = (a.abilities ?? []).filter((x) => !x.used);
      return ab.length ? L(true, t('Use your power, or wait'), t('The dawn news is read aloud')) : L(false, t('The dawn news is read'), t('The host opens the discussion'));
    }
    case 'DAY_DISCUSSION':
      if (dead) return L(false, t('Watch in silence'), t('The dead may not speak'));
      if (a.type === 'talk') return L(false, t('Talk it over'), t('Day 1 is for talking: no nominations, no vote.'));
      // U9: the rule that matters now lives in the strip, not under the table.
      return a.mine ? L(false, t('Talk it over'), t(v.day?.nominees?.length ? 'When nominations close, each nominee defends themselves.' : 'You have accused today'))
        : L(true, t('Talk, or tap a seat to accuse'), t(v.day?.nominees?.length ? 'When nominations close, each nominee defends themselves.' : 'One accusation each today'));
    case 'DAY_DEFENSE': {
      const sp = v.day?.speaking;
      if (sp && sp === me.id) return L(true, t('Your turn to speak'), t('Make your case to the table'));
      return L(false, sp ? th('{name} has the floor', { name: rawName(sp) }) : t('The accused defend themselves'), t('Each accused speaks in turn'));
    }
    case 'DAY_VOTING':
      if (a.type !== 'ballot') return L(false, t('The town votes'), t('You have no vote today'));
      return a.choice ? L(false, t('Your vote is in'), `${t('You can change it until it locks')} · ${waitingFor(v)}`) : L(true, t('Vote for one accused, or abstain'), t('Secret until it locks'));
    case 'DAY_RESOLVING':
      return a.type === 'retaliate' ? L(true, t('Choose who you take with you'), t('Or go quietly')) : L(false, t('The verdict stands'), '');
    case 'NIGHT_DREAM_SWAP': return L(false, t('Night falls: turn your Dream'), t('Dream Snatchers may swap now'));
    case 'NIGHT_ACTIONS':
      if (a.type !== 'night') return L(false, t('The town sleeps'), t('Watch in silence'));
      return a.done ? L(false, t('You are asleep'), '') : L(false, t('Your night: choose, then sleep'), '');
    default: return null;
  }
}

/** The game is being played (not the lobby, not the end screen). */
const inPlay = (v) => !!v && v.phase !== 'LOBBY' && v.phase !== 'ENDED';

/**
 * U2: the tray, above the dock in every mode, in one order: My card · The board · Notes · Story. Pictograms only:
 * the sheet each one opens says its name, and no language's long word can crowd the row (the name stays for
 * screen readers and as a hover title). Coherence C: a slot
 * the game never has is left out; one that is only shut for now (Notes before the first note) stays, dimmed and
 * inert. Notes counts unread notes. Classic's active Rule cards live under The board.
 */
function tray(v) {
  const me = v.me;
  if (!me || me.moderator || !inPlay(v) || !V().me) return '';
  const u = MODES[v.mode]?.utility ?? {};
  const slot = (id, icon, label, on, badge = 0, cls = '') => on
    ? `<button class="tray-slot ${cls}" data-act="sheet" data-id="${id}" data-key="ts-${id}" title="${esc(label)}">${icon}<span class="sr-only">${label}</span>${badge ? `<b class="tray-badge">${badge}</b>` : ''}</button>`
    : `<span class="tray-slot off" data-key="ts-off-${id}" aria-hidden="true">${icon}</span>`;
  const notesOn = !!u.notes && (!u.notesIf || u.notesIf.split('.').reduce((o, k) => o?.[k], v));
  const notes = noteCount(v);
  const unread = Math.max(0, notes - (S.notesSeen?.[seenKey(v)] ?? 0));
  const board = u.board ? BOARD_SHEET[u.board] : null;
  // Rule cards are dealt at the start and stay, so a game without them never has the slot.
  const rules = u.rules && v.activeRules?.length;
  const slots = [
    u.card && slot('role', glyph(me.role?.glyph ?? 'scroll'), t('My card'), !!me.role, 0, S.trayDot ? 'dot' : ''),
    board ? slot(u.board, glyph(board.glyph), t('The board'), true) : rules && slot('rules', glyph('magistrate'), t('The board'), true, 0, Object.keys(activeRuleNotes(v)).length ? 'live' : ''),
    u.notes && slot('notes', glyph('scroll'), t('Notes'), notesOn, unread),
    u.story && v.scenario && slot('story', glyph('whispers'), t('Story'), true),
  ].filter(Boolean);
  if (!slots.length) return '';
  return `<nav class="tray" data-key="tray" style="--n:${slots.length}" aria-label="${esc(t('Your things'))}">${slots.join('')}</nav>`;
}

/**
 * U1: the move strip, one line under the header on every in-game phone screen: what you can do now (or who you are
 * waiting for), one reminder, and the phase clock (the only clock printed on a phone). A mode can supply
 * `move(v)` -> { act, main, sub }; until it does, the mode's own "do now" block is lifted out of its screen into
 * the strip, so no screen says it twice. On secret steps every role sees the same line.
 */
const IDLE = new Set(['none', 'wait', 'swait', 'swatch', 'spectate', 'defense', 'morning', 'moderator', 'ready', 'ack', 'talk']);
const canAct = (v) => { const a = v.action; return !!a && !IDLE.has(a.type) && !a.done && !a.played && !a.ghost; };
function moveBand(v, html) {
  if (!inPlay(v) || !v.me || v.me.moderator) return { strip: '', html };
  let line = CLIENT[v.mode]?.move?.(v) ?? classicMove(v);
  if (!line) {
    // Lift the first "do now" block out of the screen.
    const m = html.match(/<div class="(s-do|cturn|k-slip|x-turn)([^"]*)" data-key="[^"]*">(?:<span class="kicker">[^<]*<\/span>)?<h2>([\s\S]*?)<\/h2>(?:<p[^>]*>([\s\S]*?)<\/p>)?<\/div>/);
    if (m) {
      html = html.replace(m[0], '');
      // A Coffins slip says whose turn it is by its class; a "do now" block follows the action.
      const act = m[1] === 'cturn' || m[1] === 'x-turn' ? /\bme\b/.test(m[2]) : m[1] === 'k-slip' ? /\bme\b/.test(m[2]) || canAct(v) : canAct(v);
      // Exorcism's slip carries its point in the kicker ("Now speaking"), so the strip keeps it: "Now speaking: Ash".
      const kick = m[1] === 'x-turn' ? (m[0].match(/<span class="kicker[^"]*">([^<]*)<\/span>/)?.[1] ?? '') : '';
      // Your own Exorcism turn reads "Your turn" in the bar with the instruction beneath, so nothing long is cut off.
      line = kick && act ? { act, main: kick, sub: m[3], html: true } : { act, main: kick && !act ? `${kick}: ${m[3]}` : m[3], sub: m[4] ?? '', html: true };
    }
  }
  if (!line) line = { act: canAct(v), main: esc(stepOf(v)), sub: '', html: true };
  const txt = (x) => (line.html ? x : esc(x));
  S.moveNow = { act: !!line.act, main: line.html ? String(line.main).replace(/<[^>]+>/g, '') : line.main, phaseId: v.phaseId };
  const wait = !line.act && v.progress?.total ? th('{done} of {total} done', v.progress) : '';
  return {
    html,
    line: { act: !!line.act, main: txt(line.main), sub: line.sub ? txt(line.sub) : wait },
    strip: `<div class="move ${line.act ? 'act' : 'wait'}" data-key="move" role="status" aria-live="polite">
      <i class="move-dot" aria-hidden="true"></i>
      <div class="move-txt"><b>${txt(line.main)}</b>${line.sub || wait ? `<small>${line.sub ? txt(line.sub) : wait}</small>` : ''}</div>
      <span class="clock move-clock" data-clock></span></div>`,
  };
}

function mainFor(v, me) {
  if (me?.moderator) return moderatorMain(v);
  switch (v.phase) {
    case 'LOBBY': return lobbyMain(v, me);
    case 'NIGHT_0_REVEAL': case 'M_REVEAL': return revealMain(v, me);
    case 'ENDED': return endMain(v, me);
    default:
      if (CLIENT[modeOfPhase(v.phase)]?.main) return CLIENT[modeOfPhase(v.phase)].main(v, me, MH);
      return isNight(v.phase) ? nightMain(v, me) : dayMain(v, me);
  }
}

// ── Sheets (bottom drawers) ────────────────────────────────────────────────
function sheet(v) {
  const s = S.ui.sheet;
  if (!s) return '';
  const me = v?.me;
  let title = '';
  let kicker = '';
  let headSeal = '';
  let body = '';
  if (s === 'record') {
    // H: one room menu in tabs — You (this phone), Table (the record, the evening, invite), Host, Help.
    // Coherence D: a kicker says what and where; the title stays short so the close button never moves.
    kicker = `${esc(modeName(v))} · ${th('Room {code}', { code: '%CODE%' }).replace('%CODE%', `<span class="code-txt">${esc(v.code)}</span>`)}`;
    title = t('The room');
    const tabs = [['you', t('You')], ['table', t('Table')], ...(v.host ? [['host', t('Host')]] : []), ['help', t('Help')]];
    const tab = tabs.some(([k]) => k === S.ui.mtab) ? S.ui.mtab : v.host && inPlay(v) ? 'host' : 'you';
    const nav = `<nav class="seg mtabs" role="tablist" data-key="mtabs">${tabs.map(([k, l]) => `<button role="tab" data-act="mtab" data-id="${k}" aria-selected="${tab === k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</nav>`;
    let inner = '';
    if (tab === 'you') {
      inner = `<section class="menu-sec" data-key="msec-device"><div class="rule">${t('This device')}</div>${langRow(v)}${awakeToggle()}${phoneMusicToggle()}${v.me?.moderator ? '' : tutorialToggle()}</section>
        <section class="menu-sec menu-actions" data-key="msec-leave">${holdBtn('backHome', t('Hold to go back to the start'), 'btn-sm btn-wide', { key: 'backhome' })}<p class="small muted">${t('Your seat stays; rejoin from the start page.')}</p></section>`;
    } else if (tab === 'table') {
      inner = `${inPlay(v) || v.phase === 'ENDED' ? dossierList(v) : ''}<section class="menu-sec" data-key="msec-record">${recordBlock(v)}</section>${eveningHtml(v, { host: !!v.host })}
        <section class="menu-sec" data-key="msec-invite"><div class="row"><button class="btn btn-sm" data-act="share" data-text="${esc(`${location.origin}/r/${v.code}`)}">${t('Invite')}</button><a class="btn btn-sm btn-ghost" href="/board/${esc(v.code)}" target="_blank" rel="noopener">${esc(t('TV board ↗').replace('↗', '').trim())} ${glyph('out')}</a></div></section>`;
    } else if (tab === 'host') {
      const pause = inPlay(v) || v.paused ? holdBtn('pause', v.paused ? t('Hold to resume') : t('Hold to pause the table'), v.paused ? 'btn-solid btn-sm btn-wide' : 'btn-sm btn-wide', { key: 'hpause' }) : '';
      inner = `${hostBox()}<section class="menu-sec" data-key="msec-pause">${pause}</section>
        <section class="menu-sec" data-key="msec-names"><div class="rule">${t('Players')}</div><ul class="name-list">${v.players.map((p) => `<li><span>${esc(p.name)}</span><button class="btn btn-sm btn-ghost" data-act="renamePlayer" data-pid="${p.id}">${t('Rename')}</button></li>`).join('')}</ul></section>`;
    } else {
      inner = `<section class="menu-sec menu-actions" data-key="msec-help"><div class="menu-links"><a class="btn btn-sm" href="/guide/${esc(v.mode)}" data-link>${t('This game\'s chapter')}</a><a class="btn btn-sm btn-ghost" href="/guide" data-link>${t('Rule book')}</a></div></section>`;
    }
    body = nav + inner;
  } else if (s === 'dossier' && player(S.ui.dossier)) {
    const p = player(S.ui.dossier);
    title = esc(p.name);
    body = dossierHtml(v, p);
  } else if (s === 'table') {
    // Y1: the seal opens the full table, read-only.
    title = t('The table');
    body = `<div class="table-sheet" data-key="tsheet">${ring(v, { center: centerFor(v) })}</div>`;
  } else if (s === 'avatar') {
    title = t('Your portrait');
    body = avatarEditor();
  } else if (s === 'lang') {
    title = t('Language');
    body = langList(v);
  } else if (s === 'card' && S.ui.cardInfo) {
    const { kind, id } = S.ui.cardInfo;
    const roles = Object.fromEntries((S.content?.roles ?? []).map((r) => [r.id, r]));
    if (kind === 'role' && roles[id]) {
      title = roleF(id, 'name');
      body = `${roleCardHtml(roles[id], { align: roles[id].alignment, flipKey: `info-${id}`, flipped: true })}<p class="muted small card-info">${esc(roleF(id, 'detail'))}</p>`;
    } else if (kind === 'dream') {
      title = dreamF(id, 'name');
      body = dreamCard({ id });
    } else if (kind === 'rule') {
      title = t('Rule card');
      body = `<div class="rule-card edict"><i class="ed-ini" aria-hidden="true">${esc([...ruleF(id, 'name')][0] ?? '')}</i><div><b>${esc(ruleF(id, 'name'))}</b><p>${esc(ruleF(id, 'text'))}</p></div></div>
        ${v.host && v.phase === 'LOBBY' ? `<button class="btn btn-ghost danger" data-act="ruleToggle" data-id="${id}">${esc(t('Remove {x}', { x: ruleF(id, 'name') }))}</button>` : ''}`;
    } else if (kind === 'ext') {
      const deck = v.setup?.publicDeck;
      const pool = (deck?.pool ?? []).filter((x) => roles[x]);
      title = t('{n} extended', { n: id });
      body = `<p class="muted card-info">${esc(t('Extended pool · used from 7 players'))}</p>
        <div class="info-pool">${pool.map((x) => `<button class="tarot--small dcard tarot ${roles[x].alignment === 'DEATH' ? 'noir' : ''}" data-act="cardInfo" data-kind="role" data-id="${x}">${cardArt(roleEmblemId(roles[x]))}<b>${esc(roleF(x, 'name'))}</b></button>`).join('')}</div>`;
    } else {
      title = t('Rule cards');
      body = `<p class="muted card-info">${esc(t('Drawn at start'))} · ${id}</p>`;
    }
  } else if (s === 'role' && me?.role) {
    title = t('My role');
    body = `${roleCardHtml(me.role, { align: me.alignment, flipKey: 'sheet', flipped: true })}${roleNotes(me)}`;
  } else if (s === 'sboard') {
    title = t('The board');
    body = seanceSheet(v);
  } else if (s === 'ncards') {
    title = t('Cards in play');
    body = cardsSheet(v);
  } else if (s === 'masks') {
    title = t('Masks at the ball');
    body = masksSheet(v);
  } else if (s === 'notes') {
    title = t('Only you were told');
    headSeal = waxSeal('m');
    body = feed([...(v.private || [])].reverse(), 'feed-private');
  } else if (s === 'rules') {
    title = t('Rules in force');
    const live = activeRuleNotes(v);
    body = v.activeRules.map((r) => `<div class="rule-card edict ${live[r.id] ? 'live' : ''}"><i class="ed-ini" aria-hidden="true">${esc([...ruleF(r.id, 'name')][0] ?? '')}</i><div><b>${esc(ruleF(r.id, 'name'))}</b>${live[r.id] ? `<span class="in-effect">${t('In effect now')} · ${tmh(live[r.id])}</span>` : ''}<p>${esc(ruleF(r.id, 'text'))}</p><p class="small muted">${esc(ruleF(r.id, 'enforcement'))}</p></div></div>`).join('');
  } else if (s === 'story') {
    title = t('The story');
    body = `<p class="scenario">${storyLine(v.scenario)}</p><p class="small muted">${t('Pure flavour — it never changes the rules. Play it up.')}</p>`;
  } else if (s === 'modes') {
    // S1: the game picker — filters, then one row per game; games that need more players sink to the bottom.
    title = t('Choose a game');
    const n = v.players.length;
    const F = S.ui.mfilter ?? (S.ui.mfilter = new Set(['count']));
    const chips = [['count', th('{n} at the table', { n })], ['quick', t('Under 15 min')], ['nodeath', t('Nobody dies')], ['easy', t('New players')]];
    const keep = (id) => { const m = MODES[id]; return (!F.has('quick') || m.minutes < 15) && (!F.has('nodeath') || m.tags?.includes('nodeath')) && (!F.has('easy') || m.tags?.includes('easy')); };
    const fits = (id) => !F.has('count') || (n >= MODES[id].min && n <= MODES[id].max);
    const row = (id, dim) => `<button type="button" class="mrow ${dim ? 'dim' : ''} ${v.mode === id ? 'on' : ''}" data-act="gameMode" data-mode="${id}" data-key="mrow-${id}">${cover(id, { size: 'mini' })}
      <span class="mr-txt"><b>${esc(modeTitle(id))}${v.mode === id ? ` <em class="tag solid">${t('Chosen')}</em>` : ''}</b><small>${esc(dim ? th(n < MODES[id].min ? 'Needs {n} or more players' : 'Up to {n} players', { n: n < MODES[id].min ? MODES[id].min : MODES[id].max }) : modePitch(id))}</small><i>${esc(modeMeta(id))}</i></span></button>`;
    const ids = MODE_IDS.filter(keep);
    const ok = ids.filter(fits);
    // DS-012: a table that is too small and one that is too big are different problems, with different groups.
    const fewer = ids.filter((id) => !fits(id) && n < MODES[id].min);
    const bigger = ids.filter((id) => !fits(id) && n > MODES[id].max);
    body = `<div class="mfilters" data-key="mfilters">${chips.map(([k, l]) => `<button class="mf ${F.has(k) ? 'on' : ''}" data-act="mFilter" data-id="${k}" aria-pressed="${F.has(k)}">${esc(l)}</button>`).join('')}</div>
      ${ok.length ? FAMILIES.map((f) => { const ids = ok.filter((id) => MODES[id].family === f.id); return ids.length ? `<div class="mfam" data-key="mfam-${f.id}"><div class="rule">${t(f.title)}</div><div class="mrows">${ids.map((id) => row(id, false)).join('')}</div></div>` : ''; }).join('') : `<p class="small muted center-text">${t('No game fits every filter.')}</p>`}
      ${fewer.length ? `<div class="rule">${t('Needs more players')}</div><div class="mrows" data-key="mrows-later">${fewer.map((id) => row(id, true)).join('')}</div>` : ''}
      ${bigger.length ? `<div class="rule">${t('Too many players at the table')}</div><div class="mrows" data-key="mrows-big">${bigger.map((id) => row(id, true)).join('')}</div>` : ''}`;
  } else if (s === 'qr') {
    title = t('Scan to join');
    body = `<div class="qr-big">${qrSvg(`${location.origin}/r/${v.code}`)}</div><p class="code-tiles big">${codeTiles(v.code)}</p>`;
  } else if (s.startsWith('seat:')) {
    const p = player(s.slice(5));
    if (!p) return '';
    const i = p.seat;
    title = esc(p.name);
    body = `<p class="small muted">${t('Seat {n} of {total}. Seating matters for Fog of War and Sleepwalking.', { n: i + 1, total: v.players.length })}</p>
      <div class="row"><button class="btn btn-sm" data-act="seat" data-pid="${p.id}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>${glyph('up')} ${t('Move earlier')}</button>
      <button class="btn btn-sm" data-act="seat" data-pid="${p.id}" data-dir="1" ${i === v.players.length - 1 ? 'disabled' : ''}>${glyph('down')} ${t('Move later')}</button></div>
      ${me?.moderator && ['classic', 'missions', 'exorcism'].includes(v.mode) ? `<label class="field"><span>${t('Assign role')}</span><select class="input" data-act-change="assign" data-pid="${p.id}"><option value="">${t('Random')}</option>${v.allRoles.map((r) => `<option value="${r.id}" ${v.manualRoles?.[p.id] === r.id ? 'selected' : ''}>${esc(roleF(r.id, 'name'))}</option>`).join('')}</select></label>` : ''}
      ${p.id !== me?.id ? `<button class="btn btn-sm btn-ghost danger" data-act="kick" data-pid="${p.id}">${glyph('close')} ${t('Remove from table')}</button>` : ''}`;
  }
  return `<div class="sheet-scrim" data-act="sheet" data-key="scrim"></div>
    <div class="sheet" role="dialog" aria-label="${title.replace(/<[^>]*>/g, '')}" data-key="sheet-${s}">
      <div class="sheet-grip" aria-hidden="true"></div>
      <div class="row between sheet-head">${headSeal}<div class="sh-t">${kicker ? `<span class="kicker">${kicker}</span>` : ''}<h2>${title}</h2></div><button class="btn btn-ghost icon-btn" data-act="sheet" aria-label="${esc(t('Close'))}">${glyph('close')}</button></div>
      <div class="sheet-body">${body}</div>
    </div>`;
}

/** Public record: the Gazette by default, a plain list when toggled. */
/** The Gazette is printed only where the game runs one: Classic and Missions, once the match is under way. */
const usesGazette = (v) => ['classic', 'missions'].includes(v?.mode) && v?.phase !== 'LOBBY';
/** G3: this phone's private notes on the table, per game. Never sent anywhere, never on the TV. */
const notesKey = (v) => `deadset:notes:${v.code}:${v.gameSeq ?? 0}`;
function myNotes(v) {
  if (!v?.code) return {};
  const k = notesKey(v);
  if (S.notesCache?.k !== k) { let d = {}; try { d = JSON.parse(localStorage.getItem(k) || '{}'); } catch { d = {}; } S.notesCache = { k, d }; }
  return S.notesCache.d;
}
function saveNote(v, pid, patch) {
  const d = myNotes(v);
  d[pid] = { ...d[pid], ...patch };
  if (!d[pid].mark && !d[pid].text) delete d[pid];
  try { localStorage.setItem(notesKey(v), JSON.stringify(d)); } catch { /* full or private mode */ }
}
const MARKS = [['suspect', 'Suspect', 'close'], ['trust', 'Trust', 'check'], ['unsure', 'Unsure', null]];
const markGlyph = (g) => (g ? glyph(g) : '<b class="glyph q" aria-hidden="true">?</b>');
/** G3: does this public line involve the player? Looks only at the ids a public line carries. */
function mentions(l, pid, everyone = Infinity) {
  // A list of the whole table (a speaking order, a deal) is about nobody in particular.
  const seen = (x) => (x === pid) || (Array.isArray(x) ? x.length < everyone && x.some(seen) : x && typeof x === 'object' ? Object.entries(x).some(([k, y]) => k === pid || seen(y)) : false);
  return Object.entries(l).some(([k, x]) => !['i', 'at', 'kind', 'ev', 'text', 'msg', 'lines'].includes(k) && seen(x));
}
function dossierList(v) {
  const notes = myNotes(v);
  const rows = v.players.filter((p) => !p.moderator && p.id !== v.me?.id);
  if (!rows.length) return '';
  return `<section class="menu-sec" data-key="msec-dossiers"><div class="rule">${t('Dossiers')}</div><ul class="dossiers">${rows.map((p) => {
    const mk = MARKS.find(([k]) => k === notes[p.id]?.mark);
    return `<li><button class="dz-row ${p.alive ? '' : `dead ${strikeCls(p)}`}" data-act="dossier" data-pid="${p.id}"><span class="dz-face">${p.avatar ? avatarSvg(p.avatar, 'tok-av') : esc(initials(p.name))}</span><b>${esc(p.name)}</b>${mk ? `<span class="dz-mark mk-${mk[0]}">${markGlyph(mk[2])} ${t(mk[1])}</span>` : ''}${notes[p.id]?.text ? `<span class="dz-note" aria-label="${esc(t('Has a note'))}">${glyph('scroll')}</span>` : ''}</button></li>`;
  }).join('')}</ul><p class="small muted">${t('Marks and notes stay on this phone.')}</p></section>`;
}
function dossierHtml(v, p) {
  const n = myNotes(v)[p.id] ?? {};
  const seat = v.players.indexOf(p) + 1;
  const role = p.role && (v.phase === 'ENDED' || !p.alive) ? roleF(p.role.id, 'name') : t('role unknown');
  const lines = (v.log ?? []).filter((l) => l.at !== 'Lobby' && mentions(l, p.id, v.players.length - 1));
  return `<div class="dz-head"><span class="dz-face big">${p.avatar ? avatarSvg(p.avatar, 'tok-av') : esc(initials(p.name))}</span>
      <p>${esc([p.alive ? t('Alive') : t('Dead'), th('seat {n}', { n: seat }), role].join(' · '))}</p></div>
    <div class="seg dz-marks">${MARKS.map(([k, l, g]) => `<button class="mk-${k}" data-act="noteMark" data-pid="${p.id}" data-id="${k}" aria-pressed="${n.mark === k}">${markGlyph(g)} ${t(l)}</button>`).join('')}</div>
    <label class="field"><span>${t('Private note')}</span><textarea class="input dz-text" rows="3" data-note="${p.id}" placeholder="${esc(t('Only you can read this.'))}">${esc(n.text ?? '')}</textarea></label>
    <div class="rule">${t('Public record')}</div>
    ${lines.length ? `<ul class="feed">${lines.map((l) => `<li data-key="dz-${l.i}"><span class="at">${esc(stamp(l.at))}</span><span class="txt">${reportHtml(entryMsg(l), l.lines)}</span></li>`).join('')}</ul>` : `<p class="small muted">${t('Nothing on the record yet.')}</p>`}`;
}

function recordBlock(v) {
  const gz = usesGazette(v);
  const view = gz && S.ui.gview === 'front' ? 'front' : 'timeline';
  const seg = gz ? `<div class="seg gviews">${[['timeline', t('Timeline')], ['front', t('Front page')]].map(([k, l]) => `<button data-act="gview" data-id="${k}" aria-pressed="${view === k}">${l}</button>`).join('')}</div>` : '';
  return `<div class="rec-head" data-key="rechead"><span class="kicker">${t('Public record')}</span>${seg}</div>
    ${view === 'front' ? gazetteHtml(v, H) : timelineHtml(v)}`;
}

/** G1: what each public line is about, for the timeline's filters. */
const G_VOTES = new Set(['tally', 'vote-open', 'nosentence', 'novote', 'sentence', 'cancelled', 'coinflip', 'm-propose', 'm-votes', 'm-named', 'x-vote', 'x-votes', 'n-vote', 'q-time', 'q-verdict', 's-verdict', 'w-reveal', 'exchange-none', 'final-act']);
const G_SAID = new Set(['nominate', 'immunity', 'm-propose', 'm-candle', 'x-clue', 'k-claim', 'k-unchallenged', 'c-bid', 'g-sign']);
const G_DEATHS = new Set(['sentence', 'heartbreak', 'scapegoat', 'exchange', 'shot', 'm-unmask', 'm-reckon', 'c-out', 'x-votes']);
function logCats(l) {
  const out = [];
  if (G_VOTES.has(l.ev) || l.kind === 'vote') out.push('votes');
  if (l.kind === 'death' || l.kind === 'sentence' || G_DEATHS.has(l.ev)) out.push('deaths');
  if (G_SAID.has(l.ev) || l.kind === 'nominate') out.push('said');
  return out;
}
/** G1: the public record as a timeline, grouped by phase, with filters and a line for now. */
function timelineHtml(v) {
  // Lines written as the game starts carry the lobby's stamp: they open the story.
  const startAt = (at) => at === 'Lobby';
  const log = (v.log ?? []).filter((l) => !(l.at === 'Lobby' && l.kind === 'host'));
  const cats = log.map(logCats);
  const filters = [['all', t('Everything')], ['votes', t('Votes')], ['deaths', t('Deaths')], ['said', t('Who said what')]].filter(([k]) => k === 'all' || cats.some((c) => c.includes(k)));
  const f = filters.some(([k]) => k === S.ui.gfilter) ? S.ui.gfilter : 'all';
  const tag = { votes: t('Vote'), deaths: t('Death'), said: t('Said') };
  const groups = [];
  log.forEach((l, i) => {
    if (f !== 'all' && !cats[i].includes(f)) return;
    const at = startAt(l.at) ? 'Lobby' : l.at;
    if (groups.at(-1)?.at !== at) groups.push({ at, rows: [] });
    const c = cats[i].includes('deaths') ? 'deaths' : cats[i][0];
    groups.at(-1).rows.push(`<li class="tl-row ${c ? `tl-${c}` : ''}" data-key="tl-${l.i}">${c ? `<span class="tl-tag">${esc(tag[c])}</span>` : '<span class="tl-tag"></span>'}<span class="txt">${reportHtml(entryMsg(l), l.lines)}</span></li>`);
  });
  // G5: after the game, the nights are filled in with what really happened (Classic's recap).
  if (v.phase === 'ENDED' && f === 'all') {
    for (const h of v.recap ?? []) {
      if (h.kind === 'day' || !h.lines?.length) continue;
      const at = `Night ${h.n}`;
      const rows = h.lines.map((l, k) => `<li class="tl-row tl-secret" data-key="tls-${h.n}-${k}"><span class="tl-tag">${t('Secret')}</span><span class="txt">${tmh(l)}</span></li>`);
      const gi = groups.findIndex((g) => g.at === at);
      if (gi >= 0) groups[gi].rows.unshift(...rows);
      else {
        const next = groups.findIndex((g) => g.at === `Day ${h.n + 1}`);
        groups.splice(next >= 0 ? next : groups.length, 0, { at, rows });
      }
    }
  }
  const stand = whereWeStand(v);
  const now = v.phase !== 'ENDED' ? `<li class="tl-row tl-now" data-key="tl-now"><span class="tl-tag">${t('Now')}</span><span class="txt">${esc([[phaseWord(v).word, phaseWord(v).num].filter(Boolean).join(' '), stepOf(v)].filter(Boolean).join(' · '))}</span></li>` : '';
  return `${filters.length > 1 ? `<div class="mfilters tl-filters">${filters.map(([k, l]) => `<button class="mf ${f === k ? 'on' : ''}" data-act="gfilter" data-id="${k}" aria-pressed="${f === k}">${esc(l)}</button>`).join('')}</div>` : ''}
    <div class="tl-list">${groups.length ? groups.map((g) => `<section class="tl-group" data-key="tlg-${esc(g.at)}"><h4 class="tl-at">${esc(startAt(g.at) ? t('The start') : stamp(g.at))}</h4><ul>${g.rows.join('')}</ul></section>`).join('') : `<p class="small muted">${t('Nothing yet.')}</p>`}
    ${now ? `<ul class="tl-nowlist">${now}</ul>` : ''}</div>
    ${stand ? `<div class="stand" data-key="stand"><span class="kicker">${t('Where we stand')}</span><p>${esc(stand)}</p></div>` : ''}`;
}
/**
 * DS-001: Classic's win line, from the rules actually in play (engine/victory.js): Death must strictly outnumber
 * everyone else; the final-two table rule and the other hostile sides are named only when they are on. Never says
 * how many Death are left.
 */
function classicWinLine(v) {
  const tb = v.table ?? {};
  const hostile = tb.cult || tb.ripper;
  const parts = [t('Death wins once it outnumbers everyone else alive (equal numbers are not enough).')];
  if (tb.finalTwoDeath) parts.push(t('Table rule: Death also wins if it is one of the final two.'));
  parts.push(hostile ? t('The town wins when every hostile side is gone: Death, and the Cult or Ripper in play.') : t('The town wins when no Death is left alive.'));
  return parts.join(' ');
}
/** G2: one or two sentences, from public state only, on what is at stake. */
function whereWeStand(v) {
  if (!v || v.phase === 'LOBBY' || v.phase === 'ENDED') return '';
  const seated = v.players.filter((p) => !p.moderator);
  const alive = seated.filter((p) => p.alive).length;
  const living = th('{a} of {b} still alive.', { a: alive, b: seated.length });
  if (v.mode === 'missions' && v.missions) {
    const { S: s = 0, F: fl = 0 } = v.missions.score ?? {};
    return th('Missions won {s}, lost {f}. Three of either ends it.', { s, f: fl });
  }
  if (v.mode === 'exorcism' && v.exorcism) {
    const x = v.exorcism;
    return `${th('Round {r} of {n}.', { r: Math.max(1, x.round ?? 1), n: x.rounds ?? 1 })} ${tp('One Demon hides at the table.', '{n} Demons hide at the table.', x.demonCount ?? 1)}`;
  }
  if (v.mode === 'classic') return `${living} ${classicWinLine(v)}${v.doomsday ? ` ${th('Doom after Day {n}', { n: roman(v.doomsday) })}.` : ''}`;
  return seated.some((p) => !p.alive) ? living : '';
}

/** "We are …, in …, trying to …" in the player's language. */
function storyLine(sc) {
  if (!sc) return '';
  return th('We are {who}, in {where}, trying to {why}.', { who: sc.who, where: sc.where, why: sc.why });
}

/** The language picker: each player's own choice overrides the table's default. */
function langList(v) {
  const pref = localStorage.getItem('deadset:lang');
  const tableLang = v?.table?.lang ?? S.peek?.lang ?? null;
  const row = (code, label, on) => `<button class="lang-opt ${on ? 'on' : ''}" data-act="setLang" data-id="${code}" aria-pressed="${on}">${esc(label)}${on ? glyph('check') : ''}</button>`;
  return `<div class="lang-list">
    ${tableLang ? row('', t('Table default ({lang})', { lang: LANGS.find((l) => l.code === tableLang)?.name ?? tableLang }), !pref) : ''}
    ${LANGS.map((l) => row(l.code, l.name, pref ? pref === l.code : !tableLang && getLang() === l.code)).join('')}
  </div><p class="small muted">${t('Your choice applies to this device only. The host sets the table\'s default language in the lobby.')}</p>`;
}
function langRow() {
  return `<div class="row between"><span class="kicker">${t('Language')}</span>${langChip()}</div>`;
}

function codeTiles(code) {
  return [...code].map((c, i) => `<span class="tile" style="--i:${i}">${esc(c)}</span>`).join('');
}

// ── Lobby ──────────────────────────────────────────────────────────────────
/** U4: the seated strip — overlapping cameos with ready glows, "6 seated · 5 ready". Always above the tabs. */
function seatedStrip(v) {
  const ready = v.players.filter((p) => p.ready).length;
  return `<div class="seated" data-key="seated"><span class="seated-faces">${v.players.slice(0, 12).map((p) => `<i class="${p.ready ? 'ok' : ''}" title="${esc(p.name)}">${p.avatar ? avatarSvg(p.avatar, 'tok-av') : esc(initials(p.name))}</i>`).join('')}</span>
    <small>${esc(th('{n} seated', { n: v.players.length }))} · ${esc(th('{n} ready', { n: ready }))}</small></div>`;
}
/** The chosen game: its cover, and for the host a way to change it (S1). */
function gameCard(v, isHost) {
  // Other games' covers peek out behind the chosen one (a random few, kept while this game stays chosen), so it
  // reads as a deck to choose from. The host taps the card to change the game.
  if (S.ui.coverStack?.mode !== v.mode) S.ui.coverStack = { mode: v.mode, ids: MODE_IDS.filter((id) => id !== v.mode).sort(() => Math.random() - 0.5).slice(0, 2) };
  const deck = `<div class="cover-deck ${isHost ? 'can' : ''}" data-key="coverdeck">${S.ui.coverStack.ids.map((id, i) => `<span class="cd-back b${i}" aria-hidden="true">${cover(id, { key: `cdb-${i}`, bare: true })}</span>`).join('')}
    ${/* DS-022: the cover is a picture of the game named beside it; one 'Change game' for the keyboard and readers. */ ''}${isHost ? `<button type="button" class="cd-top" data-act="sheet" data-id="modes" tabindex="-1" aria-hidden="true">${cover(v.mode, { bare: true })}</button>` : `<span class="cd-top" aria-hidden="true">${cover(v.mode, { bare: true })}</span>`}</div>`;
  return `<section class="game-card" data-key="gamecard">${deck}
    <div class="gc-side"><span class="kicker">${t(isHost ? 'Tonight\'s game' : 'The host chose this game')}</span><b>${esc(modeTitle(v.mode))}</b><small>${esc(modePitch(v.mode))}</small><i>${esc(modeMeta(v.mode))}</i>
    ${isHost ? `<button class="btn btn-sm" data-act="sheet" data-id="modes">${t('Change game')}</button>` : ''}<a class="btn btn-sm btn-ghost" href="/guide/${esc(v.mode)}" target="_blank" rel="noopener">${glyph('scroll')}<span>${t('Read the full chapter')}</span></a></div></section>`;
}

/**
 * S3: Classic's balance panel, pinned over the rules. A meter from the town (blue) to Death (red) with a grey
 * "was" marker (the recommended setup) and a gilt "now" one, the estimated length, the learning load and the
 * count of Death. A simple heuristic: honest in direction, not exact.
 */
function classicBalance(v, tweak = {}) {
  const T = { ...v.table, ...tweak };
  const n = Math.max(5, v.players.length);
  const D = v.setup?.publicDeck?.core?.DEATH ?? v.setup?.publicDeck?.exact?.DEATH ?? Math.max(1, Math.round(n / 4));
  let x = D / n;
  if (T.bloodMoon) x += 0.03;
  if (T.finalTwoDeath) x += 0.04;
  if (T.quietFirstDay) x += 0.02;
  if (T.clues) x -= 0.03;
  x -= { once: 0, both: 0.01, nightly: 0.03 }[T.psycho ?? 'once'] ?? 0;
  const pct = Math.round(Math.max(0, Math.min(100, ((x - 0.1) / 0.32) * 100)));
  const rules = v.settings?.rules?.mode === 'random' ? v.settings.rules.count : v.settings?.rules?.selected?.length ?? 0;
  const mins = Math.round((20 + n * 3 + (T.quietFirstDay ? 5 : 0)) / 5) * 5;
  const load = Math.min(5, 2 + (v.settings?.dreams ? 1 : 0) + (rules > 1 ? 1 : 0) + (T.lovers || T.cult || T.ripper ? 1 : 0));
  return { pct, mins, load, D, n };
}
function balancePanel(v) {
  const now = classicBalance(v);
  const was = classicBalance(v, { bloodMoon: true, finalTwoDeath: false, quietFirstDay: true, clues: true, psycho: 'once' });
  const lean = now.pct - was.pct;
  const label = Math.abs(lean) < 4 ? '' : t(lean > 12 ? 'Death much stronger' : lean > 0 ? 'Death stronger' : lean < -12 ? 'The town much stronger' : 'The town stronger');
  return `<section class="balance" data-key="balance"><div class="bal-meter" aria-label="${esc(t('Balance'))}"><span class="bal-town">${t('Town')}</span><i class="bal-bar"><b class="bal-was" style="left:${was.pct}%"></b><b class="bal-now" style="left:${now.pct}%"></b></i><span class="bal-death">${t('Death')}</span></div>
    <div class="bal-nums"><span><b>${esc(th('~{n} min', { n: now.mins }))}</b><small>${t('Length, this setup')}</small></span><span><b>${now.load} / 5</b><small>${t('To learn')}</small></span><span><b>${esc(th('{d} of {n}', { d: now.D, n: now.n }))}</b><small>${t('Death')}</small></span></div>
    ${label ? `<p class="bal-effect">${esc(label)}</p>` : ''}
    <p class="small muted bal-note">${v.players.length < (MODES.classic?.min ?? 5) ? th('A preview for the smallest table ({n}). ', { n: MODES.classic?.min ?? 5 }) : ''}${t('A rough guide to this setup, not a chance of winning. Problems with the setup come first.')}</p></section>`;
}

/** S2: the recommended setup for this game and table size, as a summary; the host can return to it after changes. */
function recCard(v, isHost) {
  const r = v.rec;
  if (!r || !r.facts?.length) return '';
  // DS-023: below the game's minimum the card is a preview for the smallest table, and says so.
  const min = MODES[v.mode]?.min ?? 0;
  const short = v.players.length < min;
  return `<section class="rec-card ${r.tuned ? 'tuned' : ''}" data-key="rec"><span class="kicker">${esc(short ? tp('Setup preview: needs one more player', 'Setup preview: needs {n} more players', min - v.players.length) : r.tuned ? t('Changed by the host') : th('Recommended for {n}', { n: r.n }))}</span>${short ? `<p class="small muted">${esc(th('Shown for the smallest table, {n} players.', { n: min }))}</p>` : ''}
    <div class="rec-facts">${r.facts.map((f) => `<span class="rec-fact">${tmh(f)}</span>`).join('')}</div>
    ${isHost ? `<div class="row">${r.tuned ? `<button class="btn btn-sm" data-act="recUse">${esc(th('Use the recommended setup for {n}', { n: r.n }))}</button>` : ''}<button class="btn btn-sm btn-ghost" data-act="ltab" data-id="rules">${t('Customise')}</button></div>` : ''}</section>`;
}

/** DS-027: the last game's verdict and honours stay readable in the lobby after the table returns, until dismissed. */
function lastResultHtml(v) {
  const r = S.lastResult;
  if (!r || r.code !== v.code || r.seq !== v.gameSeq) return '';
  return `<details class="more last-result" data-key="lastres"><summary>${glyph('scroll')} ${t('Last game')}: ${esc(r.title)}</summary>
    <p class="small muted">${esc(modeTitle(r.mode))} · ${esc(r.kicker)}</p>${r.reason ? `<p>${tmh(r.reason)}</p>` : ''}
    ${r.awards?.length ? `<ul class="last-awards">${r.awards.map((a) => `<li><b>${t(a.title)}</b> · ${tmh(a.line)}</li>`).join('')}</ul>` : ''}</details>`;
}

function lobbyMain(v, me) {
  const url = `${location.origin}/r/${v.code}`;
  const isHost = !!v.host;
  const report = v.setup;
  const pick = isHost ? { act: 'seatSheet', ids: v.players.map((p) => p.id), selected: [] } : null;
  const moderated = v.moderated ? `<div class="banner blood" data-key="mod">${glyph('mentalist')}<div><b>${th('Trusted moderator: {a}', { a: v.moderatorName ?? '' })}</b><p>${t('A non-playing moderator can see every role, dream and vote.')}</p></div></div>` : '';
  const invite = `<section class="invite" data-key="invite">
      <button class="code-tiles" data-act="${isHost ? 'codeTap' : 'copy'}" data-text="${esc(url)}" aria-label="${esc(t('Copy invite link'))}">${codeTiles(v.code)}</button>
      <div class="row center">
        <button class="btn btn-sm" data-act="share" data-text="${esc(url)}">${t('Invite')}</button>
        <button class="btn btn-sm" data-act="sheet" data-id="qr">${t('Show QR')}</button>
        <a class="btn btn-sm btn-ghost" href="/board/${esc(v.code)}" target="_blank" rel="noopener">${esc(t('TV board ↗').replace('↗', '').trim())} ${glyph('out')}</a>
      </div>
    </section>`;
  const table = `${ring(v, { pick, slots: Math.max(5, v.players.length), lobby: true, center: v.mode === 'graverobbers' ? graveLobbyCenter(v) : centerFor(v), orb: v.mode === 'exorcism' ? lobbyOrb() : '', crews: v.mode === 'graverobbers' ? lobbyCrews(v) : null })}`;
  const problems = `<section class="stack" data-key="report">
      ${report.errors.map((e, i) => `<div class="banner blood" data-key="err-${i}">${glyph('dagger')}<div><p>${tmh(e)}</p></div></div>`).join('')}
      ${report.warnings.map((w, i) => `<div class="banner" data-key="warn-${i}">${glyph('scroll')}<div><p>${tmh(w)}</p></div></div>`).join('')}
    </section>`;
  const portrait = me && !me.moderator ? portraitRow(v.players.find((p) => p.id === me.id)?.avatar) : '';
  const how = v.mode === 'classic' || v.mode === 'missions' ? howItWorks(v) : '';
  if (!isHost) {
    // U5: a guest sees one screen — the game, how it works, their own face, and Ready in the dock.
    return `${head(v)}${moderated}${seatedStrip(v)}${gameCard(v, false)}${recCard(v, false)}${portrait}
      <div class="lobby-steps guest" data-key="lsteps">${how}${lobbyDeck(v, false, v.mode === 'classic' || v.mode === 'missions' ? setupSummary(v) : '')}</div>
      ${lastResultHtml(v)}${invite}${eveningHtml(v)}${problems}`;
  }
  // U4: the host's lobby in three tabs — the table, the game, the rules.
  const tab = S.ui.ltab ?? 'table';
  const tabs = `<nav class="seg ltabs" role="tablist" data-key="ltabs">${[['table', t('Table')], ['game', t('Game')], ['rules', t('Rules')]].map(([k, l]) => `<button role="tab" data-act="ltab" data-id="${k}" aria-selected="${tab === k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</nav>`;
  let body = '';
  if (tab === 'table') {
    body = `${lastResultHtml(v)}${invite}${table}<p class="small muted center-text" data-key="seathint">${t('Tap a seat to move or remove a player.')}${v.mode === 'graverobbers' && (v.settings.g?.crews ?? 'seats') === 'seats' ? ` ${t('Moving a player across the table changes their crew.')}` : ''}</p>
      ${portrait}${S.ui.botsPanel ? botsPanel(v) : ''}${eveningHtml(v, { host: true })}`;
  } else if (tab === 'game') {
    body = `${gameCard(v, true)}${recCard(v, true)}<div class="lobby-steps" data-key="lsteps">${how}${lobbyDeck(v, true, v.mode === 'classic' || v.mode === 'missions' ? setupPresets(v) : '')}</div>`;
  } else {
    body = `${v.mode === 'classic' ? balancePanel(v) : ''}<div class="lobby-steps" data-key="lsteps">${setupForm(v) ? `<section data-key="setup">${setupForm(v)}</section>` : ''}${tableSection(v, true)}${timersForm(v)}</div>`;
  }
  return `${head(v)}${moderated}${seatedStrip(v)}${tabs}${body}${problems}`;
}

// ── Portraits ──────────────────────────────────────────────────────────────
const AV_KEY = 'deadset:avatar';
function myAvatar() {
  try { const a = JSON.parse(localStorage.getItem(AV_KEY)); if (a && Object.keys(PARTS).every((k) => Number.isInteger(a[k]) && a[k] >= 0 && a[k] < PARTS[k])) return a; } catch { /* fresh */ }
  const a = randomAvatar();
  localStorage.setItem(AV_KEY, JSON.stringify(a));
  return a;
}
function portraitRow(current) {
  return `<button class="portrait-row" data-act="avatarSheet" data-key="prow">${avatarSvg(current ?? myAvatar(), 'pr-av')}<span><b>${t('Your portrait')}</b><small>${t('Tap to change how you appear at the table.')}</small></span></button>`;
}
const AV_ROWS = [['c', 'Colour'], ['e', 'Eyes'], ['m', 'Mouth'], ['h', 'Hair']];
function avatarEditor() {
  const a = myAvatar();
  return `<div class="av-editor">
    <div class="av-preview" data-key="avp-${a.c}-${a.e}-${a.m}-${a.h}">${avatarSvg(a, 'av-big')}</div>
    ${AV_ROWS.map(([k, label]) => `<div class="av-row"><span class="kicker">${t(label)}</span><div class="av-opts">${Array.from({ length: PARTS[k] }, (_, i) => {
      const sample = { ...a, [k]: i };
      const inner = k === 'c' ? `<i style="background:${COLORS[i]}"></i>` : avatarSvg(sample, 'av-mini');
      return `<button class="av-opt ${a[k] === i ? 'on' : ''}" data-act="avPart" data-k="${k}" data-v="${i}" aria-pressed="${a[k] === i}" aria-label="${esc(th('{part} option {n}', { part: t(label), n: i + 1 }))}">${inner}</button>`;
    }).join('')}</div></div>`).join('')}
    <div class="row center"><button class="btn btn-sm" data-act="avRandom">${glyph('gambler')} ${t('Surprise me')}</button><button class="btn btn-sm btn-solid" data-act="sheet">${t('Done')}</button></div>
  </div>`;
}

function saveAvatar(a) {
  localStorage.setItem(AV_KEY, JSON.stringify(a));
  uiSound('pick');
  if (V()?.phase === 'LOBBY' && V()?.me && !V().me.moderator) send('lobby.avatar', { avatar: a }, { quiet: true });
  render();
}

// ── Practice bots (hidden test mode) ───────────────────────────────────────
function botsPanel(v) {
  const bots = v.players.filter((p) => p.bot).length;
  return `<section class="panel bots-panel" data-key="bots">${glyph('bot')}<div><span class="kicker">${t('Practice bots')}</span>
    <p class="small muted">${t('Test mode: bots take seats, ready up and play on their own. They never chat.')}</p>
    <div class="row"><button class="btn btn-sm" data-act="addBots" data-n="1">+1</button><button class="btn btn-sm" data-act="addBots" data-n="4">+4</button><button class="btn btn-sm" data-act="addBots" data-n="fill10">${t('Fill to {n}', { n: 10 })}</button>
    ${bots ? `<button class="btn btn-sm btn-ghost danger" data-act="clearBots">${t('Remove bots ({n})', { n: bots })}</button>` : ''}</div></div></section>`;
}

/** The TV board's music style (shown while the score is on). */
const MUSIC_STYLES = [
  ['classic', 'Classic', 'Music boxes, bells and a slow pad'],
  ['cathedral', 'Cathedral', 'Pipe organ chorales, harpsichord and tolling bells'],
  ['neon', 'Neon Noir', 'Eighties synth pads, arpeggios and a drum machine'],
  ['abyss', 'Abyss', 'Drones, distant metal and sub-bass, with no tune at all'],
  ['lullaby', 'Lullaby', 'A wavering toy-piano waltz from the attic'],
  ['ghosttown', 'Ghost Town', 'Twangy guitar, a lone whistle and a galloping woodblock'],
  ['chiptune', '8-Bit Haunt', 'Pulse-wave tunes, fast arpeggios and noise drums'],
];
function musicRow(v, isHost) {
  if (v.table?.score === false) return '';
  const cur = v.table?.scoreTheme ?? 'classic';
  const style = MUSIC_STYLES.find(([k]) => k === cur) ?? MUSIC_STYLES[0];
  return isHost
    ? `<label class="toggle-row"><span><b>${t('Music style')}</b><small>${t(style[2])}</small></span><select class="input lang-select" data-set-str="scoreTheme" data-key="music-style">${MUSIC_STYLES.map(([k, l]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${t(l)}</option>`).join('')}</select></label>`
    : `<div class="toggle-row"><span><b>${t('Music style')}</b><small>${t(style[2])}</small></span><span class="tag">${t(style[1])}</span></div>`;
}

/** 20 · Tonight's deck, the extended pool, rule cards and table switches. */
function lobbyDeck(v, isHost, top = '') {
  if (v.mode === 'exorcism') return exorcismLobbyDeck(v, isHost, { LANGS, music: '' });
  if (v.mode === 'coffins') return coffinsLobbyDeck(v, isHost, { music: '' });
  if (v.mode === 'carnival') return carnivalLobbyDeck(v, isHost, { music: '' });
  if (v.mode === 'midnight') return midnightLobbyDeck(v, isHost, { music: '' });
  if (v.mode === 'graverobbers') return graveLobbyDeck(v, isHost, { music: '' });
  if (v.mode === 'mimic') return mimicLobbyDeck(v, isHost, { music: '' });
  if (v.mode === 'omen') return omenLobbyDeck(v, isHost, { music: '' });
  if (v.mode === 'sketches') return sketchesLobbyDeck(v, isHost, { music: '' });
  if (v.mode === 'treasure') return huntLobbyDeck(v, isHost, { music: '' });
  if (v.mode === 'ritual') return ritualLobbyDeck(v);
  if (v.mode === 'curse' || v.mode === 'fragments') return curseLobbyDeck(v, isHost, { music: '' });
  if (v.mode === 'mirror') return mirrorLobbyDeck(v, isHost, { music: '' });
  if (v.mode === 'seance') return seanceLobbyDeck(v, isHost, { music: '' });
  const s = v.settings;
  const deck = v.setup?.publicDeck;
  const preset = v.presets.find((p) => p.id === s.preset);
  const roles = Object.fromEntries((S.content?.roles ?? []).map((r) => [r.id, r]));
  const card = (id, n, cls = '') => `<button class="tarot--small dcard tarot ${roles[id]?.alignment === 'DEATH' ? 'noir' : ''} ${cls}" data-act="cardInfo" data-kind="role" data-id="${id}" data-key="ld-${id}" aria-label="${esc(roleF(id, 'name'))}">${roles[id] ? cardArt(roleEmblemId(roles[id])) : ''}<b>${esc(roleF(id, 'name'))}</b>${n > 1 ? `<i>×${n}</i>` : ''}</button>`;
  let cards = '';
  if (deck?.exact) cards = Object.entries(deck.exact).map(([id, n]) => card(id, n, roles[id]?.alignment === 'DEATH' ? 'death' : '')).join('');
  else if (deck) {
    cards = Object.entries(deck.core).filter(([, n]) => n > 0).map(([id, n]) => card(id, n, id === 'DEATH' ? 'death' : '')).join('')
      + (deck.extended ? `<button class="tarot--small dcard tarot back secret" data-act="cardInfo" data-kind="ext" data-id="${deck.extended}" data-key="ld-ext"><span class="sig">?</span><b>${t('{n} extended', { n: deck.extended })}</b></button>` : '');
  }
  if (preset.missions) return missionLobbyDeck(v, isHost, cards, top);
  const allExt = (S.content?.roles ?? []).filter((r) => r.set === 'standard' || r.set === 'full').map((r) => r.id);
  const poolIds = preset.custom ? allExt : preset.pool;
  const inPool = new Set(deck?.pool ?? (preset.custom ? s.extendedPool : preset.pool));
  const editable = isHost && preset.custom && s.deckMode !== 'exact';
  const pool = poolIds.length && !deck?.exact ? `
    <div class="row between"><span class="kicker">${deck?.extended ? t('+{n} extended, drawn secretly from', { n: deck.extended }) : t('Extended pool · used from 7 players')}</span><span class="kicker on">${t('{n} of {total}', { n: [...inPool].filter((id) => poolIds.includes(id)).length, total: poolIds.length })}</span></div>
    <div class="pool-grid">${poolIds.map((id) => {
      const on = inPool.has(id);
      const inner = `${roles[id] ? glyph(roles[id].glyph) : ''}<span>${esc(roleF(id, 'name'))}</span>`;
      return editable ? `<button class="${on ? '' : 'off'}" data-act="poolToggle" data-id="${id}" aria-pressed="${on}" data-key="pg-${id}">${inner}</button>` : `<span class="${on ? '' : 'off'}" data-key="pg-${id}">${inner}</span>`;
    }).join('')}</div>${editable ? `<p class="small muted">${t('Tap to add or remove roles from the pool.')}</p>` : ''}` : '';
  const ruleCards = s.rules.mode === 'manual'
    ? (s.rules.selected.length ? s.rules.selected.map((id) => isHost
      ? `<button class="tarot--small dcard rcard tarot edict" data-act="cardInfo" data-kind="rule" data-id="${id}" data-key="lr-${id}"><i class="ed-ini" aria-hidden="true">${esc([...ruleF(id, 'name')][0] ?? '')}</i><b>${esc(ruleF(id, 'name'))}</b><i>×</i></button>`
      : `<button class="tarot--small dcard rcard tarot edict" data-act="cardInfo" data-kind="rule" data-id="${id}" data-key="lr-${id}"><i class="ed-ini" aria-hidden="true">${esc([...ruleF(id, 'name')][0] ?? '')}</i><b>${esc(ruleF(id, 'name'))}</b></button>`).join('') : `<p class="small muted">${t('No rule cards chosen.')}</p>`)
    : Array.from({ length: s.rules.count }, (_, i) => `<button class="tarot--small dcard rcard fd tarot back" data-act="cardInfo" data-kind="ruledraw" data-id="${s.rules.count}" data-key="lr-r${i}"><span class="sig">?</span><b>${t('Drawn at start')}</b></button>`).join('') || `<p class="small muted">${t('No rule cards.')}</p>`;
  const toggle = (key, title, sub) => isHost
    ? `<label class="toggle-row"><span><b>${t(title)}</b><small>${t(sub)}</small></span><input type="checkbox" class="switch" data-set-bool="${key}" ${v.table?.[key] ? 'checked' : ''}></label>`
    : `<div class="toggle-row"><span><b>${t(title)}</b><small>${t(sub)}</small></span><span class="tag ${v.table?.[key] ? 'solid' : ''}">${t(v.table?.[key] ? 'On' : 'Off')}</span></div>`;
  const setRow = (key, title, sub) => isHost
    ? `<label class="toggle-row"><span><b>${t(title)}</b><small>${t(sub)}</small></span><input type="checkbox" class="switch" data-set-bool="${key}" ${s[key] ? 'checked' : ''}></label>`
    : `<div class="toggle-row"><span><b>${t(title)}</b><small>${t(sub)}</small></span><span class="tag ${s[key] ? 'solid' : ''}">${t(s[key] ? 'On' : 'Off')}</span></div>`;
  const tableLang = v.table?.lang ?? 'en';
  return `<section class="lobby-deck" data-key="ldeck">
    <div class="rule lstep">${t(v.players.length === 1 ? 'Tonight\'s deck · {n} player' : 'Tonight\'s deck · {n} players', { n: v.players.length })}</div>
    ${top}
    <div class="deckrow">${cards || `<p class="small muted">${t('Seat at least 5 players to see the deck.')}</p>`}</div>
    ${pool}
    <div class="rule sub">${t('Rule cards in play')}</div>
    <div class="deckrow">${ruleCards}</div>
    <div class="rule lstep">${t('Rules')}</div>
    <div class="rule sub">${t('Other sides')}</div>
    ${toggle('lovers', 'Lovers', 'Two random players fall in love. If one dies, so does the other; if they are the last two alive, they win together.')}
    ${s.deckMode === 'exact' && preset.custom ? `<p class="small muted">${t('With "Choose every role", add the Cult Leader or the Ripper with the role counters.')}</p>` : `${toggle('cult', 'The Cult', 'A Cult Leader recruits one player each night. The Cult wins when it outnumbers everyone else.')}
    ${toggle('ripper', 'The Ripper', 'A lone killer strikes each night and wins as the last one standing.')}`}
    <div class="rule sub">${t('Twists')}</div>
    ${toggle('clues', 'Clues', 'Rarely, at dawn, one or two players find a true hint about Death\'s team.')}
    ${v.table?.clues ? (isHost ? `<label class="toggle-row sub"><span><b>${t('How often')}</b></span><select class="input lang-select" data-act-change="clueOdds">${[[1, 'Rare'], [2, 'Uncommon'], [3, 'Common']].map(([n, l]) => `<option value="${n}" ${v.table.clueOdds === n ? 'selected' : ''}>${t(l)}</option>`).join('')}</select></label>` : `<div class="toggle-row sub"><span><b>${t('How often')}</b></span><span class="tag">${t(['', 'Rare', 'Uncommon', 'Common'][v.table.clueOdds] ?? 'Rare')}</span></div>`) : ''}
    ${isHost ? `<label class="toggle-row"><span><b>${t('Coin-toss tiebreak')}</b><small>${t('A tied vote is settled by a coin toss instead of sparing everyone.')}</small></span><input type="checkbox" class="switch" data-act-change="tieBreak" ${v.table?.tieBreak === 'coin' ? 'checked' : ''}></label>`
      : `<div class="toggle-row"><span><b>${t('Coin-toss tiebreak')}</b><small>${t('A tied vote is settled by a coin toss instead of sparing everyone.')}</small></span><span class="tag ${v.table?.tieBreak === 'coin' ? 'solid' : ''}">${t(v.table?.tieBreak === 'coin' ? 'On' : 'Off')}</span></div>`}
    ${toggle('bloodMoon', 'Blood Moon', 'After two nights in a row without a death, no protection holds for a night.')}
    ${toggle('quietFirstDay', 'A quiet first day', 'Day 1 is for talking only: no nominations and no vote.')}
    ${(() => { const cur = v.table?.psycho ?? 'once'; const opts = [['once', 'Once per game'], ['both', 'One Mute and one No Vote'], ['nightly', 'Every night']]; const sub = 'How often the Psycho may mark a player.';
      return isHost ? `<label class="toggle-row"><span><b>${esc(roleF('PSYCHO', 'name'))}</b><small>${t(sub)}</small></span><select class="input lang-select" data-set-str="psycho" data-key="psycho-sel">${opts.map(([k, l]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${t(l)}</option>`).join('')}</select></label>`
        : `<div class="toggle-row"><span><b>${esc(roleF('PSYCHO', 'name'))}</b><small>${t(sub)}</small></span><span class="tag">${t(opts.find(([k]) => k === cur)[1])}</span></div>`; })()}
    ${toggle('finalTwoDeath', 'Death wins in the final two', 'If a Death is among the last two players alive, Death wins at once.')}
    ${toggle('threads', 'Threads of suspicion', 'Draws who accused whom across the table')}
  </section>`;
}

/** Lobby deck and switches for Dead Set: Missions. */
function missionLobbyDeck(v, isHost, cards, top = '') {
  const s = v.settings;
  const on = { BELIEVER: true, CHARLATAN: true, VEILED: false, STRAY: false, UNDERTAKER: false, M_JESTER: false, ...(s.mRoles || {}) };
  const n = v.players.length;
  const sizes = S.content?.missionSizes?.[n];
  const roleRow = (id, sub) => isHost
    ? `<label class="toggle-row"><span><b>${esc(roleF(id, 'name'))}</b><small>${t(sub)}</small></span><input type="checkbox" class="switch" data-act-change="mRole" data-id="${id}" ${on[id] ? 'checked' : ''}></label>`
    : `<div class="toggle-row"><span><b>${esc(roleF(id, 'name'))}</b><small>${t(sub)}</small></span><span class="tag ${on[id] ? 'solid' : ''}">${t(on[id] ? 'On' : 'Off')}</span></div>`;
  const toggle = (key, title, sub) => isHost
    ? `<label class="toggle-row"><span><b>${t(title)}</b><small>${t(sub)}</small></span><input type="checkbox" class="switch" data-set-bool="${key}" ${v.table?.[key] ? 'checked' : ''}></label>`
    : `<div class="toggle-row"><span><b>${t(title)}</b><small>${t(sub)}</small></span><span class="tag ${v.table?.[key] ? 'solid' : ''}">${t(v.table?.[key] ? 'On' : 'Off')}</span></div>`;
  const select = (act, value, opts, title, sub) => isHost
    ? `<label class="toggle-row"><span><b>${t(title)}</b>${sub ? `<small>${t(sub)}</small>` : ''}</span><select class="input lang-select" data-act-change="${act}">${opts.map(([k, l]) => `<option value="${k}" ${value === k ? 'selected' : ''}>${t(l)}</option>`).join('')}</select></label>`
    : `<div class="toggle-row"><span><b>${t(title)}</b>${sub ? `<small>${t(sub)}</small>` : ''}</span><span class="tag">${t(opts.find(([k]) => k === value)?.[1] ?? '')}</span></div>`;
  const setRow = (key, title, sub) => isHost
    ? `<label class="toggle-row"><span><b>${t(title)}</b><small>${t(sub)}</small></span><input type="checkbox" class="switch" data-set-bool="${key}" ${s[key] ? 'checked' : ''}></label>`
    : `<div class="toggle-row"><span><b>${t(title)}</b><small>${t(sub)}</small></span><span class="tag ${s[key] ? 'solid' : ''}">${t(s[key] ? 'On' : 'Off')}</span></div>`;
  const tableLang = v.table?.lang ?? 'en';
  return `<section class="lobby-deck" data-key="ldeck">
    <div class="rule lstep">${t(n === 1 ? 'Tonight\'s deck · {n} player' : 'Tonight\'s deck · {n} players', { n })}</div>
    ${top}
    <div class="deckrow">${cards || `<p class="small muted">${t('Seat 5 to 12 players to see the deck.')}</p>`}</div>
    ${sizes ? `<p class="small muted" data-key="msizes">${th('Team sizes for missions 1–5: {sizes}.', { sizes: sizes.join(' · ') })}${n >= 7 ? ` ${t('Mission 4 needs two Sabotage cards to fail.')}` : ''}</p>` : ''}
    <div class="rule lstep">${t('Rules')}</div>
    <div class="rule sub">${t('Roles')}</div>
    <p class="small muted">${t('Every table has a Medium and a Reaper. Empty seats are Companions and Shades.')}</p>
    ${roleRow('BELIEVER', 'Sees the Medium and the Charlatan as two candles.')}
    ${roleRow('CHARLATAN', 'Death: looks like the Medium to the Believer.')}
    ${roleRow('VEILED', 'Death: hidden from the Medium.')}
    ${roleRow('STRAY', 'Death: unknown to the rest of Death, and blind to them.')}
    ${roleRow('UNDERTAKER', 'Living: learns how many Death players were on each failed team.')}
    ${roleRow('M_JESTER', 'Plays for itself: wins if named in the Last Stand or by the Reaper. From 7 players.')}
    ${setRow('twins', 'Twins', 'Two Living players who know each other.')}
    <div class="rule sub">${t('Twists')}</div>
    ${setRow('sideMissions', 'Side Missions', 'Everyone gets a secret personal objective. Complete it and your Last Stand vote counts double; fail it and it counts half.')}
    ${select('leaderMode', s.leaderMode ?? 'next', [['next', 'Next in line'], ['choose', 'Chosen by the last leader']], 'Next Mission Leader', 'After a mission, the lantern goes to the next player in line, or the last leader hands it to someone who has not led a mission yet.')}
    ${select('missionCards', s.missionCards ?? 1, [[0, 'Off'], [1, 'Rare'], [2, 'Sometimes']], 'Mission cards', 'Most missions are Regular. Sometimes a card changes the team, the vote or the reveal.')}
    ${toggle('clues', 'Clues', 'Rarely, at dawn, one or two players find a true hint about Death\'s team.')}
    ${v.table?.clues ? select('clueOdds', v.table.clueOdds, [[1, 'Rare'], [2, 'Uncommon'], [3, 'Common']], 'How often', '') : ''}
  </section>`;
}

/** The top-line choice: classic Dead Set or Dead Set: Missions. Everything below follows it. */
function setupSummary(v) {
  const s = v.settings;
  const preset = v.presets.find((p) => p.id === s.preset);
  const ruleNames = (ids) => ids.map((id) => esc(ruleF(id, 'name'))).join(', ');
  return `<div class="stack">
    <div class="preset" aria-pressed="true" style="cursor:default"><b>${esc(presetF(preset.id, 'name'))}</b><small>${esc(presetF(preset.id, 'blurb'))}</small></div>
    <div class="pill-row">
      ${preset.missions ? `<span class="tag">${t(['No mission cards', 'Mission cards: rare', 'Mission cards: sometimes'][s.missionCards ?? 1])}</span>` : `<span class="tag">${s.rules.mode === 'random' ? t(s.rules.count === 1 ? '{n} random rule card' : '{n} random rule cards', { n: s.rules.count }) : ruleNames(s.rules.selected) || t('No rule cards')}</span>
      <span class="tag">${t(s.dreams ? 'Dreams on' : 'No dreams')}</span>`}
      <span class="tag">${t(s.transport === 'remote' ? 'Remote · chat' : 'Same room')}</span>
      ${s.scenario.mode === 'manual' ? `<span class="tag">${esc(s.scenario.who)}</span>` : ''}
    </div>
    <p class="muted small">${t('Tap <b>Ready</b> when you\'ve read the setup. The host starts the match.')}</p>
  </div>`;
}

/** The deck step's own controls (Classic): the preset, a custom deck, Dreams and the Doomsday day. */
function setupPresets(v) {
  const s = v.settings;
  const preset = v.presets.find((p) => p.id === s.preset);
  const rules = (S.content?.rules ?? []).filter((r) => preset.ruleIds.includes(r.id));
  if (v.mode !== 'classic' && v.mode !== 'missions') return '';
  return `<div class="stack" style="gap:18px">
    ${preset.missions ? '' : `<div class="carousel" data-key="presets">${v.presets.filter((p) => !p.missions && !p.exorcism && !p.coffins && !p.carnival && !p.midnight && !p.seance && !p.graverobbers && !p.mimic && !p.omen && !p.mirror && !p.sketches && !p.curse && !p.fragments && !p.treasure && !p.ritual).map((p) => `<button class="preset" data-act="preset" data-id="${p.id}" aria-pressed="${s.preset === p.id}" data-key="pr-${p.id}"><b>${esc(presetF(p.id, 'name'))}</b>${p.recommended ? `<span class="tag solid">${t('Best first game')}</span>` : ''}<small>${esc(presetF(p.id, 'blurb'))}</small><span class="kicker">${t('{a}–{b} players', { a: p.min, b: p.max })}</span></button>`).join('')}</div>`}

    ${preset.custom ? `<details class="more" data-key="d-custom" open><summary>${t('Custom deck')}</summary><div>
      <label class="toggle-row"><span><b>${t('Dreams')}</b><small>${t('Everyone draws a Dream card each night.')}</small></span><input type="checkbox" class="switch" data-set-bool="dreams" ${s.dreams ? 'checked' : ''}></label>
      <label class="toggle-row"><span><b>${t('Doomsday Clock')}</b><small>${t('Death wins if nobody has won when the final Day closes.')}</small></span><input type="checkbox" class="switch" data-set-bool="doomsday" ${s.doomsday ? 'checked' : ''}></label>
      ${customDeckEditor(v)}
      ${s.dreams ? dreamWeightsEditor(v) : ''}
    </div></details>` : ''}
    ${preset.id === 'classic' ? `<label class="toggle-row"><span><b>${t('Simplified Dreams')}</b><small>${t('Off by default for teaching games.')}</small></span><input type="checkbox" class="switch" data-set-bool="dreams" ${s.dreams ? 'checked' : ''}></label>` : ''}
    ${preset.id === 'doomsday' || (preset.custom && s.doomsday) ? `<label class="field"><span>${t('Doomsday after Day')}</span><select class="input" data-set="doomsdayDays">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<option ${s.doomsdayDays === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
  </div>`;
}

/** The Rules step's controls after the switches (Classic, Missions): rule cards, the story, house rules. */
function setupForm(v) {
  const s = v.settings;
  const preset = v.presets.find((p) => p.id === s.preset);
  const rules = (S.content?.rules ?? []).filter((r) => preset.ruleIds.includes(r.id));
  if (v.mode !== 'classic' && v.mode !== 'missions') return '';
  return `<div class="stack" style="gap:18px">
    <details class="more ${preset.missions ? 'hidden' : ''}" data-key="d-rules" open><summary>${t('Rule cards')}</summary><div>
      ${preset.rulesMax === 0 ? '' : `<div class="seg" role="group"><button data-act="rulesMode" data-mode="random" aria-pressed="${s.rules.mode === 'random'}">${t('Draw at random')}</button><button data-act="rulesMode" data-mode="manual" aria-pressed="${s.rules.mode === 'manual'}">${t('Choose')}</button></div>`}
      ${s.rules.mode === 'random' ? `<div class="stepper"><span>${t('How many')}</span>${range(preset.rulesMin, preset.rulesMax).map((n) => `<button data-act="ruleCount" data-n="${n}" aria-pressed="${s.rules.count === n}">${n}</button>`).join('')}</div><small class="muted small">${t('Drawn secretly when the match starts.')}</small>`
        : `<div class="rule-grid">${rules.map((r) => `<label class="check"><input type="checkbox" data-act-change="rule" data-id="${r.id}" ${s.rules.selected.includes(r.id) ? 'checked' : ''}><span><b>${esc(ruleF(r.id, 'name'))}</b><small>${esc(ruleF(r.id, 'text'))}</small></span></label>`).join('')}</div><small class="muted small">${t('Choose {a}–{b}.', { a: preset.rulesMin, b: preset.rulesMax })}</small>`}
    </div></details>

    <details class="more" data-key="d-story"><summary>${t('Story · WHO / WHERE / WHY')}</summary><div>
      <div class="seg" role="group"><button data-act="scenMode" data-mode="random" aria-pressed="${s.scenario.mode === 'random'}">${t('Random')}</button><button data-act="scenMode" data-mode="manual" aria-pressed="${s.scenario.mode === 'manual'}">${t('Write our own')}</button></div>
      ${s.scenario.mode === 'manual' ? ['who', 'where', 'why'].map((k) => `<label class="field"><span>${t(k.toUpperCase())}</span><input class="input" maxlength="80" data-set-text="scenario.${k}" value="${esc(s.scenario[k])}" placeholder="${esc(scen(k.toUpperCase(), { who: 'Lost Tourists', where: 'a Haunted Mansion', why: 'Solve a Murder' }[k]))}"></label>`).join('') : `<p class="small muted">${t('Pure storytelling. It never changes the rules.')}</p>`}
    </div></details>

    ${preset.missions ? '' : `<div class="stack tight" data-key="c-house">
      <label class="toggle-row"><span><b>${t('Reveal roles on death')}</b><small>${t('Never with the Hidden Roles card.')}</small></span><input type="checkbox" class="switch" data-set-bool="revealOnDeath" ${s.revealOnDeath ? 'checked' : ''}></label>
      <label class="toggle-row"><span><b>${t('Reveal every role at the end')}</b></span><input type="checkbox" class="switch" data-set-bool="endReveal" ${s.endReveal ? 'checked' : ''}></label>
      <label class="toggle-row"><span><b>${t('Allow self-nomination')}</b></span><input type="checkbox" class="switch" data-set-bool="selfNomination" ${s.selfNomination ? 'checked' : ''}></label>
      <label class="toggle-row"><span><b>${t('Nominees may vote for themselves')}</b></span><input type="checkbox" class="switch" data-set-bool="selfVote" ${s.selfVote ? 'checked' : ''}></label></div>`}
  </div>`;
}

/** Timers (C7): the last lobby section, collapsed, for every mode. */
function timersForm(v) {
  const s = v.settings;
  const tm8 = s.timers;
  const OPTS = [0, 15, 30, 45, 60, 90, 120, 180, 300, 600];
  const timer = (key, label) => `<label class="field"><span>${t(label)}</span><select class="input" data-set="timers.${key}">
      ${OPTS.map((n) => `<option value="${n}" ${tm8[key] === n ? 'selected' : ''}>${n === 0 ? t('Untimed') : n < 60 ? t('{n} s', { n }) : t('{n} min', { n: n / 60 })}</option>`).join('')}
      ${OPTS.includes(tm8[key]) ? '' : `<option selected value="${tm8[key]}">${t('{n} s', { n: tm8[key] })}</option>`}</select></label>`;
  const rows = {
    omen: () => `${timer('oShow', 'The wheel shows its start')}${timer('oSecret', 'Predict and turn')}${timer('oReveal', 'The reveal')}`,
    mirror: () => `${timer('wTalk', 'Talking it over')}${timer('wChoose', 'Sealing the ballots')}${timer('wReveal', 'The reveal')}`,
    curse: () => `${timer('uBrief', 'Before the clock')}${timer('uEnd', 'After each curse')}`,
    fragments: () => `${timer('uBrief', 'Before the clock')}${timer('uEnd', 'After each curse')}`,
    treasure: () => `${timer('hChoice', 'Deeper or climb out')}${timer('hTally', 'Between expeditions')}`,
    ritual: () => `${timer('rCouncil', 'The council')}${timer('rPick', 'The Conductor\'s last call')}${timer('rLay', 'Laying the stones')}${timer('rResult', 'After each rite')}`,
    sketches: () => `${timer('dWord', 'Reading the word')}${timer('dTurn', 'Each stroke')}${timer('dVote', 'Pointing at the Forger')}${timer('dGuess', 'The Forger\'s guess')}${timer('dReveal', 'The reveal')}`,
    mimic: () => `${timer('qIntro', 'Looking at your card')}${timer('qRound', 'The questions')}${timer('qVote', 'Each accusation vote')}${timer('qGuess', 'The Mimic\'s guess')}${timer('qFinal', 'The final vote')}`,
    graverobbers: () => `${timer('gIntro', 'Meeting your crew')}${timer('gSign', 'The sign')}${timer('gVote', 'Each vote')}`,
    seance: () => `${timer('sIntro', 'Looking at your role')}${timer('sVision', 'Visions')}${timer('sHands', 'Hands')}${timer('sName', 'The naming')}`,
    midnight: () => `${timer('nDeal', 'Looking at your card')}${timer('nStep', 'Each night step')}${timer('nDay', 'Discussion')}${timer('nVote', 'The vote')}`,
    carnival: () => `${timer('kTurn', 'Each turn')}${timer('kChallenge', 'Challenges')}${timer('kPower', 'Power picks')}${timer('kLook', 'Looking at a mask')}`,
    coffins: () => `${timer('cBury', 'Burial')}${timer('cTurn', 'Each turn')}${timer('cBid', 'Each bid')}${timer('cDig', 'Each dig pick')}${timer('cWager', 'Ghost wagers')}`,
    exorcism: () => `${timer('xClue', 'Each speaker')}${timer('xDiscuss', 'Discussion')}${timer('xVote', 'Voting')}${timer('xGuess', 'The Demon\'s guess')}`,
    missions: () => `${timer('proposal', 'Proposal')}${timer('teamVote', 'Team vote')}${timer('mission', 'Mission')}${timer('interlude', 'Night interlude')}${timer('lastStand', 'Last Stand')}${timer('reckoning', 'Reckoning')}`,
    classic: () => `${timer('morning', 'Morning')}${timer('discussion', 'Discussion')}${timer('defense', 'Defence (each)')}${timer('voting', 'Voting')}${timer('night', 'Night')}${timer('retaliation', 'Final act')}`,
  };
  const note = v.mode === 'classic' ? `<p class="small muted">${t(s.dreams ? 'Each night opens with a fifteen-second nightfall: everyone reads their Dream before actions begin.' : 'Each night opens with a five-second nightfall before actions begin.')}</p>` : '';
  return `<details class="more" data-key="d-timers"><summary class="lstep">${t('Timers')}</summary><div><div class="grid2">${(rows[v.mode] ?? rows.classic)()}</div>${note}</div></details>`;
}

/** How it works (C7) for the two modes that had no explainer; every other mode draws its own. */
function howItWorks(v) {
  const steps = v.mode === 'missions' ? [
    ['mission', t('The proposal'), t('The Mission Leader picks a team; everyone votes Approve or Reject in secret.')],
    ['maskedvote', t('The mission'), t('Each team member secretly plays a card. Death may play Sabotage; one Sabotage fails the mission.')],
    ['lantern', t('The night interlude'), t('After missions 2, 3 and 4 the Candle holder learns one player\'s side.')],
    ['crown', t('The end'), t('Three successes or three failures decide it: then the Reaper names the Medium, or the table names Death.')],
  ] : [
    ['death', t('Hidden roles'), t('Everyone gets a secret role. Death\'s team knows each other; the town does not.')],
    ['moon', t('Night'), t('Death chooses a victim, while other roles protect, look or meddle.')],
    ['sun', t('Day'), t('Talk it over, accuse, defend, then vote in a secret ballot.')],
    ['crown', t('Winning'), t('The town wins when no Death is left alive; Death wins when it outnumbers everyone else.')],
  ];
  return explainer(t(v.mode === 'missions' ? 'How Missions works' : 'How Dead Set works'), steps, glyph, `how-${v.mode}`);
}

/**
 * The table (C7): the same section in every mode. Table language; music (the score switch and its style in
 * one row); location backdrops where the mode deals a story; Same room / Remote only where remote play changes
 * something.
 */
function tableSection(v, isHost) {
  const s = v.settings;
  const info = MODES[v.mode] ?? MODES.classic;
  const tableLang = v.table?.lang ?? 'en';
  const lang = isHost
    ? `<label class="toggle-row"><span><b>${t('Table language')}</b><small>${t('The default for everyone. Each player can still pick their own.')}</small></span><select class="input lang-select" data-act-change="tableLang">${LANGS.map((l) => `<option value="${l.code}" ${tableLang === l.code ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>`
    : `<div class="toggle-row"><span><b>${t('Table language')}</b><small>${t('Set by the host. You can pick your own above.')}</small></span><span class="tag">${esc(LANGS.find((l) => l.code === tableLang)?.name ?? tableLang)}</span></div>`;
  const on = v.table?.score !== false;
  const cur = v.table?.scoreTheme ?? 'classic';
  const style = MUSIC_STYLES.find(([k]) => k === cur) ?? MUSIC_STYLES[0];
  const music = isHost
    ? `<div class="toggle-row music-row"><span><b>${t('Atmospheric score')}</b><small>${t(on ? style[2] : 'Music and effects play on the TV board')}</small></span>
        ${on ? `<select class="input lang-select" data-set-str="scoreTheme" data-key="music-style" aria-label="${esc(t('Music style'))}">${MUSIC_STYLES.map(([k, l]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${t(l)}</option>`).join('')}</select>` : ''}
        <input type="checkbox" class="switch" data-set-bool="score" ${on ? 'checked' : ''} aria-label="${esc(t('Atmospheric score'))}"></div>`
    : `<div class="toggle-row"><span><b>${t('Atmospheric score')}</b><small>${t(on ? style[2] : 'Music and effects play on the TV board')}</small></span><span class="tag ${on ? 'solid' : ''}">${on ? t(style[1]) : t('Off')}</span></div>`;
  // P3: the pace. Brisk shortens every shared scene and keeps turn-level events on the table.
  const brisk = v.table?.pace === 'brisk';
  const paceSub = t(brisk ? 'Shorter scenes, for a table that knows the game.' : 'Every scene plays in full.');
  const pace = isHost
    ? `<div class="toggle-row"><span><b>${t('Pace')}</b><small>${paceSub}</small></span><div class="seg" role="group" aria-label="${esc(t('Pace'))}"><button data-act="pace" data-id="cinematic" aria-pressed="${!brisk}">${t('Cinematic')}</button><button data-act="pace" data-id="brisk" aria-pressed="${brisk}">${t('Brisk')}</button></div></div>`
    : `<div class="toggle-row"><span><b>${t('Pace')}</b><small>${paceSub}</small></span><span class="tag ${brisk ? 'solid' : ''}">${t(brisk ? 'Brisk' : 'Cinematic')}</span></div>`;
  const backdrops = info.story ? (isHost
    ? `<label class="toggle-row"><span><b>${t('Location backdrops')}</b><small>${t('The TV board shows a scene for the story\'s WHERE card.')}</small></span><input type="checkbox" class="switch" data-set-bool="backdrops" ${v.table?.backdrops ? 'checked' : ''}></label>`
    : `<div class="toggle-row"><span><b>${t('Location backdrops')}</b><small>${t('The TV board shows a scene for the story\'s WHERE card.')}</small></span><span class="tag ${v.table?.backdrops ? 'solid' : ''}">${t(v.table?.backdrops ? 'On' : 'Off')}</span></div>`) : '';
  const transport = info.remote && isHost ? `<div class="seg" role="group"><button data-act="transport" data-mode="in-person" aria-pressed="${s.transport === 'in-person'}">${t('Same room')}</button><button data-act="transport" data-mode="remote" aria-pressed="${s.transport === 'remote'}">${t('Remote · chat')}</button></div>` : '';
  return `<section class="lobby-table" data-key="ltable"><div class="rule lstep">${t('The table')}</div>${v.mode === 'exorcism' ? '' : lang}${music}${pace}${backdrops}${transport}</section>`;
}
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

const SUGGESTION_LABEL = {
  steady: ['Steady', 'Dependable powers. No conversions, no lone winners.'],
  sharp: ['Sharp eyes', 'More information and protection for the town.'],
  wild: ['Wild night', 'The whole deck, swings and all.'],
};
const CLASSIC_SETS = ['core', 'standard', 'full', 'side'];
const ROLE_GROUPS = [['Death', (r) => r.alignment === 'DEATH' && CLASSIC_SETS.includes(r.set)], ['Core', (r) => r.set === 'core' && r.alignment !== 'DEATH'], ['Standard', (r) => r.set === 'standard'], ['Full Deck', (r) => r.set === 'full'], ['Other sides', (r) => r.set === 'side']];

/** Custom deck: automatic (by player count) or exact role counters, plus suggestions. */
function customDeckEditor(v) {
  const s = v.settings;
  const exact = s.deckMode === 'exact';
  const n = v.players.length;
  const counts = s.customRoles || {};
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const deaths = Object.entries(counts).filter(([id]) => id === 'DEATH').reduce((a, [, c]) => a + c, 0);
  const all = S.content?.roles ?? [];
  const sugg = v.setup?.suggestions ?? [];
  const chipList = (roles) => Object.entries(roles).map(([id, c]) => `<span class="sg-role ${id === 'DEATH' ? 'death' : ''}">${glyph(all.find((r) => r.id === id)?.glyph ?? 'scroll')}${esc(roleF(id, 'name'))}${c > 1 ? `<i>×${c}</i>` : ''}</span>`).join('');
  const suggestions = sugg.length ? `<div class="row between"><span class="kicker">${t('Suggested for {n} players', { n })}</span><button class="chip" data-act="reshuffleSuggest">${glyph('gambler')}<span>${t('Shuffle')}</span></button></div>
    <div class="sugg" data-key="sugg">${sugg.map((g) => `<div class="sg" data-key="sg-${g.key}"><div class="sg-head"><b>${t(SUGGESTION_LABEL[g.key][0])}</b><button class="btn btn-sm" data-act="useSuggestion" data-id="${g.key}">${t('Use this')}</button></div><small>${t(SUGGESTION_LABEL[g.key][1])}</small><div class="sg-roles">${chipList(g.roles)}</div></div>`).join('')}</div>` : '';
  const counter = (r) => {
    const c = counts[r.id] || 0;
    return `<div class="rc ${c ? 'on' : ''} ${r.alignment === 'DEATH' ? 'death' : ''}" data-key="rc-${r.id}">
      <span class="rc-name">${glyph(r.glyph)}<span><b>${esc(roleF(r.id, 'name'))}</b><small>${esc(roleF(r.id, 'summary'))}</small></span></span>
      <span class="rc-ctl"><button data-act="roleCount" data-id="${r.id}" data-d="-1" ${c ? '' : 'disabled'} aria-label="${esc(t('Fewer: {x}', { x: roleF(r.id, 'name') }))}">−</button><b>${c}</b><button data-act="roleCount" data-id="${r.id}" data-d="1" aria-label="${esc(t('More: {x}', { x: roleF(r.id, 'name') }))}">+</button></span>
    </div>`;
  };
  const status = total === n ? 'ok' : 'off';
  return `<div class="seg" role="group"><button data-act="deckMode" data-mode="auto" aria-pressed="${!exact}">${t('Automatic deck')}</button><button data-act="deckMode" data-mode="exact" aria-pressed="${exact}">${t('Choose every role')}</button></div>
    <p class="small muted">${t(exact ? 'Set how many of each role are dealt. The total must match the players seated.' : 'Roles scale with the player count; extended seats come from the pool below.')}</p>
    ${suggestions}
    ${exact ? `<div class="rc-sum ${status}" data-key="rcsum"><b>${t('{n} of {total} seats filled', { n: total, total: n })}</b><span>${t('Death {a} · Others {b}', { a: deaths, b: total - deaths })}</span></div>
      ${ROLE_GROUPS.map(([label, f]) => { const list = all.filter(f); return list.length ? `<div class="rule">${t(label)}</div><div class="rc-grid">${list.map(counter).join('')}</div>` : ''; }).join('')}` : ''}`;
}

const WEIGHT_LABEL = ['Off', 'Rare', 'Uncommon', 'Common', 'Frequent'];
/** Custom Dream frequencies: a five-step scale per Dream. */
function dreamWeightsEditor(v) {
  const w = v.settings.dreamWeights || {};
  return `<div class="rule">${t('Dream frequency')}</div>
    <p class="small muted">${t('How often each Dream is drawn. Insomnia never appears more than twice in a match.')}</p>
    <div class="dw" data-key="dw">${(S.content?.dreams ?? []).map((d) => `<div class="dw-row" data-key="dw-${d.id}"><span class="dw-name">${dreamGlyph(d.id)}<b>${esc(dreamF(d.id, 'name'))}</b></span>
      <div class="seg dw-seg" role="group">${WEIGHT_LABEL.map((l, i) => `<button data-act="dreamWeight" data-id="${d.id}" data-w="${i}" aria-pressed="${(w[d.id] ?? 3) === i}">${t(l)}</button>`).join('')}</div></div>`).join('')}</div>`;
}

// ── Role card ──────────────────────────────────────────────────────────────
function roleCardHtml(role, { align = null, flipKey = 'role', flipped = null, mini = false } = {}) {
  if (!role) return '';
  const a = align ?? role.alignment;
  const isFlipped = flipped ?? !!S.ui.flipped[flipKey];
  // The Death team's own card is vellum like every other (same brightness across the table); only its ink is red.
  const rubric = a === 'DEATH' ? 'rubric' : '';
  if (mini) {
    return `<button class="role-mini" data-act="sheet" data-id="role" data-key="rolemini"><span class="tarot tarot--thumb ${rubric}">${cardArt(roleEmblemId(role))}</span><span><b>${esc(roleF(role.id, 'name'))}</b><small>${esc(roleF(role.id, 'summary'))}</small></span></button>`;
  }
  return `<div class="card-stage" data-key="stage-${flipKey}">
    <button class="flipcard ${isFlipped ? 'flipped' : ''}" data-act="flip" data-key="${flipKey}" data-tilt aria-label="${isFlipped ? esc(t('Your role: {x}', { x: roleF(role.id, 'name') })) : esc(t('Turn over your role card'))}">
      <span class="face back tarot back" ${isFlipped ? 'aria-hidden="true"' : ''}><span class="sig" aria-hidden="true">DS</span><span class="hint kicker">${t('Tap to turn over')}</span></span>
      ${/* DS-010: a face-down card holds nothing; the face is drawn when it turns */ ''}<span class="face front tarot ${isFlipped ? rubric : ''} ${isFlipped ? inkOnce(`card-${flipKey}`) : ''}" ${isFlipped ? '' : 'aria-hidden="true"'}>${isFlipped ? `
        <span class="arc-num">${esc(roleNumber(role, t))}</span>
        ${cardArt(roleEmblemId(role))}
        <span class="nm">${esc(roleF(role.id, 'name'))}</span>
        ${roleF(role.id, 'alias') ? `<span class="arc-alias">${th('also called {x}', { x: roleF(role.id, 'alias') })}</span>` : ''}
        <span class="sum">${esc(roleF(role.id, 'summary'))}</span>
        <span class="arc-fac">${esc(ALIGN[a] ?? '')} · ${esc(roleF(role.id, 'when'))}</span>
        <span class="shine" aria-hidden="true"></span>` : ''}
      </span>
    </button></div>`;
}

/** VIII: words that are yours ink in the first time you see them, then stay dry. */
function inkOnce(key) {
  const k = `${V()?.gameSeq ?? 0}:${key}`;
  if ((S.inked ??= new Set()).has(k)) return '';
  setTimeout(() => S.inked.add(k), 1600);
  return 'ink-face';
}

function roleNotes(me) {
  return `<div class="stack" style="gap:10px">
    <p class="muted small">${esc(roleF(me.role.id, 'detail'))}</p>
    ${me.originalRole ? `<p class="small muted">${th('You began as {x}.', { x: roleF(me.originalRole.id, 'name') })}</p>` : ''}
    ${me.alignment === 'DEATH' && me.role.id !== 'DEATH' ? `<p class="blood small">${t('You are Death-aligned.')}</p>` : ''}
    ${me.mimicPowerless ? `<p class="small muted">${t('Your copy failed: you are a powerless Mimic.')}</p>` : ''}
    ${Object.values(me.charges || {}).map((n) => `<p class="small muted">${t(n > 0 ? 'One use remaining.' : 'Your once-per-game power is spent.')}</p>`).join('')}
    ${teammates(me)}
  </div>`;
}

function teammates(me) {
  if (V()?.mode === 'missions') return knowledgeHtml(me);
  const extra = `${me.lover ? `<div class="panel tight love-panel">${glyph('heart')}<div><span class="kicker">${t('Your love')}</span><p>${th('You are in love with <b>{name}</b>. If one of you dies, so does the other. If you two are the last alive, you win together.', { name: me.lover.name })}</p></div></div>` : ''}${me.cultmates ? `<div class="panel tight cult-panel"><span class="kicker">${t('The Cult')}</span><p>${me.cultmates.length ? esc(me.cultmates.map((x) => x.name).join(', ')) : t('No other members yet.')}</p></div>` : ''}`;
  return deathTeam(me) + extra;
}
function deathTeam(me) {
  if (me.teammates) return `<div class="panel tight seal"><span class="kicker blood">${t('Your Death team')}</span>${me.teammates.length ? `<p>${me.teammates.map((x) => esc(x.name)).join(', ')}</p>` : `<p>${t('You are alone. Every kill is your call.')}</p>`}</div>`;
  if (me.joinsTeamNight) return `<div class="panel tight seal"><span class="kicker blood">${t('Death team')}</span><p>${t('You join the Death team room on Night {n}.', { n: roman(me.joinsTeamNight) })}</p></div>`;
  return '';
}

// ── Night 0 ────────────────────────────────────────────────────────────────
function revealMain(v, me) {
  const key = `n0-${v.phaseId}`;
  return `${head(v)}
    ${me.acknowledged ? `<p class="muted center-text" data-key="n0hint">${waitText(v)}</p>` : ''}
    ${roleCardHtml(me.role, { align: me.alignment, flipKey: key })}
    ${S.ui.flipped[key] ? `<div data-key="n0notes" class="rise-in">${roleNotes(me)}</div>` : ''}
    ${chips(v)}`;
}

// ── Day ────────────────────────────────────────────────────────────────────
function dayMain(v, me) {
  const { ctx, pick } = activePick(v);
  let stage = '';
  if (v.phase === 'DAY_PREP') stage = morningStage(v);
  if (v.phase === 'DAY_DISCUSSION') stage = discussionStage(v);
  if (v.phase === 'DAY_DEFENSE') stage = defenseStage(v, me);
  if (v.phase === 'DAY_VOTING') stage = votingStage(v);
  if (v.phase === 'DAY_RESOLVING') stage = v.action.type === 'retaliate' ? `<p class="center-text blood" data-key="ret">${t('You were sentenced. You may take one living non-Death player with you.')}</p>` : `<p class="center-text muted" data-key="ret">${t('The condemned is making a final choice…')}</p>`;
  return `${head(v)}
    ${statusBanners(v, me)}
    ${ruleRibbon(v, me)}
    ${pickTabs(ctx, pick)}
    ${ring(v, { pick, center: centerFor(v, pick), marks: openBallotMarks(v) })}
    ${stage}
    ${chatBlock(v)}
    ${chips(v)}`;
}

/** 17 · Rule cards shaping the current phase, highlighted. */
function ruleRibbon(v, me) {
  const notes = activeRuleNotes(v);
  const ids = Object.keys(notes);
  if (!ids.length) return '';
  if (notes.FOG_OF_WAR && me?.alive && me.seat != null) {
    const seats = [...v.players].sort((x, y) => x.seat - y.seat);
    const n = seats.length; const l = seats[(me.seat - 1 + n) % n]; const r = seats[(me.seat + 1) % n];
    notes.FOG_OF_WAR = ['Talk only with {a} and {b}', { a: l.name, b: r.name }];
  }
  return `<div class="rule-ribbon" data-key="rr-${v.phase}">${ids.map((id) => `<span class="rr" data-key="rr-${id}">${glyph(ruleGlyph(id))}<b>${esc(ruleF(id, 'name'))}</b><span>${tmh(notes[id])}</span></span>`).join('')}</div>`;
}

const isGhostTable = (v) => v.activeRules?.some((r) => r.id === 'VENGEFUL_GHOSTS');
/** The dead see a ghostly screen; "ghost" wording only where ghosts can act. */
function deadBanner(v) {
  const ghost = isGhostTable(v);
  return `<div class="banner dead-banner" data-key="st-dead">${glyph('death')}<div><b>${t(ghost ? 'You are a ghost.' : 'You are dead.')}</b><p>${t(ghost ? 'Vengeful Ghosts: you cast a ghost ballot each Day. You cannot speak or use powers.' : 'Watch in silence, and don\'t help the living.')}</p></div></div>${hunchPanel(v)}`;
}
/** D1: the ghost's hunches — who is Death? Two a day, private, scored only at the end (awards and the ledger). */
function hunchPanel(v) {
  if (v.mode !== 'classic' || !Array.isArray(v.me?.hunches) || v.phase === 'NIGHT_0_REVEAL') return '';
  const mine = new Set(v.me.hunches);
  const living = v.players.filter((p) => p.alive && !p.moderator);
  return `<section class="hunches" data-key="hunches"><span class="kicker">${t('Your hunch: who is Death?')}</span>
    <div class="hunch-chips">${living.map((p) => `<button class="mf ${mine.has(p.id) ? 'on' : ''}" data-act="hunch" data-id="${p.id}" aria-pressed="${mine.has(p.id)}">${esc(p.name)}</button>`).join('')}</div>
    <p class="small muted">${th('{n} of 2 today. Nobody sees them until the end; a right one before the table finds out earns a point.', { n: mine.size })}</p></section>`;
}

function statusBanners(v, me) {
  const out = [];
  if (!me.alive) out.push(deadBanner(v));
  if (me.statuses.includes('MUTE')) out.push(`<div class="banner blood" data-key="st-mute">${glyph('psycho')}<div><b>${t('You are MUTE today.')}</b><p>${t('No talking in discussion or defence. You can still nominate and vote.')}</p></div></div>`);
  if (me.statuses.includes('NO_VOTE')) out.push(`<div class="banner blood" data-key="st-nov">${glyph('psycho')}<div><b>${t('NO VOTE today.')}</b><p>${t('You may speak, but your ballot is disabled.')}</p></div></div>`);
  if (me.revived) out.push(`<div class="banner" data-key="st-rev">${glyph('necro')}<div><b>${t('Borrowed time.')}</b><p>${th('Nothing can kill you until it runs out after Night {n} — but the town can still sentence you.', { n: roman(me.revived.expiresAfterNight) })}</p></div></div>`);
  return out.join('');
}

function morningStage(v) {
  const news = v.log.filter((l) => (l.ev === 'dawn' && l.day === v.dayNumber) || (l.at === `Day ${v.dayNumber}` && ['death', 'immunity'].includes(l.kind)) || (l.ev === 'revive' && l.at === `Night ${v.dayNumber - 1}`));
  const ab = v.action.abilities || [];
  let abilities = '';
  if (ab.some((x) => x.kind === 'immunity')) abilities += `<div class="panel tight" data-key="dip"><span class="kicker">${t('Diplomat · once per game')}</span><p class="small">${t('Declare immunity now and nobody can nominate you today. Everyone will see it.')}</p>${holdBtn('immunity', t('Hold to declare immunity'))}</div>`;
  if (ab.some((x) => x.kind === 'immune')) abilities += `<div class="banner" data-key="imm">${glyph('diplomat')}<div><b>${t('You are immune today.')}</b></div></div>`;
  if (ab.some((x) => x.kind === 'shoot')) abilities += `<p class="small muted center-text" data-key="vig">${t('Vigilante: tap a seat to aim. The shot fires when the host opens discussion. Nobody will know it was you.')}</p>`;
  return `<section class="stack" data-key="morning">
    ${news.length ? news.map((l) => `<div class="report ${l.kind === 'death' ? 'alarm' : ''}" data-key="news-${l.i}"><p>${tmh(entryMsg(l))}</p></div>`).join('') : `<div class="report" data-key="news-none"><p>${v.dayNumber === 1 ? t('Nobody has died yet. Introduce yourselves — or don\'t.') : t('Nothing to report.')}</p></div>`}
    ${abilities}
    ${!v.host ? `<p class="small muted center-text">${t('The host will open discussion shortly.')}</p>` : ''}
  </section>`;
}

function nominationList(v) {
  const d = v.day;
  // Said once: the centre of the table already counts the accused; the line goes until someone is.
  if (!d?.nominations.length) return '';
  const by = {};
  for (const n of d.nominations) (by[n.target] ||= []).push(n.by);
  return `<ol class="accused" data-key="accused">${d.nominees.map((id, i) => `<li data-key="acc-${id}" class="${d.speaking === id ? 'speaking' : ''}"><span class="num">${roman(i + 1)}</span><b>${pname(id)}</b><small>${th('by {names}', { names: by[id].map(rawName) })}</small></li>`).join('')}</ol>`;
}

function discussionStage(v) {
  const a = v.action;
  return `<section class="stack" data-key="disc">${nominationList(v)}
    ${a.type === 'nominate' && a.mine ? `<p class="small muted center-text">${th('You accused <b>{name}</b>. One nomination per Day.', { name: rawName(a.mine) })}</p>` : ''}
    ${v.day.nominees.length || a.type === 'talk' ? '' : `<p class="small muted center-text">${t('No nominations means no vote — and no sentence.')}</p>`}</section>`;
}

function defenseStage(v, me) {
  const d = v.day;
  return `<section class="stack" data-key="def">${nominationList(v)}
    ${d.speaking === me.id ? (me.statuses.includes('MUTE') ? `<div class="banner blood" data-key="myturn"><div><b>${t('Your turn — but you are muted.')}</b><p>${t('Plead without words.')}</p></div></div>` : `<div class="banner spot" data-key="myturn"><div><b>${t('Your turn to speak.')}</b><p>${t('Make your case to the table.')}</p></div></div>`) : ''}
  </section>`;
}

function votingStage(v) {
  const a = v.action;
  if (a.type === 'novote') return `<div class="banner blood" data-key="nov"><div><b>${t('Voting disabled.')}</b><p>${t('You have no vote today.')}</p></div></div>`;
  if (a.type !== 'ballot') return '';
  const sel = S.sel.vote ?? a.choice;
  return `<section class="stack" data-key="ballot">
    <div class="row center">
      <span class="tag ${a.ghost ? '' : 'solid'}">${a.ghost ? t('Ghost ballot · weight 1') : th('Your weight · {n}', { n: a.weight })}</span>
      <button class="btn btn-sm ${sel === 'ABSTAIN' ? 'btn-solid' : ''}" data-act="pickVote" data-id="ABSTAIN">${t('Abstain')}</button>
    </div>
    ${a.ghost && a.majority ? `<p class="small muted center-text">${t('Majority Rule: ghost ballots never decide the sentence.')}</p>` : ''}
    ${v.day.majority != null ? `<p class="small muted center-text">${th('Majority Rule: more than {n} weight needed.', { n: v.day.majority })}</p>` : ''}
    ${v.day.openBallots ? openBallotList(v) : `<p class="small muted center-text">${t(v.table?.tieBreak === 'coin' ? 'Secret until it locks. Only totals are published. A tie is settled by a coin toss.' : 'Secret until it locks. Only totals are published. A tie sentences nobody.')}</p>`}
  </section>`;
}

/** Open Ballot: who is voting for whom, live. */
function openBallotList(v) {
  const by = {};
  for (const [voter, tg] of Object.entries(v.day.openBallots)) (by[tg] ||= []).push(voter);
  const rows = Object.entries(by).sort((a, b) => b[1].length - a[1].length);
  return `<div class="open-ballots" data-key="ob"><span class="kicker">${t('Open Ballot')}</span>${rows.length ? rows.map(([tg, voters]) => `<div class="ob-row" data-key="ob-${tg}"><b>${tg === 'ABSTAIN' ? t('Abstain') : pname(tg)}</b><span>${voters.map(pname).join(', ')}</span></div>`).join('') : `<p class="small muted">${t('No votes yet.')}</p>`}</div>`;
}
function openBallotMarks(v) {
  const marks = {};
  for (const [voter, tg] of Object.entries(v.day?.openBallots ?? {})) if (tg !== 'ABSTAIN') marks[tg] = (marks[tg] ?? '') + initials(rawName(voter));
  return marks;
}

// ── Chat ───────────────────────────────────────────────────────────────────
function chatBlock(v) {
  if (!v.chats?.length) return '';
  const active = v.chats.find((c) => c.id === S.ui.chat) ?? v.chats[0];
  const myId = v.me?.id;
  const who = (m) => (m.from === myId ? t('You') : m.from == null ? t('Stranger') : m.name);
  return `<section class="chat" data-key="chat">
    <div class="tabs-row">${v.chats.map((c) => `<button class="chip ${c.id === active.id ? 'on' : ''}" data-act="chatTab" data-id="${esc(c.id)}">${tmh(c.label)}</button>`).join('')}</div>
    <div class="log" data-scroll="chat-${esc(active.id)}" data-key="log-${esc(active.id)}">${active.messages.length ? active.messages.map((m, i) => `<div class="msg ${m.from === myId ? 'mine' : ''}" data-key="m-${m.ts}-${i}"><b>${esc(who(m))}</b><span>${esc(m.text)}</span></div>`).join('') : `<p class="small muted">${t('No messages yet.')}</p>`}</div>
    ${active.canSend ? `<form data-form="chat" data-id="${esc(active.id)}"><input class="input" maxlength="280" placeholder="${esc(t('Say something…'))}" data-draft="chat" value="${esc(S.drafts.chat ?? '')}" autocomplete="off"><button class="btn btn-sm" type="submit">${t('Send')}</button></form>` : `<p class="small muted">${t('You cannot speak here right now.')}</p>`}
  </section>`;
}

// ── Night ──────────────────────────────────────────────────────────────────
const progressLine = (p) => (p ? th('{done}/{total} {label}', { done: p.done, total: p.total, label: t(p.label) }) : '');

function nightMain(v, me) {
  if (!me.alive || v.action.type === 'spectate') {
    return `${head(v)}
      ${me.alive ? `<div class="banner" data-key="spec">${glyph('death')}<div><b>${t('You returned too late to act tonight.')}</b><p>${t('No dreams, no powers. Dawn will tell.')}</p></div></div>` : deadBanner(v)}
      ${ring(v, { center: centerFor(v) })}${chips(v)}`;
  }
  // Nightfall: a fixed five-second grace, then actions open by themselves.
  if (v.phase === 'NIGHT_DREAM_SWAP') return `${head(v)}<div class="night-body" data-key="nightbody">${nightfallStage(v, me, v.action)}</div>${chips(v)}`;
  if (S.ui.veiled[v.phaseId]) {
    return `${head(v)}
      <section class="curtain" data-key="curtain">
        ${moon(0.3, 'big')}
        <p>${t('Make sure nobody can see your screen.')}</p>
        <button class="btn btn-solid" data-act="unveil">${t('Open your eyes')}</button>
        <span class="small muted">${progressLine(v.progress)}</span>
      </section>${chips(v)}`;
  }
  const stage = actionsStage(v, me, v.action);
  // Without a table on screen (a choice of options), Cover sits at the right of the body's first line instead.
  return `${head(v)}${ruleRibbon(v, me)}<div class="night-body" data-key="nightbody">${stage.includes('n-cover') ? '' : `<div class="n-coverrow">${coverBtn()}</div>`}${stage}</div>${chips(v)}`;
}

function nightfallStage(v, me, a) {
  const blood = v.bloodMoon ? `<div class="banner blood bm-banner" data-key="bm">${moon(1, 'blood')}<div><b>${t('Blood Moon')}</b><p>${t('No protection holds tonight.')}</p></div></div>` : '';
  const count = (line) => `<div class="nightfall-count" data-key="nfc"><b data-secs></b><span>${t(line)}</span></div>`;
  if (!me.dream) {
    return `<section class="nightfall" data-key="nightfall">${blood}${moon(0.08, 'big drift')}<h2>${t('Night falls')}</h2>${count('Shield your screen — your night begins in a moment.')}</section>`;
  }
  // Everyone turns over tonight's Dream; Dream Snatchers may also swap.
  const reveal = `<div class="dream-reveal" data-key="dr-${me.dream.id}-${v.phaseId}"><div class="dr-in">
      <div class="dr-face back">${moon(0.08)}</div>
      <div class="dr-face front tarot dreamsuit">${cardArt(DREAM_EMB[me.dream.id] ?? 'moon')}<span class="kicker">${t('Tonight\'s dream')}</span><h3>${esc(dreamF(me.dream.id, 'name'))}</h3><p>${esc(dreamF(me.dream.id, 'text'))}</p></div>
    </div></div>`;
  if (a.type === 'swap' && a.snatcher) {
    // Snatchers need the table, so their card is compact and the ring comes first.
    const { pick } = activePick(v);
    return `<section class="nightfall snatch" data-key="nightfall-s">
      ${blood}${dreamCard(me.dream)}
      <p class="small center-text swaphint" data-key="swaphint">${t('Dream Snatcher: tap a seat to swap Dream cards before the night opens — or leave it and keep yours.')}</p>
      ${ring(v, { pick, center: centerFor(v, pick) })}
      ${count('Night actions open when the count ends.')}
    </section>`;
  }
  return `<section class="nightfall" data-key="nightfall">${blood}${reveal}<p class="nf-hint" data-key="nfhint">${t('Dream Snatchers may swap now')}. ${t('Night actions open soon.')}</p></section>`;
}

function sleepingHtml(v, line) {
  return `<section class="sleeping" data-key="sleeping">
    <div class="zz" aria-hidden="true"><span>z</span><span>z</span><span>z</span></div>
    ${moon(v.progress ? v.progress.done / Math.max(1, v.progress.total) : 0, 'big')}
    <p>${esc(line)}</p>
    <span class="small muted">${v.progress ? `${progressLine(v.progress)} — ` : ''}${t('dawn comes when everyone sleeps, or when time runs out.')}</span>
  </section>`;
}

const DREAM_EMB = {
  SLEEP_PARALYSIS: 'paralysis', PREMONITION: 'premonition', WHISPERS: 'whispers', SLEEPWALKING: 'sleepwalk', DREAM_SNATCHER: 'snatcher',
  NIGHT_SHIFT: 'nightshift', SHARED_NIGHTMARE: 'nightmare', INSOMNIA: 'insomnia', GUARDIAN_ANGEL: 'angel',
};
function dreamCard(d) {
  if (!d) return '';
  return `<div class="dream" data-key="dream-${d.id}"><span class="tarot tarot--thumb dreamsuit">${cardArt(DREAM_EMB[d.id] ?? 'moon')}</span><div><span class="kicker">${t('Tonight\'s dream')}</span><h3>${esc(dreamF(d.id, 'name'))}</h3><p>${esc(dreamF(d.id, 'text'))}</p></div></div>`;
}

/** AT1: tonight's dream as the night's context row — one vellum slip under the table; tap for the card. */
function dreamSlip(d) {
  if (!d) return '';
  return `<button type="button" class="ctx-slip dream-slip" data-act="cardInfo" data-kind="dream" data-id="${d.id}" data-key="dslip-${d.id}"><span class="kicker">${t('Tonight\'s dream')}</span><b>${esc(dreamF(d.id, 'name'))}</b><small>${esc(dreamF(d.id, 'text'))}</small></button>`;
}

function actionsStage(v, me, a) {
  if (a.done) {
    return `${sleepingHtml(v, t('You are asleep.'))}${submittedSummary(a)}<div class="row center" data-key="wake"><button class="btn btn-ghost btn-sm" data-act="reopen">${t('Wake up and change my mind')}</button></div>${chatBlock(v)}`;
  }
  const { ctx, pick } = activePick(v);
  const parts = [];
  const s = a.schema;
  const rname = s?.role ? esc(roleF(s.role.id, 'name')) : '';
  if (me.sleepwalkPartner) parts.push(`<p class="small muted center-text" data-key="sw">${th('You are bound to {name}, seated just before you.', { name: me.sleepwalkPartner })}</p>`);
  // The ring (the actual decision) comes first; details follow beneath it.
  if (ctx.length) {
    parts.push(pickTabs(ctx, pick));
    const marks = {};
    if (a.death && pick.key === 'death') {
      for (const m of a.death.members) {
        if (m.id === me.id) continue;
        for (const x of a.death.proposals[m.id] ?? []) marks[x] = (marks[x] ?? '') + initials(m.name);
      }
    }
    parts.push(`<div class="n-table" data-key="ntable">${coverBtn()}${ring(v, { pick, center: centerFor(v, pick), marks })}</div>`);
    if (pick.key === 'role' && s?.options && (S.sel.uses ?? []).length) {
      parts.push(`<div class="stack" data-key="useopts">${(S.sel.uses ?? []).map((u, i) => `<div class="optrow" data-key="uo-${u.target}"><span>${pname(u.target)}</span><div class="seg">${s.options.map((o) => `<button data-act="pickUseOption" data-i="${i}" data-id="${o.id}" aria-pressed="${u.option === o.id}">${esc(optLabel(o.id))}</button>`).join('')}</div></div>`).join('')}</div>`);
    }
    if (pick.key === 'role' && s?.kind === 'chat') parts.push(`<div class="row center" data-key="conspbtn"><button class="btn" data-act="conspire" ${S.sel.conspire ? '' : 'disabled'}>${t('Open whisper')}</button></div>`);
  }
  if (a.death) parts.push(deathRoom(v, me, a.death));
  else if (!s) parts.push(`<p class="muted center-text noact-line" data-key="noact">${esc(noActionReason(me, v))}</p>`);
  else if (s.blocked === 'paralysis') parts.push(`<div class="banner blood" data-key="para">${dreamGlyph('SLEEP_PARALYSIS')}<div><b>${esc(dreamF('SLEEP_PARALYSIS', 'name'))}</b><p>${t('You cannot use your role tonight.')}</p></div></div>`);
  else if (s.kind === 'choice') {
    const sel = S.sel.uses ?? [];
    parts.push(`<section class="stack" data-key="choice"><div class="rule">${rname}${s.charges === 1 ? ` · ${t('once per game')}` : ''}</div><div class="options">${s.options.map((o) => `<button class="option" data-act="pickOption" data-id="${o.id}" aria-pressed="${sel[0]?.option === o.id}" data-key="o-${o.id}">${esc(optLabel(o.id))}</button>`).join('')}</div>
      ${s.role.id === 'DOUBLE_AGENT' ? `<p class="small muted">${t('Mandatory and permanent. No choice means you stay non-Death.')}</p>` : ''}</section>`);
  } else if (s.kind === 'chat' && (a.conspire || v.chats?.some((c) => c.id.startsWith(`consp:${v.nightNumber}:${me.id}`)))) {
    parts.push(`<p class="small muted center-text" data-key="wh">${t('Your whisper is open below. Your partner sees only "Stranger".')}</p>`);
  } else {
    parts.push(`<p class="small muted center-text role-hint" data-key="rolehint"><span class="kicker">${t('Your power')}</span> ${rname}${s.charges === 1 ? ` · ${t('once per game')}` : ''}${s.uses > 1 ? ` · ${t('twice tonight')}` : ''}${s.role.id === 'MIMIC' ? ` · ${t('mandatory, or you stay powerless')}` : ''}${s.kind === 'dead' ? ` · ${t('you must survive the night')}` : ''}</p>`);
  }
  // A quiet night still sits at the table: your card at its centre (tap it to read), the reason beneath.
  if (!a.death && !ctx.length && me.role) {
    const rubric = me.alignment === 'DEATH' ? 'rubric' : '';
    // Tap the card to turn it face down (and back): a quick way to hide your role from a glance across the table.
    const hidden = !!S.ui.flipped[`nrole-${v.phaseId}`];
    const centre = `<button type="button" class="n-rolec ${hidden ? 'down' : ''}" data-act="flip" data-key="nrole-${v.phaseId}" aria-pressed="${hidden}" aria-label="${esc(hidden ? t('Turn over your role card') : t('Your role: {x}', { x: roleF(me.role.id, 'name') }))}"><span class="nr-in"><span class="tarot tarot--thumb nr-face ${rubric}">${cardArt(roleEmblemId(me.role))}</span><span class="tarot tarot--thumb back nr-back" aria-hidden="true"><span class="sig">DS</span></span></span><b>${hidden ? '&nbsp;' : esc(roleF(me.role.id, 'name'))}</b></button>`;
    parts.unshift(`<div class="n-table n-quiet" data-key="nquiet">${coverBtn()}${ring(v, { center: centre })}</div>`);
  }
  parts.push(dreamSlip(me.dream));
  parts.push(chatBlock(v));
  return parts.join('');
}

function submittedSummary(a) {
  if (a.death) {
    const mine = a.death.proposals?.[V().me.id] ?? [];
    return `<p class="small muted center-text" data-key="sub">${mine.length ? th('You confirmed: {names}.', { names: mine.map(rawName) }) : t('You confirmed a pass.')}</p>`;
  }
  if (a.submitted?.length) return `<p class="small muted center-text" data-key="sub">${th('Submitted: {what}.', { what: a.submitted.map((u) => [u.target ? rawName(u.target) : '', u.option ? optLabel(u.option) : ''].filter(Boolean).join(' · ')).join('; ') })}</p>`;
  return '';
}

/** Night: the Cover control sits in the table's empty top-right corner, beside the thing it hides. */
const coverBtn = () => `<button class="n-cover" data-act="veil" data-key="cover" aria-label="${esc(t('Cover'))}" title="${esc(t('Cover'))}">${glyph('veil')}</button>`;

function noActionReason(me, v) {
  if (me.mimicPowerless) return t('Your copy failed. No action — waiting for dawn.');
  if (me.role?.id === 'MIMIC' || me.role?.id === 'DOUBLE_AGENT') return t('Your choice was made on Night 1. Waiting for dawn.');
  if (Object.values(me.charges || {}).some((n) => n === 0)) return t('Your once-per-game power is spent. Waiting for dawn.');
  if (me.alignment === 'DEATH' && me.joinsTeamNight) return t('You join the Death team on Night {n}.', { n: roman(me.joinsTeamNight) });
  if (me.originalRole && v.nightNumber < 2) return t('Your new powers begin next night.');
  return t('No action tonight. Close your eyes and wait for dawn.');
}

function deathRoom(v, me, D) {
  const keyOf = (arr) => [...(arr || [])].sort().join(',');
  const props = D.members.map((m) => ({ ...m, picks: m.id === me.id ? (S.sel.death ?? D.proposals[m.id] ?? null) : D.proposals[m.id] ?? null, confirmed: D.confirmed[m.id] }));
  const agree = props.every((p) => p.picks && keyOf(p.picks) === keyOf(props[0].picks));
  return `<section class="death-room" data-key="droom">
    <div class="dr-head"><span class="kicker blood">${t('The Death room')}</span><span class="tag blood">${th('Capacity {n}', { n: D.capacity })}</span></div>
    ${D.paralysed ? `<div class="banner blood" data-key="dpara">${dreamGlyph('SLEEP_PARALYSIS')}<div><b>${t('You hold Sleep Paralysis.')}</b><p>${t('The whole kill is blocked tonight. Your team does not know.')}</p></div></div>` : ''}
    <ul class="mates">${props.map((p) => `<li class="${p.confirmed ? 'ok' : ''}" data-key="mate-${p.id}"><span class="mate-ini">${initials(p.name)}</span><span><b>${esc(p.id === me.id ? t('You') : p.name)}</b><small>${p.picks ? (p.picks.length ? p.picks.map(pname).join(' + ') : t('pass')) : t('thinking…')}</small></span>${p.confirmed ? `<i class="ok-mark">${glyph('check')}</i>` : ''}</li>`).join('')}</ul>
    <p class="agree ${agree ? 'yes' : 'no'}" data-key="agree-${agree}">${D.members.length === 1 ? t('You hunt alone.') : agree ? t('Your team agrees.') : t('Not agreed. Unless every one of you confirms the same target, nobody dies.')}</p>
  </section>`;
}

// ── End ────────────────────────────────────────────────────────────────────
/** F3 + F2: after a game, every phone says what it wants next (Again / Try another), and the evening ledger. */
function afterGame(v) {
  const ev = v.endVotes;
  const me = v.me;
  const votes = me && !me.moderator && ev ? `<section class="end-votes" data-key="endvotes"><span class="kicker">${t('What next?')}</span>
    <div class="seg"><button data-act="endVote" data-id="again" aria-pressed="${ev.mine === 'again'}">${t('Again')}${ev.again ? ` · ${ev.again}` : ''}</button><button data-act="endVote" data-id="another" aria-pressed="${ev.mine === 'another'}">${t('Try another')}${ev.another ? ` · ${ev.another}` : ''}</button></div></section>` : '';
  const share = v.players?.length ? `<section class="share-row" data-key="sharerow"><button class="btn btn-sm" data-act="shareCard">${glyph('out')} ${t('Share the story')}</button><button class="btn btn-sm btn-ghost" data-act="shareCard" data-anon="1">${t('Share without names')}</button></section>` : '';
  return { awards: awardsHtml(v), votes, share, evening: eveningHtml(v) };
}
/** V1: the end of the game as a Gazette front page, for the share card. */
function shareCardData(v) {
  const vd = verdict(v);
  const plain = (s) => String(s ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  const seated = v.players.filter((p) => !p.moderator);
  return {
    masthead: t('The Dead Set Gazette'), seatWord: t('Seat'),
    dateLine: new Date().toLocaleDateString(getLang(), { day: 'numeric', month: 'long', year: 'numeric' }),
    modeLine: `${modeTitle(v.mode)} · ${tp('{n} player', '{n} players', seated.length)}`,
    kicker: plain(vd.kicker), title: plain(vd.title), reason: plain(tm(v.endReason)),
    winnersLabel: t('The winners'), othersLabel: t('At the table'), honoursLabel: t('Honours'), moreLabel: t('+{n} more at the table'),
    players: seated.map((p) => ({ name: p.name, avatar: p.avatar, alive: p.alive !== false, won: didIWin({ ...v, me: p }, v.winner) === true })),
    awards: (v.awards ?? []).map((a) => ({ title: t(a.title), line: plain(tm(a.line)) })),
    url: location.host,
  };
}
/** F1: the game's honours, each with its emblem and the line that earned it. */
function awardsHtml(v) {
  if (!v.awards?.length) return '';
  return `<section class="awards" data-key="awards"><div class="rule">${t('Honours')}</div><ul>${v.awards.map((a) => `<li class="${a.pid === v.me?.id ? 'me' : ''}"><span class="aw-emb">${emblem(a.emblem)}</span><span><b>${t(a.title)}</b><small>${tmh(a.line)}</small></span></li>`).join('')}</ul></section>`;
}
function eveningHtml(v, { host = false } = {}) {
  const e = v.evening;
  if (!e?.rows?.length) return '';
  // DS-016: these are evening points, not the game's own score: the column says so, the rank is shared on a tie,
  // what the last game added shows beside the total, and a short note gives the rule.
  const rank = e.rows.map((r, i) => e.rows.findIndex((x) => x.pts === r.pts) + 1);
  return `<section class="evening" data-key="evening"><div class="rule">${t('Tonight\'s ledger')} · ${esc(tp('{n} game', '{n} games', e.games.length))}</div>
    <div class="ev-head"><span></span><span></span><span>${t('Player')}</span><span>${t('Won')}</span><span>${t('Evening points')}</span></div>
    <ol class="ev-rows">${e.rows.map((r, i) => `<li class="${r.id === v.me?.id ? 'me' : ''}"><span class="ev-n">${rank[i]}</span><span class="ev-face">${r.avatar ? avatarSvg(r.avatar, 'tok-av') : esc(initials(r.name))}</span><b>${esc(r.name)}</b><small>${esc(th('{w}/{g} won', { w: r.wins, g: r.games }))}</small><em>${r.pts}${r.last ? `<i class="ev-last">+${r.last}</i>` : ''}</em></li>`).join('')}</ol>
    <details class="more ev-rule" data-key="evrule"><summary>${t('How evening points work')}</summary><p class="small muted">${t('Every finished game adds evening points, whatever its own scoring: 2 for a win; 1 for a place in the top half of a scored game, or for surviving a game of elimination; and in Classic, 1 for a ghost who called it. Abandoned games add nothing. Ties share a rank.')}</p></details>
    <div class="share-row"><button class="btn btn-sm" data-act="shareEvening">${glyph('out')} ${t('Share the evening')}</button><button class="btn btn-sm btn-ghost" data-act="shareEvening" data-anon="1">${t('Share without names')}</button></div>
    ${host ? `<button class="btn btn-sm btn-ghost" data-act="eveningClear">${t('Clear the ledger')}</button>` : ''}</section>`;
}

function endMain(v, me) {
  const vd = verdict(v);
  const revealed = !!modeInfo(v.mode).rolesAtEnd && v.players.some((p) => p.role);
  const everySecret = () => `<section data-key="reveal"><div class="rule">${t('Every secret')}</div>${revealed ? `<ul class="ledger">${v.players.map((p, i) => `<li class="${p.alive ? '' : `dead ${strikeCls(p)}`} ${p.id === me?.id ? 'me' : ''}" style="--i:${i}" data-key="rv-${p.id}">
      <span class="seat">${p.role ? glyph(p.role.glyph) : ''}</span>
      <span class="who"><b>${esc(p.name)}</b><small>${p.role ? esc(roleF(p.role.id, 'name')) : '—'}${p.originalRole ? ` ${th('(was {role})', { role: p.originalRole.id })}` : ''} · ${p.alive ? t('alive') : `† ${esc(stamp(p.diedAt))}`}</small></span>
      <span class="tags">${p.lover ? `<span class="tag love" title="${esc(t('Lovers'))}">${glyph('heart')}</span>` : ''}<span class="tag ${p.alignment === 'DEATH' ? 'blood' : ''}">${esc(ALIGN[p.alignment] ?? '')}</span></span></li>`).join('')}</ul>` : `<p class="muted">${t('The host chose not to reveal roles.')}</p>`}</section>`;
  // The results, in the order they matter: your outcome, what next, the table as it really was, then the story.
  const ag = afterGame(v);
  const mine = me && !me.moderator ? didIWin(v, v.winner) : null;
  const mood = mine === true ? 'won' : mine === false ? 'lost' : '';
  const motes = mood ? `<div class="v-motes" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${((i * 0.53) % 4).toFixed(2)}s;--s:${0.6 + ((i * 7) % 5) / 6}"></i>`).join('')}</div>` : '';
  const wcls = v.winner === 'RITUAL' ? (v.ritual?.side === 'LIVING' ? 'living' : 'cult') : WIN_CLASS[v.winner];
  return `<section class="verdict ${mood} ${v.winner === 'DEATH' || v.winner === 'DEMON' ? 'death' : wcls ?? ''}" data-key="verdict">${wcls || mood === 'won' ? '<div class="sunburst" aria-hidden="true"></div>' : ''}${motes}${astrolabe(124, waxSeal('l', mood === 'lost' ? 'cracked' : ''), 'v-astro')}<span class="kicker">${esc(vd.kicker)}</span><h1>${letters(vd.title)}</h1><p class="scenario">${tmh(v.endReason)}</p>
      ${stampHtml(vd.stamp)}</section>
    <div class="end-next" data-key="endnext">${ag.votes}${v.host?.rematch ? `<button class="btn btn-solid btn-wide" data-act="rematch">${glyph('scroll')} ${t('Play again, same table')}</button>` : `<p class="small muted center-text">${t('Waiting for the host to start the next round.')}</p>`}</div>
    ${revealed ? ring(v, { reveal: true, center: v.mode === 'exorcism' ? '' : centerFor(v), marks: v.mode === 'missions' ? missionMarks(v) : {}, extra: v.mode === 'missions' ? hunchArrowsSvg(v) : '', orb: v.mode === 'exorcism' ? endOrb(v) : '' }) : ''}
    ${revealed && v.missions?.hunches?.length ? hunchLegend() : ''}
    ${v.mode === 'missions' ? missionEndHtml(v) : ''}
    ${v.mode === 'exorcism' ? exorcismEndHtml(v) : ''}
    ${v.mode === 'coffins' ? coffinsEndHtml(v) : ''}
    ${v.mode === 'carnival' ? carnivalEndHtml(v) : ''}
    ${v.mode === 'midnight' ? midnightEndHtml(v) : ''}
    ${v.mode === 'seance' ? seanceEndHtml(v) : ''}
    ${v.mode === 'graverobbers' ? graveEndHtml(v) : ''}
    ${v.mode === 'mimic' ? mimicEndHtml(v) : ''}
    ${v.mode === 'omen' ? omenEndHtml(v) : ''}
    ${v.mode === 'mirror' ? mirrorEndHtml(v) : ''}
    ${v.mode === 'sketches' ? sketchesEndHtml(v) : ''}
    ${v.mode === 'curse' || v.mode === 'fragments' ? curseEndHtml(v) : ''}
    ${v.mode === 'treasure' ? huntEndHtml(v) : ''}
    ${v.mode === 'ritual' ? ritualEndHtml(v) : ''}
    ${ag.awards}
    ${modeInfo(v.mode).rolesAtEnd ? everySecret() : ''}
    ${ag.share}${ag.evening}
    ${me && !me.moderator ? `<details class="more" data-key="endnotes"><summary>${t('My notes')}</summary><div>${feed([...(v.private || [])].reverse(), 'feed-private')}</div></details>` : ''}
    <details class="more" data-key="endrec"><summary>${t('Public record')}</summary><div>${recordBlock(v)}</div></details>
    <div class="row center" data-key="endbtns">${v.recap ? `<button class="btn" data-act="recap">${glyph('scroll')} ${t('View recap')}</button>` : ''}</div>`;
}

// ── Moderator ──────────────────────────────────────────────────────────────
function moderatorMain(v) {
  if (v.phase === 'LOBBY') return lobbyMain(v, v.me);
  if (v.phase === 'ENDED' && v.mode !== 'classic') return endMain(v, v.me);
  const sec = Object.fromEntries((v.secrets || []).map((s) => [s.id, s]));
  if (isMissionPhase(v.phase)) {
    const ms = v.missionSecrets || {};
    const line = (p) => [ms.votes && p.id in ms.votes ? t(ms.votes[p.id] ? 'approves' : 'rejects') : '', ms.plays?.[p.id] ? t(ms.plays[p.id] === 'F' ? 'plays Sabotage' : 'plays Succeed') : '',
      ms.night?.hunch?.[p.id] ? th('hunch: {name}', { name: rawName(ms.night.hunch[p.id]) }) : '', ms.stand?.[p.id] ? th('names {name}', { name: rawName(ms.stand[p.id]) }) : '', ms.reckon?.[p.id] ? th('suggests {name}', { name: rawName(ms.reckon[p.id]) }) : ''].filter(Boolean).join(' · ');
    return `${head(v)}
    <div class="banner blood" data-key="modb">${glyph('mentalist')}<div><b>${t('Trusted moderator view')}</b><p>${t('You see everything. Do not show this screen to players.')}</p></div></div>
    ${trackHtml(v)}
    ${ring(v, { center: centerFor(v), marks: missionMarks(v), pick: v.missions?.proposal && ['M_VOTE', 'M_MISSION'].includes(v.phase) ? { ids: [], selected: v.missions.proposal.team, act: '' } : null })}
    <section data-key="modall"><div class="rule">${t('Everyone')}</div><ul class="ledger">${v.players.map((p) => { const s = sec[p.id] || {}; return `<li data-key="mod-${p.id}"><span class="seat">${String(p.seat + 1).padStart(2, '0')}</span><span class="who"><b>${esc(p.name)}</b><small>${s.roleId ? esc(roleF(s.roleId, 'name')) : ''} · ${esc(ALIGN[s.alignment] ?? '')}${line(p) ? ` · ${esc(line(p))}` : ''}</small></span></li>`; }).join('')}</ul></section>
    <section data-key="modgrid"><div class="rule">${t('The missions')}</div>${gridHtml(v)}</section>`;
  }
  return `${head(v)}
    <div class="banner blood" data-key="modb">${glyph('mentalist')}<div><b>${t('Trusted moderator view')}</b><p>${t('You see everything. Do not show this screen to players.')}</p></div></div>
    ${ring(v, { center: centerFor(v) })}
    ${v.deathTeam ? `<div class="panel seal tight" data-key="moddt"><span class="kicker blood">${th('Death room · capacity {n}', { n: v.deathTeam.capacity })}</span>${v.deathTeam.members.map((id) => `<p>${pname(id)}: ${(v.deathTeam.proposals[id] || []).map(pname).join(' + ') || '—'} ${v.deathTeam.confirmed[id] ? `(${t('confirmed')})` : ''}</p>`).join('')}</div>` : ''}
    ${v.day ? nominationList(v) : ''}
    <section data-key="modall"><div class="rule">${t('Everyone')}</div><ul class="ledger">${v.players.map((p) => { const s = sec[p.id] || {}; return `<li class="${p.alive ? '' : `dead ${strikeCls(p)}`}" data-key="mod-${p.id}"><span class="seat">${String(p.seat + 1).padStart(2, '0')}</span><span class="who"><b>${esc(p.name)}</b><small>${s.roleId ? esc(roleF(s.roleId, 'name')) : ''} · ${esc(ALIGN[s.alignment] ?? '')}${s.dreamId ? ` · ${th('dreams {dream}', { dream: s.dreamId })}` : ''}${s.statuses?.length ? ` · ${s.statuses.map(optLabel).join(', ')}` : ''}${s.action ? ` · ${s.action.map((u) => [u.target ? pname(u.target) : '', u.option ? esc(optLabel(u.option)) : ''].filter(Boolean).join(' ')).join('; ')}` : ''}${s.ballot ? ` · ${s.ballot === 'ABSTAIN' ? t('abstains') : th('votes {name}', { name: rawName(s.ballot) })}` : ''}</small></span><span class="tags">${s.done ? `<span class="tag solid">${t('Done')}</span>` : ''}</span></li>`; }).join('')}</ul></section>`;
}

/** Translation and markup helpers shared with the board, Gazette and guide. */
const H = { esc, glyph, dreamGlyph, t, th, tp, tm, tmh, entryMsg, stamp, roleF, dreamF, ruleF, presetF, scen, tlist, tx, getLang, mcardF };
/** Helpers for the Missions screens (public/missions.js). */
/** AT-common: the mode's object with the seal at its top right. */
const sealRow = (obj, sealHtml) => `<div class="seal-row" data-key="seal-row"><div class="seal-obj">${obj}</div>${sealHtml}</div>`;
const sealCorner = (obj, sealHtml) => `<div class="seal-corner" data-key="seal-corner">${obj}${sealHtml}</div>`;
const MH = { S, ring, sealRow, sealCorner, seal: (...a) => seal(...a), head: (...a) => head(...a), chips: (...a) => chips(...a), activePick: (...a) => activePick(...a), pickTabs: (...a) => pickTabs(...a), chatBlock: (...a) => chatBlock(...a), render: () => render(), sound };

// ── First-game tips ────────────────────────────────────────────────────────
const TIPS_KEY = 'deadset:tutorial';
const TIPS_SEEN = 'deadset:tips-seen';
const tipsOn = () => localStorage.getItem(TIPS_KEY) === '1';
const tipsSeen = () => { try { return new Set(JSON.parse(localStorage.getItem(TIPS_SEEN) || '[]')); } catch { return new Set(); } };
const MUSIC_KEY = 'deadset:phoneMusic';
function phoneMusicOn() { try { return localStorage.getItem(MUSIC_KEY) === '1'; } catch { return false; } }
// R3: keep the screen awake during play (and always on the TV), so phones don't dim mid-discussion.
const AWAKE_KEY = 'deadset:awake';
const awakeOn = () => { try { return localStorage.getItem(AWAKE_KEY) !== '0'; } catch { return true; } };
let wakeLock = null;
let wakeWanted = false;
let wakeBusy = false;
async function syncWake() {
  const v = V();
  const want = awakeOn() && !!v && ((S.route?.name === 'room' && v.phase !== 'LOBBY') || S.route?.name === 'board') && document.visibilityState === 'visible';
  wakeWanted = want;
  if (!('wakeLock' in navigator)) return;
  if (wakeBusy) return;
  wakeBusy = true;
  try {
    if (want && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener?.('release', () => { wakeLock = null; });
      if (!wakeWanted) { const l = wakeLock; wakeLock = null; await l.release(); }
    } else if (!want && wakeLock) { const l = wakeLock; wakeLock = null; await l.release(); }
  } catch { wakeLock = null; /* unsupported, denied or not visible: fail silently */ } finally { wakeBusy = false; }
}
document.addEventListener('visibilitychange', () => { syncWake(); });
function awakeToggle() {
  return `<label class="toggle-row" data-key="awake"><span><b>${t('Keep this screen awake')}</b><small>${t('Stops this phone dimming during a game.')}</small></span><input type="checkbox" class="switch" data-act="awakeToggle" ${awakeOn() ? 'checked' : ''}></label>`;
}
function phoneMusicToggle() {
  return `<label class="toggle-row" data-key="pmusic"><span><b>${t('Music on this phone')}</b><small>${t('Play the table\'s score here too, in the host\'s chosen style. Off by default.')}</small></span><input type="checkbox" class="switch" data-act="phoneMusicToggle" ${phoneMusicOn() ? 'checked' : ''}></label>`;
}
function tutorialToggle() {
  return `<label class="toggle-row" data-key="tut"><span><b>${t('First-game tips')}</b><small>${t('Short hints walk you through each step of your first game.')}</small></span><input type="checkbox" class="switch" data-act="tutorialToggle" ${tipsOn() ? 'checked' : ''}></label>`;
}
const TUTORIAL = {
  // Said once: the Start button already says when it can be held and why not yet.
  lobbyHost: ['You are the host', 'Share the code, the link or the QR. The recommended setup suits a first game.'],
  lobby: ['Welcome to the table', 'Wait for everyone to arrive and read the deck below. Then tap Ready; the host starts the game.'],
  night0: ['Your secret role', 'Shield your screen and tap the card to turn it over. Read what your role does, then tap Understood. Nobody acts tonight.'],
  night0Death: ['You are Death', 'You and your teammates know each other. Each night you agree on one victim. By day, blend in and steer suspicion away.'],
  morning: ['Morning', 'The news tells you who died in the night. Anything only you learned is under Notes. The host opens the discussion.'],
  discussion: ['Talk it out', 'Share suspicions — lying is allowed. Tap a seat, then confirm, to accuse someone. One accusation per day.'],
  defense: ['The defence', 'Each accused player speaks in turn. Listen for slips and contradictions.'],
  voting: ['Your secret vote', 'Tap the accused you trust least, then confirm. Only totals are shown. A tie at the top sentences nobody.'],
  voteNo: ['No vote today', 'You cannot vote today, but you can still watch and listen.'],
  resolving: ['A final act', 'The condemned may take someone with them. Wait for their choice.'],
  nightfall: ['Night falls', 'Shield your screen. Your night actions open by themselves in a moment.'],
  nightfallDream: ['Tonight\'s Dream', 'Everyone gets a Dream: a twist that lasts one night. Read it before the count ends.'],
  nightPower: ['Use your power', 'Tap a seat (or an option), then Commit & sleep. If you would rather not, Pass & sleep. Nobody sees what you chose.'],
  nightDeath: ['Choose a victim', 'Every Death must confirm the same target, or nobody dies tonight. Talk in the Death room, then confirm.'],
  nightNone: ['A quiet night for you', 'You have nothing to do tonight. Tap Go to sleep and wait for dawn.'],
  dead: ['You are out', 'Stay and watch, but don\'t give hints to the living. Your role stays secret unless the table reveals it.'],
  ended: ['Game over', 'Every secret is out. Tap View recap to replay who did what, night by night.'],
};
function coachKey(v) {
  const me = v.me;
  if (!me || me.moderator) return null;
  if (v.phase === 'LOBBY') return me.isHost ? 'lobbyHost' : 'lobby';
  if (v.phase === 'ENDED') return v.recap ? 'ended' : null;
  if (v.phase === 'NIGHT_0_REVEAL') return me.alignment === 'DEATH' ? 'night0Death' : 'night0';
  if (!me.alive) return 'dead';
  const a = v.action || {};
  switch (v.phase) {
    case 'DAY_PREP': return 'morning';
    case 'DAY_DISCUSSION': return 'discussion';
    case 'DAY_DEFENSE': return 'defense';
    case 'DAY_VOTING': return a.type === 'ballot' ? 'voting' : 'voteNo';
    case 'DAY_RESOLVING': return 'resolving';
    case 'NIGHT_DREAM_SWAP': return me.dream ? 'nightfallDream' : 'nightfall';
    case 'NIGHT_ACTIONS': return a.death ? 'nightDeath' : a.schema && !a.schema.blocked ? 'nightPower' : 'nightNone';
    default: return null;
  }
}
function coachCard(v) {
  if (!tipsOn()) return '';
  const key = coachKey(v);
  if (!key || tipsSeen().has(key)) return '';
  const [title, text] = TUTORIAL[key];
  return `<aside class="coach" data-key="coach-${key}" role="note">${glyph('scroll')}<div><span class="kicker">${t('First-game tip')}</span><b>${t(title)}</b><p>${t(text)}</p>
    <div class="row"><button class="btn btn-sm" data-act="coachDone" data-id="${key}">${t('Got it')}</button><button class="btn btn-sm btn-ghost" data-act="tutorialOff">${t('Turn tips off')}</button></div></div></aside>`;
}

// ── End-of-game recap ──────────────────────────────────────────────────────
const RECAP_KIND = {
  DEATH: 'death', TERRORIST: 'death', PSYCHO: 'death', GUARDIAN: 'protect', BODYGUARD: 'protect', ORACLE: 'protect', WITCH: 'protect',
  MENTALIST: 'info', WHORE: 'other', TRAVELING_AGENT: 'other', MIMIC: 'other', NECROMANCER: 'protect', GAMBLER: 'other', CONSPIRATOR: 'info', SHARED_NIGHTMARE: 'dream',
  RIPPER: 'death', CULT_LEADER: 'cult',
};
const RECAP_ROLE = { accuse: 'Accusation', vote: 'Vote', death: 'Kill or harm', protect: 'Protection', info: 'Reading or whisper', other: 'Other visit', dream: 'Dream link', cult: 'Recruitment' };
function recapSteps(v) {
  const steps = [];
  const gone = new Set();
  for (const h of v.recap || []) {
    const deadBefore = new Set(gone);
    if (h.kind === 'day') {
      const arrows = [];
      for (const n of h.nominations) arrows.push({ from: n.by, to: n.target, cls: 'accuse' });
      for (const [voter, target] of Object.entries(h.ballots)) if (target !== 'ABSTAIN') arrows.push({ from: voter, to: target, cls: 'vote' });
      for (const [voter, target] of Object.entries(h.ghostBallots || {})) if (target !== 'ABSTAIN') arrows.push({ from: voter, to: target, cls: 'vote ghost' });
      for (const [shooter, target] of Object.entries(h.shots || {})) arrows.push({ from: shooter, to: target, cls: 'death' });
      const lines = [];
      for (const [shooter, target] of Object.entries(h.shots || {})) lines.push(th('{a} (Vigilante) shot at {b}.', { a: rawName(shooter), b: rawName(target) }));
      for (const n of h.nominations) lines.push(th('{a} accuses {b}', { a: rawName(n.by), b: rawName(n.target) }));
      const votes = Object.entries(h.ballots);
      if (votes.length) lines.push(votes.map(([vtr, tg]) => th(tg === 'ABSTAIN' ? '{a} abstained' : '{a} voted {b}', { a: rawName(vtr), b: tg === 'ABSTAIN' ? '' : rawName(tg) })).join(' · '));
      if (h.sentenced) { lines.push(`<b>${th('{name} sentenced', { name: rawName(h.sentenced) })}</b>`); gone.add(h.sentenced); } else if (h.nominations.length) lines.push(t(h.cancelled ? 'Sentence cancelled' : 'No sentence'));
      for (const id of Object.keys(h.shots || {})) { const tg = h.shots[id]; if (!v.players.find((p) => p.id === tg)?.alive) gone.add(tg); }
      steps.push({ title: t('Day {n}', { n: roman(h.n) }), night: false, arrows, lines, deadBefore, died: h.sentenced ? [h.sentenced] : [] });
    } else {
      const arrows = [];
      for (const a of h.arrows) {
        const froms = Array.isArray(a.from) ? a.from : [a.from];
        for (const f of froms) arrows.push({ from: f, to: a.to, cls: `${RECAP_KIND[a.role] ?? 'other'} ${a.ok === false ? 'failed' : ''}` });
      }
      const lines = h.lines.map((l) => tmh(l));
      if (h.bloodMoon) lines.unshift(`<b class="blood">${t('Blood Moon')}</b>`);
      for (const id of h.died) gone.add(id);
      steps.push({ title: t('Night {n}', { n: roman(h.n) }), night: true, arrows, lines, deadBefore, died: h.died });
    }
  }
  return steps;
}
function recapRing(v, step) {
  const players = [...v.players].sort((a, b) => a.seat - b.seat);
  const { pos, dense } = seatLayout(players.length);
  const at = (id) => pos[players.findIndex((p) => p.id === id)];
  const r = dense ? 3.4 : 4.8;
  const paths = step.arrows.map((a, i) => {
    const p1 = at(a.from); const p2 = at(a.to);
    if (!p1 || !p2) return '';
    if (a.from === a.to) return `<path class="ra ${a.cls}" style="--d:${0.15 + i * 0.12}s" pathLength="1" d="M${(p1.x - r * 0.7).toFixed(1)} ${(p1.y - r * 0.7).toFixed(1)} c-6 -9 8 -9 ${(r * 1.4).toFixed(1)} 0" marker-end="url(#rah-${(a.cls || 'plain').split(' ')[0]})"/>`;
    const dx = p2.x - p1.x; const dy = p2.y - p1.y; const len = Math.hypot(dx, dy) || 1;
    const sx = p1.x + (dx / len) * r; const sy = p1.y + (dy / len) * r; const ex = p2.x - (dx / len) * (r + 1); const ey = p2.y - (dy / len) * (r + 1);
    const mx = (sx + ex) / 2 * 0.7 + 50 * 0.3; const my = (sy + ey) / 2 * 0.7 + 50 * 0.3;
    return `<path class="ra ${a.cls}" style="--d:${0.15 + i * 0.12}s" pathLength="1" d="M${sx.toFixed(1)} ${sy.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" marker-end="url(#rah-${(a.cls || 'plain').split(' ')[0]})"/>`;
  }).join('');
  const seats = players.map((p, i) => {
    const q = pos[i];
    const cls = [step.deadBefore.has(p.id) ? 'gone' : '', step.died.includes(p.id) ? 'falls' : '', p.alignment === 'DEATH' ? 'death' : ''].join(' ');
    return `<g class="rs ${cls}"><circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="${r}"/><text x="${q.x.toFixed(1)}" y="${(q.y + r * 0.38).toFixed(1)}" font-size="${(r * 1.05).toFixed(1)}">${esc(initials(p.name))}</text><text class="rs-name" x="${q.x.toFixed(1)}" y="${(q.y + r + 3.2).toFixed(1)}" font-size="${dense ? 2.2 : 2.8}">${esc(p.name)}</text></g>`;
  }).join('');
  return `<svg class="recap-ring" viewBox="-4 -4 108 108" aria-hidden="true"><defs>${[...new Set(step.arrows.map((a) => (a.cls || 'plain').split(' ')[0]))].map((k) => `<marker id="rah-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path class="rah ${k}" d="M0 0 L10 5 L0 10 z"/></marker>`).join('')}</defs><circle class="rr-table" cx="50" cy="50" r="${dense ? 22 : 28}"/>${paths}${seats}</svg>`;
}
function recapHtml(v) {
  const steps = recapSteps(v);
  if (!steps.length) return '';
  const i = Math.max(0, Math.min(steps.length - 1, S.ui.recap.i));
  const st = steps[i];
  const kinds = [...new Set(st.arrows.map((a) => a.cls.split(' ')[0]))];
  return `<div class="recap ${st.night ? 'is-night' : ''}" data-key="recap" role="dialog" aria-label="${esc(t('Recap'))}">
    <div class="recap-top"><span class="kicker">${t('Recap · {a} of {b}', { a: i + 1, b: steps.length })}</span><button class="btn btn-ghost icon-btn" data-act="recapClose" aria-label="${esc(t('Close'))}">${glyph('close')}</button></div>
    <h2 class="recap-title" data-key="rt-${i}">${st.night ? `<i>${esc(st.title)}</i>` : esc(st.title)}</h2>
    <div class="recap-body" data-key="rb-${i}">${recapRing(v, st)}
      <div class="recap-side"><div class="recap-legend">${kinds.map((k) => `<span class="rl ${k}"><i></i>${t(RECAP_ROLE[k] ?? 'Other visit')}</span>`).join('')}</div>
      <ul class="recap-lines">${st.lines.map((l, k) => `<li style="--d:${0.3 + k * 0.12}s">${l}</li>`).join('') || `<li>${t('Nothing happened.')}</li>`}</ul></div></div>
    <div class="recap-nav"><button class="btn" data-act="recapStep" data-d="-1" ${i === 0 ? 'disabled' : ''}>‹ ${t('Back')}</button>
      <button class="btn ${S.ui.recap.play ? '' : 'btn-solid'}" data-act="recapPlay">${t(S.ui.recap.play ? 'Pause' : 'Play')}</button>
      <button class="btn" data-act="recapStep" data-d="1" ${i === steps.length - 1 ? 'disabled' : ''}>${t('Next')} ›</button></div>
  </div>`;
}

// ── Board (public TV display) ──────────────────────────────────────────────
/**
 * T4: TV chrome. Offer full screen once (F, or the first tap anywhere) and remember the choice; hide the cursor
 * after three still seconds; drift the whole board a few pixels every few minutes against burn-in.
 */
const FS_KEY = 'deadset:tvfull';
let tvChromeOn = false;
function tvChrome() {
  if (tvChromeOn) return;
  tvChromeOn = true;
  const want = () => localStorage.getItem(FS_KEY) !== 'off';
  const full = () => { if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().then(() => localStorage.setItem(FS_KEY, 'on')).catch(() => {}); };
  document.addEventListener('keydown', (e) => { if (onBoard() && (e.key === 'f' || e.key === 'F') && !e.target.closest?.('input,textarea')) { if (document.fullscreenElement) { document.exitFullscreen?.(); localStorage.setItem(FS_KEY, 'off'); } else full(); } });
  document.addEventListener('pointerdown', () => { if (onBoard() && want() && !document.fullscreenElement && !S.board.fsAsked) { S.board.fsAsked = true; full(); } }, { capture: true });
  // TV-R7 / TV-L5: the TV has no score button after the lobby. Browsers only play sound after a gesture on the TV
  // itself, so the first tap or key anywhere on it starts the score (the host's phone cannot do it for the TV).
  // A tap on the bell itself is the bell's own business (it turns the score on or off), and once someone has turned
  // the score off on the TV, other taps leave it off.
  const wake = (e) => { if (onBoard() && !S.board.audio && !S.board.muted && !e?.target?.closest?.('.tvx-bell') && V()?.table?.score !== false) ACT.boardScore(); };
  document.addEventListener('pointerdown', wake, { capture: true });
  document.addEventListener('keydown', wake, { capture: true });
  document.addEventListener('fullscreenchange', () => { if (onBoard()) render(); });
  let idle = null;
  document.addEventListener('mousemove', () => { if (!onBoard()) return; document.body.classList.remove('tv-idle'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('tv-idle'), 3000); });
  setInterval(() => { if (!onBoard()) return; const r = () => Math.round((Math.random() - 0.5) * 8); document.body.style.setProperty('--drift', `${r()}px ${r()}px`); }, 180000);
}

/** TV-L13: how long the lobby has gone without anyone joining (the host alone at the table). */
// TV-I3: the arch's opening, a pointed arch as wide as the screen and as tall as it (x and y in fractions of the
// screen). The outgoing screen is clipped to the region above this curve while the curve lifts from below the band
// to above the top.
const ARCH_MS = 1100;
const bez = (a, b, c, d, t) => ((1 - t) ** 3) * a + 3 * ((1 - t) ** 2) * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
const ARCH_PTS = (() => {
  const seg = (p, n) => Array.from({ length: n + 1 }, (_, i) => [bez(p[0][0], p[1][0], p[2][0], p[3][0], i / n), bez(p[0][1], p[1][1], p[2][1], p[3][1], i / n)]);
  const left = seg([[0, 1], [0, 0.55], [0.28, 0.18], [0.5, 0]], 14);
  const right = seg([[0.5, 0], [0.72, 0.18], [1, 0.55], [1, 1]], 14).slice(1);
  return [...left, ...right]; // from the left foot over the point to the right foot
})();
/**
 * The outgoing screen, with an arch-shaped window cut out of it: the window stands on the band, centred, `s` times
 * its base size (ARCH_W × ARCH_H of the screen). One simple polygon (a large frame traced round the window), so
 * every frame has the same points and the clip animates smoothly from a sliver to past the screen's corners.
 */
const ARCH_W = 0.62;
const ARCH_H = 1.25;
const ARCH_FROM = 0.06;
const ARCH_TO = 2.15;
const archClip = (s) => {
  const win = ARCH_PTS.map(([x, y]) => [0.5 + (x - 0.5) * ARCH_W * s, 1 - (1 - y) * ARCH_H * s]).reverse();
  const pts = [[-4, 1], [-4, -5], [5, -5], [5, 1], ...win];
  return `polygon(${pts.map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`).join(', ')})`;
};
const ARCH_RIM = `M${ARCH_PTS.map(([x, y]) => `${(x * 100).toFixed(2)} ${(y * 100).toFixed(2)}`).join(' L')}`;
const ARCH_RIM_IN = `M${ARCH_PTS.map(([x, y]) => `${(2 + x * 96).toFixed(2)} ${(1.6 + y * 100).toFixed(2)}`).join(' L')}`;
const archRan = new WeakSet();
/** Run the arch once per overlay (the overlay survives re-renders while it lives). */
function runArch() {
  const el = document.querySelector('.tv-arch');
  if (!el || archRan.has(el)) return;
  archRan.add(el);
  const out = el.querySelector('.ta-out');
  const veil = el.querySelector('.ta-veil');
  const rim = el.querySelector('.ta-rim');
  // The door opens slowly at first, then sweeps wide; the old screen dims around it as it goes.
  const opts = { duration: calm.matches ? 1 : ARCH_MS, easing: 'cubic-bezier(0.45, 0, 0.3, 1)', fill: 'forwards' };
  out?.animate([{ clipPath: archClip(ARCH_FROM) }, { clipPath: archClip(ARCH_TO) }], opts);
  rim?.animate([{ transform: `scale(${ARCH_FROM})`, opacity: 0.4 }, { opacity: 1, offset: 0.2 }, { transform: `scale(${ARCH_TO})`, opacity: 1 }], opts);
  veil?.animate([{ opacity: 0 }, { opacity: 0.62, offset: 0.55 }, { opacity: 0.7 }], opts);
}

function idleFor(v) {
  if (v.phase !== 'LOBBY') { S.board.joinAt = null; return 0; }
  if (S.board.seen !== v.players.length || S.board.joinAt == null) { S.board.seen = v.players.length; S.board.joinAt = Date.now(); }
  return v.players.length <= 1 ? Date.now() - S.board.joinAt : 0;
}

function boardView() {
  const v = V();
  if (S.conn === 'gone') return goneScreen();
  if (!v) return loadingScreen();
  tvChrome();
  // TV-R8: the full-screen hint shows once, for the first few seconds the board is open, then never again.
  S.board.fsHintAt ??= Date.now();
  const hint = !document.fullscreenElement && !S.board.fsAsked && localStorage.getItem(FS_KEY) !== 'off' && Date.now() - S.board.fsHintAt < 6000 ? `<div class="tv-fs-hint" data-key="tvfs">${t('Press F or tap for full screen')}</div>` : '';
  // T3: the lobby teaches while people join — the game's cover, and its How it works turning a step every 8 s.
  // TV-O0: honours turn every 5 s, at the end of a game and, from the third game on, in the evening's ledger.
  const honours = (x) => (x?.phase === 'ENDED' ? x.awards?.length ?? 0 : x?.phase === 'LOBBY' && (x.evening?.games?.length ?? 0) >= 3 ? x.evening.games.reduce((a, g) => a + (g.awards?.length ?? 0), 0) : 0);
  if (honours(v) > 1 && !S.board.honTimer) S.board.honTimer = setInterval(() => { if (onBoard() && honours(V()) > 1) { S.board.honStep = (S.board.honStep ?? 0) + 1; render(); } }, 5000);
  if (v.phase === 'LOBBY' && !S.board.howTimer) S.board.howTimer = setInterval(() => { if (onBoard() && V()?.phase === 'LOBBY') { S.board.howStep = (S.board.howStep ?? 0) + 1; render(); } }, 8000);
  // T1: the caption strip along the bottom of every TV board in play: a small join QR and the code for anyone
  // late or rejoining, the progress count at the right; news ribbons cross it in the middle (J6).
  const paused = v.paused ? `<div class="tv-paused" data-key="tvpaused"><span>${glyph('candle')}</span><b>${esc(th('Paused by {a}', { a: v.paused.by }))}</b></div>` : '';
  const caption = v.phase === 'LOBBY' ? '' : `<div class="tv-caption" data-key="tvcap"><span class="tc-join">${qrSvg(`${location.origin}/r/${v.code}`)}<span><small>${t('Join or rejoin')}</small><b>${esc(v.code)}</b></span></span><span class="tc-prog">${v.phase === 'ENDED' && v.endVotes?.total ? esc(th('Again? {n} of {m} say yes', { n: v.endVotes.again, m: v.endVotes.total })) : v.progress?.total ? esc(th('{done} of {total} done', v.progress)) : ''}</span></div>`;
  const how = v.phase === 'LOBBY' ? guideHow(v.mode, v) : '';
  const steps = (how.match(/<li /g) || []).length || 1;
  const screen = boardScreen(v, { ...H, ring, centerFor, roman, codeTiles, qrSvg, STEP, stepOf, phaseWord, modeName, content: S.content, audio: S.board.audio, wordmark, cover, how, howStep: (S.board.howStep ?? 0) % steps, honStep: S.board.honStep ?? 0, emblem, lastResult: S.lastResult && S.lastResult.code === v.code ? S.lastResult : null, idleFor: idleFor(v), cycle: S.board.howStep ?? 0, avatar: (p) => (p.avatar ? avatarSvg(p.avatar, 'tok-av') : `<span class="tok-ini">${esc(initials(p.name))}</span>`) });
  // TV-I3: every phase change opens through the Codex arch. The outgoing screen is held as a still image (a copy of
  // its DOM) and the new phase opens through a tall pointed arch, rimmed in gilt, that grows from the band and lifts
  // past the top. Nothing flashes to ink: the room sees the old screen give way to the new one.
  const nowMs = Date.now();
  if (S.board.archPhase && S.board.archPhase !== v.phaseId && !S.moment) {
    const old = document.querySelector('#app > main.board2.tvx');
    if (old) {
      S.board.archOld = old.outerHTML.replace(/\sdata-(act|key)="[^"]*"/g, '');
      S.board.archUntil = nowMs + ARCH_MS + 80; S.board.archKey = `${v.phaseId}-${nowMs}`;
      setTimeout(() => render(), ARCH_MS + 120);
    }
  }
  S.board.archPhase = v.phaseId;
  const arch = nowMs < (S.board.archUntil ?? 0) && S.board.archOld ? `<div class="tv-arch" data-key="arch-${esc(S.board.archKey)}" aria-hidden="true"><div class="ta-out"><div class="ta-old">${S.board.archOld}</div><i class="ta-veil"></i></div>
    <svg class="ta-rim" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${ARCH_RIM}"/><path class="in" d="${ARCH_RIM_IN}"/></svg></div>` : '';
  if (!arch) S.board.archOld = null;
  // Boards on the TV frame carry their own band (tvframe.js); the others keep the old caption strip.
  return screen + (screen.includes('board2 tvx') ? '' : caption) + arch + paused + hint;
}

// ── Dock (primary action) ──────────────────────────────────────────────────
function dock(v) {
  const me = v.me;
  const a = v.action;
  const parts = [];
  const hostNext = !!v.host?.advance && v.phase !== 'LOBBY';
  const btn = (label, act, cls = 'btn-solid', dis = false, key = act, extra = '') => `<button class="btn ${cls}" data-act="${act}" data-key="d-${key}" ${extra} ${dis ? 'disabled' : ''} ${S.pending ? 'data-pending' : ''}>${label}</button>`;
  const startLabel = () => (v.setup.notReady ? th('Waiting for {n} to ready up', { n: v.setup.notReady }) : v.setup.ok ? t('Hold to start') : t('Fix setup first'));
  if (me?.moderator) {
    if (v.phase === 'LOBBY' && v.host) parts.push(holdBtn('start', startLabel(), 'btn-solid', { dis: !v.setup.ok || !!v.setup.notReady }));
  } else if (me) {
    switch (v.phase) {
      case 'LOBBY': {
        if (v.countdown) { if (v.host) parts.push(btn(t('Cancel the start'), 'cancelStart', 'btn-blood')); break; }
        const need = (v.presets.find((p) => p.id === v.settings.preset)?.min ?? 5) - v.players.length;
        // S4: never a dead button — it names what is missing; with players not ready, a long press starts anyway.
        if (v.host && need <= 0 && v.setup.ok && v.setup.notReady) parts.push(holdBtn('startAnyway', th('Hold to start anyway · {n} not ready', { n: v.setup.notReady }), 'btn-solid'));
        else if (v.host) parts.push(holdBtn('start', need > 0 ? (need === 1 ? t('Need 1 more player') : th('Need {n} more players', { n: need })) : startLabel(), `btn-solid ${v.setup.ok && !v.setup.notReady ? 'glow' : ''}`, { dis: !v.setup.ok || !!v.setup.notReady }));
        else parts.push(btn(me.ready ? `${glyph('check')} ${t('Ready')}` : t('I\'m ready'), 'ready', me.ready ? 'is-on' : 'btn-solid glow'));
        break;
      }
      case 'NIGHT_0_REVEAL':
        if (!me.acknowledged) parts.push(btn(t('Understood'), 'ack', 'btn-solid', !S.ui.flipped[`n0-${v.phaseId}`]));
        break;
      case 'DAY_PREP': {
        const shot = a.abilities?.find((x) => x.kind === 'shoot' && x.choice);
        if (shot) parts.push(`<span class="dock-note blood" data-key="aim">${glyph('vigilante')} ${th('Aimed at {name}', { name: rawName(shot.choice) })}</span>`);
        break;
      }
      case 'DAY_DISCUSSION':
        if (a.type === 'nominate' && !a.mine && S.sel.nominate) parts.push(commitBtn('public', 'nominate', th('Hold to accuse {name}', { name: rawName(S.sel.nominate) })));
        break;
      case 'DAY_VOTING':
        if (a.type === 'ballot') {
          const sel = S.sel.vote ?? a.choice;
          if (sel && sel !== a.choice) parts.push(btn(sel === 'ABSTAIN' ? t('Abstain') : th('Vote {name}', { name: rawName(sel) }), 'vote', 'btn-blood'));
          else if (a.choice) parts.push(`<span class="dock-note stamped" data-key="rec-${a.choice}">${waxSeal()} ${a.choice === 'ABSTAIN' ? t('Abstained') : th('Voted {name}', { name: rawName(a.choice) })}</span>`);
        }
        break;
      case 'DAY_RESOLVING':
        if (a.type === 'retaliate') {
          parts.push(btn(t('Go quietly'), 'retaliate', 'btn-ghost', false, 'quiet', 'data-none="1"'));
          if (S.sel.retaliate) parts.push(commitBtn('public', 'retaliate', th('Hold to take {name}', { name: rawName(S.sel.retaliate) })));
        }
        break;
      case 'NIGHT_ACTIONS':
        if (a.type === 'night' && !a.done && !S.ui.veiled[v.phaseId]) { const r = commitReady(a); parts.push(btn(`${glyph('moon')} ${esc(r.label)}`, 'commit', 'btn-solid', !r.ok)); }
        break;
      default:
        if (CLIENT[modeOfPhase(v.phase)]?.dock) parts.push(...CLIENT[modeOfPhase(v.phase)].dock(v, { S, btn, holdBtn, commitBtn, sealedNote, rawName }));
        break;
    }
  }
  // Coherence C: your own move comes first and is the only solid button; the host's command is always second, full
  // width, outlined, one line and labelled Host, so it never competes with a player's move.
  if (hostNext) parts.push(`<span class="mobile-only host-slot" data-key="hostslot">${hostBtn(v.host.advance)}</span>`);
  const tr = tray(v);
  if (!parts.length && !tr) return '';
  return `<div class="dock ${tr ? 'has-tray' : ''}" data-key="dock">${tr}${parts.join('')}</div>`;
}

/** The host's hold control in the dock: one line, "Host" in red ahead of the command. */
function hostBtn(cmd) {
  return `<button class="btn hold btn-host ${S.ui.holding === 'dock-adv' ? 'holding' : ''}" data-hold="advance" data-key="hold-dock-adv" ${S.pending ? 'data-pending' : ''}><span class="hold-fill"></span><span class="hold-label"><b class="host-k">${esc(t('Host'))}</b> ${esc(t(cmd))}</span></button>`;
}

function commitReady(a) {
  if (a.death) {
    const picks = S.sel.death ?? a.death.proposals[V().me.id] ?? [];
    return { ok: true, label: picks.length ? t('Confirm {x}', { x: picks.map(rawName).join(' + ') }) : t('Confirm: pass') };
  }
  const s = a.schema;
  if (!s || s.blocked || s.kind === 'chat') return { ok: true, label: t('Go to sleep') };
  const sel = S.sel.uses ?? [];
  if (!sel.length) return { ok: true, label: s.role.id === 'MIMIC' || s.role.id === 'DOUBLE_AGENT' ? t('Skip (not advised)') : t('Pass & sleep') };
  if (s.options && sel.some((u) => !u.option)) return { ok: false, label: t('Choose an option') };
  return { ok: true, label: t('Commit & sleep') };
}

// ── Actions ────────────────────────────────────────────────────────────────
const picked = (el, kill = false, secret = false) => {
  const on = el.getAttribute('aria-pressed') !== 'true';
  if (!secret) { uiSound(on ? 'pick' : 'unpick'); uiHaptic(on ? 10 : 5); }
  if (on) burstAt(el, { colors: kill ? ['#e2585e', '#b3242d', '#ece5d5'] : ['#ece5d5', '#bdb4a4'], count: 12, power: 2.6 });
};

const ACT = {
  pace: (el) => send('host.settings', { pace: el.dataset.id }),
  async create() {
    const name = (S.drafts.createName ?? '').trim();
    if (!name) return fieldError('createName', 'Enter your name first.');
    S.pending = true; render();
    try {
      const r = await api('/api/rooms', { name, moderated: S.ui.moderated, lang: getLang(), avatar: S.ui.moderated ? null : myAvatar() });
      saveSession(r.code, r);
      sound.play('reveal');
      go(`/r/${r.code}`);
    } catch (e) { fieldError('recCode', e.message, true); } finally { S.pending = false; render(); }
  },
  edgeHome(el) { S.ui.homeTab = el.dataset.id; S.conn = null; go('/'); },
  toggleModerated() { S.ui.moderated = !S.ui.moderated; render(); },
  gotoRoom() {
    const code = (S.drafts.joinCode ?? '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) return toast('Room codes have six characters.', 'err');
    go(`/r/${code}`);
  },
  async join() {
    const name = (S.drafts.joinName ?? '').trim();
    if (!name) return fieldError('joinName', 'Enter your name first.');
    S.pending = true; render();
    try {
      const r = await api(`/api/rooms/${S.code}/join`, { name, avatar: myAvatar() });
      saveSession(r.code, r);
      S.token = r.token; S.pid = r.playerId;
      sound.play('reveal');
      connect();
    } catch (e) {
      if (e.status === 404) S.conn = 'gone';
      toast(e.message, 'err');
    } finally { S.pending = false; render(); }
  },
  toggleRecover() { S.ui.recover = !S.ui.recover; render(); },
  poolToggle(el) { const pool = new Set(V().settings.extendedPool); if (pool.has(el.dataset.id)) pool.delete(el.dataset.id); else pool.add(el.dataset.id); send('host.settings', { extendedPool: [...pool] }); },
  ruleToggle(el) { const sel = V().settings.rules.selected.filter((x) => x !== el.dataset.id); send('host.settings', { rules: { selected: sel } }); if (S.ui.sheet === 'card') { S.ui.sheet = null; render(); } },
  gview(el) { S.ui.gview = el.dataset.id; localStorage.setItem('deadset:record', el.dataset.id === 'front' ? 'gazette' : 'timeline'); render(); },
  dossier(el) { S.ui.dossier = el.dataset.pid; S.ui.sheet = 'dossier'; uiSound('whoosh'); render(); },
  noteMark(el) { const v = V(); const cur = myNotes(v)[el.dataset.pid]?.mark; saveNote(v, el.dataset.pid, { mark: cur === el.dataset.id ? null : el.dataset.id }); render(); },
  hunch(el) { send('ghost.hunch', { target: el.dataset.id }); },
  gfilter(el) { S.ui.gfilter = el.dataset.id; render(); },
  homeTab(el) { S.ui.homeTab = el.dataset.id; render(); },
  openSeal(el) { S.ui.invite = true; sound.play('crack'); setTimeout(() => sound.play('unfold'), 250); haptic([25, 40, 25]); burstAt(el, { colors: ['#c33a43', '#7d151d', '#ece5d5'], count: 22, power: 4 }); render(); },
  recoverInvite() { S.ui.invite = true; S.ui.recover = true; render(); },
  async recover() {
    try {
      const r = await api(`/api/rooms/${S.code}/recover`, { recoveryCode: S.drafts.recCode });
      saveSession(r.code, r);
      S.token = r.token; S.pid = r.playerId; S.ui.recover = false;
      connect();
    } catch (e) { toast(e.message, 'err'); }
  },
  leave() {
    if (!confirm(t('Forget this seat on this device? You can only get it back with a recovery code from the host.'))) return;
    clearSession(S.code); disconnect(); S.token = null; go('/');
  },
  back() { if (history.length > 1) history.back(); else go('/'); },
  backHome() { S.ui.sheet = null; go('/'); },
  xRedraw() { S.ui.sheet = null; send('host.xredraw'); },
  sheet(el) {
    const id = el.dataset.id; S.ui.sheet = id && S.ui.sheet !== id ? id : null;
    if (S.ui.sheet === 'role') S.trayDot = false;
    if (S.ui.sheet === 'notes') { const v = V(); (S.notesSeen ??= {})[seenKey(v)] = noteCount(v); const top = maxI(v.private); setTimeout(() => { S.inkPriv = Math.max(S.inkPriv ?? -1, top); }, 1600); }
    if (S.ui.sheet) uiSound('whoosh'); render();
  },
  cardInfo(el) { S.ui.cardInfo = { kind: el.dataset.kind, id: el.dataset.id }; S.ui.sheet = 'card'; uiSound('whoosh'); render(); },
  seatSheet(el) { S.ui.sheet = `seat:${el.dataset.id}`; render(); },
  sound() { sound.toggle(); render(); },
  copy(el) { navigator.clipboard?.writeText(el.dataset.text).then(() => toast(t('Invite link copied')), () => notify(el.dataset.text)); burstAt(el); },
  async shareEvening(el) {
    const v = V(); const e = v?.evening; if (!e?.rows?.length) return;
    el.disabled = true;
    try {
      const first = e.rows[0];
      const card = {
        masthead: t('The Dead Set Gazette'), seatWord: t('Seat'), ptsWord: t('pts'),
        dateLine: new Date().toLocaleDateString(getLang(), { day: 'numeric', month: 'long', year: 'numeric' }),
        gamesLine: tp('{n} game', '{n} games', e.games.length),
        title: t('{a} leads the evening', { a: first.name }),
        standingsLabel: t('Tonight\'s ledger'), gamesLabel: t('The games'), moreLabel: t('+{n} more at the table'), earlierLabel: t('…and {n} earlier games'),
        rows: e.rows.map((r) => ({ name: r.name, avatar: r.avatar, pts: r.pts, wins: r.wins, games: r.games })),
        games: e.games.map((g) => ({ mode: modeTitle(g.mode), winners: g.winners ?? [] })),
        url: location.host,
      };
      const how = await shareCard(card, { anon: !!el.dataset.anon, evening: true });
      if (how === 'downloaded') notify(t('The front page is saved to your downloads.'));
      if (how === 'failed') notify(t('The front page could not be drawn.'));
    } finally { el.disabled = false; }
  },
  async shareCard(el) {
    const v = V(); if (!v?.players?.length) return;
    el.disabled = true;
    try {
      const how = await shareCard(shareCardData(v), { anon: !!el.dataset.anon });
      if (how === 'downloaded') notify(t('The front page is saved to your downloads.'));
      if (how === 'failed') notify(t('The front page could not be drawn.'));
    } finally { el.disabled = false; }
  },
  share(el) {
    if (navigator.share) navigator.share({ title: 'Dead Set', text: t('Take a seat at my Dead Set table'), url: el.dataset.text }).catch(() => {});
    else ACT.copy(el);
  },
  ready(el) { if (!V().me.ready) burstAt(el); send('lobby.ready', { ready: !V().me.ready }); },
  async start() { await send('host.start'); },
  async startAnyway() { await send('host.start', { anyway: true }); },
  preset(el) { send('host.settings', { preset: el.dataset.id }); },
  mFilter(el) { const F = S.ui.mfilter ?? (S.ui.mfilter = new Set(['count'])); const k = el.dataset.id; if (F.has(k)) F.delete(k); else F.add(k); render(); },
  ltab(el) { S.ui.ltab = el.dataset.id; render(); },
  recUse() { send('host.settings', { recommended: true }); },
  mtab(el) { S.ui.mtab = el.dataset.id; render(); },
  pause() { send('host.pause'); },
  renamePlayer(el) { const p = player(el.dataset.pid); const name = p ? prompt(t('A new name for {a}', { a: p.name }), p.name) : null; if (name && name.trim()) send('host.rename', { playerId: el.dataset.pid, name: name.trim() }); },
  endVote(el) { send('end.vote', { choice: el.dataset.id }); if (el.dataset.id === 'another' && V()?.host && V()?.phase === 'LOBBY') { S.ui.sheet = 'modes'; render(); } },
  eveningClear() { send('host.eveningClear'); },
  gameMode(el) {
    if (S.ui.sheet === 'modes') { S.ui.sheet = null; render(); }
    if (el.dataset.mode === V().mode) return;
    if (el.dataset.mode !== 'classic') burstAt(el);
    // The server remembers each mode's own last settings.
    send('host.settings', { mode: el.dataset.mode });
  },
  rulesMode(el) { send('host.settings', { rules: { mode: el.dataset.mode } }); },
  ruleCount(el) { send('host.settings', { rules: { count: Number(el.dataset.n) } }); },
  scenMode(el) { send('host.settings', { scenario: { mode: el.dataset.mode } }); },
  transport(el) { send('host.settings', { transport: el.dataset.mode }); },
  seat(el) { send('host.seat', { playerId: el.dataset.pid, dir: Number(el.dataset.dir) }); },
  kick(el) { if (confirm(t('Remove {name} from the table?', { name: rawName(el.dataset.pid) }))) { S.ui.sheet = null; send('host.kick', { playerId: el.dataset.pid }); } },
  advance(el) { S.ui.sheet = null; send('host.advance', { skipAll: !!el.dataset.skip }); },
  extend() { send('host.extend', { seconds: 30 }); },
  end() { if (confirm(t('End the match now? It will be recorded as abandoned — no faction wins.'))) { S.ui.sheet = null; send('host.end'); } },
  rematch() { S.ui.sheet = null; send('host.rematch'); },
  claim() { send('host.claim'); },
  issueRecovery() { const id = S.drafts.recPick || V().players.find((p) => p.id !== V().me?.id)?.id; if (id) send('host.recovery', { playerId: id }); },
  flip(el) {
    const k = el.dataset.key;
    if (k === 'sheet') return;
    S.ui.flipped[k] = !S.ui.flipped[k];
    if (S.ui.flipped[k]) cue('turn', { mine: true }); // M1 Turn: your own card
    render();
  },
  ack(el) { burstAt(el); send(V().mode === 'missions' ? 'm.ack' : 'role.ack'); },
  unveil() { S.ui.veiled[V().phaseId] = false; render(); },
  veil() { S.ui.veiled[V().phaseId] = true; render(); },
  async immunity() { await send('day.immunity'); },
  shoot(el) { picked(el, true, true); const cur = V().action.abilities.find((x) => x.kind === 'shoot')?.choice; send('day.shoot', { target: cur === el.dataset.id ? null : el.dataset.id }); },
  pickNominate(el) { picked(el); S.sel.nominate = S.sel.nominate === el.dataset.id ? null : el.dataset.id; render(); },
  async nominate(el) { burstAt(el, { colors: ['#e2585e', '#ece5d5'] }); if (S.sel.nominate) await send('day.nominate', { target: S.sel.nominate }); },
  pickVote(el) { picked(el, true); S.sel.vote = el.dataset.id; render(); },
  async vote(el) {
    if (!S.sel.vote) return;
    const ok = await send('day.ballot', { target: S.sel.vote });
    if (ok) { cue('stamp', { mine: true }); burstAt(el, { colors: ['#e2585e', '#ece5d5'], count: 18 }); S.sel.vote = undefined; render(); }
  },
  pickRetaliate(el) { picked(el, true); S.sel.retaliate = el.dataset.id; render(); },
  retaliate(el) { send('day.retaliate', { target: el.dataset.none ? null : S.sel.retaliate }); },
  pickSwap(el) {
    picked(el, false, true);
    const cur = S.sel.swap !== undefined ? S.sel.swap : V().action.choice;
    S.sel.swap = cur === el.dataset.id ? null : el.dataset.id;
    send('dream.swap', { target: S.sel.swap }, { quiet: true });
    render();
  },
  pickTarget(el) {
    picked(el, el.classList.contains('kill'));
    const s = V().action.schema;
    const uses = s.uses ?? 1;
    let sel = [...(S.sel.uses ?? [])];
    const id = el.dataset.id;
    const i = sel.findIndex((u) => u.target === id);
    if (i >= 0) sel.splice(i, 1);
    else if (uses === 1) sel = [{ target: id, option: sel[0]?.option ?? (s.options?.length === 1 ? s.options[0].id : undefined) }];
    else if (sel.length < uses) sel.push({ target: id });
    else { sel.shift(); sel.push({ target: id }); }
    S.sel.uses = sel; render();
  },
  pickUseOption(el) { uiSound('pick'); const sel = [...(S.sel.uses ?? [])]; sel[Number(el.dataset.i)] = { ...sel[Number(el.dataset.i)], option: el.dataset.id }; S.sel.uses = sel; render(); },
  pickOption(el) { picked(el); S.sel.uses = S.sel.uses?.[0]?.option === el.dataset.id ? [] : [{ option: el.dataset.id }]; render(); },
  pickNightmare(el) { picked(el); S.sel.nightmare = S.sel.nightmare === el.dataset.id ? null : el.dataset.id; render(); },
  pickConspire(el) { picked(el); S.sel.conspire = el.dataset.id; render(); },
  conspire() { send('conspire.open', { target: S.sel.conspire }); },
  pickDeath(el) {
    picked(el, true);
    const D = V().action.death;
    let sel = [...(S.sel.death ?? D.proposals[V().me.id] ?? [])];
    const id = el.dataset.id;
    if (sel.includes(id)) sel = sel.filter((x) => x !== id);
    else if (sel.length < D.capacity) sel.push(id);
    else { sel.shift(); sel.push(id); }
    S.sel.death = sel; render();
    clearTimeout(ACT._dp);
    ACT._dp = setTimeout(() => send('death.propose', { targets: sel }, { quiet: true }), 250);
  },
  async commit(el) {
    const a = V().action;
    const payload = {};
    if (a.death) payload.death = S.sel.death ?? a.death.proposals[V().me.id] ?? [];
    else if (a.schema && !a.schema.blocked && a.schema.kind !== 'chat' && (S.sel.uses ?? []).length) payload.uses = S.sel.uses;
    else payload.pass = true;
    if (a.nightmare) payload.nightmare = S.sel.nightmare ?? a.nightmare.choice ?? null;
    burstAt(el, { colors: ['#a9bcd0', '#dde2ea'] });
    const ok = await send('night.commit', payload);

  },
  reopen() { send('night.reopen'); },
  chatTab(el) { S.ui.chat = el.dataset.id; render(); },
  tab(el) { S.ui.tab = el.dataset.id; render(); },
  momentNext() { if (!S.moment?.at) nextMoment(); },
  deckMode(el) {
    const mode = el.dataset.mode;
    const sug = V().setup?.suggestions?.[0]?.roles;
    send('host.settings', mode === 'exact' ? { deckMode: 'exact', customRoles: Object.keys(V().settings.customRoles || {}).length ? V().settings.customRoles : (sug ?? {}) } : { deckMode: 'auto' });
  },
  roleCount(el) {
    const counts = { ...(V().settings.customRoles || {}) };
    const id = el.dataset.id;
    counts[id] = Math.max(0, Math.min(25, (counts[id] || 0) + Number(el.dataset.d)));
    if (!counts[id]) delete counts[id];
    send('host.settings', { customRoles: counts }, { quiet: true });
  },
  useSuggestion(el) {
    const g = V().setup?.suggestions?.find((x) => x.key === el.dataset.id);
    if (g) { burstAt(el); send('host.settings', { deckMode: 'exact', customRoles: g.roles }); }
  },
  reshuffleSuggest() { send('host.settings', { suggestSeed: (V().settings.suggestSeed || 0) + 1 }, { quiet: true }); },
  dreamWeight(el) { send('host.settings', { dreamWeights: { [el.dataset.id]: Number(el.dataset.w) } }, { quiet: true }); },
  avatarSheet() { S.ui.sheet = 'avatar'; uiSound('whoosh'); render(); },
  avPart(el) { const a = { ...myAvatar(), [el.dataset.k]: Number(el.dataset.v) }; saveAvatar(a); },
  avRandom() { saveAvatar(randomAvatar()); },
  codeTap(el) {
    // Five quick taps on the room code open the hidden practice-bots panel.
    const now = Date.now();
    S.codeTaps = (S.codeTaps || []).filter((x) => now - x < 3000).concat(now);
    if (S.codeTaps.length >= 5) { S.codeTaps = []; S.ui.botsPanel = !S.ui.botsPanel; render(); return; }
    if (S.codeTaps.length === 1) ACT.copy(el); // only the first tap of a burst copies the link
  },
  addBots(el) {
    const n = el.dataset.n === 'fill10' ? Math.max(0, 10 - V().players.length) : Number(el.dataset.n);
    if (n > 0) send('host.bots', { count: n });
  },
  clearBots() { send('host.botsClear'); },
  tutorialToggle(el) {
    const on = el.type === 'checkbox' ? el.checked : !tipsOn();
    localStorage.setItem(TIPS_KEY, on ? '1' : '0');
    if (on) localStorage.removeItem(TIPS_SEEN);
    render();
  },
  awakeToggle(el) {
    try { localStorage.setItem(AWAKE_KEY, el.checked ? '1' : '0'); } catch { /* private mode */ }
    syncWake(); render();
  },
  tutorialOff() { localStorage.setItem(TIPS_KEY, '0'); render(); },
  phoneMusicToggle(el) {
    const on = el.type === 'checkbox' ? el.checked : !phoneMusicOn();
    try { localStorage.setItem(MUSIC_KEY, on ? '1' : '0'); } catch { /* private mode */ }
    if (on) { sound.unlock(); if (!sound.on) sound.toggle(); }
    render();
  },
  coachDone(el) { const seen = tipsSeen(); seen.add(el.dataset.id); localStorage.setItem(TIPS_SEEN, JSON.stringify([...seen])); render(); },
  recap() { S.ui.recap = { i: 0, play: false }; uiSound('whoosh'); render(); },
  recapClose() { clearInterval(S.recapTimer); S.ui.recap = null; render(); },
  recapStep(el) { S.ui.recap.i += Number(el.dataset.d); render(); },
  recapPlay() {
    S.ui.recap.play = !S.ui.recap.play;
    clearInterval(S.recapTimer);
    if (S.ui.recap.play) {
      S.recapTimer = setInterval(() => {
        const n = recapSteps(V()).length;
        if (!S.ui.recap || S.ui.recap.i >= n - 1) { clearInterval(S.recapTimer); if (S.ui.recap) S.ui.recap.play = false; render(); return; }
        S.ui.recap.i++; pubSound('page'); render();
      }, 5200);
    }
    render();
  },
  langSheet() { S.ui.sheet = S.ui.sheet === 'lang' ? null : 'lang'; render(); },
  setLang(el) {
    if (el.dataset.id) localStorage.setItem(LANG_KEY, el.dataset.id); else localStorage.removeItem(LANG_KEY);
    S.ui.sheet = null;
    loadLang(wantedLang()).then(render);
  },
  async cancelStart() { await send('host.cancelStart', {}); },
  boardScore() { sound.unlock(); if (!sound.on) sound.toggle(); S.board.audio = true; S.board.muted = false; reportBoardAudio(true); render(); },
  boardMute() { S.board.audio = false; S.board.muted = true; score.stop(); reportBoardAudio(false); render(); },
};

Object.assign(ACT, exorcismActs({ S, V, send: (...a) => send(...a), render: () => render(), picked, burstAt, sound, haptic }), {
  xCat(el) {
    const all = (S.content?.exorcism?.categories ?? []).map((c) => c.id);
    const on = new Set(V().settings.x?.categories ?? all);
    if (on.has(el.dataset.id)) on.delete(el.dataset.id); else on.add(el.dataset.id);
    send('host.settings', { x: { categories: all.filter((id) => on.has(id)) } }, { quiet: true });
  },
});
Object.assign(ACT, midnightActs({ S, V, send: (...a) => send(...a), render: () => render(), burstAt, sound, haptic }));
Object.assign(ACT, graveActs({ S, V, send: (...a) => send(...a), render: () => render(), haptic }));
Object.assign(ACT, omenActs({ S, V, send: (...a) => send(...a), render: () => render(), haptic }));
Object.assign(ACT, mirrorActs({ S, V, send: (...a) => send(...a), render: () => render(), haptic }));
Object.assign(ACT, curseActs({ S, V, send: (...a) => send(...a), render: () => render(), haptic }));
Object.assign(ACT, huntActs({ S, V, send: (...a) => send(...a), render: () => render(), haptic }));
Object.assign(ACT, ritualActs({ S, V, send: (...a) => send(...a), render: () => render(), haptic, sound }));
Object.assign(ACT, sketchesActs({ S, V, send: (...a) => send(...a), render: () => render(), haptic }));
Object.assign(ACT, mimicActs({ S, V, send: (...a) => send(...a), render: () => render(), haptic }));
Object.assign(ACT, seanceActs({ S, V, send: (...a) => send(...a), render: () => render(), haptic, notify: (x) => notify(x) }));
Object.assign(ACT, carnivalActs({ S, V, send: (...a) => send(...a), render: () => render(), burstAt, sound, haptic }));
Object.assign(ACT, coffinsActs({ S, V, send: (...a) => send(...a), render: () => render(), burstAt, sound, haptic }));
Object.assign(ACT, missionActs({ S, V, send: (...a) => send(...a), render: () => render(), picked, burstAt, sound, haptic }));

const QUIET = new Set([...RITUAL_QUIET, ...HUNT_QUIET, ...OMEN_QUIET, ...MIRROR_QUIET, ...SKETCHES_QUIET, ...CURSE_QUIET, ...MIMIC_QUIET, ...GRAVE_QUIET, ...SEANCE_QUIET, ...MIDNIGHT_QUIET, ...CARNIVAL_QUIET, ...COFFINS_QUIET, 'xPickVote', 'xPickGuess', 'xFlip', 'xPeek', 'xGrid', 'mPickLantern', 'mPickTeam', 'mPickWard', 'mPickHunch', 'mPickCandle', 'mPickWitness', 'mPickHaunt', 'mPickAccuse', 'mPickReckon', 'mPickCard', 'avPart', 'avRandom', 'codeTap', 'boardScore', 'boardMute', 'pickNominate', 'pickVote', 'pickRetaliate', 'pickSwap', 'pickTarget', 'pickOption', 'pickNightmare', 'pickConspire', 'pickDeath', 'shoot', 'sound', 'pickUseOption', 'momentNext']);
// Y7: the lens on a crowded table (19+ seats). Press and slide: the selectable seat nearest the finger rises
// in the lens; lift to pick it (the dock then names it again before you confirm). A plain tap still works.
let lensDrag = null;
function lensNearest(ring, x, y) {
  let best = null; let bd = 1e9;
  for (const b of ring.querySelectorAll('.tok.can')) {
    const r = b.querySelector('.tok-disc').getBoundingClientRect();
    const d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
    if (d < bd) { bd = d; best = b; }
  }
  return bd < 56 ? best : null;
}
function lensAt(e) {
  const b = lensNearest(lensDrag.ring, e.clientX, e.clientY);
  const id = b?.dataset.id ?? null;
  if (id !== S.ui.lens) { S.ui.lens = id; if (id) uiHaptic(4); render(); }
}
document.addEventListener('pointerdown', (e) => {
  const ring = e.target.closest?.('.ring.step-crowded.picking');
  if (!ring) return;
  lensDrag = { ring, moved: false, x: e.clientX, y: e.clientY };
  lensAt(e);
}, true);
document.addEventListener('pointermove', (e) => {
  if (!lensDrag) return;
  if (Math.hypot(e.clientX - lensDrag.x, e.clientY - lensDrag.y) > 6) lensDrag.moved = true;
  lensDrag.ring = document.querySelector('.ring.step-crowded.picking') ?? lensDrag.ring;
  lensAt(e);
}, true);
let lensSwallow = false;
['pointerup', 'pointercancel'].forEach((type) => document.addEventListener(type, (e) => {
  if (!lensDrag) return;
  const { moved } = lensDrag;
  lensDrag = null;
  const id = S.ui.lens;
  S.ui.lens = null;
  if (type === 'pointerup' && moved && id) {
    const b = document.querySelector(`.ring.step-crowded .tok.can[data-id="${CSS.escape(id)}"]`);
    if (b) { lensSwallow = true; setTimeout(() => { lensSwallow = false; }, 400); ACT[b.dataset.act]?.(b, e); }
  }
  render();
}, true));
document.addEventListener('click', (e) => { if (lensSwallow) { lensSwallow = false; e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[data-link]');
  if (link && link.origin === location.origin && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(link.pathname + link.hash); return; }
  const el = e.target.closest('[data-act]');
  if (!el || el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type !== 'checkbox')) return;
  if (el.tagName === 'INPUT') { ACT[el.dataset.act]?.(el); return; }
  e.preventDefault();
  if (el.disabled || el.hasAttribute('data-pending')) return;
  if (!QUIET.has(el.dataset.act)) { uiSound('tap'); uiHaptic(6); }
  ACT[el.dataset.act]?.(el);
});

// Hold-to-confirm buttons: irreversible host / ability actions need a deliberate press.
let holdTimer = null;
function cancelHold() {
  clearTimeout(holdTimer); holdTimer = null;
  if (S.ui.holding) { document.querySelectorAll('.hold.holding').forEach((b) => b.classList.remove('holding')); S.ui.holding = null; }
}
const HOLD_MS = 650; // = --t-seal
document.addEventListener('pointerdown', (e) => {
  sound.unlock();
  const el = e.target.closest('[data-hold]');
  if (!el || el.disabled || el.hasAttribute('data-pending')) return;
  e.preventDefault();
  cancelHold();
  const key = el.dataset.key.replace(/^hold-/, '');
  if (el.dataset.hold === 'openSeal') sound.unlock();
  S.ui.holding = key;
  el.classList.add('holding');
  uiHaptic(8);
  holdTimer = setTimeout(() => {
    holdTimer = null; S.ui.holding = null; el.classList.remove('holding');
    if (el.dataset.hold !== 'openSeal') { cue('seal', { mine: true }); burstAt(el); }
    ACT[el.dataset.hold]?.(el);
  }, calm.matches ? 450 : HOLD_MS); // M1 Seal: one hold length for every hold-to-confirm
});
['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => { if (holdTimer) cancelHold(); }, true));
document.addEventListener('pointerout', (e) => { if (holdTimer && e.target.closest?.('[data-hold]') && !e.target.closest('[data-hold]').contains(e.relatedTarget)) cancelHold(); }, true);
document.addEventListener('keydown', (e) => {
  const h = e.target.closest?.('[data-hold]');
  if (h && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!h.disabled) ACT[h.dataset.hold]?.(h); return; }
  if (e.key === 'Escape' && S.ui.sheet) { S.ui.sheet = null; render(); return; }
  // DS-008: Tab and Shift+Tab stay inside an open dialog.
  if (e.key === 'Tab') {
    const box = document.querySelector('.sheet[role="dialog"], .recap[role="dialog"]');
    if (box) {
      const f = [...box.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null);
      if (f.length) {
        const first = f[0]; const last = f.at(-1);
        if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
  }
  if (e.key === 'Escape' && S.moment) { nextMoment(); return; }
  if (e.key !== 'Enter' || !e.target.dataset?.draft) return;
  const k = e.target.dataset.draft;
  if (k === 'createName') ACT.create();
  if (k === 'joinCode') ACT.gotoRoom();
  if (k === 'joinName') ACT.join();
  if (k === 'recCode') ACT.recover();
  if (k === 'gWord' && S.sel.gn) ACT.gSign();
});
document.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-hold]')) e.preventDefault(); });

const textTimers = {};
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.draft) {
    if (S.ui.ferr?.[el.dataset.draft]) { delete S.ui.ferr[el.dataset.draft]; render(); el.focus?.(); }
    let v = el.value;
    if (el.dataset.draft === 'joinCode') { v = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); el.value = v; }
    S.drafts[el.dataset.draft] = v;
    if (el.dataset.draft === 'joinCode') render(); // a full code shows two ways on: join, or open the TV table
    if (el.dataset.draft === 'gWord') render(); // the dock's Give the sign follows the word
  }
  if (el.dataset.note) { saveNote(V(), el.dataset.note, { text: el.value.slice(0, 600) }); return; }
  if (el.dataset.setText) {
    const path = el.dataset.setText;
    clearTimeout(textTimers[path]);
    textTimers[path] = setTimeout(() => send('host.settings', nest(path, el.value), { quiet: true }), 450);
  }
});
// The guide's chapter menu follows the page as you scroll (the last chapter or section whose top has passed).
addEventListener('scroll', () => {
  const sel = document.querySelector('.g-jump select');
  if (!sel || sel === document.activeElement) return;
  let cur = sel.options[0]?.value;
  for (const o of sel.options) { const el = document.getElementById(o.value); if (el && el.getBoundingClientRect().top < 120) cur = o.value; }
  if (sel.value !== cur) sel.value = cur;
}, { passive: true });
document.addEventListener('change', (e) => {
  const el = e.target;
  const s = V()?.settings;
  if (el.dataset.draft) S.drafts[el.dataset.draft] = el.value;
  if (el.dataset.set) send('host.settings', nest(el.dataset.set, Number(el.value)));
  if (el.dataset.setBool) send('host.settings', { [el.dataset.setBool]: el.checked });
  if (el.dataset.setStr) send('host.settings', { [el.dataset.setStr]: el.value });
  if (el.dataset.actChange === 'guideJump') {
    // U7: basics sections stay on /guide; a game opens its own chapter; Classic's parts are sections of it.
    const v = el.value;
    go(v.startsWith('m-') ? `/guide/${v.slice(2)}` : v.startsWith('c-') ? `/guide/classic#${v}` : `/guide#${v}`);
    return;
  }
  if (el.dataset.actChange === 'pool' && s) {
    const pool = new Set(s.extendedPool);
    if (el.checked) pool.add(el.dataset.id); else pool.delete(el.dataset.id);
    send('host.settings', { extendedPool: [...pool] });
  }
  if (el.dataset.actChange === 'rule' && s) {
    const sel = new Set(s.rules.selected);
    if (el.checked) sel.add(el.dataset.id); else sel.delete(el.dataset.id);
    send('host.settings', { rules: { selected: [...sel] } });
  }
  if (el.dataset.actChange === 'tableLang') send('host.settings', { lang: el.value });
  if (el.dataset.actChange === 'clueOdds') send('host.settings', { clueOdds: Number(el.value) });
  if (el.dataset.actChange === 'leaderMode') send('host.settings', { leaderMode: el.value });
  if (el.dataset.actChange === 'missionCards') send('host.settings', { missionCards: Number(el.value) });
  if (el.dataset.actChange === 'mRole') send('host.settings', { mRoles: { [el.dataset.id]: el.checked } });
  if (el.dataset.actChange === 'xSet') {
    const k = el.dataset.id;
    send('host.settings', { x: { [k]: el.type === 'checkbox' ? el.checked : ['demons', 'rounds'].includes(k) ? Number(el.value) : el.value } });
  }
  // Mode setups whose handlers live in their own modules (Coffins, Carnival).
  if (['cSet', 'kSet', 'nSet', 'sSet', 'gSet', 'gCap', 'qSet', 'wSet'].includes(el.dataset.actChange)) ACT[el.dataset.actChange]?.(el);
  if (el.dataset.actChange === 'tieBreak') send('host.settings', { tieBreak: el.checked ? 'coin' : 'none' });
  if (el.dataset.actChange === 'assign') send('host.assign', { playerId: el.dataset.pid, roleId: el.value || null });
});
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (f.dataset.form === 'chat') {
    e.preventDefault();
    const text = (S.drafts.chat ?? '').trim();
    if (!text) return;
    S.drafts.chat = '';
    f.querySelector('input').value = '';
    send('chat.send', { channel: f.dataset.id, text });
  }
});

function nest(path, value) {
  const parts = path.split('.');
  const out = {};
  let o = out;
  parts.forEach((p, i) => { if (i === parts.length - 1) o[p] = value; else { o[p] = {}; o = o[p]; } });
  return out;
}

// Subtle 3D tilt on pointer devices only, respecting reduced motion.
const fine = matchMedia('(hover: hover) and (pointer: fine)');
document.addEventListener('pointermove', (e) => {
  if (!fine.matches || calm.matches) return;
  const card = e.target.closest?.('[data-tilt]');
  document.querySelectorAll('[data-tilt]').forEach((c) => { if (c !== card) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } });
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
  card.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 12}deg`);
});

loadContent();
loadLang(wantedLang()).finally(boot);
