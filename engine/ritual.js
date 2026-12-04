// Dead Set: The Ritual — three rites to close the gate; one or two of you want it open (see RITUAL.md, from
// design/NEXT-SIX-MODES.md §2).
//
// Every rite has a public recipe of three different runes, and everyone holds two private runes. The table talks
// (anyone may also post a claim of their two runes on the TV, true or not); the rotating Conductor chooses three
// hands; the three each lay one rune face down. The stones are shuffled and turned together: the rite holds only if
// they are exactly the recipe. A Cultist may, once per game, corrupt their stone into any rune. Three rites held
// and the Living win. Up to eight players there is one Cultist and two broken rites open the gate; at nine and ten
// there are two Cultists (who know each other) and it takes three. Nobody dies, and nobody is accused at the end.
//
// The fair deal: every rite, at least one trio of Living players could complete the recipe, and at most three
// such trios exist (twelve at a big table), so the table has to find the right hands rather than any hands.

import { GameError, pub, priv, nameOf } from './state.js';
import { ROLES } from './content.js';
import { seatOrder, shuffleWith, enterPhase, resetForMode, castBallot } from './kit.js';

export const RI_PHASES = ['RI_ROLES', 'RI_COUNCIL', 'RI_PICK', 'RI_LAY', 'RI_RESULT'];
export const isRitualPhase = (ph) => typeof ph === 'string' && ph.startsWith('RI_');
export const RI_MIN = 5;
export const RI_MAX = 10;
export const RI_RETURN_SECONDS = 60;
export const RI_TIMER_DEFAULTS = { rCouncil: 120, rPick: 30, rLay: 30, rResult: 8 };
export const RUNES = ['SUN', 'MOON', 'KEY', 'ASH', 'VEIL', 'STAR'];
/** Held rites the Living need. */
export const RI_WIN = 3;
/** Broken rites that open the gate: two against a lone Cultist, three against a pair. */
export const breaksFor = (n) => (cultistsFor(n) > 1 ? 3 : 2);
/** At most this many trios of the Living could complete a recipe (a big table has many more hands to choose from). */
export const scarcityFor = (n) => (n >= 9 ? 12 : 3);
export const cultistsFor = (n) => (n >= 9 ? 2 : 1);
export const kindsFor = (n) => RUNES.slice(0, n >= 8 ? 6 : 5);

let RNG = null;
const T = (m, key) => m.settings.timers?.[key] ?? RI_TIMER_DEFAULTS[key] ?? 0;
const R = (m) => m.R;
const enter = (m, phase, now, seconds) => enterPhase(m, phase, now, seconds, (m.R?.rite ?? 0) * 10);
const sorted = (a) => [...a].sort();
const same = (a, b) => a.length === b.length && sorted(a).every((x, i) => x === sorted(b)[i]);

// ── Settings ───────────────────────────────────────────────────────────────
export function validateRitual(n) {
  const errors = [];
  if (n < RI_MIN) errors.push(['At least {min} players are needed (currently {n}).', { min: RI_MIN, n }]);
  if (n > RI_MAX) errors.push(['{preset} supports at most {n} players.', { preset: 'ritual', n: RI_MAX }]);
  return { ok: errors.length === 0, errors, warnings: [], publicDeck: { exact: n >= RI_MIN ? { R_LIVING: n - cultistsFor(n), R_CULTIST: cultistsFor(n) } : {} }, suggestions: [] };
}

// ── The deal ───────────────────────────────────────────────────────────────
/** Can these three hands lay exactly the recipe (one rune each)? */
export function canComplete(hands, recipe) {
  const [a, b, c] = hands;
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  return perms.some(([i, j, k]) => a.includes(recipe[i]) && b.includes(recipe[j]) && c.includes(recipe[k]));
}

/** Every trio (of the given ids) whose hands could complete the recipe. */
export function completingTrios(ids, hands, recipe) {
  const out = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) for (let k = j + 1; k < ids.length; k++) {
    if (canComplete([hands[ids[i]], hands[ids[j]], hands[ids[k]]], recipe)) out.push([ids[i], ids[j], ids[k]]);
  }
  return out;
}

/** A rite's recipe and hands: one to three Living trios can complete it (redealt until so). */
export function dealRite(rng, ids, living, kinds) {
  const recipe = shuffleWith(rng, kinds, 'rrecipe').slice(0, 3);
  const two = (first = null) => { const k = shuffleWith(rng, kinds.filter((x) => x !== first), 'rhand'); return first ? [first, k[0]] : [k[0], k[1]]; };
  let best = null;
  for (let tries = 0; tries < 400; tries++) {
    const hands = {};
    // A trio of the Living holds the recipe between them; everyone else draws freely.
    const trio = shuffleWith(rng, living, 'rtrio').slice(0, 3);
    const order = shuffleWith(rng, recipe, 'rorder');
    trio.forEach((id, i) => { hands[id] = shuffleWith(rng, two(order[i]), 'rflip'); });
    for (const id of ids) if (!hands[id]) hands[id] = two();
    const count = completingTrios(living, hands, recipe).length;
    if (count >= 1 && count <= scarcityFor(ids.length)) return { recipe, hands, trios: count };
    if (count >= 1 && (!best || count < best.trios)) best = { recipe, hands, trios: count };
  }
  return best;
}

// ── Start ──────────────────────────────────────────────────────────────────
export function startRitual(m, rng, now, { forceCultists = null, forceDeals = null } = {}) {
  RNG = rng;
  const ids = seatOrder(m);
  const n = ids.length;
  resetForMode(m, { roleId: 'R_LIVING', alignment: ROLES.R_LIVING.alignment, config: { mode: 'ritual', preset: 'ritual', ritual: true } });
  const cultists = forceCultists ?? shuffleWith(rng, ids, 'deal').slice(0, cultistsFor(n));
  for (const p of m.players) if (cultists.includes(p.id)) Object.assign(p, { roleId: 'R_CULTIST', originalRoleId: 'R_CULTIST', alignment: ROLES.R_CULTIST.alignment });
  const first = rng.int(n, 'leader');
  m.R = {
    n, kinds: kindsFor(n), cultists: ids.filter((id) => cultists.includes(id)), order: ids, first,
    corrupt: Object.fromEntries(cultists.map((id) => [id, true])),
    rite: 0, conductor: null, recipe: [], hands: {}, trios: 0, claims: {}, pick: null, forced: false, lays: {},
    score: { S: 0, F: 0 }, results: [], winners: null, side: null, forceDeals,
  };
  pub(m, ['The chapel gathers to close the gate: {n} hands. Cultists among them: {c}.', { n, c: cultists.length }], 'phase', { ev: 'r-begin', cultists: cultists.length, kinds: m.R.kinds });
  for (const p of m.players) {
    priv(m, p.id, ['You are {role}.', { role: p.roleId }], 'role');
    if (p.roleId === 'R_CULTIST') {
      const mates = cultists.filter((id) => id !== p.id);
      priv(m, p.id, mates.length ? ['Your fellow Cultist: {names}.', { names: mates.map((id) => nameOf(m, id)) }] : 'You serve the other side alone.', 'death');
    }
  }
  enter(m, 'RI_ROLES', now, 0);
}

function beginRite(m, now) {
  const st = R(m);
  st.rite++;
  st.conductor = st.order[(st.first + st.rite - 1) % st.n];
  const living = st.order.filter((id) => !st.cultists.includes(id));
  const deal = st.forceDeals?.[st.rite - 1] ?? dealRite(RNG, st.order, living, st.kinds);
  Object.assign(st, { recipe: [...deal.recipe], hands: Object.fromEntries(Object.entries(deal.hands).map(([k, v]) => [k, [...v]])), trios: deal.trios ?? null, claims: {}, pick: null, forced: false, lays: {} });
  pub(m, ['Rite {n}: the recipe is {runes}. {a} conducts.', { n: st.rite, runes: st.recipe, a: nameOf(m, st.conductor) }], 'phase', { ev: 'r-rite', rite: st.rite, recipe: st.recipe, conductor: st.conductor, score: { ...st.score } });
  enter(m, 'RI_COUNCIL', now, T(m, 'rCouncil'));
}

function openLay(m, trio, forced, now) {
  const st = R(m);
  st.pick = trio;
  st.forced = forced;
  st.lays = {};
  pub(m, forced ? ['Time ran out: {names} lay the stones.', { names: trio.map((id) => nameOf(m, id)) }] : ['{a} chooses {names} to lay the stones.', { a: nameOf(m, st.conductor), names: trio.map((id) => nameOf(m, id)) }],
    'phase', { ev: 'r-pick', rite: st.rite, conductor: st.conductor, trio, forced });
  enter(m, 'RI_LAY', now, T(m, 'rLay'));
}

/** The forced pick: the Conductor and the next two seats. */
const forcedTrio = (st) => { const i = st.order.indexOf(st.conductor); return [0, 1, 2].map((d) => st.order[(i + d) % st.n]); };

function resolveRite(m, now) {
  const st = R(m);
  const timeouts = [];
  for (const id of st.pick) {
    if (!st.lays[id]) { st.lays[id] = { rune: st.hands[id][RNG.int(2, 'rlay')], corrupt: false }; timeouts.push(id); }
  }
  const corrupted = [];
  for (const id of st.pick) if (st.lays[id].corrupt) { st.corrupt[id] = false; corrupted.push(id); }
  const stones = shuffleWith(RNG, st.pick.map((id) => st.lays[id].rune), 'rstones');
  const success = same(stones, st.recipe);
  st.score[success ? 'S' : 'F']++;
  // Which stones are wrong (by position in the shuffled row): duplicates beyond the first, and runes not asked for.
  const need = [...st.recipe];
  const wrong = stones.map((r) => { const i = need.indexOf(r); if (i >= 0) { need.splice(i, 1); return false; } return true; });
  const rec = { rite: st.rite, conductor: st.conductor, trio: [...st.pick], forced: st.forced, recipe: [...st.recipe], stones, wrong, success,
    // secret until the end: who laid what, and whether a Cultist was in the trio
    lays: Object.fromEntries(st.pick.map((id) => [id, { ...st.lays[id] }])), timeouts, corrupted, hands: Object.fromEntries(st.pick.map((id) => [id, [...st.hands[id]]])) };
  st.results.push(rec);
  pub(m, success ? ['Rite {n} holds. The gate shudders.', { n: st.rite }] : ['Rite {n} breaks. The altar cracks.', { n: st.rite }],
    success ? 'phase' : 'death', { ev: 'r-reveal', rite: st.rite, recipe: rec.recipe, stones, wrong, success, trio: rec.trio, score: { ...st.score } });
  enter(m, 'RI_RESULT', now, T(m, 'rResult'));
}

function finish(m, now) {
  const st = R(m);
  const living = st.score.S >= RI_WIN;
  st.side = living ? 'LIVING' : 'CULT';
  st.winners = st.order.filter((id) => st.cultists.includes(id) !== living);
  m.winner = 'RITUAL';
  m.endReason = living ? ['Three rites held: the gate is closed.', {}] : [st.score.F >= 3 ? 'Three rites broken: the gate stands open.' : 'Two rites broken: the gate stands open.', {}];
  pub(m, m.endReason, 'end', { ev: 'end', winner: 'RITUAL', side: st.side, pids: [...st.winners], reason: m.endReason });
  enter(m, 'ENDED', now, RI_RETURN_SECONDS);
}

// ── Commands and the host's advance ────────────────────────────────────────
export function ritualCommand(m, p, type, payload, rng, now) {
  RNG = rng;
  const st = R(m);
  const need = (...phases) => { if (!phases.includes(m.phase)) throw new GameError('That window has closed.', 'STALE'); };
  switch (type) {
    case 'r.ack': {
      need('RI_ROLES');
      p.acknowledged = true;
      m.stateVersion++;
      if (m.players.every((x) => x.acknowledged)) beginRite(m, now);
      return;
    }
    case 'r.claim': {
      need('RI_COUNCIL', 'RI_PICK');
      const runes = Array.isArray(payload?.runes) ? payload.runes : [];
      if (!runes.length) { delete st.claims[p.id]; m.stateVersion++; return; }
      if (runes.length !== 2 || runes[0] === runes[1] || runes.some((r) => !st.kinds.includes(r))) throw new GameError('Claim two different runes.');
      st.claims[p.id] = [...runes];
      m.stateVersion++;
      return;
    }
    case 'r.pick': {
      need('RI_COUNCIL', 'RI_PICK');
      if (p.id !== st.conductor) throw new GameError('Only the Conductor chooses.');
      const ids = Array.isArray(payload?.ids) ? payload.ids : [];
      if (ids.length !== 3 || new Set(ids).size !== 3 || ids.some((id) => !st.order.includes(id))) throw new GameError('Choose three different players.');
      return openLay(m, st.order.filter((id) => ids.includes(id)), false, now);
    }
    case 'r.lay': {
      need('RI_LAY');
      if (!st.pick.includes(p.id)) throw new GameError('You do not lay a stone in this rite.');
      const rune = payload?.rune;
      const corrupt = !!payload?.corrupt;
      if (corrupt) {
        if (!st.corrupt[p.id]) throw new GameError('You cannot corrupt a stone.');
        if (!st.kinds.includes(rune)) throw new GameError('Choose a rune.');
      } else if (!st.hands[p.id].includes(rune)) throw new GameError('Lay one of your own runes.');
      if (castBallot(m, st.lays, p.id, { rune, corrupt }, st.pick)) return resolveRite(m, now);
      return;
    }
    default: throw new GameError('Unknown command.');
  }
}

export function ritualAdvance(m, rng, now) {
  RNG = rng;
  const st = R(m);
  switch (m.phase) {
    case 'RI_ROLES': return beginRite(m, now);
    case 'RI_COUNCIL':
      pub(m, ['The council is over. {a} must choose.', { a: nameOf(m, st.conductor) }], 'phase', { ev: 'r-council-end' });
      return enter(m, 'RI_PICK', now, T(m, 'rPick'));
    case 'RI_PICK': return openLay(m, forcedTrio(st), true, now);
    case 'RI_LAY': return resolveRite(m, now);
    case 'RI_RESULT': return st.score.S >= RI_WIN || st.score.F >= breaksFor(st.n) ? finish(m, now) : beginRite(m, now);
    default: throw new GameError('Nothing to advance.');
  }
}

export const RI_ADVANCE_LABEL = { RI_ROLES: 'Begin the first rite', RI_COUNCIL: 'End the council', RI_PICK: 'Draw the three', RI_LAY: 'Close the rite', RI_RESULT: 'Continue' };

// ── Views ──────────────────────────────────────────────────────────────────
export function ritualPublic(m) {
  const st = R(m);
  if (!st) return null;
  const ended = m.phase === 'ENDED';
  return {
    n: st.n, kinds: st.kinds, cultists: ended ? st.cultists : st.cultists.length, rite: st.rite, conductor: st.conductor, order: st.order,
    recipe: st.recipe, claims: st.claims, pick: st.pick, forced: st.forced,
    laid: m.phase === 'RI_LAY' ? Object.keys(st.lays).length : null,
    score: st.score, breaks: breaksFor(st.n),
    // The record: who laid, the shuffled stones and the result. Who laid which stone stays secret until the end.
    results: st.results.map((r) => ({ rite: r.rite, conductor: r.conductor, trio: r.trio, forced: r.forced, recipe: r.recipe, stones: r.stones, wrong: r.wrong, success: r.success,
      ...(ended ? { lays: r.lays, hands: r.hands, timeouts: r.timeouts, corrupted: r.corrupted } : {}) })),
    corruptLeft: ended ? st.corrupt : undefined,
    winners: st.winners, side: st.side,
  };
}

export function ritualMe(m, p) {
  const st = R(m);
  if (!st) return {};
  const out = { hand: st.hands[p.id] ?? [], claim: st.claims[p.id] ?? null, lay: st.lays[p.id] ?? null, chosen: !!st.pick?.includes(p.id) };
  if (p.roleId === 'R_CULTIST') { out.cultist = true; out.mates = st.cultists.filter((id) => id !== p.id); out.corrupt = !!st.corrupt[p.id]; }
  return out;
}

export function ritualAction(m, p) {
  const st = R(m);
  switch (m.phase) {
    case 'RI_ROLES': return { type: 'rack', done: p.acknowledged };
    case 'RI_COUNCIL': case 'RI_PICK': return p.id === st.conductor ? { type: 'rpick', final: m.phase === 'RI_PICK' } : { type: 'rcouncil' };
    case 'RI_LAY': return st.pick.includes(p.id) ? { type: 'rlay', lay: st.lays[p.id] ?? null, corrupt: !!st.corrupt[p.id] } : { type: 'rwatch' };
    case 'RI_RESULT': return { type: 'rresult' };
    default: return { type: 'none' };
  }
}

export function ritualProgress(m) {
  if (m.phase === 'RI_ROLES') return { label: 'are ready', done: m.players.filter((p) => p.acknowledged).length, total: m.players.length };
  if (m.phase === 'RI_LAY') return { label: 'stones laid', done: Object.keys(R(m).lays).length, total: 3 };
  return null;
}

export const ritualSecrets = (m) => (R(m) ? { cultists: R(m).cultists, hands: R(m).hands, lays: R(m).lays, trios: R(m).trios, corrupt: R(m).corrupt } : null);
