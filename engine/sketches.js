// Dead Set: Criminal Sketches — draw the thing, one stroke each; one of you never saw it (see SKETCHES.md,
// design/NEXT-SIX-MODES.md §3).
//
// Every Witness sees a secret word; the Forger sees only its category. In seat order from a random first
// artist, each player adds one continuous stroke to a shared police sketch, for two laps. Then everyone points
// at the Forger. A caught Forger may still name the word from eight of its category. Several rounds; the Forger
// changes every round.
//
// Strokes are points in a 0–1000 square, flat [x, y, x, y, …]. While a stroke is being drawn the phone streams
// chunks through the live ink channel (server/rooms.js, not stored); the finished stroke arrives as the command
// `d.stroke` and is the only thing kept.

import { GameError, pub } from './state.js';
import { ROLES } from './content.js';
import { CATEGORIES, categoryById, WORD_LANGS } from './words.js';
import { seatOrder, shuffleWith, enterPhase, resetForMode, castBallot, addScores, leaders, touch } from './kit.js';

export const D_PHASES = ['D_WORD', 'D_DRAW', 'D_VOTE', 'D_GUESS', 'D_REVEAL'];
export const isSketchPhase = (ph) => typeof ph === 'string' && ph.startsWith('D_');
export const D_MIN = 5;
export const D_MAX = 10;
export const D_RETURN_SECONDS = 60;
export const D_ROUNDS = [3, 4, 5];
export const D_LAPS = [1, 2, 3];
export const D_DEFAULTS = { rounds: 4, laps: 2 };
export const D_TIMER_DEFAULTS = { dWord: 12, dTurn: 15, dVote: 60, dGuess: 30, dReveal: 14 };
/** A stroke: at most this many points (after the phone's simplification) and this much ink time. */
export const D_STROKE_POINTS = 600;
export const D_INK_MS = 6000;
export const D_OPTIONS = 8;
export const D_POINTS = { escape: 2, named: 1, caught: 1, rightVote: 1 };

/**
 * The drawable words: categories from the shared word pool (engine/words.js) minus the words a single ink line
 * can't carry (abstract ideas, weather states, sounds, colours) and minus realistic weapons. Index-aligned across
 * the seven languages like the pool itself.
 */
const DRAW = {
  ANIMALS: [], FOOD: ['salt', 'coffee', 'soup'], HOUSE: ['attic', 'cellar'], PLACES: ['market', 'school', 'hotel', 'museum', 'station'],
  JOBS: ['judge', 'teacher'], NATURE: ['fog', 'wind', 'ice'], TRANSPORT: [], SPOOKY: ['curse', 'scream', 'shadow'], CLOTHES: [],
  TOOLS: [], BODY: ['back', 'skin', 'blood'], SKY: ['dawn', 'dusk', 'breeze', 'drizzle', 'haze', 'heatwave', 'twilight', 'frost', 'hail', 'horizon', 'orbit'],
  MUSIC: ['song', 'choir', 'opera', 'band', 'concert', 'lullaby', 'record', 'note'], SEA: ['tide'], CASTLE: ['banquet'],
  KITCHEN: ['pepper', 'sugar'], PLANTS: ['moss'], MAGIC: ['spell', 'charm', 'prophecy', 'ritual', 'oracle'],
  BUILDINGS: ['bank', 'factory', 'warehouse', 'bakery'],
  PLAY: ['goal', 'match', 'race', 'team', 'coach', 'score', 'jump', 'referee'],
};
export const D_CATEGORIES = Object.keys(DRAW);
/** Drawable word indices of a category. */
export function drawable(catId) {
  const cat = categoryById(catId);
  if (!cat || !DRAW[catId]) return [];
  const skip = new Set(DRAW[catId]);
  return cat.words.en.map((w, i) => (skip.has(w) ? -1 : i)).filter((i) => i >= 0);
}
export const D_WORD_COUNT = D_CATEGORIES.reduce((s, c) => s + drawable(c).length, 0);

let RNG = null;
const T = (m, key) => m.settings.timers?.[key] ?? D_TIMER_DEFAULTS[key] ?? 0;
const D = (m) => m.D;
const enter = (m, phase, now, seconds) => enterPhase(m, phase, now, seconds, m.D?.round ?? 0);
export const dSettings = (s) => ({ ...D_DEFAULTS, ...(s.d || {}) });
const langOf = (m) => (WORD_LANGS.includes(m.config?.lang) ? m.config.lang : 'en');
const wordText = (lang, cat, idx) => { const c = categoryById(cat); return (c?.words[lang] ?? c?.words.en)?.[idx] ?? ''; };
const catName = (lang, cat) => { const c = categoryById(cat); return c?.name[lang] ?? c?.name.en ?? cat; };

// ── Settings ───────────────────────────────────────────────────────────────
export function applySketchPatch(s, patch) {
  if (!patch || typeof patch !== 'object') return;
  const k = dSettings(s);
  if (D_ROUNDS.includes(Number(patch.rounds))) k.rounds = Number(patch.rounds);
  if (D_LAPS.includes(Number(patch.laps))) k.laps = Number(patch.laps);
  s.d = k;
}

export function validateSketches(n) {
  const errors = [];
  if (n < D_MIN) errors.push(['At least {min} players are needed (currently {n}).', { min: D_MIN, n }]);
  if (n > D_MAX) errors.push(['{preset} supports at most {n} players.', { preset: 'sketches', n: D_MAX }]);
  return { ok: errors.length === 0, errors, warnings: [], publicDeck: { exact: {} }, suggestions: [] };
}

// ── Start and rounds ───────────────────────────────────────────────────────
export function startSketches(m, rng, now, { forceForger = null, forceWord = null } = {}) {
  RNG = rng;
  const k = dSettings(m.settings);
  resetForMode(m, { roleId: 'D_WITNESS', alignment: ROLES.D_WITNESS.alignment, config: { mode: 'sketches', preset: 'sketches', sketches: true, ...k, lang: m.settings.lang || 'en' } });
  const ids = seatOrder(m);
  m.D = {
    round: 0, rounds: k.rounds, laps: k.laps, order: [], turn: 0, turnSeq: 0, forger: null, cat: null, word: null,
    strokes: [], votes: {}, options: [], guess: null, scores: Object.fromEntries(ids.map((id) => [id, 0])),
    forged: Object.fromEntries(ids.map((id) => [id, 0])), last: null, history: [], winners: null, forceForger, forceWord,
  };
  pub(m, ['The witnesses gather. {n} sketches; one of you saw nothing.', { n: k.rounds }], 'phase', { ev: 'd-begin', rounds: k.rounds });
  nextRound(m, now);
}

/** The Forger: whoever has forged least, never twice in a row (unless the table insists by test). */
function pickForger(m, ids) {
  const st = D(m);
  if (st.forceForger && ids.includes(st.forceForger)) { const f = st.forceForger; st.forceForger = null; return f; }
  const prev = st.forger;
  const least = Math.min(...ids.filter((id) => id !== prev).map((id) => st.forged[id] ?? 0));
  const pool = ids.filter((id) => id !== prev && (st.forged[id] ?? 0) === least);
  return pool[RNG.int(pool.length, 'dforger')];
}

/** A word nobody at this table has drawn lately, from a random drawable category. */
function pickWord(m) {
  const st = D(m);
  if (st.forceWord) { const w = st.forceWord; st.forceWord = null; return w; }
  const seen = new Set(m.dSeen ?? []);
  for (let tries = 0; tries < 40; tries++) {
    const cat = D_CATEGORIES[RNG.int(D_CATEGORIES.length, 'dcat')];
    const words = drawable(cat).filter((i) => !seen.has(`${cat}:${i}`));
    if (words.length >= D_OPTIONS) return { cat, word: words[RNG.int(words.length, 'dword')] };
  }
  const cat = D_CATEGORIES[RNG.int(D_CATEGORIES.length, 'dcat')];
  const words = drawable(cat);
  return { cat, word: words[RNG.int(words.length, 'dword')] };
}

function nextRound(m, now) {
  const st = D(m);
  const ids = seatOrder(m);
  st.round++;
  st.forger = pickForger(m, ids);
  st.forged[st.forger] = (st.forged[st.forger] ?? 0) + 1;
  const { cat, word } = pickWord(m);
  st.cat = cat;
  st.word = word;
  m.dSeen = [...(m.dSeen ?? []), `${cat}:${word}`].slice(-120);
  // The guess: the word and seven others of its category, shuffled.
  const others = shuffleWith(RNG, drawable(cat).filter((i) => i !== word), 'dopts').slice(0, D_OPTIONS - 1);
  st.options = shuffleWith(RNG, [word, ...others], 'dopts2');
  const first = RNG.int(ids.length, 'dfirst');
  st.order = [...ids.slice(first), ...ids.slice(0, first)];
  st.turn = 0;
  st.strokes = [];
  st.votes = {};
  st.guess = null;
  st.last = null;
  m.players.forEach((p) => { const f = p.id === st.forger; p.roleId = f ? 'D_FORGER' : 'D_WITNESS'; p.originalRoleId = p.roleId; p.alignment = ROLES[p.roleId].alignment; });
  pub(m, ['Sketch {n} of {m}: {category}.', { n: st.round, m: st.rounds, category: catName(langOf(m), cat) }], 'phase', { ev: 'd-start', round: st.round, cat, first: st.order[0] });
  enter(m, 'D_WORD', now, T(m, 'dWord'));
}

const turnsTotal = (st) => st.order.length * st.laps;
export const artistOf = (st) => (st.turn < turnsTotal(st) ? st.order[st.turn % st.order.length] : null);

function openDraw(m, now) {
  const st = D(m);
  st.turn = 0;
  st.turnSeq++;
  enter(m, 'D_DRAW', now, T(m, 'dTurn'));
}

/** Pass the pencil: the next artist, or the vote after the last lap. The phase stays (no arch per turn). */
function nextTurn(m, now) {
  const st = D(m);
  st.turn++;
  st.turnSeq++;
  if (st.turn >= turnsTotal(st)) {
    pub(m, ['The sketch is finished. Who never saw it?', {}], 'phase', { ev: 'd-vote' });
    enter(m, 'D_VOTE', now, T(m, 'dVote'));
    return;
  }
  m.deadline = now + T(m, 'dTurn') * 1000;
  touch(m);
}

/** A stroke as sent by a phone: integers 0–1000, an even count, at most D_STROKE_POINTS points. */
export function cleanStroke(pts) {
  if (!Array.isArray(pts) || pts.length < 2 || pts.length % 2 || pts.length > D_STROKE_POINTS * 2) return null;
  const out = new Array(pts.length);
  for (let i = 0; i < pts.length; i++) {
    const v = pts[i];
    if (!Number.isInteger(v) || v < 0 || v > 1000) return null;
    out[i] = v;
  }
  return out;
}

function closeVote(m, now) {
  const st = D(m);
  const ids = seatOrder(m);
  const tally = {};
  for (const id of ids) { const t = st.votes[id]; if (t) tally[t] = (tally[t] ?? 0) + 1; }
  const top = Math.max(0, ...Object.values(tally));
  const most = Object.keys(tally).filter((id) => tally[id] === top);
  // Only a single, outright most-voted player is accused; a tie lets the Forger slip away.
  const accused = top > 0 && most.length === 1 ? most[0] : null;
  const caught = accused === st.forger;
  st.last = { round: st.round, forger: st.forger, cat: st.cat, word: st.word, votes: { ...st.votes }, tally, accused, caught, guess: null, named: false, deltas: {} };
  pub(m, caught ? ['The table points at {name}.', { name: m.players.find((p) => p.id === accused)?.name ?? '' }] : ['The Forger slips away.', {}], 'phase',
    { ev: 'd-votes', votes: { ...st.votes }, tally, accused, caught, forger: caught ? st.forger : null });
  if (caught) enter(m, 'D_GUESS', now, T(m, 'dGuess'));
  else reveal(m, now);
}

function reveal(m, now) {
  const st = D(m);
  const ids = seatOrder(m);
  const L = st.last;
  const deltas = {};
  if (!L.caught) deltas[st.forger] = D_POINTS.escape;
  else if (L.named) deltas[st.forger] = D_POINTS.named;
  else for (const id of ids) if (id !== st.forger) deltas[id] = (deltas[id] ?? 0) + D_POINTS.caught;
  for (const id of ids) if (id !== st.forger && st.votes[id] === st.forger) deltas[id] = (deltas[id] ?? 0) + D_POINTS.rightVote;
  addScores(st.scores, deltas, ids);
  L.deltas = deltas;
  L.strokes = st.strokes.map((s) => ({ ...s }));
  st.history.push({ ...L }); // with its strokes: the end screen shows (and saves) every sketch
  const lang = langOf(m);
  const line = !L.caught ? ['{name} forged the sketch and got away. It was {word}.', { name: m.players.find((p) => p.id === st.forger)?.name ?? '', word: wordText(lang, st.cat, st.word) }]
    : L.named ? ['{name} was caught, but named the word: {word}.', { name: m.players.find((p) => p.id === st.forger)?.name ?? '', word: wordText(lang, st.cat, st.word) }]
      : ['{name} was caught and could not name the word: {word}.', { name: m.players.find((p) => p.id === st.forger)?.name ?? '', word: wordText(lang, st.cat, st.word) }];
  pub(m, line, 'phase', { ev: 'd-reveal', round: st.round, forger: st.forger, cat: st.cat, word: st.word, caught: L.caught, named: L.named, guess: L.guess, deltas });
  enter(m, 'D_REVEAL', now, T(m, 'dReveal'));
}

function finish(m, now) {
  const st = D(m);
  const ids = seatOrder(m);
  st.winners = leaders(st.scores, ids);
  m.dScores = { ...st.scores };
  m.winner = 'SKETCHES';
  m.endReason = st.winners.length > 1 ? ['{n} witnesses share the victory.', { n: st.winners.length }] : ['The sharpest eye at the table wins.', {}];
  pub(m, m.endReason, 'end', { ev: 'end', winner: 'SKETCHES', pids: [...st.winners], reason: m.endReason });
  enter(m, 'ENDED', now, D_RETURN_SECONDS);
}

// ── Commands ───────────────────────────────────────────────────────────────
export function sketchesCommand(m, p, type, payload, rng, now) {
  RNG = rng;
  const st = D(m);
  switch (type) {
    case 'd.stroke': {
      if (m.phase !== 'D_DRAW') throw new GameError('That window has closed.', 'STALE');
      if (artistOf(st) !== p.id) throw new GameError('It is not your turn to draw.');
      if (Number(payload.turn) !== st.turnSeq) throw new GameError('That window has closed.', 'STALE');
      const pts = payload.pts == null || (Array.isArray(payload.pts) && payload.pts.length === 0) ? [] : cleanStroke(payload.pts);
      if (pts == null) throw new GameError('That stroke could not be read.');
      if (pts.length) st.strokes.push({ by: p.id, pts, lap: Math.floor(st.turn / st.order.length) });
      return nextTurn(m, now);
    }
    case 'd.vote': {
      if (m.phase !== 'D_VOTE') throw new GameError('That window has closed.', 'STALE');
      const target = String(payload.target ?? '');
      if (target === p.id || !m.players.some((x) => x.id === target)) throw new GameError('Point at another player.');
      if (castBallot(m, st.votes, p.id, target, seatOrder(m))) return closeVote(m, now);
      return;
    }
    case 'd.guess': {
      if (m.phase !== 'D_GUESS') throw new GameError('That window has closed.', 'STALE');
      if (p.id !== st.forger) throw new GameError('Only the Forger names the word.');
      const idx = Number(payload.word);
      if (!st.options.includes(idx)) throw new GameError('Choose one of the eight words.');
      st.last.guess = idx;
      st.last.named = idx === st.word;
      return reveal(m, now);
    }
    default: throw new GameError('Unknown command.');
  }
}

export function sketchesAdvance(m, rng, now) {
  RNG = rng;
  const st = D(m);
  switch (m.phase) {
    case 'D_WORD': return openDraw(m, now);
    // A turn that runs out (or that the host skips) draws nothing: the spirit was silent.
    case 'D_DRAW': pub(m, ['{name} did not draw.', { name: m.players.find((p) => p.id === artistOf(st))?.name ?? '' }], 'phase', { ev: 'd-skip', by: artistOf(st) }); return nextTurn(m, now);
    case 'D_VOTE': return closeVote(m, now);
    case 'D_GUESS': return reveal(m, now);
    case 'D_REVEAL': return st.round >= st.rounds ? finish(m, now) : nextRound(m, now);
    default: throw new GameError('Nothing to advance.');
  }
}

export const D_ADVANCE_LABEL = { D_WORD: 'Start drawing', D_DRAW: 'Skip this turn', D_VOTE: 'Count the votes', D_GUESS: 'End the guess', D_REVEAL: 'Next sketch' };

/** Is this player the one drawing now? (The live ink channel asks.) */
export function sketchInkTurn(m, pid) {
  const st = D(m);
  if (!st || m.phase !== 'D_DRAW') return null;
  return artistOf(st) === pid ? st.turnSeq : null;
}

// ── Views ──────────────────────────────────────────────────────────────────
export function sketchesPublic(m) {
  const st = D(m);
  if (!st) return null;
  const lang = langOf(m);
  const showing = ['D_REVEAL', 'ENDED'].includes(m.phase);
  return {
    round: st.round, rounds: st.rounds, laps: st.laps, order: st.order, turn: st.turn, turnSeq: st.turnSeq, artist: m.phase === 'D_DRAW' ? artistOf(st) : null,
    lap: st.order.length ? Math.min(st.laps, Math.floor(st.turn / st.order.length) + 1) : 1,
    cat: st.cat, catName: st.cat ? catName(lang, st.cat) : '', strokes: st.strokes, scores: st.scores, lang,
    locked: m.phase === 'D_VOTE' ? Object.keys(st.votes) : [],
    // The eight words are no secret once a Forger is caught (the word is one of them).
    options: m.phase === 'D_GUESS' || showing ? st.options.map((i) => ({ i, w: wordText(lang, st.cat, i) })) : null,
    accused: st.last?.accused ?? null, caught: st.last ? st.last.caught : null,
    forger: m.phase === 'D_GUESS' || showing ? st.forger : null,
    last: showing ? { ...st.last, wordText: wordText(lang, st.last?.cat, st.last?.word), guessText: st.last?.guess != null ? wordText(lang, st.last.cat, st.last.guess) : null } : null,
    history: m.phase === 'ENDED' ? st.history.map((h) => ({ ...h, wordText: wordText(lang, h.cat, h.word) })) : [],
    winners: st.winners,
  };
}

export function sketchesMe(m, p) {
  const st = D(m);
  if (!st) return {};
  const forger = st.forger === p.id;
  return { forger, word: forger ? null : wordText(langOf(m), st.cat, st.word), vote: st.votes[p.id] ?? null };
}

export function sketchesAction(m, p) {
  const st = D(m);
  if (m.phase === 'D_WORD') return { type: 'dword' };
  if (m.phase === 'D_DRAW') return artistOf(st) === p.id ? { type: 'ddraw', turn: st.turnSeq, inkMs: D_INK_MS, points: D_STROKE_POINTS } : { type: 'dwatch', artist: artistOf(st) };
  if (m.phase === 'D_VOTE') return { type: 'dvote', vote: st.votes[p.id] ?? null, targets: seatOrder(m).filter((id) => id !== p.id) };
  if (m.phase === 'D_GUESS') return st.forger === p.id ? { type: 'dguess' } : { type: 'dwait' };
  if (m.phase === 'D_REVEAL') return { type: 'dreveal' };
  return { type: 'none' };
}

export function sketchesProgress(m) {
  if (m.phase === 'D_VOTE') return { label: 'votes in', done: Object.keys(D(m).votes).length, total: m.players.length };
  if (m.phase === 'D_DRAW') { const st = D(m); return { label: 'strokes drawn', done: st.turn, total: turnsTotal(st) }; }
  return null;
}

export const sketchesSecrets = (m) => (D(m) ? { forger: D(m).forger, word: D(m).word, votes: D(m).votes } : null);
