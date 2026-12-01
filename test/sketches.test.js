// Criminal Sketches — rules from SKETCHES.md (design/NEXT-SIX-MODES.md §3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newMatch, addPlayer, startMatch, playerCommand, hostAdvance, updateSettings, setupReport } from '../engine/game.js';
import { playerView, publicView } from '../engine/views.js';
import { seededRng } from '../engine/rng.js';
import { botDecide, botStroke } from '../server/bots.js';
import { D_CATEGORIES, drawable, D_OPTIONS, cleanStroke, D_STROKE_POINTS, D_WORD_COUNT } from '../engine/sketches.js';
import { NAMES } from './helpers.js';

function table(n, seed = 5, settings = {}) {
  const rng = seededRng(seed);
  const m = newMatch({ id: 'sk', code: 'SKETCH', hostId: 'p0' });
  for (let i = 0; i < n; i++) addPlayer(m, { id: `p${i}`, name: NAMES[i] });
  updateSettings(m, { mode: 'sketches', ...settings });
  m.players.forEach((p) => { p.ready = true; });
  let now = 1_000_000;
  startMatch(m, rng, now);
  const cmd = (id, type, payload = {}) => playerCommand(m, id, { type, payload, phaseId: m.phaseId }, rng, (now += 10));
  const advance = () => hostAdvance(m, rng, (now += 10));
  return { m, rng, cmd, advance, now: () => now };
}
const line = [100, 100, 200, 220, 300, 260];
const artist = (t) => publicView(t.m).sketches.artist;
/** Draw every turn of the round with a short line. */
function drawAll(t) {
  while (t.m.phase === 'D_DRAW') t.cmd(artist(t), 'd.stroke', { turn: t.m.D.turnSeq, pts: line });
}

test('sketches: 5–10 players; a word for every Witness, only the category for the Forger', () => {
  const m = newMatch({ id: 'x', code: 'X', hostId: 'p0' });
  for (let i = 0; i < 4; i++) addPlayer(m, { id: `p${i}`, name: NAMES[i] });
  updateSettings(m, { mode: 'sketches' });
  assert.equal(setupReport(m).ok, false);
  const t = table(7);
  assert.equal(t.m.phase, 'D_WORD');
  const forger = t.m.D.forger;
  for (const p of t.m.players) {
    const me = playerView(t.m, p.id).me.d;
    if (p.id === forger) { assert.equal(me.forger, true); assert.equal(me.word, null); } else { assert.equal(me.forger, false); assert.ok(me.word); }
  }
  const pub = publicView(t.m).sketches;
  assert.ok(pub.catName);
  assert.equal(pub.forger, null, 'the TV never knows the Forger before the reveal');
  assert.equal(JSON.stringify(publicView(t.m)).includes(`"word":${t.m.D.word}`), false);
  assert.equal(pub.options, null, 'the eight words stay hidden until a Forger is caught');
});

test('sketches: two laps in seat order from the first artist; only the artist may draw; strokes are kept', () => {
  const t = table(5);
  t.advance(); // D_WORD → D_DRAW
  assert.equal(t.m.phase, 'D_DRAW');
  const order = t.m.D.order;
  const first = artist(t);
  assert.equal(first, order[0]);
  const other = order[1];
  assert.throws(() => t.cmd(other, 'd.stroke', { turn: t.m.D.turnSeq, pts: line }), /not your turn/);
  assert.throws(() => t.cmd(first, 'd.stroke', { turn: t.m.D.turnSeq - 1, pts: line }), /closed/, 'an old turn is refused');
  const phaseId = t.m.phaseId;
  t.cmd(first, 'd.stroke', { turn: t.m.D.turnSeq, pts: line });
  assert.equal(t.m.phaseId, phaseId, 'passing the pencil does not change the phase (no arch per stroke)');
  assert.equal(artist(t), other);
  for (let i = 1; i < 10; i++) { assert.equal(artist(t), order[i % 5]); t.cmd(artist(t), 'd.stroke', { turn: t.m.D.turnSeq, pts: line }); }
  assert.equal(t.m.phase, 'D_VOTE');
  assert.equal(t.m.D.strokes.length, 10);
  assert.deepEqual(t.m.D.strokes.map((s) => s.lap), [0, 0, 0, 0, 0, 1, 1, 1, 1, 1]);
});

test('sketches: a timed-out turn draws nothing and passes on; bad strokes are refused', () => {
  const t = table(5);
  t.advance();
  const a = artist(t);
  assert.throws(() => t.cmd(a, 'd.stroke', { turn: t.m.D.turnSeq, pts: [1, 2, 3] }), /could not be read/);
  assert.throws(() => t.cmd(a, 'd.stroke', { turn: t.m.D.turnSeq, pts: [1, 2, 3, 2000] }), /could not be read/);
  assert.throws(() => t.cmd(a, 'd.stroke', { turn: t.m.D.turnSeq, pts: [1.5, 2] }), /could not be read/);
  assert.equal(cleanStroke(new Array(D_STROKE_POINTS * 2 + 2).fill(1)), null);
  t.advance(); // the timer runs out
  assert.notEqual(artist(t), a);
  assert.equal(t.m.D.strokes.length, 0);
  t.cmd(artist(t), 'd.stroke', { turn: t.m.D.turnSeq, pts: [] }); // an empty stroke is allowed (a pass)
  assert.equal(t.m.D.strokes.length, 0);
});

test('sketches: the Forger escapes on a tie or a wrong accusation and scores 2', () => {
  const t = table(5, 9);
  t.advance(); drawAll(t);
  const f = t.m.D.forger;
  const others = t.m.players.map((p) => p.id).filter((id) => id !== f);
  // Two votes each on two Witnesses: a tie, nobody accused.
  t.cmd(others[0], 'd.vote', { target: others[1] }); t.cmd(others[1], 'd.vote', { target: others[0] });
  t.cmd(others[2], 'd.vote', { target: others[1] }); t.cmd(others[3], 'd.vote', { target: others[0] });
  assert.throws(() => t.cmd(f, 'd.vote', { target: f }), /another player/);
  t.cmd(f, 'd.vote', { target: others[2] });
  assert.equal(t.m.phase, 'D_REVEAL');
  assert.equal(t.m.D.last.caught, false);
  assert.equal(t.m.D.scores[f], 2);
  assert.equal(others.every((id) => t.m.D.scores[id] === 0), true);
  const pub = publicView(t.m).sketches;
  assert.equal(pub.forger, f);
  assert.ok(pub.last.wordText);
  assert.equal(pub.last.strokes.length, 10, 'the reveal replays the sketch');
});

test('sketches: a caught Forger names the word (+1) or misses (every Witness +1); right votes +1', () => {
  for (const right of [true, false]) {
    const t = table(6, right ? 3 : 4);
    t.advance(); drawAll(t);
    const f = t.m.D.forger;
    const ids = t.m.players.map((p) => p.id);
    const others = ids.filter((id) => id !== f);
    others.forEach((id, i) => t.cmd(id, 'd.vote', { target: i < 4 ? f : others[0] === id ? others[1] : others[0] }));
    t.cmd(f, 'd.vote', { target: others[0] });
    assert.equal(t.m.phase, 'D_GUESS');
    const pub = publicView(t.m).sketches;
    assert.equal(pub.options.length, D_OPTIONS);
    assert.equal(pub.forger, f);
    assert.ok(pub.options.some((o) => o.i === t.m.D.word));
    assert.throws(() => t.cmd(others[0], 'd.guess', { word: t.m.D.word }), /Only the Forger/);
    const wrong = pub.options.find((o) => o.i !== t.m.D.word).i;
    t.cmd(f, 'd.guess', { word: right ? t.m.D.word : wrong });
    assert.equal(t.m.phase, 'D_REVEAL');
    const s = t.m.D.scores;
    if (right) {
      assert.equal(s[f], 1);
      others.forEach((id, i) => assert.equal(s[id], i < 4 ? 1 : 0, 'only the right vote scores'));
    } else {
      assert.equal(s[f], 0);
      others.forEach((id, i) => assert.equal(s[id], i < 4 ? 2 : 1));
    }
  }
});

test('sketches: the Forger changes every round; the game ends after the chosen rounds; ties share', () => {
  const t = table(5, 11, { d: { rounds: 3, laps: 1 } });
  const forgers = [];
  for (let r = 0; r < 3; r++) {
    assert.equal(t.m.phase, 'D_WORD');
    forgers.push(t.m.D.forger);
    t.advance(); drawAll(t);
    t.advance(); // nobody votes: the Forger slips away
    t.advance(); // reveal → next
  }
  assert.equal(t.m.phase, 'ENDED');
  assert.equal(new Set(forgers).size, 3);
  assert.equal(t.m.winner, 'SKETCHES');
  assert.deepEqual([...t.m.D.winners].sort(), [...new Set(forgers)].sort(), 'three Forgers who each escaped share the win');
});

test('sketches: every drawable category has at least eight words in all seven languages', () => {
  for (const c of D_CATEGORIES) assert.ok(drawable(c).length >= D_OPTIONS, c);
  assert.ok(D_WORD_COUNT >= 300);
});

test('sketches: bots play whole games at 5 and 10; bot strokes are valid', () => {
  for (const n of [5, 10]) {
    const t = table(n, n + 3);
    t.m.players.forEach((p) => { p.bot = true; });
    let now = 2e6;
    for (let guard = 0; t.m.phase !== 'ENDED' && guard < 6000; guard++) {
      let acted = false;
      for (const p of t.m.players) {
        const d = botDecide(t.m, p.id, t.rng);
        if (d?.cmd) { try { playerCommand(t.m, p.id, { ...d.cmd, phaseId: t.m.phaseId }, t.rng, (now += 10)); acted = true; } catch { /* stale */ } }
      }
      if (!acted && t.m.phase !== 'ENDED') hostAdvance(t.m, t.rng, (now += 10));
    }
    assert.equal(t.m.phase, 'ENDED', `at ${n}`);
  }
  assert.ok(cleanStroke(botStroke(seededRng(1))));
});

test('sketches: live ink reaches every screen only from the artist on their turn, and is never stored', async () => {
  const { RoomManager } = await import('../server/rooms.js');
  const rm = new RoomManager({ rng: seededRng(4), interludes: false });
  const host = rm.createRoom({ name: 'Ada' });
  const seats = [host];
  for (let i = 1; i < 5; i++) seats.push(rm.joinRoom(host.code, { name: `P${i}` }));
  rm.command(host.code, host.token, { type: 'host.settings', payload: { mode: 'sketches' } });
  for (const s of seats) rm.command(host.code, s.token, { type: 'lobby.ready', payload: { ready: true } });
  rm.command(host.code, host.token, { type: 'host.start', payload: {} });
  const room = rm.rooms.get(host.code);
  const tv = { chunks: [], write(s) { this.chunks.push(s); return true; }, on() {}, end() {} };
  rm.attach(host.code, null, tv, { board: true });
  rm.command(host.code, host.token, { type: 'host.advance', payload: {} });
  assert.equal(room.match.phase, 'D_DRAW');
  const artistId = room.match.D.order[0];
  const artist = seats.find((s) => s.playerId === artistId);
  const other = seats.find((s) => s.playerId !== artistId);
  const turn = room.match.D.turnSeq;
  assert.equal(rm.ink(host.code, other.token, { turn, seq: 1, pts: [1, 2, 3, 4] }).ok, false, 'not your turn');
  assert.equal(rm.ink(host.code, artist.token, { turn: turn + 1, seq: 1, pts: [1, 2, 3, 4] }).ok, false, 'wrong turn');
  assert.equal(rm.ink(host.code, artist.token, { turn, seq: 1, pts: [1, 2, 3, 2000] }).ok, false, 'out of range');
  assert.equal(rm.ink(host.code, artist.token, { turn, seq: 1, pts: [10, 20, 30, 40] }).ok, true);
  const inks = tv.chunks.filter((c) => c.startsWith('event: ink'));
  assert.equal(inks.length, 1);
  assert.deepEqual(JSON.parse(inks[0].split('data: ')[1]).pts, [10, 20, 30, 40]);
  assert.equal(room.match.D.strokes.length, 0, 'chunks are relayed, not stored');
});

test('sketches: a bot holding the pencil, the vote or the guess always draws or asks to be woken again', () => {
  // The server wakes bots only on a change; during a bot's own turn nothing else changes.
  const t = table(6, 21);
  t.m.players.forEach((p) => { p.bot = true; });
  t.advance();
  assert.equal(t.m.phase, 'D_DRAW');
  for (let i = 0; i < 40; i++) {
    const d = botDecide(t.m, artist(t), t.rng);
    assert.ok(d && (d.cmd || d.wait), 'the artist bot never goes quiet');
  }
});
