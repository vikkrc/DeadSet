// The Ritual — rules from RITUAL.md (design/NEXT-SIX-MODES.md §2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMatch, addPlayer, startMatch, playerCommand, hostAdvance, updateSettings, setupReport } from '../engine/game.js';
import { playerView, publicView } from '../engine/views.js';
import { seededRng } from '../engine/rng.js';
import { botDecide } from '../server/bots.js';
import { startRitual, dealRite, completingTrios, canComplete, cultistsFor, breaksFor, kindsFor, scarcityFor } from '../engine/ritual.js';
import { NAMES } from './helpers.js';

// A scripted rite: SUN, MOON, KEY; p0..p2 can lay it, everyone else holds ASH and VEIL.
const recipe = ['SUN', 'MOON', 'KEY'];
const deal = (n, extra = {}) => ({ recipe, trios: 1, hands: Object.fromEntries(Array.from({ length: n }, (_, i) => [`p${i}`, extra[`p${i}`] ?? [['SUN', 'ASH'], ['MOON', 'VEIL'], ['KEY', 'ASH']][i] ?? ['ASH', 'VEIL']])) });

function table(n, { seed = 3, cultists = null, deals = null } = {}) {
  const rng = seededRng(seed);
  const m = newMatch({ id: 'r', code: 'RITE', hostId: 'p0' });
  for (let i = 0; i < n; i++) addPlayer(m, { id: `p${i}`, name: NAMES[i] });
  updateSettings(m, { mode: 'ritual' });
  m.players.forEach((p) => { p.ready = true; });
  let now = 1_000_000;
  startMatch(m, rng, now);
  if (cultists || deals) startRitual(m, rng, now, { forceCultists: cultists, forceDeals: deals });
  if (m.R) m.R.first = 0; // p0 conducts the first rite
  const cmd = (id, type, payload = {}) => playerCommand(m, id, { type, payload, phaseId: m.phaseId }, rng, (now += 10));
  const advance = () => hostAdvance(m, rng, (now += 10));
  const ackAll = () => m.players.forEach((p) => cmd(p.id, 'r.ack'));
  const lay = (map) => { for (const [id, l] of Object.entries(map)) cmd(id, 'r.lay', typeof l === 'string' ? { rune: l } : l); };
  return { m, rng, cmd, advance, ackAll, lay };
}

test('ritual: sides and runes per table size; two breaks against one Cultist, three against two', () => {
  for (let n = 5; n <= 10; n++) {
    const r = setupReport(table(n).m);
    assert.ok(r.ok, `n=${n}`);
    assert.deepEqual(r.publicDeck.exact, { R_LIVING: n - cultistsFor(n), R_CULTIST: cultistsFor(n) });
    assert.equal(breaksFor(n), cultistsFor(n) === 1 ? 2 : 3);
    assert.equal(kindsFor(n).length, n >= 8 ? 6 : 5);
  }
  assert.equal(cultistsFor(8), 1);
  assert.equal(cultistsFor(9), 2);
  const small = newMatch({ id: 's', code: 'S', hostId: 'p0' });
  for (let i = 0; i < 4; i++) addPlayer(small, { id: `p${i}`, name: NAMES[i] });
  updateSettings(small, { mode: 'ritual' });
  assert.equal(setupReport(small).ok, false);
});

test('ritual: the fair deal always leaves one to a few Living trios that can lay the recipe', () => {
  for (const n of [5, 6, 7, 8, 9, 10]) {
    const rng = seededRng(n);
    const ids = Array.from({ length: n }, (_, i) => `p${i}`);
    for (let k = 0; k < 40; k++) {
      const living = ids.slice(cultistsFor(n));
      const d = dealRite(rng, ids, living, kindsFor(n));
      assert.equal(new Set(d.recipe).size, 3);
      for (const id of ids) { assert.equal(d.hands[id].length, 2); assert.notEqual(d.hands[id][0], d.hands[id][1]); }
      const trios = completingTrios(living, d.hands, d.recipe).length;
      assert.ok(trios >= 1, `n=${n}: a Living trio can complete it`);
      assert.ok(trios <= scarcityFor(n), `n=${n}: ${trios} trios is too many`);
    }
  }
  assert.ok(canComplete([['SUN', 'ASH'], ['KEY', 'MOON'], ['MOON', 'VEIL']], recipe));
  assert.ok(!canComplete([['SUN', 'ASH'], ['SUN', 'MOON'], ['MOON', 'VEIL']], recipe));
});

test('ritual: roles, council, claims, the Conductor picks, the right stones hold the rite', () => {
  const t = table(6, { cultists: ['p5'], deals: [deal(6), deal(6), deal(6)] });
  const { m, cmd } = t;
  assert.equal(m.phase, 'RI_ROLES');
  assert.equal(playerView(m, 'p5').me.r.cultist, true);
  assert.equal(playerView(m, 'p1').me.r.cultist, undefined);
  t.ackAll();
  assert.equal(m.phase, 'RI_COUNCIL');
  assert.equal(m.R.conductor, 'p0');
  assert.deepEqual(playerView(m, 'p1').me.r.hand, ['MOON', 'VEIL']);
  // A claim is public, true or not, and can be taken back.
  cmd('p5', 'r.claim', { runes: ['SUN', 'KEY'] });
  assert.deepEqual(publicView(m).ritual.claims.p5, ['SUN', 'KEY']);
  assert.throws(() => cmd('p4', 'r.claim', { runes: ['SUN', 'SUN'] }));
  cmd('p5', 'r.claim', { runes: [] });
  assert.equal(publicView(m).ritual.claims.p5, undefined);
  assert.throws(() => cmd('p1', 'r.pick', { ids: ['p0', 'p1', 'p2'] }), /Conductor/);
  assert.throws(() => cmd('p0', 'r.pick', { ids: ['p0', 'p1'] }));
  cmd('p0', 'r.pick', { ids: ['p2', 'p0', 'p1'] });
  assert.equal(m.phase, 'RI_LAY');
  assert.deepEqual(m.R.pick, ['p0', 'p1', 'p2']);
  assert.throws(() => cmd('p3', 'r.lay', { rune: 'ASH' }), /do not lay/);
  assert.throws(() => cmd('p0', 'r.lay', { rune: 'MOON' }), /own runes/);
  assert.throws(() => cmd('p0', 'r.lay', { rune: 'MOON', corrupt: true }), /cannot corrupt/);
  t.lay({ p0: 'SUN', p1: 'MOON' });
  assert.equal(publicView(m).ritual.laid, 2);
  t.lay({ p2: 'KEY' });
  assert.equal(m.phase, 'RI_RESULT');
  assert.deepEqual(m.R.score, { S: 1, F: 0 });
  const res = publicView(m).ritual.results[0];
  assert.equal(res.success, true);
  assert.deepEqual([...res.stones].sort(), ['KEY', 'MOON', 'SUN']);
  assert.ok(res.wrong.every((w) => !w));
  t.advance();
  assert.equal(m.phase, 'RI_COUNCIL');
  assert.equal(m.R.conductor, 'p1', 'the Conductor passes to the left');
});

test('ritual: a wrong or doubled stone breaks the rite; the stones are shuffled', () => {
  const t = table(5, { cultists: ['p2'], deals: [deal(5), deal(5), deal(5)] });
  t.ackAll();
  t.cmd('p0', 'r.pick', { ids: ['p0', 'p1', 'p2'] });
  t.lay({ p0: 'SUN', p1: 'MOON', p2: 'ASH' });
  const st = t.m.R;
  assert.deepEqual(st.score, { S: 0, F: 1 });
  const r = st.results[0];
  assert.equal(r.success, false);
  assert.equal(r.wrong.filter(Boolean).length, 1);
  assert.equal(r.stones[r.wrong.indexOf(true)], 'ASH');
  t.advance();
  t.cmd('p1', 'r.pick', { ids: ['p0', 'p1', 'p3'] });
  t.lay({ p0: 'SUN', p1: 'MOON', p3: 'ASH' });
  // Against a lone Cultist, two broken rites open the gate.
  t.advance();
  assert.equal(t.m.phase, 'ENDED');
  assert.equal(t.m.winner, 'RITUAL');
  assert.equal(st.side, 'CULT');
  assert.deepEqual(st.winners, ['p2']);
  assert.match(t.m.endReason[0], /Two rites broken/);
});

test('ritual: a Cultist corrupts once, into any rune; a corrupted stone can also hold the rite', () => {
  const hands = { p3: ['ASH', 'VEIL'] };
  const t = table(5, { cultists: ['p3'], deals: [deal(5, hands), deal(5, hands), deal(5, hands)] });
  t.ackAll();
  t.cmd('p0', 'r.pick', { ids: ['p0', 'p1', 'p3'] });
  assert.equal(playerView(t.m, 'p3').action.corrupt, true);
  t.lay({ p0: 'SUN', p1: 'MOON', p3: { rune: 'KEY', corrupt: true } });
  assert.deepEqual(t.m.R.score, { S: 1, F: 0 }, 'a corrupted KEY completes it (the Cultist may hide)');
  assert.deepEqual(t.m.R.results[0].corrupted, ['p3']);
  t.advance();
  t.cmd('p1', 'r.pick', { ids: ['p0', 'p1', 'p3'] });
  assert.equal(playerView(t.m, 'p3').action.corrupt, false);
  assert.throws(() => t.cmd('p3', 'r.lay', { rune: 'KEY', corrupt: true }), /cannot corrupt/);
});

test('ritual: timeouts lay a random own rune; an idle Conductor gets the forced trio', () => {
  const t = table(7, { cultists: ['p6'], deals: [deal(7), deal(7), deal(7)] });
  t.ackAll();
  t.advance(); // the council ends
  assert.equal(t.m.phase, 'RI_PICK');
  assert.equal(playerView(t.m, 'p0').action.final, true);
  t.advance(); // the Conductor never chose
  assert.equal(t.m.phase, 'RI_LAY');
  assert.equal(t.m.R.forced, true);
  assert.deepEqual(t.m.R.pick, ['p0', 'p1', 'p2']);
  t.lay({ p0: 'SUN' });
  t.advance();
  const r = t.m.R.results[0];
  assert.deepEqual(r.timeouts, ['p1', 'p2']);
  for (const id of ['p1', 'p2']) assert.ok(t.m.R.results[0].hands[id].includes(r.lays[id].rune));
});

test('ritual: three held rites close the gate for the Living', () => {
  const t = table(6, { cultists: ['p5'], deals: [deal(6), deal(6), deal(6)] });
  t.ackAll();
  for (let k = 0; k < 3; k++) {
    t.cmd(t.m.R.conductor, 'r.pick', { ids: ['p0', 'p1', 'p2'] });
    t.lay({ p0: 'SUN', p1: 'MOON', p2: 'KEY' });
    t.advance();
  }
  assert.equal(t.m.phase, 'ENDED');
  assert.equal(t.m.R.side, 'LIVING');
  assert.deepEqual(t.m.R.winners, ['p0', 'p1', 'p2', 'p3', 'p4']);
  assert.match(t.m.endReason[0], /Three rites held/);
});

test('ritual: hands, Cultists and who laid what stay secret until the end', () => {
  const t = table(9, { seed: 7 });
  const { m } = t;
  const cultists = m.R.cultists;
  assert.equal(cultists.length, 2);
  const [a, b] = cultists;
  assert.deepEqual(playerView(m, a).me.r.mates, [b], 'Cultists know each other');
  t.ackAll();
  const living = m.R.order.find((id) => !cultists.includes(id));
  const pv = JSON.stringify(publicView(m));
  const lv = JSON.stringify(playerView(m, living));
  assert.equal(publicView(m).ritual.cultists, 2);
  for (const s of [pv, lv]) { assert.ok(!s.includes('R_CULTIST'), 'no role leaks'); assert.ok(!/"hands":/.test(s), 'no hands leak'); }
  assert.ok(publicView(m).players.every((p) => p.role === null));
  assert.equal(playerView(m, living).me.r.cultist, undefined);
  assert.equal(playerView(m, living).me.r.mates, undefined);
  t.cmd(m.R.conductor, 'r.pick', { ids: m.R.order.slice(0, 3) });
  for (const id of m.R.pick) t.cmd(id, 'r.lay', { rune: m.R.hands[id][0] });
  const rec = publicView(m).ritual.results[0];
  assert.equal(rec.lays, undefined);
  assert.equal(rec.hands, undefined);
  // At the end the record opens.
  m.R.score.F = 2;
  t.advance(); t.cmd(m.R.conductor, 'r.pick', { ids: m.R.order.slice(0, 3) });
  for (const id of m.R.pick) t.cmd(id, 'r.lay', { rune: m.R.hands[id].find((x) => !m.R.recipe.includes(x)) ?? m.R.hands[id][0] });
  if (m.phase === 'RI_RESULT') t.advance();
  if (m.phase === 'ENDED') {
    const end = publicView(m).ritual;
    assert.deepEqual(end.cultists, cultists);
    assert.ok(end.results[0].lays);
  }
});

test('ritual: bots play to the end at 5, 8 and 10', () => {
  for (const n of [5, 8, 10]) {
    for (const seed of [1, 2]) {
      const rng = seededRng(seed * 31 + n);
      const m = newMatch({ id: 'b', code: 'B', hostId: 'p0' });
      for (let i = 0; i < n; i++) addPlayer(m, { id: `p${i}`, name: NAMES[i], bot: true });
      m.players.forEach((p) => { p.bot = true; });
      updateSettings(m, { mode: 'ritual' });
      m.players.forEach((p) => { p.ready = true; });
      let now = 1_000_000;
      startMatch(m, rng, now);
      for (let step = 0; step < 4000 && m.phase !== 'ENDED'; step++) {
        let acted = false; let waiting = false;
        for (const p of m.players) {
          const d = botDecide(m, p.id, rng);
          if (d?.wait) waiting = true;
          if (d?.cmd) { try { playerCommand(m, p.id, { ...d.cmd, phaseId: m.phaseId }, rng, (now += 10)); acted = true; } catch { /* stale */ } }
        }
        if (!acted && !waiting) hostAdvance(m, rng, (now += 10));
      }
      assert.equal(m.phase, 'ENDED', `n=${n} seed=${seed}`);
      assert.ok(['LIVING', 'CULT'].includes(m.R.side));
      assert.ok(m.R.results.length >= 2 && m.R.results.length <= 5);
    }
  }
});
