// Dead Set: The Curse and Fragmented Curse — the seal bank (see CURSE.md).
//
// Pure data and logic, imported by the server (which deals and judges) and by the phones (which draw the seals and
// render the grimoire). Nothing here touches the DOM.
//
// A seal is an object on a reliquary: wires, candles, a clock face, a padlock… Each game the grimoire's page for every
// seal type is written afresh from the game's seed: an ordered list of rules, "check in order, the first that applies
// is the one", ending in "Otherwise". Every rule is true for every seal of that type in that game; most simply do not
// apply to the seal in front of you, and many need two or three things to be true at once. A rule's conditions read
// the seal itself (its items and features) and the reliquary's omens (the moon on the clasp, the candle stubs on the
// lid, a cracked lid, the inscription round the rim).
//
// Rules are data ({ c: [conditions], a: action }) rendered as notation ("Threads: exactly 4 · Moon: full → Cut: thread
// No. 2"), so every language reads them without grammar to agree. The words live in VOCAB (English) and in the
// `curse` section of each language's content file.

// ── Vocabulary ─────────────────────────────────────────────────────────────
const COLOURS = ['red', 'black', 'white', 'gold', 'blue', 'green', 'violet'];
const SYMBOLS = ['moon', 'sun', 'eye', 'skull', 'key', 'hand', 'star', 'cross', 'crown', 'snake'];
export const MOONS = ['new', 'waxing', 'full', 'waning'];
const LETTERS = 'ABCDEFGHIKLMNOPRSTUVX'.split('');
const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
export const RUNES = ['fehu', 'uruz', 'thurs', 'ansuz', 'raido', 'kaun', 'gebo', 'wunjo', 'hagal', 'naudiz'];
export const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/**
 * The seal types. kind: pick (choose one item), seq (touch every item in an order), ring (set a dial), set (switch
 * items on or off), code (three wheels), time (act when the clock shows a digit).
 * n: how many items; attrs: per-item attributes (a list of values, or { num: [lo, hi], fmt }); uniq: attributes that
 * never repeat on one seal; feats: scalar features of the seal; ring: dial values; orders: the orderings a seq rule
 * may ask for; verb: the word of its action.
 */
export const SEALS = {
  threads: { kind: 'pick', verb: 'cut', n: [3, 6], attrs: { colour: ['red', 'black', 'white', 'gold', 'blue'] } },
  candles: { kind: 'pick', verb: 'snuff', n: [4, 6], attrs: { wax: ['white', 'black', 'red'], height: ['tall', 'short'] } },
  tarot: { kind: 'pick', verb: 'choose', n: [3, 3], attrs: { suit: ['cups', 'swords', 'wands', 'coins'], num: { num: [1, 10], fmt: 'roman' } } },
  mirror: { kind: 'pick', verb: 'touch', n: [4, 6], attrs: { symbol: ['eye', 'moon', 'hand', 'skull', 'crown', 'key'], tint: ['silver', 'smoke', 'blood'] } },
  vials: { kind: 'pick', verb: 'pour', n: [4, 6], attrs: { colour: ['green', 'violet', 'red', 'blue', 'black'], fill: { num: [1, 4] } } },
  keys: { kind: 'pick', verb: 'turn', n: [4, 6], attrs: { metal: ['iron', 'brass', 'silver', 'bone'], teeth: { num: [1, 5] } } },
  wax: { kind: 'pick', verb: 'break', n: [3, 5], attrs: { colour: ['red', 'black', 'green', 'gold'], symbol: ['skull', 'crown', 'cross', 'star', 'snake'] } },
  graves: { kind: 'pick', verb: 'dig', n: [5, 6], attrs: { stone: ['cross', 'angel', 'urn', 'slab'], year: { num: [10, 99], fmt: 'year' } } },
  scales: { kind: 'pick', verb: 'place', n: [4, 5], attrs: { metal: ['iron', 'brass', 'silver'], weight: { num: [1, 9] } }, feats: { tilt: ['left', 'level', 'right'] } },
  ravens: { kind: 'pick', verb: 'feed', n: [3, 5], attrs: { eye: ['red', 'gold', 'white'], size: ['large', 'small'] } },
  portraits: { kind: 'pick', verb: 'straighten', n: [4, 5], attrs: { sitter: ['widow', 'abbot', 'child', 'soldier', 'lady'], frame: ['gold', 'black'] } },
  hourglass: { kind: 'pick', verb: 'turn', n: [3, 4], attrs: { sand: ['white', 'red', 'black'], left: { num: [1, 9] } } },
  ouija: { kind: 'seq', verb: 'touch', n: [3, 4], attrs: { letter: LETTERS }, uniq: ['letter'], orders: ['alpha', 'alpha-rev', 'pos', 'pos-rev'] },
  runes: { kind: 'seq', verb: 'press', n: [4, 4], attrs: { rune: RUNES }, uniq: ['rune'], orders: ['row', 'row-rev', 'pos', 'pos-rev'], row: true },
  pentagram: { kind: 'seq', verb: 'trace', n: [3, 4], attrs: { num: { num: [1, 5], fmt: 'roman' }, symbol: ['moon', 'sun', 'eye', 'star', 'hand'] }, uniq: ['num', 'symbol'], orders: ['num', 'num-rev', 'pos', 'pos-rev'] },
  clock: { kind: 'ring', verb: 'set', ring: 12, fmt: 'hour', feats: { hour: { num: [1, 12], fmt: 'hour' }, quarter: ['00', '15', '30', '45'] } },
  astrolabe: { kind: 'ring', verb: 'set', ring: 12, fmt: 'house', feats: { house: { num: [1, 12], fmt: 'house' }, body: ['moon', 'sun', 'star'] } },
  compass: { kind: 'ring', verb: 'set', ring: 8, fmt: 'dir', feats: { needle: { num: [1, 8], fmt: 'dir' }, rose: ['gold', 'red', 'black'] } },
  organ: { kind: 'set', verb: 'pull', n: [5, 5], attrs: { symbol: ['star', 'cross', 'crown', 'moon', 'sun'], wood: ['ebony', 'oak'] } },
  levers: { kind: 'set', verb: 'raise', n: [4, 4], attrs: { colour: ['red', 'black', 'gold'] } },
  glass: { kind: 'set', verb: 'light', n: [6, 6], attrs: { colour: ['red', 'blue', 'gold', 'green'] } },
  padlock: { kind: 'code', verb: 'set', feats: { metal: ['iron', 'brass', 'silver'], w1: { num: [0, 9] }, w2: { num: [0, 9] }, w3: { num: [0, 9] } } },
  bell: { kind: 'time', verb: 'toll', feats: { ribbon: ['red', 'black', 'white', 'gold'], word: ['AVE', 'MORS', 'LUX', 'NOX', 'REQUIEM'] } },
};
export const SEAL_TYPES = Object.keys(SEALS);

// ── Randomness (the engine's seeded rng: rng.int(n, tag)) ──────────────────
const pick = (rng, arr, tag) => arr[rng.int(arr.length, tag)];
const between = (rng, lo, hi, tag) => lo + rng.int(hi - lo + 1, tag);
function shuffle(rng, arr, tag) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = rng.int(i + 1, tag); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const isNum = (spec) => spec && !Array.isArray(spec) && Array.isArray(spec.num);
const catAttrs = (d) => Object.entries(d.attrs ?? {}).filter(([, s]) => Array.isArray(s));
const numAttrs = (d) => Object.entries(d.attrs ?? {}).filter(([, s]) => isNum(s));

// ── The reliquary's omens ──────────────────────────────────────────────────
/** The omens of one reliquary: the moon on its clasp, candle stubs on its lid, a crack, a six-character inscription. */
export function makeOmens(rng) {
  const letters = 'BCDFGHKLMNPRSTVXAEIOU'.split('');
  const digits = Array.from({ length: 3 }, () => rng.int(10, 'om-d'));
  const lets = Array.from({ length: 3 }, () => pick(rng, letters, 'om-l'));
  const chars = shuffle(rng, [...digits.map(String), ...lets], 'om-ins');
  return { moon: rng.int(4, 'om-moon'), lid: rng.int(5, 'om-lid'), cracked: rng.int(2, 'om-crack') === 1, ins: chars.join('') };
}
const insDigits = (om) => [...om.ins].filter((c) => /\d/.test(c)).map(Number);
const insLetters = (om) => [...om.ins].filter((c) => /[A-Z]/.test(c));

// ── A seal ─────────────────────────────────────────────────────────────────
function rollSeal(type, rng) {
  const d = SEALS[type];
  const seal = { type, items: [], f: {} };
  if (d.n) {
    const n = between(rng, d.n[0], d.n[1], 'seal-n');
    const used = {};
    for (let i = 0; i < n; i++) {
      const it = {};
      for (const [a, spec] of Object.entries(d.attrs ?? {})) {
        const pool = isNum(spec) ? Array.from({ length: spec.num[1] - spec.num[0] + 1 }, (_, k) => spec.num[0] + k) : spec;
        const free = d.uniq?.includes(a) ? pool.filter((x) => !(used[a] ?? []).includes(x)) : pool;
        it[a] = pick(rng, free, 'seal-a');
        (used[a] ||= []).push(it[a]);
      }
      if (d.kind === 'set') it.on = rng.int(2, 'seal-on') === 1;
      seal.items.push(it);
    }
  }
  for (const [f, spec] of Object.entries(d.feats ?? {})) seal.f[f] = isNum(spec) ? between(rng, spec.num[0], spec.num[1], 'seal-f') : pick(rng, spec, 'seal-f');
  return seal;
}

// ── Conditions ─────────────────────────────────────────────────────────────
const cmp = (op, x, k) => (op === 'eq' ? x === k : op === 'ge' ? x >= k : op === 'le' ? x <= k : op === 'ne' ? x !== k : false);
const itemAt = (items, i) => (i > 0 ? items[i - 1] : items[items.length + i]);

/** Does condition `c` hold for this seal on this reliquary? */
export function holds(c, seal, om) {
  const items = seal.items;
  switch (c.t) {
    case 'n': return cmp(c.op, items.length, c.k);
    case 'cnt': return cmp(c.op, items.filter((x) => x[c.a] === c.v).length, c.k);
    case 'at': { const it = itemAt(items, c.i); return !!it && it[c.a] === c.v; }
    case 'atn': { const it = itemAt(items, c.i); return !!it && cmp(c.op, it[c.a], c.k); }
    case 'par': return (items.reduce((s, x) => s + x[c.a], 0) % 2 === 1) === c.odd;
    case 'vow': return cmp(c.op, items.filter((x) => VOWELS.has(x.letter)).length, c.k);
    case 'on': return cmp(c.op, items.filter((x) => x.on).length, c.k);
    case 'f': return cmp(c.op, seal.f[c.f], c.k);
    case 'fv': return c.not ? seal.f[c.f] !== c.v : seal.f[c.f] === c.v;
    case 'moon': return c.not ? om.moon !== c.v : om.moon === c.v;
    case 'lid': return cmp(c.op, om.lid, c.k);
    case 'crack': return om.cracked === c.v;
    case 'vowel': return insLetters(om).some((x) => VOWELS.has(x)) === c.v;
    case 'odd': return (insDigits(om).at(-1) % 2 === 1) === c.v;
    case 'letter': return om.ins.includes(c.L);
    default: return false;
  }
}

/** The conditions a rule for this seal type may use (each a generator), with how likely it is to be drawn. */
function condMakers(type) {
  const d = SEALS[type];
  const out = [];
  if (d.n && d.n[0] !== d.n[1]) {
    out.push((rng) => { const op = pick(rng, ['eq', 'ge', 'le'], 'c-op'); const k = op === 'eq' ? between(rng, d.n[0], d.n[1], 'c-k') : op === 'ge' ? between(rng, d.n[0] + 1, d.n[1], 'c-k') : between(rng, d.n[0], d.n[1] - 1, 'c-k'); return { t: 'n', op, k }; });
  }
  for (const [a, vals] of catAttrs(d)) {
    if (d.uniq?.includes(a)) {
      if (a === 'letter') out.push((rng) => ({ t: 'vow', op: pick(rng, ['eq', 'ge'], 'c-op'), k: rng.int(2, 'c-k') }));
      out.push((rng) => ({ t: 'cnt', a, v: pick(rng, vals, 'c-v'), op: 'ge', k: 1 }));
      out.push((rng) => ({ t: 'at', a, i: pick(rng, [1, -1], 'c-i'), v: pick(rng, vals, 'c-v') }));
      continue;
    }
    out.push((rng) => { const r = rng.int(3, 'c-op'); return r === 0 ? { t: 'cnt', a, v: pick(rng, vals, 'c-v'), op: 'eq', k: 0 } : { t: 'cnt', a, v: pick(rng, vals, 'c-v'), op: 'ge', k: r }; });
    out.push((rng) => ({ t: 'at', a, i: pick(rng, [1, 2, -1], 'c-i'), v: pick(rng, vals, 'c-v') }));
  }
  for (const [a, spec] of numAttrs(d)) {
    if (d.uniq?.includes(a)) continue;
    const [lo, hi] = spec.num;
    out.push((rng) => ({ t: 'atn', a, i: pick(rng, [1, -1], 'c-i'), op: pick(rng, ['ge', 'le'], 'c-op'), k: between(rng, lo + 1, hi - 1, 'c-k') }));
    out.push((rng) => ({ t: 'par', a, odd: rng.int(2, 'c-odd') === 1 }));
  }
  if (d.kind === 'set') out.push((rng) => ({ t: 'on', op: pick(rng, ['ge', 'le'], 'c-op'), k: between(rng, 1, d.n[1] - 1, 'c-k') }));
  for (const [f, spec] of Object.entries(d.feats ?? {})) {
    if (isNum(spec)) { const [lo, hi] = spec.num; out.push((rng) => ({ t: 'f', f, op: pick(rng, ['ge', 'le'], 'c-op'), k: between(rng, lo + 1, hi - 1, 'c-k') })); }
    else out.push((rng) => ({ t: 'fv', f, v: pick(rng, spec, 'c-v'), not: rng.int(4, 'c-not') === 0 }));
  }
  return out;
}
const omenMakers = [
  (rng) => ({ t: 'moon', v: rng.int(4, 'o-v'), not: rng.int(3, 'o-not') === 0 }),
  (rng) => { const op = pick(rng, ['ge', 'le'], 'o-op'); return { t: 'lid', op, k: op === 'ge' ? between(rng, 1, 4, 'o-k') : between(rng, 0, 3, 'o-k') }; },
  (rng) => ({ t: 'crack', v: rng.int(2, 'o-v') === 1 }),
  (rng) => ({ t: 'vowel', v: rng.int(2, 'o-v') === 1 }),
  (rng) => ({ t: 'odd', v: rng.int(2, 'o-v') === 1 }),
  (rng) => ({ t: 'letter', L: pick(rng, 'BCDFGHKLMNPRSTVX'.split(''), 'o-L') }),
];

// ── Actions (and the answer each gives) ────────────────────────────────────
/** The answer an action gives for this seal: an index (pick), a list of indices (seq), a dial value (ring), a list of on/off (set), three digits (code), a clock digit or 'any' (time). */
export function answerOf(a, seal, om, facts) {
  const items = seal.items;
  const d = SEALS[seal.type];
  switch (a.t) {
    case 'pos': return a.i > 0 ? a.i - 1 : items.length + a.i;
    case 'first': return items.findIndex((x) => x[a.a] === a.v);
    case 'last': { for (let i = items.length - 1; i >= 0; i--) if (items[i][a.a] === a.v) return i; return -1; }
    case 'max': case 'min': {
      let best = 0;
      items.forEach((x, i) => { if (a.t === 'max' ? x[a.a] > items[best][a.a] : x[a.a] < items[best][a.a]) best = i; });
      return best;
    }
    case 'ord': {
      const idx = items.map((_, i) => i);
      const key = { alpha: (i) => LETTERS.indexOf(items[i].letter), num: (i) => items[i].num, row: (i) => facts.row.indexOf(items[i].rune), pos: (i) => i }[a.o.replace('-rev', '')];
      idx.sort((x, y) => key(x) - key(y));
      return a.o.endsWith('-rev') ? idx.reverse() : idx;
    }
    case 'val': return a.v;
    case 'plus': return ((seal.f[a.f] - 1 + a.k) % d.ring) + 1;
    case 'lidplus': return ((om.lid + a.k - 1 + d.ring * 4) % d.ring) + 1;
    case 'digplus': return ((insDigits(om).at(-1) + a.k - 1 + d.ring * 4) % d.ring) + 1;
    case 'only': return items.map((x) => x[a.a] === a.v);
    case 'idx': return items.map((_, i) => a.list.includes(i + 1));
    case 'flip': return items.map((x, i) => (i === a.i - 1 ? !x.on : x.on));
    case 'invert': return items.map((x) => !x.on);
    case 'code': return [...a.d];
    case 'shift': return ['w1', 'w2', 'w3'].map((w) => (seal.f[w] + a.k) % 10);
    case 'insd': return insDigits(om).slice(0, 3);
    case 'rev': return ['w3', 'w2', 'w1'].map((w) => seal.f[w]);
    case 'digit': return a.d;
    case 'any': return 'any';
    default: return null;
  }
}

/** The actions a rule for this seal type may end in. Each returns { a, need } (need: conditions the action relies on). */
function actMakers(type) {
  const d = SEALS[type];
  const out = [];
  switch (d.kind) {
    case 'pick':
      out.push((rng) => ({ a: { t: 'pos', i: pick(rng, [...Array.from({ length: Math.min(3, d.n[0]) }, (_, i) => i + 1), -1], 'a-i') } }));
      for (const [a, vals] of catAttrs(d)) {
        out.push((rng) => { const v = pick(rng, vals, 'a-v'); return { a: { t: 'first', a, v }, need: { t: 'cnt', a, v, op: 'ge', k: 1 } }; });
        out.push((rng) => { const v = pick(rng, vals, 'a-v'); return { a: { t: 'last', a, v }, need: { t: 'cnt', a, v, op: 'ge', k: 1 } }; });
      }
      for (const [a] of numAttrs(d)) out.push((rng) => ({ a: { t: pick(rng, ['max', 'min'], 'a-t'), a } }));
      break;
    case 'seq': out.push((rng) => ({ a: { t: 'ord', o: pick(rng, d.orders, 'a-o') } })); break;
    case 'ring':
      out.push((rng) => ({ a: { t: 'val', v: between(rng, 1, d.ring, 'a-v') } }));
      for (const [f, spec] of Object.entries(d.feats)) if (isNum(spec)) out.push((rng) => ({ a: { t: 'plus', f, k: between(rng, 1, d.ring - 1, 'a-k') } }));
      out.push((rng) => ({ a: { t: 'lidplus', k: between(rng, 1, 5, 'a-k') } }));
      out.push((rng) => ({ a: { t: 'digplus', k: between(rng, 1, 4, 'a-k') } }));
      break;
    case 'set':
      for (const [a, vals] of catAttrs(d)) out.push((rng) => ({ a: { t: 'only', a, v: pick(rng, vals, 'a-v') } }));
      out.push((rng) => { const list = shuffle(rng, Array.from({ length: d.n[0] }, (_, i) => i + 1), 'a-l').slice(0, between(rng, 1, d.n[0] - 1, 'a-k')).sort((x, y) => x - y); return { a: { t: 'idx', list } }; });
      out.push((rng) => ({ a: { t: 'flip', i: between(rng, 1, d.n[0], 'a-i') } }));
      out.push(() => ({ a: { t: 'invert' } }));
      break;
    case 'code':
      out.push((rng) => ({ a: { t: 'code', d: [rng.int(10, 'a-d'), rng.int(10, 'a-d'), rng.int(10, 'a-d')] } }));
      out.push((rng) => ({ a: { t: 'shift', k: between(rng, 1, 9, 'a-k') } }));
      out.push(() => ({ a: { t: 'insd' } }));
      out.push(() => ({ a: { t: 'rev' } }));
      break;
    case 'time':
      out.push((rng) => ({ a: { t: 'digit', d: rng.int(10, 'a-d') } }));
      break;
    default: break;
  }
  return out;
}

/** Actions that are valid for every seal of the type (for "Otherwise"). */
function fallbackMaker(type, rng) {
  const d = SEALS[type];
  switch (d.kind) {
    case 'pick': { const nums = numAttrs(d); return nums.length && rng.int(2, 'fb') ? { t: pick(rng, ['max', 'min'], 'fb'), a: nums[0][0] } : { t: 'pos', i: pick(rng, [1, 2, -1], 'fb') }; }
    case 'seq': return { t: 'ord', o: pick(rng, d.orders, 'fb') };
    case 'ring': return { t: 'val', v: between(rng, 1, d.ring, 'fb') };
    case 'set': return pick(rng, [{ t: 'invert' }, { t: 'flip', i: between(rng, 1, d.n[0], 'fb') }], 'fb');
    case 'code': return pick(rng, [{ t: 'rev' }, { t: 'shift', k: between(rng, 1, 9, 'fb') }], 'fb');
    case 'time': return rng.int(3, 'fb') === 0 ? { t: 'any' } : { t: 'digit', d: rng.int(10, 'fb') };
    default: return { t: 'pos', i: 1 };
  }
}

// ── A page of the grimoire ─────────────────────────────────────────────────
/** Same condition (ignoring its value)? Two rules may not ask the same thing twice in one rule. */
const sameKind = (x, y) => x.t === y.t && x.a === y.a && x.f === y.f && x.i === y.i;
const contradicts = (x, y) => sameKind(x, y) && JSON.stringify(x) !== JSON.stringify(y);

/**
 * Write this game's page for a seal type: 5–7 numbered rules and "Otherwise". Each rule asks one, two or three
 * things (mostly two), about the seal and the reliquary. The runes' page also carries the rune row.
 */
export function makePage(type, rng) {
  const cm = condMakers(type);
  const am = actMakers(type);
  const nRules = between(rng, 5, 7, 'p-n');
  const rules = [];
  for (let r = 0; r < nRules; r++) {
    const size = pick(rng, [1, 2, 2, 2, 3, 3], 'p-size');
    const { a, need } = pick(rng, am, 'p-a')(rng);
    const c = need ? [need] : [];
    for (let tries = 0; c.length < size && tries < 20; tries++) {
      const x = rng.int(3, 'p-om') === 0 ? pick(rng, omenMakers, 'p-om')(rng) : pick(rng, cm, 'p-c')(rng);
      if (c.some((y) => sameKind(x, y) || contradicts(x, y))) continue;
      c.push(x);
    }
    rules.push({ c, a });
  }
  rules.push({ c: [], a: fallbackMaker(type, rng) });
  const facts = SEALS[type].row ? { row: shuffle(rng, RUNES, 'p-row') } : null;
  return { type, rules, facts };
}

/** Which rule applies to this seal (the first whose conditions all hold), and its answer. */
export function solve(page, seal, om) {
  for (let i = 0; i < page.rules.length; i++) {
    const r = page.rules[i];
    if (r.c.every((c) => holds(c, seal, om))) return { rule: i, answer: answerOf(r.a, seal, om, page.facts) };
  }
  return { rule: -1, answer: null };
}

/**
 * Deal a seal for this page and reliquary. To make the long rules matter, a target rule is drawn and seals are rolled
 * until one falls to it (or, rarely, any seal is kept). The answer is stored on the seal for the server only.
 */
export function makeSeal(type, rng, page, om, id) {
  const target = rng.int(page.rules.length, 's-target');
  let seal = null; let sol = null;
  for (let tries = 0; tries < 300; tries++) {
    const s = rollSeal(type, rng);
    const x = solve(page, s, om);
    if (!seal || x.rule === target) { seal = s; sol = x; }
    if (x.rule === target) break;
  }
  return { id, ...seal, rule: sol.rule, ans: sol.answer };
}

/** Is `given` the answer the seal needs? (Seq and set compare as lists; time is judged by the clock, elsewhere.) */
export function sameAnswer(kind, want, given) {
  if (kind === 'seq' || kind === 'set' || kind === 'code') return Array.isArray(given) && given.length === want.length && want.every((x, i) => (kind === 'set' ? !!given[i] === !!x : Number(given[i]) === x));
  return Number(given) === want;
}

// ── Words ──────────────────────────────────────────────────────────────────
/** English for every key the grimoire and the seals use; each language translates these in its `curse` section. */
export const VOCAB = {
  // seal names (page titles), one item, items, the verb
  'threads.name': 'The spirit box', 'threads.item': 'Wire', 'threads.items': 'Wires', 'threads.verb': 'Cut',
  'candles.name': 'The candelabrum', 'candles.item': 'Candle', 'candles.items': 'Candles', 'candles.verb': 'Snuff',
  'tarot.name': 'The tarot spread', 'tarot.item': 'Card', 'tarot.items': 'Cards', 'tarot.verb': 'Choose',
  'mirror.name': 'The broken mirror', 'mirror.item': 'Shard', 'mirror.items': 'Shards', 'mirror.verb': 'Touch',
  'vials.name': "The apothecary's shelf", 'vials.item': 'Vial', 'vials.items': 'Vials', 'vials.verb': 'Pour',
  'keys.name': 'The ring of keys', 'keys.item': 'Key', 'keys.items': 'Keys', 'keys.verb': 'Turn',
  'wax.name': 'The sealed letter', 'wax.item': 'Seal', 'wax.items': 'Seals', 'wax.verb': 'Break',
  'graves.name': 'The churchyard', 'graves.item': 'Headstone', 'graves.items': 'Headstones', 'graves.verb': 'Dig at',
  'scales.name': 'The scales of judgement', 'scales.item': 'Weight', 'scales.items': 'Weights', 'scales.verb': 'Place',
  'ravens.name': 'The ravens', 'ravens.item': 'Raven', 'ravens.items': 'Ravens', 'ravens.verb': 'Feed',
  'portraits.name': 'The gallery', 'portraits.item': 'Portrait', 'portraits.items': 'Portraits', 'portraits.verb': 'Straighten',
  'hourglass.name': 'The hourglasses', 'hourglass.item': 'Hourglass', 'hourglass.items': 'Hourglasses', 'hourglass.verb': 'Turn',
  'ouija.name': 'The talking board', 'ouija.item': 'Letter', 'ouija.items': 'Glowing letters', 'ouija.verb': 'Touch',
  'runes.name': 'The rune stones', 'runes.item': 'Stone', 'runes.items': 'Stones', 'runes.verb': 'Press',
  'pentagram.name': 'The chalk circle', 'pentagram.item': 'Point', 'pentagram.items': 'Marked points', 'pentagram.verb': 'Trace',
  'clock.name': 'The long-case clock', 'clock.verb': 'Set the hour hand to',
  'astrolabe.name': 'The astrolabe', 'astrolabe.verb': 'Turn the pointer to',
  'compass.name': 'The spirit compass', 'compass.verb': 'Set the needle to',
  'organ.name': 'The organ stops', 'organ.item': 'Stop', 'organ.items': 'Stops', 'organ.verb': 'Pulled out',
  'levers.name': 'The telegraph', 'levers.item': 'Lever', 'levers.items': 'Levers', 'levers.verb': 'Up',
  'glass.name': 'The rose window', 'glass.item': 'Pane', 'glass.items': 'Panes', 'glass.verb': 'Lit',
  'padlock.name': 'The coffin lock', 'padlock.verb': 'Set the wheels to',
  'bell.name': 'The funeral bell', 'bell.verb': 'Toll',
  // attributes and features
  'a.colour': 'colour', 'a.wax': 'wax', 'a.height': 'height', 'a.suit': 'suit', 'a.num': 'number', 'a.symbol': 'symbol', 'a.tint': 'tint',
  'a.fill': 'fill', 'a.metal': 'metal', 'a.teeth': 'teeth', 'a.stone': 'stone', 'a.year': 'year', 'a.weight': 'weight', 'a.eye': 'eye',
  'a.size': 'size', 'a.sitter': 'sitter', 'a.frame': 'frame', 'a.sand': 'sand', 'a.left': 'sand left', 'a.letter': 'letter', 'a.rune': 'rune',
  'a.wood': 'wood', 'a.on': 'on',
  'f.tilt': 'The beam tilts', 'f.hour': 'The hour hand shows', 'f.quarter': 'The minute hand shows', 'f.house': 'The pointer shows',
  'f.body': 'The body on the rete', 'f.needle': 'The needle points', 'f.rose': 'The compass rose', 'f.metal': 'The lock is', 'f.w1': 'Wheel 1 shows',
  'f.w2': 'Wheel 2 shows', 'f.w3': 'Wheel 3 shows', 'f.ribbon': 'The ribbon', 'f.word': 'The word on the bell',
  // values
  ...Object.fromEntries(COLOURS.map((c) => [`v.${c}`, c])),
  ...Object.fromEntries(SYMBOLS.map((c) => [`v.${c}`, c])),
  'v.tall': 'tall', 'v.short': 'short', 'v.cups': 'cups', 'v.swords': 'swords', 'v.wands': 'wands', 'v.coins': 'coins',
  'v.silver': 'silver', 'v.smoke': 'smoke', 'v.blood': 'blood', 'v.iron': 'iron', 'v.brass': 'brass', 'v.bone': 'bone',
  'v.angel': 'angel', 'v.urn': 'urn', 'v.slab': 'slab', 'v.left': 'to the left', 'v.level': 'level', 'v.right': 'to the right',
  'v.large': 'large', 'v.small': 'small', 'v.widow': 'the widow', 'v.abbot': 'the abbot', 'v.child': 'the child', 'v.soldier': 'the soldier', 'v.lady': 'the lady',
  'v.ebony': 'ebony', 'v.oak': 'oak',
  ...Object.fromEntries(RUNES.map((r) => [`v.${r}`, r])),
  ...Object.fromEntries(DIRS.map((r) => [`v.${r}`, r])),
  'moon.0': 'new', 'moon.1': 'waxing', 'moon.2': 'full', 'moon.3': 'waning',
  // conditions
  'c.n': '{items}: {op}',
  'c.cnt': '{items} with {attr}: {val} — {op}',
  'c.at': '{item} No. {i} — {attr}: {val}',
  'c.atEnd': '{item} No. {i} from the end — {attr}: {val}',
  'c.atn': '{item} No. {i} — {attr}: {op}',
  'c.atnEnd': '{item} No. {i} from the end — {attr}: {op}',
  'c.parOdd': 'All the {attr} added up: odd',
  'c.parEven': 'All the {attr} added up: even',
  'c.vow': 'Vowels among them: {op}',
  'c.on': '{items} now on: {op}',
  'c.f': '{feat}: {op}',
  'c.fv': '{feat}: {val}',
  'c.fvNot': '{feat}: not {val}',
  'c.moon': 'The moon on the clasp: {val}',
  'c.moonNot': 'The moon on the clasp: not {val}',
  'c.lid': 'Candle stubs on the lid: {op}',
  'c.cracked': 'The lid: cracked',
  'c.intact': 'The lid: intact',
  'c.vowel': 'The inscription has a vowel',
  'c.noVowel': 'The inscription has no vowel',
  'c.odd': "The inscription's last digit: odd",
  'c.even': "The inscription's last digit: even",
  'c.letter': 'The inscription holds the letter {L}',
  'op.eq': 'exactly {k}', 'op.ge': '{k} or more', 'op.le': '{k} or fewer', 'op.none': 'none', 'op.gev': '{k} or more', 'op.lev': '{k} or less',
  // actions
  'a.pos': '{verb} {item} No. {i}',
  'a.posEnd': '{verb} {item} No. {i} from the end',
  'a.first': '{verb} the first with {attr}: {val}',
  'a.last': '{verb} the last with {attr}: {val}',
  'a.max': '{verb} the highest {attr}',
  'a.min': '{verb} the lowest {attr}',
  'a.ord': '{verb} all of them, {order}',
  'o.alpha': 'in alphabetical order', 'o.alpha-rev': 'in reverse alphabetical order', 'o.pos': 'from the left', 'o.pos-rev': 'from the right',
  'o.num': 'by number, lowest first', 'o.num-rev': 'by number, highest first', 'o.row': 'in the order of the rune row', 'o.row-rev': 'the rune row backwards',
  'a.val': '{verb} {val}',
  'a.plus': '{verb} {feat} + {k}',
  'a.lidplus': '{verb} the candle stubs + {k}',
  'a.digplus': "{verb} the inscription's last digit + {k}",
  'a.only': '{verb}: only those with {attr}: {val}',
  'a.idx': '{verb}: No. {list}, no others',
  'a.flip': '{verb}: as they are now, but switch No. {i}',
  'a.invert': '{verb}: the opposite of how they are now',
  'a.code': '{verb} {code}',
  'a.shift': '{verb} what each wheel shows + {k}',
  'a.insd': "{verb} the inscription's three digits, in order",
  'a.rev': '{verb} the wheels as they are, read backwards',
  'a.digit': "{verb} when the clock's last digit is {d}",
  'a.any': '{verb} at any moment',
  // the page
  'p.rule': 'Rule {n}',
  'p.otherwise': 'Otherwise',
  'p.row': 'The rune row: {row}',
  'p.how': 'Check the rules in order: the first whose every line is true is the one. Count from the left, or from the top. On a tie, the first.',
  'p.and': 'and',
  'p.no': '{item} No. {i}',
  'fn.hour': 'the hour shown', 'fn.house': 'the house shown', 'fn.needle': 'the point shown',
};

/**
 * What we recommend for a table of n. The Curse: one Breaker works through every seal, so more readers can carry more
 * seals; a lone reader at a table of two holds the whole grimoire, padded with far more pages that do not apply, so
 * they get a minute more. Fragmented Curse: everyone works at once; three seals each at small tables (at least three
 * at a table of two), two from five players.
 */
export function uRecommend(variant, n) {
  if (variant === 'fragments') {
    const each = n <= 4 ? 3 : 2;
    return { each, minutes: n <= 4 ? 6 : n <= 6 ? 5 : n <= 8 ? 6 : 7 };
  }
  const seals = n <= 2 ? 3 : n <= 4 ? 4 : n <= 6 ? 5 : 6;
  return { seals, minutes: seals + 1 + (n <= 2 ? 1 : 0) };
}

/** Seals each hand may hold in Fragmented Curse at a table of n: at least three at two; the bank keeps 20 in play. */
export function uLimits(n) {
  const minEach = n <= 2 ? 3 : 2;
  return { minEach, maxEach: Math.max(minEach, Math.min(5, Math.floor(20 / Math.max(1, n)))) };
}
