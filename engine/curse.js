// Dead Set: The Curse and Fragmented Curse — one engine, two ways to deal it (see CURSE.md).
//
// The Curse (phases U_…): one player, the Breaker, holds a cursed reliquary with several seals and sees them on their
// phone, and only there. Everyone else holds torn pages of the grimoire: the rules that break each seal, scattered,
// mixed with pages for seals that are not on this box. Break every seal before the curse clock runs out.
//
// Fragmented Curse (phases F_…): everyone holds a small reliquary of their own, with two to five seals, and pages of
// the grimoire that only concern other players' seals. Every seal at the table must break before the clock runs out.
//
// Both share the seal bank (public/cursebank.js): this game's grimoire is written from the game's seed, so the rules
// change every game but hold for every curse of it. A wrong action is a strike: the clock loses a fifth of what is
// left, and too many strikes let the curse take the box. Co-operative: the table plays several curses together.

import { GameError, pub, byId } from './state.js';
import { ROLES } from './content.js';
import { SEALS, SEAL_TYPES, makeOmens, makePage, makeSeal, sameAnswer, uRecommend, uLimits } from '../public/cursebank.js';
export { uRecommend };
import { seatOrder, shuffleWith, enterPhase, resetForMode, touch } from './kit.js';

export const U_MIN = 2;
export const U_MAX = 10;
export const U_RETURN_SECONDS = 60;
export const U_ROUNDS = [1, 2, 3, 4, 5];
/** Setup choices; 0 means "recommended for the table" (see uRecommend), so it follows the table as people join. */
export const U_MINUTES = [0, 3, 4, 5, 6, 7, 8, 10];
/** The Curse: seals on the reliquary. */
export const U_SEALS = [0, 3, 4, 5, 6, 7, 8];
/** Fragmented Curse: seals in each hand (at least three at a table of two; capped so the bank never runs dry). */
export const U_EACH = [0, 2, 3, 4, 5];
export const U_DEFAULTS = { rounds: 3, minutes: 0, seals: 0, each: 0 };

export const U_TIMER_DEFAULTS = { uBrief: 12, uEnd: 12 };
/** The clock keeps four fifths of what is left at each strike. */
export const U_STRIKE_KEEP = 0.8;
/** How far either side of the moment a toll is judged (network jitter must not decide it). */
export const U_TOLL_SLACK = 400;

export const isCursePhase = (ph) => typeof ph === 'string' && (ph.startsWith('U_') || ph.startsWith('F_'));
const U = (m) => m.U;
const P = (m) => (m.U?.variant === 'fragments' ? 'F' : 'U');
const T = (m, key) => m.settings.timers?.[key] ?? U_TIMER_DEFAULTS[key] ?? 0;
const enter = (m, step, now, seconds) => enterPhase(m, `${P(m)}_${step}`, now, seconds, m.U?.round ?? 0);
export const uSettings = (s) => ({ ...U_DEFAULTS, ...(s.u || {}) });

/** The settings a game of n is dealt with: recommendations filled in, and the limits of the table and the bank. */
export function uResolve(s, variant, n) {
  const k = uSettings(s);
  const rec = uRecommend(variant, n);
  const { minEach, maxEach } = uLimits(n);
  return {
    rounds: k.rounds,
    minutes: k.minutes || rec.minutes,
    seals: k.seals || uRecommend('curse', n).seals,
    each: Math.min(maxEach, Math.max(minEach, k.each || uRecommend('fragments', n).each)),
    minEach, maxEach, rec,
  };
}
const stepOf = (m) => (isCursePhase(m.phase) ? m.phase.slice(2) : null);
const nameOfP = (m, id) => byId(m, id)?.name ?? '';

export function applyCursePatch(s, patch) {
  if (!patch || typeof patch !== 'object') return;
  const k = uSettings(s);
  if (U_ROUNDS.includes(Number(patch.rounds))) k.rounds = Number(patch.rounds);
  if (U_MINUTES.includes(Number(patch.minutes))) k.minutes = Number(patch.minutes);
  if (U_SEALS.includes(Number(patch.seals))) k.seals = Number(patch.seals);
  if (U_EACH.includes(Number(patch.each))) k.each = Number(patch.each);
  s.u = k;
}

export function validateCurse(n) {
  const errors = [];
  if (n < U_MIN) errors.push({ msg: ['The Curse needs at least {n} players.', { n: U_MIN }], fix: 'players' });
  if (n > U_MAX) errors.push({ msg: ['The Curse seats at most {n} players.', { n: U_MAX }], fix: 'players' });
  return { ok: errors.length === 0, errors, warnings: [] };
}

let RNG = null;

/** Start a game. `variant` is 'curse' (one Breaker) or 'fragments' (everyone holds seals). */
export function startCurse(m, rng, now, variant = 'curse', { forceBreaker = null } = {}) {
  RNG = rng;
  const k = uResolve(m.settings, variant, seatOrder(m).length);
  const role = variant === 'fragments' ? 'U_KEEPER' : 'U_ARCHIVIST';
  resetForMode(m, { roleId: role, alignment: ROLES[role].alignment, config: { mode: variant, preset: variant, curse: true, variant, rounds: k.rounds, minutes: k.minutes, seals: k.seals, each: k.each } });
  const ids = seatOrder(m);
  // This game's grimoire: one page per seal type, written from the game's seed.
  const pages = Object.fromEntries(SEAL_TYPES.map((t) => [t, makePage(t, rng)]));
  const first = rng.int(ids.length, 'ubreaker');
  m.U = {
    variant, round: 0, rounds: k.rounds, minutes: k.minutes, sealsPer: k.seals, each: k.each, pages,
    order: [...ids.slice(first), ...ids.slice(0, first)], breaker: null, forceBreaker,
    holders: {}, frags: {}, heard: {}, strikes: 0, maxStrikes: 3, results: [], breaks: [], turns: Object.fromEntries(ids.map((id) => [id, 0])),
    winners: null, outcome: null,
  };
  pub(m, variant === 'fragments' ? ['Every hand holds a piece of the curse. {n} curses to break.', { n: k.rounds }] : ['A cursed reliquary is brought up from the crypt. {n} curses to break.', { n: k.rounds }], 'phase', { ev: 'u-begin', rounds: k.rounds });
  nextCurse(m, now);
}

/** The Breaker of this curse: whoever has broken least, in seat order from the first. */
function pickBreaker(m) {
  const st = U(m);
  if (st.forceBreaker) { const b = st.forceBreaker; st.forceBreaker = null; return b; }
  // The lottery: drawn at random among those who have held the reliquary least (the wheel shows it on every screen).
  const least = Math.min(...st.order.map((id) => st.turns[id] ?? 0));
  const pool = st.order.filter((id) => (st.turns[id] ?? 0) === least);
  return pool[RNG.int(pool.length, 'ubreaker-lot')];
}

/** Every seal at the table: [{ pid, seal }]. */
const allSeals = (st) => Object.entries(st.holders).flatMap(([pid, h]) => h.seals.map((seal) => ({ pid, seal })));

function nextCurse(m, now) {
  const st = U(m);
  const ids = seatOrder(m);
  st.round++;
  st.holders = {};
  st.frags = {};
  st.heard = {};
  st.strikes = 0;
  let pool = shuffleWith(RNG, SEAL_TYPES, 'utypes');
  const take = (n) => { const out = pool.slice(0, n); pool = pool.slice(n); return out; };
  if (st.variant === 'curse') {
    st.breaker = pickBreaker(m);
    st.turns[st.breaker]++;
    const om = makeOmens(RNG);
    st.holders[st.breaker] = { omens: om, seals: take(st.sealsPer).map((t, i) => makeSeal(t, RNG, st.pages[t], om, `s${st.round}-${i}`)) };
    st.maxStrikes = 3;
  } else {
    st.breaker = null;
    const per = st.each ?? (ids.length <= 4 ? 3 : 2);
    for (const id of ids) {
      const om = makeOmens(RNG);
      st.holders[id] = { omens: om, seals: take(per).map((t, i) => makeSeal(t, RNG, st.pages[t], om, `s${st.round}-${id}-${i}`)) };
    }
    st.maxStrikes = 3 + Math.floor(ids.length / 4);
  }
  dealPages(m, pool);
  m.players.forEach((p) => {
    const holds = !!st.holders[p.id];
    p.roleId = st.variant === 'fragments' ? 'U_KEEPER' : holds ? 'U_BREAKER' : 'U_ARCHIVIST';
    p.originalRoleId = p.roleId; p.alignment = ROLES[p.roleId].alignment;
  });
  pub(m, st.variant === 'curse' ? ['Curse {n} of {m}. {name} holds the reliquary.', { n: st.round, m: st.rounds, name: nameOfP(m, st.breaker) }] : ['Curse {n} of {m}. Every hand holds its seals.', { n: st.round, m: st.rounds }],
    'phase', { ev: 'u-start', round: st.round, breaker: st.breaker, seals: allSeals(st).length, order: st.variant === 'curse' ? seatOrder(m) : null, spins: 2 });
  enter(m, 'BRIEF', now, T(m, 'uBrief'));
}

/**
 * Tear the grimoire and deal it. Every rule of every seal in play goes to at least one reader who does not hold that
 * seal (two once six or more can read it, so one distracted reader cannot sink the table); then pages of seals that
 * are not in play fill the hands, so every reader holds about the same number of fragments.
 */
function dealPages(m, unused) {
  const st = U(m);
  const ids = seatOrder(m);
  const inPlay = [...new Set(allSeals(st).map((x) => x.seal.type))];
  const holdersOf = (type) => new Set(allSeals(st).filter((x) => x.seal.type === type).map((x) => x.pid));
  const frag = (type) => [...st.pages[type].rules.map((_, i) => `${type}:${i}`), ...(st.pages[type].facts?.row ? [`${type}:row`] : [])];
  const hands = Object.fromEntries(ids.map((id) => [id, []]));
  const load = (id) => hands[id].length;
  for (const type of inPlay) {
    const readers = ids.filter((id) => !holdersOf(type).has(id));
    const copies = readers.length >= 6 ? 2 : 1;
    for (const f of frag(type)) {
      const order = shuffleWith(RNG, readers, 'udeal').sort((a, b) => load(a) - load(b));
      for (const id of order.slice(0, copies)) hands[id].push(f);
    }
  }
  // Decoys: whole pages of seals no one holds this curse (true, and no use today).
  const readers = ids.filter((id) => st.variant === 'fragments' || id !== st.breaker);
  // A lone reader (The Curse at a table of two) holds every rule, so their grimoire is padded far more: at least twice
  // as many pages that do not apply as pages that do. A table of two in Fragmented Curse: two decoy pages each.
  const nDecoys = st.variant === 'curse' && readers.length === 1 ? Math.max(8, 2 * inPlay.length) : readers.length === 2 ? 4 : 3;
  const decoys = shuffleWith(RNG, unused, 'udecoy').slice(0, nDecoys).flatMap(frag);
  const target = Math.max(...readers.map(load)) + Math.ceil(decoys.length / Math.max(1, readers.length));
  for (const f of decoys) {
    const id = [...readers].sort((a, b) => load(a) - load(b))[0];
    if (load(id) < target) hands[id].push(f);
  }
  for (const id of ids) st.frags[id] = shuffleWith(RNG, hands[id], 'uhand');
}

function openCurse(m, now) {
  const st = U(m);
  enter(m, 'CURSE', now, st.minutes * 60);
}

/** The curse ends: bound (every seal broken) or taken (the clock ran out, or too many strikes). */
function closeCurse(m, now, bound, why) {
  const st = U(m);
  const left = bound && m.deadline ? Math.max(0, m.deadline - now) : 0;
  st.results.push({ round: st.round, breaker: st.breaker, bound, left, strikes: st.strikes, why });
  pub(m, bound ? ['The seals break. Curse {n} is bound with {s} seconds to spare.', { n: st.round, s: Math.ceil(left / 1000) }] : why === 'strikes' ? ['Too many wrong moves. The curse takes the reliquary.', {}] : ['The clock runs out. The curse takes the reliquary.', {}],
    'phase', { ev: 'u-end', round: st.round, bound, left, why, breaker: st.breaker });
  enter(m, 'END', now, T(m, 'uEnd'));
}

function finish(m, now) {
  const st = U(m);
  const bound = st.results.filter((r) => r.bound).length;
  st.outcome = { bound, of: st.results.length };
  const won = bound * 2 >= st.results.length;
  st.winners = won ? seatOrder(m) : [];
  m.winner = 'CURSE';
  m.endReason = won ? ['The table bound {b} of {n} curses.', { b: bound, n: st.results.length }] : ['The curse kept {k} of {n} reliquaries.', { k: st.results.length - bound, n: st.results.length }];
  pub(m, m.endReason, 'end', { ev: 'end', winner: 'CURSE', pids: [...st.winners], reason: m.endReason });
  enterPhase(m, 'ENDED', now, U_RETURN_SECONDS, st.round);
}

/** The digit the curse clock shows at `t` (seconds left, rounded up, as every screen draws it). */
const clockDigit = (m, t) => Math.ceil(Math.max(0, m.deadline - t) / 1000) % 10;

// ── Commands ───────────────────────────────────────────────────────────────
export function curseCommand(m, p, type, payload, rng, now) {
  RNG = rng;
  const st = U(m);
  switch (type) {
    case 'u.act': {
      if (stepOf(m) !== 'CURSE') throw new GameError('That window has closed.', 'STALE');
      const mine = st.holders[p.id];
      const seal = mine?.seals.find((s) => s.id === payload.seal);
      if (!seal) throw new GameError('That seal is not in your hands.');
      if (seal.broken) throw new GameError('That seal is already broken.');
      const kind = SEALS[seal.type].kind;
      const ok = kind === 'time'
        ? seal.ans === 'any' || [now - U_TOLL_SLACK, now, now + U_TOLL_SLACK].some((t) => clockDigit(m, t) === seal.ans)
        : sameAnswer(kind, seal.ans, payload.ans);
      if (ok) {
        seal.broken = true;
        // The Librarian: who held the rule that broke it.
        const key = `${seal.type}:${seal.rule}`;
        st.breaks.push({ round: st.round, by: p.id, type: seal.type, readers: Object.keys(st.frags).filter((id) => st.frags[id].includes(key)), at: now });
        pub(m, ['{name} breaks a seal: {seal}.', { name: p.name, seal: seal.type }], 'info', { ev: 'u-break', by: p.id, seal: seal.id, type: seal.type });
        if (allSeals(st).every((x) => x.seal.broken)) return closeCurse(m, now, true);
        return touch(m);
      }
      st.strikes++;
      if (m.deadline) m.deadline = now + Math.round((m.deadline - now) * U_STRIKE_KEEP);
      pub(m, ['A wrong move on {seal}. The curse quickens ({n} of {max}).', { seal: seal.type, n: st.strikes, max: st.maxStrikes }], 'info', { ev: 'u-strike', by: p.id, seal: seal.id, type: seal.type, n: st.strikes });
      if (st.strikes >= st.maxStrikes) return closeCurse(m, now, false, 'strikes');
      return touch(m);
    }
    case 'u.read': {
      // Practice bots read a page aloud: it lands in the holder's "heard" list (humans just talk).
      if (!p.bot) throw new GameError('Read it aloud instead.');
      const f = String(payload.frag ?? '');
      const to = String(payload.to ?? '');
      if (!st.frags[p.id]?.includes(f) || !st.holders[to]) throw new GameError('Nothing to read.');
      const list = (st.heard[to] ||= []);
      if (!list.some((x) => x.frag === f)) list.push({ by: p.id, frag: f });
      return touch(m);
    }
    default: throw new GameError('Unknown command.');
  }
}

export function curseAdvance(m, rng, now) {
  RNG = rng;
  const st = U(m);
  switch (stepOf(m)) {
    case 'BRIEF': return openCurse(m, now);
    case 'CURSE': return closeCurse(m, now, false, 'time');
    case 'END': return st.round >= st.rounds ? finish(m, now) : nextCurse(m, now);
    default: throw new GameError('Nothing to advance.');
  }
}

export const U_ADVANCE_LABEL = { U_BRIEF: 'Start the clock', U_CURSE: 'Let the curse win', U_END: 'Next curse', F_BRIEF: 'Start the clock', F_CURSE: 'Let the curse win', F_END: 'Next curse' };

// ── Views ──────────────────────────────────────────────────────────────────
/** A fragment of the grimoire, as the phones draw it. */
function fragView(st, f) {
  const [type, k] = f.split(':');
  const page = st.pages[type];
  if (k === 'row') return { id: f, type, row: page.facts.row };
  const i = Number(k);
  const r = page.rules[i];
  return { id: f, type, n: i + 1, last: i === page.rules.length - 1, c: r.c, a: r.a };
}
/** A seal without its answer (what its holder sees). */
const sealView = (s) => ({ id: s.id, type: s.type, items: s.items, f: s.f, broken: !!s.broken });

export function cursePublic(m) {
  const st = U(m);
  if (!st) return null;
  const ended = m.phase === 'ENDED';
  return {
    variant: st.variant, round: st.round, rounds: st.rounds, minutes: st.minutes, breaker: st.breaker,
    strikes: st.strikes, maxStrikes: st.maxStrikes, results: st.results, outcome: st.outcome, winners: st.winners,
    // Seals as the TV shows them: their kind and whether they are broken, never their details.
    seals: allSeals(st).map(({ pid, seal }) => ({ id: seal.id, type: seal.type, holder: pid, broken: !!seal.broken })),
    breaks: ended ? st.breaks : [],
  };
}

export function curseMe(m, p) {
  const st = U(m);
  if (!st) return {};
  const mine = st.holders[p.id];
  return {
    holder: !!mine,
    omens: mine?.omens ?? null,
    seals: mine ? mine.seals.map(sealView) : [],
    frags: (st.frags[p.id] ?? []).map((f) => fragView(st, f)),
    heard: (st.heard[p.id] ?? []).map((x) => ({ by: x.by, ...fragView(st, x.frag) })),
  };
}

export function curseAction(m, p) {
  const st = U(m);
  const step = stepOf(m);
  if (step === 'BRIEF') return { type: 'ubrief' };
  if (step === 'CURSE') return st.holders[p.id] ? { type: 'useals', open: st.holders[p.id].seals.filter((s) => !s.broken).map((s) => s.id) } : { type: 'upages' };
  if (step === 'END') return { type: 'uend' };
  return { type: 'none' };
}

export function curseProgress(m) {
  if (stepOf(m) !== 'CURSE') return null;
  const all = allSeals(U(m));
  return { label: 'seals broken', done: all.filter((x) => x.seal.broken).length, total: all.length };
}

export const curseSecrets = (m) => (U(m) ? { seals: allSeals(U(m)).map(({ pid, seal }) => ({ pid, id: seal.id, type: seal.type, rule: seal.rule + 1, ans: seal.ans })) } : null);

/** For practice bots: the seals a player holds (with answers) and the fragments they could read. */
export const curseBotView = (m, pid) => {
  const st = U(m);
  if (!st || !isCursePhase(m.phase)) return null;
  return { step: stepOf(m), seals: st.holders[pid]?.seals ?? [], frags: st.frags[pid] ?? [], holders: st.holders, heard: st.heard, digit: m.deadline ? (now) => clockDigit(m, now) : null };
};
