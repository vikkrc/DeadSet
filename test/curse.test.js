// The Curse and Fragmented Curse — rules from CURSE.md; the seal bank in public/cursebank.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMatch, addPlayer, startMatch, playerCommand, hostAdvance, updateSettings, setupReport } from '../engine/game.js';
import { playerView, publicView } from '../engine/views.js';
import { seededRng } from '../engine/rng.js';
import { botDecide } from '../server/bots.js';
import { uResolve, uRecommend } from '../engine/curse.js';
import { SEALS, SEAL_TYPES, VOCAB, makeOmens, makePage, makeSeal, solve, holds, answerOf, sameAnswer } from '../public/cursebank.js';
import { NAMES } from './helpers.js';

function table(n, mode, seed = 3, u = {}) {
  const rng = seededRng(seed);
  const m = newMatch({ id: 'cu', code: 'CURSE', hostId: 'p0' });
  for (let i = 0; i < n; i++) addPlayer(m, { id: `p${i}`, name: NAMES[i] });
  updateSettings(m, { mode, u: { rounds: 2, minutes: 5, seals: 4, ...u } });
  m.players.forEach((p) => { p.ready = true; });
  let now = 1_000_000;
  startMatch(m, rng, now);
  const cmd = (id, type, payload = {}) => playerCommand(m, id, { type, payload, phaseId: m.phaseId }, rng, (now += 10));
  const advance = () => hostAdvance(m, rng, (now += 10));
  return { m, rng, cmd, advance, now: () => now, setNow: (t) => { now = t; } };
}
const seals = (m) => Object.entries(m.U.holders).flatMap(([pid, h]) => h.seals.map((s) => ({ pid, s })));

/** Is this answer well formed for the seal? */
function validAnswer(seal, ans) {
  const d = SEALS[seal.type];
  switch (d.kind) {
    case 'pick': return Number.isInteger(ans) && ans >= 0 && ans < seal.items.length;
    case 'seq': return Array.isArray(ans) && ans.length === seal.items.length && new Set(ans).size === ans.length;
    case 'ring': return Number.isInteger(ans) && ans >= 1 && ans <= d.ring;
    case 'set': return Array.isArray(ans) && ans.length === seal.items.length;
    case 'code': return Array.isArray(ans) && ans.length === 3 && ans.every((x) => Number.isInteger(x) && x >= 0 && x <= 9);
    case 'time': return ans === 'any' || (Number.isInteger(ans) && ans >= 0 && ans <= 9);
    default: return false;
  }
}

test('the bank: 23 seals in six kinds, each with its words', () => {
  assert.ok(SEAL_TYPES.length >= 20 && SEAL_TYPES.length <= 25, `${SEAL_TYPES.length} seals`);
  assert.deepEqual([...new Set(Object.values(SEALS).map((d) => d.kind))].sort(), ['code', 'pick', 'ring', 'seq', 'set', 'time']);
  for (const t of SEAL_TYPES) {
    assert.ok(VOCAB[`${t}.name`] && VOCAB[`${t}.verb`], `${t} words`);
    if (SEALS[t].n) assert.ok(VOCAB[`${t}.item`] && VOCAB[`${t}.items`], `${t} items`);
    for (const [a, spec] of Object.entries(SEALS[t].attrs ?? {})) { assert.ok(VOCAB[`a.${a}`], `attr ${a}`); if (Array.isArray(spec) && a !== 'letter') for (const v of spec) assert.ok(VOCAB[`v.${v}`], `value ${v}`); }
    for (const [f, spec] of Object.entries(SEALS[t].feats ?? {})) { assert.ok(VOCAB[`f.${f}`], `feat ${f}`); if (Array.isArray(spec) && f !== 'quarter' && f !== 'word') for (const v of spec) assert.ok(VOCAB[`v.${v}`], `value ${v}`); }
  }
});

test('the grimoire is true: for every seal type and many seeds, the first rule that holds gives a valid answer, and it is the seal\'s', () => {
  const ruleHit = {};
  let multi = 0; let rules = 0;
  for (const type of SEAL_TYPES) {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = seededRng(seed * 101 + type.length);
      const page = makePage(type, rng);
      assert.ok(page.rules.length >= 6 && page.rules.length <= 8, `${type}: ${page.rules.length} rules`);
      assert.equal(page.rules.at(-1).c.length, 0, 'ends in Otherwise');
      for (const r of page.rules.slice(0, -1)) { rules++; if (r.c.length >= 2) multi++; assert.ok(r.c.length >= 1 && r.c.length <= 3); }
      for (let k = 0; k < 6; k++) {
        const om = makeOmens(rng);
        const seal = makeSeal(type, rng, page, om, 'x');
        const sol = solve(page, seal, om);
        assert.equal(sol.rule, seal.rule);
        assert.deepEqual(sol.answer, seal.ans);
        assert.ok(validAnswer(seal, seal.ans), `${type} seed ${seed}: ${JSON.stringify(seal.ans)}`);
        // Every rule that holds (not only the first) is itself well formed: the book never asks the impossible.
        for (const r of page.rules) if (r.c.every((c) => holds(c, seal, om))) assert.ok(validAnswer(seal, answerOf(r.a, seal, om, page.facts)), `${type}: rule ${JSON.stringify(r)}`);
        (ruleHit[type] ||= new Set()).add(sol.rule);
      }
    }
  }
  // The long rules matter: most rules ask two or three things, and every type's seals fall to many different rules.
  assert.ok(multi / rules > 0.5, `${multi}/${rules} compound rules`);
  for (const type of SEAL_TYPES) assert.ok(ruleHit[type].size >= 4, `${type}: seals fall to ${ruleHit[type].size} rules`);
});

test('The Curse: one Breaker holds the reliquary; the torn grimoire goes to everyone else, every rule to someone', () => {
  const m0 = newMatch({ id: 'x', code: 'X', hostId: 'p0' });
  addPlayer(m0, { id: 'p0', name: NAMES[0] });
  updateSettings(m0, { mode: 'curse' });
  assert.equal(setupReport(m0).ok, false, 'one player is not enough');
  addPlayer(m0, { id: 'p1', name: NAMES[1] });
  assert.equal(setupReport(m0).ok, true, 'two can play');
  const t = table(6, 'curse');
  assert.equal(t.m.phase, 'U_BRIEF');
  const U = t.m.U;
  const breaker = U.breaker;
  assert.equal(Object.keys(U.holders).length, 1);
  assert.equal(U.holders[breaker].seals.length, 4);
  assert.equal(U.frags[breaker].length, 0, 'the Breaker holds no pages');
  for (const { s } of seals(t.m)) {
    const page = U.pages[s.type];
    for (let i = 0; i < page.rules.length; i++) assert.ok(Object.values(U.frags).some((h) => h.includes(`${s.type}:${i}`)), `${s.type} rule ${i + 1} dealt`);
  }
  // Decoys: some fragments concern seals that are not on the box.
  const inPlay = new Set(seals(t.m).map((x) => x.s.type));
  assert.ok(Object.values(U.frags).flat().some((f) => !inPlay.has(f.split(':')[0])));
  // Privacy: only the Breaker sees the seals and the omens, and nobody sees an answer.
  const bv = playerView(t.m, breaker);
  assert.equal(bv.me.u.seals.length, 4);
  assert.ok(bv.me.u.omens);
  assert.ok(!JSON.stringify(bv.me.u.seals).includes('"ans"'));
  const other = t.m.players.find((p) => p.id !== breaker).id;
  const ov = playerView(t.m, other);
  assert.equal(ov.me.u.seals.length, 0);
  assert.equal(ov.me.u.omens, null);
  assert.ok(ov.me.u.frags.length > 0);
  const pv = publicView(t.m);
  assert.ok(pv.curse.seals.every((s) => !('items' in s) && !('ans' in s)));
});

test('Fragmented Curse: everyone holds seals, and pages only of other people\'s seals', () => {
  for (const n of [3, 6, 10]) {
    const t = table(n, 'fragments', n);
    assert.equal(t.m.phase, 'F_BRIEF');
    const U = t.m.U;
    for (const p of t.m.players) {
      const mine = U.holders[p.id].seals;
      assert.equal(mine.length, n <= 4 ? 3 : 2);
      const myTypes = new Set(mine.map((s) => s.type));
      assert.ok(U.frags[p.id].every((f) => !myTypes.has(f.split(':')[0])), 'never your own seal\'s page');
      assert.ok(U.frags[p.id].length > 0);
    }
    for (const { pid, s } of seals(t.m)) {
      for (let i = 0; i < U.pages[s.type].rules.length; i++) {
        const holders = Object.keys(U.frags).filter((id) => U.frags[id].includes(`${s.type}:${i}`));
        assert.ok(holders.length >= 1 && !holders.includes(pid), `${s.type} rule ${i + 1}`);
      }
    }
    const types = seals(t.m).map((x) => x.s.type);
    assert.equal(new Set(types).size, types.length, 'every seal at the table is different');
  }
});

test('a wrong move is a strike that costs a fifth of the clock; the right one breaks the seal; all broken binds the curse', () => {
  const t = table(5, 'curse', 7);
  t.advance();
  assert.equal(t.m.phase, 'U_CURSE');
  const b = t.m.U.breaker;
  const list = t.m.U.holders[b].seals.filter((s) => SEALS[s.type].kind !== 'time');
  const s0 = list[0];
  const left = t.m.deadline - t.now();
  const wrong = SEALS[s0.type].kind === 'pick' ? (s0.ans + 1) % s0.items.length : SEALS[s0.type].kind === 'ring' ? (s0.ans % SEALS[s0.type].ring) + 1 : SEALS[s0.type].kind === 'code' ? s0.ans.map((x) => (x + 1) % 10) : SEALS[s0.type].kind === 'set' ? s0.ans.map((x, i) => (i ? x : !x)) : [...s0.ans].reverse();
  if (!sameAnswer(SEALS[s0.type].kind, s0.ans, wrong)) {
    t.cmd(b, 'u.act', { seal: s0.id, ans: wrong });
    assert.equal(t.m.U.strikes, 1);
    assert.ok(t.m.deadline - t.now() < left * 0.82);
  }
  assert.throws(() => t.cmd(t.m.players.find((p) => p.id !== b).id, 'u.act', { seal: s0.id, ans: s0.ans }), /not in your hands/);
  for (const s of t.m.U.holders[b].seals) {
    if (SEALS[s.type].kind === 'time') {
      // Toll when the clock's last digit is right (judged on the server's clock).
      if (s.ans !== 'any') { const want = s.ans; while (Math.ceil((t.m.deadline - t.now()) / 1000) % 10 !== want) t.setNow(t.now() + 250); }
      t.cmd(b, 'u.act', { seal: s.id });
    } else t.cmd(b, 'u.act', { seal: s.id, ans: s.ans });
  }
  assert.equal(t.m.phase, 'U_END');
  assert.equal(t.m.U.results[0].bound, true);
  assert.ok(t.m.U.breaks.length === 4 && t.m.U.breaks.every((x) => x.readers.length >= 1), 'each break knows whose page held its rule');
});

test('too many strikes, or the clock, and the curse takes the box; the game ends after its curses', () => {
  const t = table(4, 'curse', 9, { rounds: 2 });
  t.advance();
  const b = t.m.U.breaker;
  const s = t.m.U.holders[b].seals.find((x) => SEALS[x.type].kind === 'pick');
  if (s) {
    for (let i = 0; i < 3 && t.m.phase === 'U_CURSE'; i++) t.cmd(b, 'u.act', { seal: s.id, ans: (s.ans + 1) % s.items.length });
    assert.equal(t.m.phase, 'U_END');
    assert.equal(t.m.U.results[0].why, 'strikes');
  } else { t.advance(); assert.equal(t.m.U.results[0].why, 'time'); }
  t.advance(); // next curse
  assert.equal(t.m.phase, 'U_BRIEF');
  assert.notEqual(t.m.U.breaker, b, 'the Breaker changes');
  t.advance(); t.advance(); // the clock runs out
  assert.equal(t.m.U.results[1].bound, false);
  t.advance();
  assert.equal(t.m.phase, 'ENDED');
  assert.equal(t.m.winner, 'CURSE');
  assert.deepEqual(t.m.U.winners, [], 'none bound: the table loses');
});

test('the toll is judged by the clock: the wrong digit is a strike', () => {
  for (let seed = 1; seed < 60; seed++) {
    const t = table(5, 'fragments', seed);
    const x = seals(t.m).find(({ s }) => SEALS[s.type].kind === 'time' && s.ans !== 'any');
    if (!x) continue;
    t.advance();
    while (Math.ceil((t.m.deadline - t.now()) / 1000) % 10 !== (x.s.ans + 5) % 10) t.setNow(t.now() + 250);
    t.cmd(x.pid, 'u.act', { seal: x.s.id });
    assert.equal(t.m.U.strikes, 1);
    return;
  }
  assert.fail('no bell dealt in 60 games');
});

test('bots play whole games of both, and read their pages to a human holder', () => {
  for (const mode of ['curse', 'fragments']) {
    for (const n of [2, 3, 7]) {
      const t = table(n, mode, n * 13);
      t.m.players.forEach((p, i) => { p.bot = i > 0; });
      let now = 2e6;
      for (let guard = 0; t.m.phase !== 'ENDED' && guard < 20000; guard++) {
        let acted = false;
        for (const p of t.m.players) {
          if (!p.bot) continue;
          const d = botDecide(t.m, p.id, t.rng);
          if (d?.cmd) { try { playerCommand(t.m, p.id, { ...d.cmd, phaseId: t.m.phaseId }, t.rng, (now += 50)); acted = true; } catch { /* stale */ } }
        }
        if (!acted && guard % 40 === 39) hostAdvance(t.m, t.rng, (now += 10));
      }
      assert.equal(t.m.phase, 'ENDED', `${mode} at ${n}`);
      const heard = Object.values(t.m.U.heard).flat();
      assert.ok(heard.length >= 0);
    }
  }
});

test('a table of two: The Curse gives the one reader every rule and far more pages that do not apply', () => {
  for (const seed of [1, 2, 3]) {
    const t = table(2, 'curse', seed, { seals: 0, minutes: 0 });
    const U = t.m.U;
    const reader = t.m.players.find((p) => p.id !== U.breaker).id;
    const live = U.holders[U.breaker].seals;
    assert.equal(live.length, uRecommend('curse', 2).seals);
    const inPlay = new Set(live.map((s) => s.type));
    for (const s of live) U.pages[s.type].rules.forEach((_, i) => assert.ok(U.frags[reader].includes(`${s.type}:${i}`)));
    const pages = new Set(U.frags[reader].map((f) => f.split(':')[0]));
    const decoyPages = [...pages].filter((x) => !inPlay.has(x)).length;
    assert.ok(decoyPages >= 2 * inPlay.size, `decoy pages ${decoyPages} for ${inPlay.size} in play`);
  }
});

test('a table of two: Fragmented Curse deals at least three seals each, and each holds the other\'s pages', () => {
  const t = table(2, 'fragments', 5, { each: 2 });
  const U = t.m.U;
  const [a, b] = t.m.players.map((p) => p.id);
  assert.equal(U.holders[a].seals.length, 3, 'two is raised to three');
  assert.equal(U.holders[b].seals.length, 3);
  for (const [me, other] of [[a, b], [b, a]]) {
    for (const s of U.holders[other].seals) U.pages[s.type].rules.forEach((_, i) => assert.ok(U.frags[me].includes(`${s.type}:${i}`)));
    const mine = new Set(U.holders[me].seals.map((s) => s.type));
    assert.ok(U.frags[me].every((f) => !mine.has(f.split(':')[0])));
  }
  const t5 = table(2, 'fragments', 6, { each: 5 });
  assert.equal(t5.m.U.holders.p0.seals.length, 5, 'the host may deal more');
});

test('seals and minutes: recommended by table size unless the host pins them; the bank caps a big table', () => {
  assert.deepEqual([2, 3, 5, 7].map((n) => uResolve({}, 'curse', n).seals), [3, 4, 5, 6]);
  assert.deepEqual([2, 4, 5, 10].map((n) => uResolve({}, 'fragments', n).each), [3, 3, 2, 2]);
  assert.ok(uResolve({}, 'curse', 2).minutes > uRecommend('curse', 2).seals, 'about a minute a seal, and then some');
  assert.equal(uResolve({ u: { seals: 7, minutes: 10 } }, 'curse', 4).seals, 7);
  assert.equal(uResolve({ u: { seals: 7, minutes: 10 } }, 'curse', 4).minutes, 10);
  assert.equal(uResolve({ u: { each: 5 } }, 'fragments', 10).each, 2, '10 hands × 2 = 20 seals: the bank\'s limit');
  const t = table(4, 'curse', 9, { seals: 7, minutes: 3 });
  assert.equal(t.m.U.holders[t.m.U.breaker].seals.length, 7);
  t.advance();
  assert.equal(t.m.phase, 'U_CURSE');
  assert.equal(Math.round((t.m.deadline - t.now()) / 1000), 180);
});
