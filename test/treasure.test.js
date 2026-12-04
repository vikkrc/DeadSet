// Treasure Hunters — rules from TREASURE.md (design/NEXT-SIX-MODES.md §1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMatch, addPlayer, startMatch, playerCommand, hostAdvance, updateSettings, setupReport } from '../engine/game.js';
import { playerView, publicView } from '../engine/views.js';
import { seededRng } from '../engine/rng.js';
import { botDecide } from '../server/bots.js';
import { depthOf, relicValue, richnessOf, deckLeft, collapseRisk, GOLD } from '../engine/treasure.js';
import { NAMES } from './helpers.js';

const G = (v) => ({ k: 'gold', v });
const Z = (h) => ({ k: 'hazard', h });
const R = (v = 5) => ({ k: 'relic', v, art: 'p_watch' });

function table(n, { seed = 5, settings = {} } = {}) {
  const rng = seededRng(seed);
  const m = newMatch({ id: 'h', code: 'HUNT', hostId: 'p0' });
  for (let i = 0; i < n; i++) addPlayer(m, { id: `p${i}`, name: NAMES[i] });
  updateSettings(m, { mode: 'treasure', ...settings });
  m.players.forEach((p) => { p.ready = true; });
  let now = 1_000_000;
  startMatch(m, rng, now);
  const cmd = (id, type, payload = {}) => playerCommand(m, id, { type, payload, phaseId: m.phaseId }, rng, (now += 10));
  const advance = () => hostAdvance(m, rng, (now += 10));
  const choose = (map) => { for (const [id, c] of Object.entries(map)) cmd(id, 'h.choose', { choice: c }); };
  return { m, rng, cmd, advance, choose };
}

/** Start an expedition from a scripted deck (top card first). The table opens on its first card. */
function scripted(n, deck, opts = {}) {
  const t = table(n, opts);
  // The first card was dealt from a random deck at the start: replay the expedition on the scripted one.
  const st = t.m.H;
  st.exp = 0;
  st.forceDecks = [deck, deck, deck, deck, deck];
  t.m.phase = 'H_TALLY';
  t.advance();
  return t;
}

test('treasure hunters: 4–12 players; five expeditions; depth 6 to 10; relics 5 then 10', () => {
  const m = newMatch({ id: 'h', code: 'H', hostId: 'p0' });
  for (let i = 0; i < 3; i++) addPlayer(m, { id: `p${i}`, name: NAMES[i] });
  updateSettings(m, { mode: 'treasure' });
  assert.equal(setupReport(m).ok, false);
  const t = table(4);
  assert.equal(t.m.phase, 'H_REVEAL');
  assert.equal(t.m.H.exps, 5);
  assert.deepEqual([1, 2, 3, 4, 5].map(depthOf), [6, 7, 8, 9, 10]);
  assert.deepEqual([1, 3, 4, 5].map((k) => relicValue(k)), [5, 5, 10, 10]);
  assert.deepEqual([4, 5, 6, 9, 10, 12].map(richnessOf), [1, 1, 2, 2, 3, 3], 'a bigger company finds a richer crypt');
  assert.equal(relicValue(4, 3), 30);
  const v = publicView(t.m).treasure;
  assert.equal(v.left.total + v.drawn.length, GOLD.length + 9 + 1, '15 grave goods, 9 hazards, 1 relic');
  assert.equal(JSON.stringify(publicView(t.m)).includes('"deck"'), false, 'the order of the deck is secret');
  assert.equal(table(4, { settings: { h: { expeditions: 3 } } }).m.H.exps, 3);
});

test('treasure hunters: climbers split the floor rounded down; the remainder stays for the brave', () => {
  const t = scripted(5, [G(7), G(4), G(3), Z('WRAITH'), G(2), G(1), G(1)]);
  assert.equal(t.m.H.floor, 7);
  t.advance(); // choice
  t.choose({ p0: 'climb', p1: 'climb', p2: 'deeper', p3: 'deeper' });
  assert.equal(t.m.phase, 'H_CHOICE', 'waits for everyone below');
  assert.equal(JSON.stringify(publicView(t.m)).includes('"climb"'), false, 'choices stay secret until they turn');
  assert.equal(publicView(t.m).progress.done, 4);
  t.choose({ p4: 'climb' });
  assert.equal(t.m.phase, 'H_SPLIT');
  assert.deepEqual([t.m.H.banked.p0, t.m.H.banked.p1, t.m.H.banked.p4], [2, 2, 2], 'floor(7 / 3) = 2 each');
  assert.equal(t.m.H.floor, 1, 'one stays on the floor');
  assert.equal(t.m.H.last.relic, 0, 'three climbers: no relic, and there is none');
  assert.deepEqual(t.m.H.below, ['p2', 'p3']);
  t.advance(); // next card: 4
  assert.equal(t.m.H.floor, 5);
  t.advance();
  assert.throws(() => t.cmd('p0', 'h.choose', { choice: 'deeper' }), /already out/);
  t.choose({ p2: 'climb', p3: 'climb' });
  assert.deepEqual([t.m.H.banked.p2, t.m.H.banked.p3], [2, 2], 'the leftover 1 + 4 = 5 → 2 each');
  t.advance(); // nobody below: the expedition ends
  assert.equal(t.m.phase, 'H_TALLY');
});

test('treasure hunters: the first hazard warns; the second of the same kind buries everyone below', () => {
  const t = scripted(4, [G(5), Z('WRAITH'), Z('CURSE'), G(3), Z('WRAITH'), G(6)]);
  t.advance(); t.choose({ p0: 'climb', p1: 'deeper', p2: 'deeper', p3: 'deeper' });
  assert.equal(t.m.H.banked.p0, 5, 'a lone climber with no relic on the floor');
  t.advance(); // WRAITH: a warning
  assert.deepEqual(t.m.H.wall, ['WRAITH']);
  assert.equal(t.m.phase, 'H_REVEAL');
  t.advance(); t.choose({ p1: 'deeper', p2: 'deeper', p3: 'deeper' });
  t.advance(); // CURSE after WRAITH: just another warning
  assert.deepEqual(t.m.H.wall, ['WRAITH', 'CURSE']);
  assert.equal(t.m.H.collapsed, null);
  t.advance(); t.choose({ p1: 'deeper', p2: 'deeper', p3: 'deeper' });
  t.advance(); // 3
  t.advance(); t.choose({ p1: 'deeper', p2: 'deeper', p3: 'deeper' });
  t.advance(); // the second WRAITH
  assert.equal(t.m.phase, 'H_REVEAL');
  assert.deepEqual(t.m.H.collapsed.buried, ['p1', 'p2', 'p3']);
  assert.equal(t.m.H.collapsed.floor, 3, 'the floor is lost');
  assert.equal(t.m.H.banked.p0, 5, 'banked treasure is never lost');
  assert.equal(t.m.H.sealed.WRAITH, 1, 'one Wraith leaves the deck for the rest of the game');
  t.advance();
  assert.equal(t.m.phase, 'H_TALLY');
  t.advance(); // the next expedition, on a fresh random deck without one Wraith
  t.m.H.forceDecks = null;
  assert.equal(t.m.H.exp, 2);
});

test('treasure hunters: a relic goes only to a lone climber, never on a timeout or to two', () => {
  // Two climb: the relic stays on the floor.
  let t = scripted(4, [R(5), G(4), G(2), G(1), G(1), G(1)]);
  t.advance(); t.choose({ p0: 'climb', p1: 'climb', p2: 'deeper', p3: 'deeper' });
  assert.equal(t.m.H.last.relic, 0);
  assert.equal(publicView(t.m).treasure.relics, 5, 'still on the floor');
  t.advance(); // 4
  t.advance(); t.choose({ p2: 'climb', p3: 'deeper' });
  assert.equal(t.m.H.banked.p2, 4 + 5, 'alone: the share and the relic');
  assert.equal(t.m.H.last.relic, 5);
  assert.equal(t.m.H.stats.p2.relics, 1);
  // A timeout climbs out, but never takes the relic.
  t = scripted(4, [R(5), G(4), G(2)]);
  t.advance(); t.choose({ p0: 'deeper', p1: 'deeper', p2: 'deeper' });
  t.advance(); // the deadline: p3 climbs out by timeout
  assert.deepEqual(t.m.H.last.timeouts, ['p3']);
  assert.equal(t.m.H.last.relic, 0);
  assert.equal(t.m.H.banked.p3, 0);
});

test('treasure hunters: the last card the expedition allows calls everyone up; no relic, remainder lost', () => {
  const t = scripted(4, [G(1), G(2), G(3), G(4), G(5), R(5), G(6)]);
  for (let i = 0; i < 5; i++) { t.advance(); t.choose({ p0: 'deeper', p1: 'deeper', p2: 'deeper', p3: 'deeper' }); t.advance(); }
  assert.equal(t.m.H.drawn.length, 6, 'expedition I turns at most six cards');
  assert.equal(t.m.phase, 'H_REVEAL');
  t.advance(); // forced climb
  assert.equal(t.m.phase, 'H_SPLIT');
  assert.equal(t.m.H.last.forced, true);
  assert.deepEqual(Object.values(t.m.H.banked), [3, 3, 3, 3], 'floor(15 / 4) = 3 each; the relic is not taken');
  t.advance();
  assert.equal(t.m.phase, 'H_TALLY');
});

test('treasure hunters: the deck count and risk are public and right', () => {
  const left = deckLeft({ deck: [G(3), G(5), Z('WRAITH'), Z('CURSE'), Z('CURSE'), R(5)] });
  assert.deepEqual([left.gold, left.goldSum, left.WRAITH, left.CURSE, left.relic, left.total], [2, 8, 1, 2, 1, 6]);
  assert.equal(collapseRisk(left, ['CURSE']), 2 / 6);
  assert.equal(collapseRisk(left, []), 0);
});

test('treasure hunters: bad commands are refused', () => {
  const t = scripted(4, [G(3), G(2), G(1)]);
  assert.throws(() => t.cmd('p0', 'h.choose', { choice: 'climb' }), /closed/, 'not while the card turns');
  t.advance();
  assert.throws(() => t.cmd('p0', 'h.choose', { choice: 'fly' }), /deeper/);
  t.cmd('p0', 'h.choose', { choice: 'climb' });
  t.cmd('p0', 'h.choose', { choice: 'deeper' });
  assert.equal(t.m.H.choices.p0, 'deeper', 'a choice can change until it locks');
  assert.equal(playerView(t.m, 'p1').me.h.choice, null, 'nobody sees another\'s choice');
  assert.equal(playerView(t.m, 'p0').me.h.choice, 'deeper');
});

test('treasure hunters: bots finish whole games at 4, 8 and 12; banked treasure only grows; ties share', () => {
  for (const [n, seed] of [[4, 1], [8, 2], [12, 3]]) {
    const rng = seededRng(seed);
    const m = newMatch({ id: 'b', code: 'B', hostId: 'p0' });
    for (let i = 0; i < n; i++) addPlayer(m, { id: `p${i}`, name: NAMES[i], bot: true });
    m.players.forEach((p) => { p.bot = true; });
    updateSettings(m, { mode: 'treasure' });
    m.players.forEach((p) => { p.ready = true; });
    let now = 1_000_000;
    startMatch(m, rng, now);
    let prev = {};
    for (let step = 0; step < 4000 && m.phase !== 'ENDED'; step++) {
      let acted = false;
      let waiting = false;
      for (const p of m.players) {
        const d = botDecide(m, p.id, rng);
        if (d?.wait) waiting = true;
        if (d?.cmd) { try { playerCommand(m, p.id, { ...d.cmd, phaseId: m.phaseId }, rng, (now += 10)); acted = true; } catch { /* stale */ } }
      }
      if (!acted && !waiting) hostAdvance(m, rng, (now += 10));
      for (const [id, b] of Object.entries(m.H?.banked ?? {})) assert.ok(b >= (prev[id] ?? 0), 'a bank never shrinks');
      prev = { ...(m.H?.banked ?? {}) };
    }
    assert.equal(m.phase, 'ENDED', `${n} players finish`);
    assert.equal(m.winner, 'TREASURE');
    const top = Math.max(...Object.values(m.H.banked));
    assert.deepEqual(m.H.winners, Object.keys(m.H.banked).filter((id) => m.H.banked[id] === top));
    assert.equal(m.H.history.length, 5);
    assert.ok(publicView(m).treasure.stats, 'the end shows the honours\' numbers');
  }
});
