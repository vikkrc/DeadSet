// Dead Set: Treasure Hunters — down the crypt one vault at a time; each of you decides alone when to climb out
// (see TREASURE.md, from design/NEXT-SIX-MODES.md §1).
//
// Five expeditions. A shuffled crypt deck turns one card at a time: grave goods heap on the floor; the first
// hazard of a kind is a warning, the second of the same kind collapses the crypt and buries everyone still
// below. After each safe card, everyone below secretly chooses Deeper or Climb out; the climbers split the floor
// (rounded down; the rest stays for the brave) and bank it for good. A relic only goes to a climber who climbs
// alone. Expedition k allows at most 5 + k cards; after the last, everyone below climbs out together.

import { GameError, pub } from './state.js';
import { ROLES } from './content.js';
import { seatOrder, shuffleWith, enterPhase, resetForMode, castBallot, leaders } from './kit.js';

export const H_PHASES = ['H_REVEAL', 'H_CHOICE', 'H_SPLIT', 'H_TALLY'];
export const isHuntPhase = (ph) => typeof ph === 'string' && ph.startsWith('H_');
export const H_MIN = 4;
export const H_MAX = 12;
export const H_RETURN_SECONDS = 60;
export const H_EXPEDITIONS = [3, 5];
export const H_DEFAULTS = { expeditions: 5 };
export const H_TIMER_DEFAULTS = { hReveal: 4, hChoice: 20, hSplit: 4, hTally: 8 };
/** The collapse holds the table a little longer than a safe card: the crypt has to fall in. */
export const H_COLLAPSE_SECONDS = 6;
/** The grave goods in every crypt deck. */
export const GOLD = [1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 7];
export const HAZARDS = ['WRAITH', 'CAVEIN', 'CURSE'];
export const HAZARD_COPIES = 3;
/** The relic's worth: 5 in the first three expeditions, 10 deeper in the game (times the table's richness). */
export const relicValue = (k, rich = 1) => (k <= 3 ? 5 : 10) * rich;
/** A bigger company finds a richer crypt: every card is worth double at 6–9 players, triple at 10–12. */
export const richnessOf = (n) => (n <= 5 ? 1 : n <= 9 ? 2 : 3);
/** How many cards an expedition may turn: 6, 7, 8, 9, 10. */
export const depthOf = (k) => 5 + k;
/** The relic's look, one personal-item etching per expedition (never translated). */
const RELIC_ART = ['p_watch', 'p_compass', 'p_box', 'p_key', 'p_candle', 'p_perfume', 'p_letter'];

let RNG = null;
const T = (m, key) => m.settings.timers?.[key] ?? H_TIMER_DEFAULTS[key] ?? 0;
const H = (m) => m.H;
const enter = (m, phase, now, seconds) => enterPhase(m, phase, now, seconds, (m.H?.exp ?? 0) * 100 + (m.H?.drawn.length ?? 0));
export const hSettings = (s) => ({ ...H_DEFAULTS, ...(s.h || {}) });

// ── Settings ───────────────────────────────────────────────────────────────
export function applyHuntPatch(s, patch) {
  if (!patch || typeof patch !== 'object') return;
  const k = hSettings(s);
  if (H_EXPEDITIONS.includes(Number(patch.expeditions))) k.expeditions = Number(patch.expeditions);
  s.h = k;
}

export function validateHunt(n) {
  const errors = [];
  if (n < H_MIN) errors.push(['At least {min} players are needed (currently {n}).', { min: H_MIN, n }]);
  if (n > H_MAX) errors.push(['{preset} supports at most {n} players.', { preset: 'treasure', n: H_MAX }]);
  return { ok: errors.length === 0, errors, warnings: [], publicDeck: { exact: {} }, suggestions: [] };
}

// ── Start ──────────────────────────────────────────────────────────────────
export function startHunt(m, rng, now, { forceDecks = null } = {}) {
  RNG = rng;
  const k = hSettings(m.settings);
  resetForMode(m, { roleId: 'H_HUNTER', alignment: ROLES.H_HUNTER.alignment, config: { mode: 'treasure', preset: 'treasure', treasure: true, ...k } });
  const ids = seatOrder(m);
  const zero = () => Object.fromEntries(ids.map((id) => [id, 0]));
  m.H = {
    exp: 0, exps: k.expeditions, rich: richnessOf(ids.length), depth: 0, deck: [], drawn: [], wall: [], floor: 0, relics: [], below: [], out: [],
    choices: {}, sealed: { WRAITH: 0, CAVEIN: 0, CURSE: 0 }, collapsed: null, last: null,
    banked: zero(), gained: zero(), history: [], winners: null, forceDecks,
    // For the honours: how deep each climb was, relics taken, burials, the deepest card survived.
    stats: Object.fromEntries(ids.map((id) => [id, { climbs: [], relics: 0, buried: 0, deepest: 0 }])),
  };
  pub(m, ['The company gathers at the crypt door. {n} expeditions.', { n: k.expeditions }], 'phase', { ev: 'h-begin', exps: k.expeditions });
  descend(m, now);
}

/** A fresh deck for expedition k: the grave goods, the hazards not yet sealed, one relic; shuffled. */
function buildDeck(st) {
  const forced = st.forceDecks?.[st.exp - 1];
  if (forced) return forced.map((c) => ({ ...c })).reverse(); // tests: top card first
  const cards = GOLD.map((v) => ({ k: 'gold', v: v * st.rich }));
  for (const h of HAZARDS) for (let i = 0; i < HAZARD_COPIES - st.sealed[h]; i++) cards.push({ k: 'hazard', h });
  cards.push({ k: 'relic', v: relicValue(st.exp, st.rich), art: RELIC_ART[(st.exp - 1) % RELIC_ART.length] });
  return shuffleWith(RNG, cards, 'hdeck');
}

/** A new expedition: everyone goes down, the first card turns. */
function descend(m, now) {
  const st = H(m);
  st.exp++;
  st.depth = depthOf(st.exp);
  st.deck = buildDeck(st);
  st.drawn = [];
  st.wall = [];
  st.floor = 0;
  st.relics = [];
  st.below = seatOrder(m);
  st.out = [];
  st.choices = {};
  st.collapsed = null;
  st.last = null;
  st.gained = Object.fromEntries(seatOrder(m).map((id) => [id, 0]));
  const sealed = HAZARDS.filter((h) => st.sealed[h] > 0);
  pub(m, ['Expedition {n}: {k} cards at most.', { n: st.exp, k: st.depth }], 'phase', { ev: 'h-start', exp: st.exp, exps: st.exps, depth: st.depth, relic: relicValue(st.exp, st.rich), rich: st.rich, sealed });
  reveal(m, now);
}

/** Turn the next card. */
function reveal(m, now) {
  const st = H(m);
  const card = st.deck.pop();
  if (!card) return climbAll(m, now); // cannot happen with a full deck; a safe end if it ever did
  const at = st.drawn.length;
  const twin = card.k === 'hazard' && st.wall.includes(card.h);
  st.drawn.push({ ...card, at, collapse: twin || undefined });
  if (card.k === 'gold') st.floor += card.v;
  else if (card.k === 'relic') st.relics.push(card.v);
  else if (twin) return collapse(m, card.h, now);
  else st.wall.push(card.h);
  pub(m, card.k === 'gold' ? ['{n} in grave goods on the floor.', { n: card.v }] : card.k === 'relic' ? ['A relic glints in the dark.', {}] : ['A warning: {hazard}.', { hazard: card.h }],
    'phase', { ev: 'h-reveal', exp: st.exp, at, card: { ...card }, floor: st.floor });
  enter(m, 'H_REVEAL', now, T(m, 'hReveal'));
}

/** The second hazard of a kind: everyone still below is buried; the floor and any relic are lost. */
function collapse(m, kind, now) {
  const st = H(m);
  const buried = [...st.below];
  for (const id of buried) st.stats[id].buried++;
  st.collapsed = { kind, buried, floor: st.floor, relics: st.relics.reduce((a, b) => a + b, 0) };
  // The sealed hazard: one card of the kind that caused it leaves the deck for the rest of the game.
  if (st.sealed[kind] < HAZARD_COPIES - 1) st.sealed[kind]++;
  st.below = [];
  st.floor = 0;
  st.relics = [];
  pub(m, ['The crypt collapses: {n} buried.', { n: buried.length }], 'death', { ev: 'h-collapse', exp: st.exp, at: st.drawn.length - 1, kind, buried });
  enter(m, 'H_REVEAL', now, H_COLLAPSE_SECONDS);
}

function openChoice(m, now) {
  const st = H(m);
  st.choices = {};
  enter(m, 'H_CHOICE', now, T(m, 'hChoice'));
}

/** Share the floor among climbers: floor(floor / climbers) each; the remainder stays (or is lost, when `last`). */
function payOut(st, climbers) {
  const each = climbers.length ? Math.floor(st.floor / climbers.length) : 0;
  for (const id of climbers) { st.banked[id] += each; st.gained[id] += each; }
  st.floor -= each * climbers.length;
  return each;
}

/** Every choice turns at once. Missing choices climb out (and never take a relic). */
function resolveChoice(m, now) {
  const st = H(m);
  const at = st.drawn.length;
  const choices = {};
  const timeouts = [];
  for (const id of st.below) {
    const c = st.choices[id];
    if (c === 'deeper') choices[id] = 'deeper';
    else { choices[id] = 'climb'; if (!c) timeouts.push(id); }
  }
  const climbers = st.below.filter((id) => choices[id] === 'climb');
  const each = payOut(st, climbers);
  // The relic goes only to a climber who climbs out alone, and of their own accord.
  let relic = 0;
  if (climbers.length === 1 && !timeouts.length && st.relics.length) {
    relic = st.relics.reduce((a, b) => a + b, 0);
    const id = climbers[0];
    st.banked[id] += relic;
    st.gained[id] += relic;
    st.stats[id].relics += st.relics.length;
    st.relics = [];
  }
  for (const id of climbers) { st.stats[id].climbs.push(at); st.stats[id].deepest = Math.max(st.stats[id].deepest, at); }
  st.below = st.below.filter((id) => choices[id] === 'deeper');
  st.out.push(...climbers.map((id) => ({ id, at, each: each + (relic && id === climbers[0] ? relic : 0), relic: relic && id === climbers[0] ? relic : 0, timeout: timeouts.includes(id) || undefined })));
  st.last = { at, choices, climbers, each, relic, timeouts, left: st.floor, forced: false };
  pub(m, climbers.length ? [climbers.length === 1 ? 'One climbs out with {n}.' : '{c} climb out with {n} each.', { c: climbers.length, n: each + relic }] : ['Everyone goes deeper.', {}],
    'phase', { ev: 'h-split', exp: st.exp, at, choices, climbers, each, relic, timeouts, left: st.floor });
  enter(m, 'H_SPLIT', now, T(m, 'hSplit'));
}

/** The last card the expedition allows: everyone still below climbs out together (no relic). */
function climbAll(m, now) {
  const st = H(m);
  const at = st.drawn.length;
  const climbers = [...st.below];
  const each = payOut(st, climbers);
  for (const id of climbers) { st.stats[id].climbs.push(at); st.stats[id].deepest = Math.max(st.stats[id].deepest, at); }
  st.out.push(...climbers.map((id) => ({ id, at, each, relic: 0, forced: true })));
  const choices = Object.fromEntries(climbers.map((id) => [id, 'climb']));
  st.below = [];
  st.last = { at, choices, climbers, each, relic: 0, timeouts: [], left: st.floor, forced: true };
  st.floor = 0;
  pub(m, ['The rope calls everyone up: {n} each.', { n: each }], 'phase', { ev: 'h-split', exp: st.exp, at, choices, climbers, each, relic: 0, timeouts: [], left: 0, forced: true });
  enter(m, 'H_SPLIT', now, T(m, 'hSplit'));
}

/** The expedition is over: its record, then the tally. */
function endExpedition(m, now) {
  const st = H(m);
  const rec = {
    exp: st.exp, depth: st.depth, cards: st.drawn.map((c) => ({ ...c })), collapsed: st.collapsed,
    gained: { ...st.gained }, out: st.out.map((o) => ({ ...o })), banked: { ...st.banked },
  };
  st.history.push(rec);
  st.below = [];
  pub(m, st.collapsed ? ['Expedition {n} ends under the rubble.', { n: st.exp }] : ['Expedition {n} is over.', { n: st.exp }], 'phase', { ev: 'h-tally', exp: st.exp, gained: rec.gained, collapsed: !!st.collapsed });
  enter(m, 'H_TALLY', now, T(m, 'hTally'));
}

function finish(m, now) {
  const st = H(m);
  const ids = seatOrder(m);
  st.winners = leaders(st.banked, ids);
  m.hScores = { ...st.banked };
  m.winner = 'TREASURE';
  m.endReason = st.winners.length > 1 ? ['{n} hunters share the victory.', { n: st.winners.length }] : ['The richest hunter wins.', {}];
  pub(m, m.endReason, 'end', { ev: 'end', winner: 'TREASURE', pids: [...st.winners], reason: m.endReason });
  enter(m, 'ENDED', now, H_RETURN_SECONDS);
}

// ── Commands and the host's advance ────────────────────────────────────────
export function huntCommand(m, p, type, payload, rng, now) {
  RNG = rng;
  const st = H(m);
  switch (type) {
    case 'h.choose': {
      if (m.phase !== 'H_CHOICE') throw new GameError('That window has closed.', 'STALE');
      const c = payload?.choice;
      if (!['deeper', 'climb'].includes(c)) throw new GameError('Go deeper, or climb out.');
      if (!st.below.includes(p.id)) throw new GameError('You are already out of the crypt.');
      if (castBallot(m, st.choices, p.id, c, st.below)) return resolveChoice(m, now);
      return;
    }
    default: throw new GameError('Unknown command.');
  }
}

export function huntAdvance(m, rng, now) {
  RNG = rng;
  const st = H(m);
  switch (m.phase) {
    case 'H_REVEAL':
      if (st.collapsed) return endExpedition(m, now);
      if (st.drawn.length >= st.depth) return climbAll(m, now);
      return openChoice(m, now);
    case 'H_CHOICE': return resolveChoice(m, now);
    case 'H_SPLIT': return st.below.length && !st.last?.forced ? reveal(m, now) : endExpedition(m, now);
    case 'H_TALLY': return st.exp >= st.exps ? finish(m, now) : descend(m, now);
    default: throw new GameError('Nothing to advance.');
  }
}

export const H_ADVANCE_LABEL = { H_REVEAL: 'Continue', H_CHOICE: 'Close the choice', H_SPLIT: 'Next card', H_TALLY: 'Next expedition' };

// ── Views ──────────────────────────────────────────────────────────────────
/** What is left in the deck, by kind: public (the composition is known; only the order is secret). */
export function deckLeft(st) {
  const left = { gold: 0, goldSum: 0, relic: 0, WRAITH: 0, CAVEIN: 0, CURSE: 0, total: st.deck.length };
  for (const c of st.deck) {
    if (c.k === 'gold') { left.gold++; left.goldSum += c.v; } else if (c.k === 'relic') left.relic++; else left[c.h]++;
  }
  return left;
}

/** The chance that the next card collapses the crypt, from public information only. */
export function collapseRisk(left, wall) {
  if (!left.total) return 0;
  return wall.reduce((s, h) => s + (left[h] ?? 0), 0) / left.total;
}

export function huntPublic(m) {
  const st = H(m);
  if (!st) return null;
  const ended = m.phase === 'ENDED';
  const left = deckLeft(st);
  return {
    exp: st.exp, exps: st.exps, rich: st.rich, depth: st.depth, drawn: st.drawn, wall: st.wall, floor: st.floor,
    relics: st.relics.reduce((a, b) => a + b, 0), below: st.below, out: st.out, sealed: st.sealed, collapsed: st.collapsed,
    left, risk: collapseRisk(left, st.wall), banked: st.banked, gained: st.gained,
    last: m.phase === 'H_SPLIT' ? st.last : null,
    history: st.history.map((h) => (ended ? h : { exp: h.exp, depth: h.depth, collapsed: h.collapsed, gained: h.gained, banked: h.banked, cards: h.cards.length })),
    stats: ended ? st.stats : null, winners: st.winners,
  };
}

export const huntMe = (m, p) => (H(m) ? { choice: H(m).choices[p.id] ?? null, below: H(m).below.includes(p.id) } : {});

export function huntAction(m, p) {
  const st = H(m);
  if (m.phase === 'H_CHOICE') return st.below.includes(p.id) ? { type: 'hchoose', choice: st.choices[p.id] ?? null } : { type: 'hwatch' };
  if (m.phase === 'H_REVEAL') return { type: 'hreveal' };
  if (m.phase === 'H_SPLIT') return { type: 'hsplit' };
  if (m.phase === 'H_TALLY') return { type: 'htally' };
  return { type: 'none' };
}

export function huntProgress(m) {
  if (m.phase === 'H_CHOICE') return { label: 'have decided', done: Object.keys(H(m).choices).length, total: H(m).below.length };
  return null;
}

export const huntSecrets = (m) => (H(m) ? { deck: H(m).deck, choices: H(m).choices } : null);
