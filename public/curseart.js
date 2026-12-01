// Dead Set: The Curse — the seals as objects (pencil, brass, wax and vellum), drawn as SVG.
//
// sealArt(seal, { draft, act }) draws one seal. With `act` set, its parts are buttons: data-act={act} with data-i
// (an item), data-v (a dial value), or data-w / data-d (a padlock wheel and a step). `draft` is the answer being
// composed on this phone (a pick, a sequence, a dial value, on/off per item, three digits), drawn as it would be.
// Nothing here knows the answer.

import { SEALS, RUNES, DIRS, MOONS } from './cursebank.js';

const INK = { red: '#8e1b1f', black: '#211812', white: '#ece3cc', gold: '#c9a35a', blue: '#2f4f86', green: '#2f6b4f', violet: '#5b3a6e',
  silver: '#b9c4d0', brass: '#b08d3c', iron: '#5d5f63', bone: '#e2d6b6', ebony: '#2a1f18', oak: '#8a6440', smoke: '#6c6a70', blood: '#7d1a1a' };
const PAPER = '#dccba4'; const SEPIA = '#1d1510'; const SEPIA2 = '#5a4632'; const GILT = '#c9a35a';
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Small symbols (20 × 20, centred on 0,0), drawn in the stroke colour. */
export const SYM = {
  moon: 'M3-8a9 9 0 1 0 0 16a7 7 0 1 1 0-16z',
  sun: 'M0-5a5 5 0 1 1 0 10a5 5 0 1 1 0-10zM0-10v3M0 7v3M-10 0h3M7 0h3M-7-7l2 2M5 5l2 2M7-7l-2 2M-5 5l-2 2',
  eye: 'M-9 0q9-9 18 0q-9 9-18 0zM0-3a3 3 0 1 1 0 6a3 3 0 1 1 0-6z',
  skull: 'M-7 1a7 7 0 1 1 14 0v3h-3v3h-8v-3h-3zM-3-1a1.5 1.5 0 1 0 0.1 0zM3-1a1.5 1.5 0 1 0 0.1 0z',
  key: 'M-8 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0zM-1 0h9M5 0v3M8 0v3',
  hand: 'M-4 8v-9M-4-1v-6M-1-1v-8M2-1v-7M5 0v-5M-4 8h7q4-3 2-8M-7 2l3-3',
  star: 'M0-9l2.6 6 6.4.4-5 4.2 1.7 6.4L0 4.4-5.7 8l1.7-6.4-5-4.2 6.4-.4z',
  cross: 'M0-9v18M-6-3h12',
  crown: 'M-8 5h16l2-11-6 5-4-7-4 7-6-5z',
  snake: 'M-8 7q-4-5 4-7q8-2 4-7q-3-3-7 0M5-8l3-1',
};
const sym = (name, x, y, s = 1, cls = '') => (SYM[name] ? `<path class="u-sym ${cls}" d="${SYM[name]}" transform="translate(${x} ${y}) scale(${s})"/>` : '');

/** The ten runes, as strokes in a 10 × 16 box. */
const RUNE = {
  fehu: 'M3 0v16M3 4l6-3M3 8l6-3', uruz: 'M2 16V2l7 4v10', thurs: 'M3 0v16M3 4l5 4-5 4', ansuz: 'M3 0v16M3 2l6 3M3 6l6 3',
  raido: 'M3 16V0l5 3-5 4 6 9', kaun: 'M9 2L3 8l6 6', gebo: 'M1 1l8 14M9 1L1 15', wunjo: 'M3 0v16M3 1l5 3-5 4',
  hagal: 'M2 0v16M8 0v16M2 5l6 6', naudiz: 'M5 0v16M1 6l8 4',
};
const rune = (r, x, y, s = 1) => `<path class="u-rune" d="${RUNE[r]}" transform="translate(${x} ${y}) scale(${s})"/>`;

// ── Hit areas ──────────────────────────────────────────────────────────────
const hit = (act, i, shape) => (act ? shape.replace('/>', ` class="u-hit" data-act="${act}" data-i="${i}" role="button" tabindex="0"/>`) : '');
const hitV = (act, v, shape) => (act ? shape.replace('/>', ` class="u-hit" data-act="${act}" data-v="${v}" role="button" tabindex="0"/>`) : '');
const picked = (draft, i) => draft === i;
const seqNo = (draft, i) => (Array.isArray(draft) ? draft.indexOf(i) + 1 : 0);
const badge = (n, x, y) => (n ? `<g class="u-ord"><circle cx="${x}" cy="${y}" r="9"/><text x="${x}" y="${y + 4}">${n}</text></g>` : '');

// ── The seals ──────────────────────────────────────────────────────────────
const DRAW = {
  // A brass spirit box, its wires strung between two rows of terminals.
  threads(s, d, act) {
    const n = s.items.length; const top = 40; const gap = 140 / Math.max(1, n - 1);
    const wires = s.items.map((it, i) => {
      const y = n === 1 ? 110 : top + i * gap; const y2 = top + ((i * 2 + 1) % n) * gap;
      const path = `M60 ${y.toFixed(1)}C130 ${(y - 22).toFixed(1)} 190 ${(y2 + 22).toFixed(1)} 260 ${y2.toFixed(1)}`;
      return `<path class="u-wire ${picked(d, i) ? 'sel' : ''}" d="${path}" style="stroke:${INK[it.colour]}"/>
        <circle class="u-post" cx="60" cy="${y.toFixed(1)}" r="5"/><circle class="u-post" cx="260" cy="${y2.toFixed(1)}" r="5"/>
        ${act ? `<path class="u-hit" d="${path}" data-act="${act}" data-i="${i}" role="button" tabindex="0"/>` : ''}`;
    }).join('');
    return `<rect class="u-box brass" x="30" y="16" width="260" height="188" rx="10"/><rect class="u-box-in" x="44" y="28" width="232" height="164" rx="4"/>
      ${[[38, 24], [282, 24], [38, 196], [282, 196]].map(([x, y]) => `<circle class="u-rivet" cx="${x}" cy="${y}" r="3"/>`).join('')}${wires}`;
  },
  // A wrought candelabrum: candles of white, black or red wax, tall or short; snuff one.
  candles(s, d, act) {
    const n = s.items.length; const w = 240 / n;
    const cs = s.items.map((it, i) => {
      const x = 40 + w * i + w / 2; const h = it.height === 'tall' ? 96 : 56; const y = 168 - h;
      const out = picked(d, i);
      return `<rect class="u-candle" x="${x - 9}" y="${y}" width="18" height="${h}" rx="3" fill="${INK[it.wax]}"/>
        <path class="u-wick" d="M${x} ${y}v-6"/>${out ? `<path class="u-smoke" d="M${x} ${y - 8}q-6-10 0-18q6-8 0-16"/>` : `<path class="u-flame" d="M${x} ${y - 30}q-8 12 0 22q8-10 0-22z"/>`}
        <path class="u-cup" d="M${x - 14} ${y + h}h28l-4 8h-20z"/>${hit(act, i, `<rect x="${x - w / 2}" y="20" width="${w}" height="170"/>`)}`;
    }).join('');
    return `<path class="u-iron" d="M40 184h240M160 184v22M120 206h80M40 184q0-10 10-10M280 184q0-10-10-10"/>${cs}`;
  },
  // Three tarot cards: a suit, a numeral.
  tarot(s, d, act) {
    const suitPath = { cups: 'M-10-8h20q0 14-10 16q-10-2-10-16zM0 8v8M-6 16h12', swords: 'M0-16v26M-7 6h14M-2 10h4v6h-4z', wands: 'M-3 16l6-32M3-16q6 2 4 8M-1 0q-6 2-4 8', coins: 'M0-11a11 11 0 1 1 0 22a11 11 0 1 1 0-22zM0-6l5 6-5 6-5-6z' };
    return s.items.map((it, i) => {
      const x = 22 + i * 96;
      return `<g class="u-card ${picked(d, i) ? 'sel' : ''}"><rect class="u-card-b" x="${x}" y="22" width="84" height="178" rx="6"/><rect class="u-card-in" x="${x + 6}" y="28" width="72" height="166" rx="3"/>
        <text class="u-num" x="${x + 42}" y="54">${ROMAN[it.num]}</text><path class="u-suit" d="${suitPath[it.suit]}" transform="translate(${x + 42} 112) scale(2.3)"/>
        <text class="u-num" x="${x + 42}" y="184">${ROMAN[it.num]}</text></g>${hit(act, i, `<rect x="${x}" y="22" width="84" height="178"/>`)}`;
    }).join('');
  },
  // A broken mirror in an oval frame; each shard shows a sign, tinted silver, smoke or blood.
  mirror(s, d, act) {
    const n = s.items.length; const w = 200 / n;
    const shards = s.items.map((it, i) => {
      const x0 = 60 + i * w; const x1 = x0 + w; const j = (i % 2 ? 10 : -10);
      const poly = `${x0},30 ${x1 + j},30 ${x1 - j},190 ${x0},190`;
      return `<polygon class="u-shard ${picked(d, i) ? 'sel' : ''}" points="${poly}" fill="${INK[it.tint]}"/>${sym(it.symbol, (x0 + x1) / 2, 110, 1.4, 'u-onglass')}${hit(act, i, `<polygon points="${poly}"/>`)}`;
    }).join('');
    return `<defs><clipPath id="u-oval-${s.id}"><ellipse cx="160" cy="110" rx="102" ry="82"/></clipPath></defs><g clip-path="url(#u-oval-${s.id})">${shards}</g>
      <ellipse class="u-frame" cx="160" cy="110" rx="106" ry="86"/><ellipse class="u-frame in" cx="160" cy="110" rx="114" ry="94"/>`;
  },
  // An apothecary's shelf of stoppered vials, filled to a level.
  vials(s, d, act) {
    const n = s.items.length; const w = 250 / n;
    return `<path class="u-shelf" d="M24 186h272M30 186v16M290 186v16"/>${s.items.map((it, i) => {
      const x = 35 + w * i + w / 2; const top = 70; const lvl = 180 - it.fill * 24;
      return `<g class="u-vial ${picked(d, i) ? 'sel' : ''}"><clipPath id="u-v${s.id}-${i}"><path d="M${x - 8} ${top}v20q-20 10-20 40v36q0 8 8 8h40q8 0 8-8v-36q0-30-20-40v-20z"/></clipPath>
        <rect x="${x - 40}" y="${lvl}" width="80" height="${190 - lvl}" fill="${INK[it.colour]}" clip-path="url(#u-v${s.id}-${i})" class="u-liquid"/>
        <path class="u-glass" d="M${x - 8} ${top}v20q-20 10-20 40v36q0 8 8 8h40q8 0 8-8v-36q0-30-20-40v-20z"/><rect class="u-cork" x="${x - 10}" y="${top - 12}" width="20" height="12" rx="2"/></g>
        ${hit(act, i, `<rect x="${x - w / 2}" y="50" width="${w}" height="140"/>`)}`;
    }).join('')}`;
  },
  // Keys hanging from a rail: iron, brass, silver or bone, with one to five teeth.
  keys(s, d, act) {
    const n = s.items.length; const w = 250 / n;
    return `<path class="u-iron" d="M24 36h272"/>${s.items.map((it, i) => {
      const x = 35 + w * i + w / 2;
      const teeth = Array.from({ length: it.teeth }, (_, k) => `M${x} ${160 + k * 9}h${10 + (k % 2) * 5}`).join('');
      return `<g class="u-key ${picked(d, i) ? 'sel' : ''}" style="stroke:${INK[it.metal]}"><path class="u-hook" d="M${x} 36v12"/><circle class="u-bow" cx="${x}" cy="66" r="16"/><circle class="u-bow-in" cx="${x}" cy="66" r="7"/>
        <path class="u-shaft" d="M${x} 82v122${teeth}"/></g>${hit(act, i, `<rect x="${x - w / 2}" y="40" width="${w}" height="170"/>`)}`;
    }).join('')}`;
  },
  // A folded letter under wax seals: colour and the stamp.
  wax(s, d, act) {
    const n = s.items.length; const w = 230 / n;
    return `<path class="u-letter" d="M30 40h260v150h-260z"/><path class="u-fold" d="M30 40l130 80 130-80"/>${s.items.map((it, i) => {
      const x = 45 + w * i + w / 2; const y = 140; const r = Math.min(26, w / 2 - 4);
      return `<g class="u-waxseal ${picked(d, i) ? 'sel' : ''}"><path d="M${x} ${y - r}c${r * 0.6} 0 ${r} ${r * 0.35} ${r} ${r}s-${r * 0.4} ${r}-${r} ${r}-${r}-${r * 0.4}-${r}-${r} ${r * 0.4}-${r} ${r}-${r}z" fill="${INK[it.colour]}" class="u-waxbody"/>${sym(it.symbol, x, y, r / 22, 'u-stamp')}</g>
        ${hit(act, i, `<circle cx="${x}" cy="${y}" r="${Math.min(30, w / 2)}"/>`)}`;
    }).join('')}`;
  },
  // A churchyard: headstones (cross, angel, urn, slab), each with its year.
  graves(s, d, act) {
    const n = s.items.length; const w = 270 / n;
    const shape = (k, x) => ({ cross: `M${x - 6} 70v-30h-16v-12h16v-14h12v14h16v12h-16v30z`, angel: `M${x - 22} 70v-26q22-40 44 0v26zM${x} 32a8 8 0 1 0 0.1 0`, urn: `M${x - 22} 70v-20h44v20zM${x - 12} 50q-10-14 0-24h24q10 10 0 24z`, slab: `M${x - 22} 70v-40q22-18 44 0v40z` })[k];
    return `<path class="u-ground" d="M10 196q150-14 300 0"/>${s.items.map((it, i) => {
      const x = 25 + w * i + w / 2;
      const k = Math.min(1.35, (w - 8) / 44);
      return `<g class="u-grave ${picked(d, i) ? 'sel' : ''}" transform="translate(${x} 186) scale(${k.toFixed(2)}) translate(${-x} -84)"><path class="u-stone" d="${shape(it.stone, x)}"/><rect class="u-stone" x="${x - 22}" y="70" width="44" height="12"/>
        <text class="u-year" x="${x}" y="64">18${it.year}</text></g>${hit(act, i, `<rect x="${x - w / 2}" y="40" width="${w}" height="160"/>`)}`;
    }).join('')}`;
  },
  // The scales of judgement (tilted or level) and a row of numbered weights.
  scales(s, d, act) {
    const t = { left: -10, level: 0, right: 10 }[s.f.tilt];
    const n = s.items.length; const w = 240 / n;
    return `<path class="u-iron" d="M160 30v90M130 122h60"/><g transform="rotate(${t} 160 40)"><path class="u-iron" d="M80 40h160M80 40l-20 40h40zM240 40l-20 40h40z"/></g>
      ${s.items.map((it, i) => {
    const x = 40 + w * i + w / 2;
    return `<g class="u-weight ${picked(d, i) ? 'sel' : ''}"><path d="M${x - 18} 196l6-36h24l6 36z" fill="${INK[it.metal]}" class="u-wbody"/><path class="u-iron" d="M${x - 6} 160q6-12 12 0"/><text class="u-wnum" x="${x}" y="188">${it.weight}</text></g>
        ${hit(act, i, `<rect x="${x - w / 2}" y="140" width="${w}" height="64"/>`)}`;
  }).join('')}`;
  },
  // Ravens on a dead branch: red, gold or white eyes; large or small.
  ravens(s, d, act) {
    const n = s.items.length; const w = 260 / n;
    return `<path class="u-branch" d="M10 168q150-30 300 4M80 160l-20 30M230 166l26 26"/>${s.items.map((it, i) => {
      const x = 30 + w * i + w / 2; const k = it.size === 'large' ? 1.25 : 0.85;
      return `<g class="u-raven ${picked(d, i) ? 'sel' : ''}" transform="translate(${x} 160) scale(${k})"><path class="u-bird" d="M-18 0q-4-34 16-44q10-6 16 2l10 2-10 4q4 20-6 36zM-6 0l-4 8M4 0l2 8"/><circle cx="6" cy="-38" r="3" fill="${INK[it.eye]}"/></g>
        ${hit(act, i, `<rect x="${x - w / 2}" y="80" width="${w}" height="100"/>`)}`;
    }).join('')}`;
  },
  // A gallery of portraits, a little crooked; gold or black frames.
  portraits(s, d, act) {
    const n = s.items.length; const w = 280 / n;
    const sitter = { widow: 'M0-30q14 0 14 16t-14 16-14-16 14-16zM-24 30q4-30 24-30t24 30zM-16-24q16-14 32 0', abbot: 'M0-28q12 0 12 14t-12 14-12-14 12-14zM-26 30q2-32 26-32t26 32zM-14-22q14 10 28 0', child: 'M0-20q10 0 10 11t-10 11-10-11 10-11zM-16 30q2-26 16-26t16 26z', soldier: 'M0-26q12 0 12 14t-12 14-12-14 12-14zM-24 30q2-30 24-30t24 30zM-14-26h28l-4-8h-20z', lady: 'M0-28q12 0 12 14t-12 14-12-14 12-14zM-20 30q4-30 20-30t20 30zM-14-30q14-14 28 0q4 14-4 20' };
    return s.items.map((it, i) => {
      const x = 20 + w * i + w / 2; const tilt = ((i * 7) % 11) - 5;
      return `<g class="u-portrait ${picked(d, i) ? 'sel' : ''}" transform="rotate(${picked(d, i) ? 0 : tilt} ${x} 110)"><rect x="${x - w / 2 + 6}" y="44" width="${w - 12}" height="132" rx="3" class="u-pframe" style="stroke:${INK[it.frame]}"/>
        <rect x="${x - w / 2 + 14}" y="52" width="${w - 28}" height="116" class="u-canvas"/><path class="u-sitter" d="${sitter[it.sitter]}" transform="translate(${x} 130)"/></g>
        ${hit(act, i, `<rect x="${x - w / 2}" y="40" width="${w}" height="140"/>`)}`;
    }).join('');
  },
  // Hourglasses: white, red or black sand, so much still to fall.
  hourglass(s, d, act) {
    const n = s.items.length; const w = 260 / n;
    return s.items.map((it, i) => {
      const x = 30 + w * i + w / 2; const top = it.left * 7;
      return `<g class="u-glassh ${picked(d, i) ? 'sel' : ''}"><path class="u-wood" d="M${x - 34} 30h68M${x - 34} 190h68M${x - 30} 30v160M${x + 30} 30v160"/>
        <clipPath id="u-hg${s.id}-${i}"><path d="M${x - 22} 36q0 50 20 74q-20 24-20 74h44q0-50-20-74q20-24 20-74z"/></clipPath>
        <g clip-path="url(#u-hg${s.id}-${i})" fill="${INK[it.sand]}"><rect x="${x - 24}" y="${110 - top}" width="48" height="${top}"/><rect x="${x - 24}" y="${184 - (63 - top) * 0.7}" width="48" height="80"/></g>
        <path class="u-glass" d="M${x - 22} 36q0 50 20 74q-20 24-20 74h44q0-50-20-74q20-24 20-74z"/></g>${hit(act, i, `<rect x="${x - w / 2}" y="26" width="${w}" height="170"/>`)}`;
    }).join('');
  },
  // A talking board: the alphabet in two arcs; some letters glow. Touch the glowing ones, in order.
  ouija(s, d, act) {
    const letters = 'ABCDEFGHIKLMNOPRSTUVX'.split('');
    const pos = (k) => { const row = k < 11 ? 0 : 1; const j = row ? k - 11 : k; const cnt = row ? 10 : 11; const a = Math.PI * (0.15 + (0.7 * j) / (cnt - 1)); const r = row ? 86 : 124; return [160 - Math.cos(a) * r, 190 - Math.sin(a) * r * 0.78]; };
    const glow = new Map(s.items.map((it, i) => [it.letter, i]));
    return `<rect class="u-board" x="10" y="12" width="300" height="196" rx="18"/>${sym('sun', 36, 36, 1.2)}${sym('moon', 284, 36, 1.2)}
      ${letters.map((L, k) => { const [x, y] = pos(k); const i = glow.get(L); const on = i != null; return `<text class="u-ol ${on ? 'glow' : ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${L}</text>${on ? `${badge(seqNo(d, i), x + 12, y - 16)}${hit(act, i, `<circle cx="${x.toFixed(1)}" cy="${(y - 7).toFixed(1)}" r="15"/>`)}` : ''}`; }).join('')}
      <text class="u-oyes" x="60" y="196">YES</text><text class="u-oyes" x="260" y="196">NO</text>`;
  },
  // Four rune stones, carved.
  runes(s, d, act) {
    return s.items.map((it, i) => {
      const x = 22 + i * 72;
      return `<g class="u-stoneg"><path class="u-runestone" d="M${x + 6} 60q-6 60 4 110q26 12 52 0q10-50 4-110q-30-14-60 0z"/>${rune(it.rune, x + 24, 92, 2.2)}${badge(seqNo(d, i), x + 60, 64)}</g>
        ${hit(act, i, `<rect x="${x}" y="50" width="68" height="130"/>`)}`;
    }).join('');
  },
  // A chalk circle and its five points; some are marked with a numeral and a sign. Trace the marked ones.
  pentagram(s, d, act) {
    const pt = (k) => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5; return [160 + Math.cos(a) * 82, 112 + Math.sin(a) * 82]; };
    const star = [0, 2, 4, 1, 3, 0].map((k) => pt(k).map((v) => v.toFixed(1)).join(' ')).join(' L');
    return `<circle class="u-chalk" cx="160" cy="112" r="92"/><path class="u-chalk" d="M${star}"/>
      ${s.items.map((it, i) => { const [x, y] = pt(i); return `<g class="u-mark"><circle cx="${x}" cy="${y}" r="17"/>${sym(it.symbol, x, y - 2, 0.8)}<text class="u-pnum" x="${x}" y="${y + 30}">${ROMAN[it.num]}</text>${badge(seqNo(d, i), x + 16, y - 16)}</g>${hit(act, i, `<circle cx="${x}" cy="${y}" r="22"/>`)}`; }).join('')}`;
  },
  // A long-case clock face: roman hours, the hands where they are; tap the hour to set.
  clock(s, d, act) {
    const at = (h, r) => { const a = (h / 12) * 2 * Math.PI - Math.PI / 2; return [110 + Math.cos(a) * r, 110 + Math.sin(a) * r]; };
    const hand = (h, r) => { const [x, y] = at(h, r); return `M110 110L${x.toFixed(1)} ${y.toFixed(1)}`; };
    const want = typeof d === 'number' ? d : null;
    return `<g transform="translate(50 0)"><circle class="u-dial" cx="110" cy="110" r="100"/><circle class="u-dial in" cx="110" cy="110" r="88"/>
      ${Array.from({ length: 12 }, (_, k) => { const h = k + 1; const [x, y] = at(h, 72); return `<text class="u-hour ${want === h ? 'sel' : ''}" x="${x.toFixed(1)}" y="${(y + 6).toFixed(1)}">${ROMAN[h]}</text>${hitV(act, h, `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16"/>`)}`; }).join('')}
      <path class="u-hand-m" d="${hand(Number(s.f.quarter) / 5, 80)}"/><path class="u-hand-h" d="${hand(s.f.hour, 52)}"/>${want ? `<path class="u-hand-ghost" d="${hand(want, 56)}"/>` : ''}<circle class="u-pin" cx="110" cy="110" r="6"/></g>`;
  },
  // An astrolabe: twelve houses round the rim, the pointer on one, a body on the rete.
  astrolabe(s, d, act) {
    const at = (h, r) => { const a = ((h - 1) / 12) * 2 * Math.PI - Math.PI / 2; return [160 + Math.cos(a) * r, 110 + Math.sin(a) * r]; };
    const want = typeof d === 'number' ? d : null;
    const [px, py] = at(s.f.house, 64);
    return `<circle class="u-dial brass" cx="160" cy="110" r="100"/><circle class="u-dial in" cx="160" cy="110" r="66"/><ellipse class="u-rete" cx="160" cy="118" rx="44" ry="30"/>
      ${Array.from({ length: 12 }, (_, k) => { const h = k + 1; const [x, y] = at(h, 84); return `<text class="u-hour sm ${want === h ? 'sel' : ''}" x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}">${ROMAN[h]}</text>${hitV(act, h, `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15"/>`)}`; }).join('')}
      <path class="u-hand-h" d="M160 110L${px.toFixed(1)} ${py.toFixed(1)}"/>${sym(s.f.body, 160, 118, 1.3)}<circle class="u-pin" cx="160" cy="110" r="5"/>`;
  },
  // A spirit compass: eight points, the needle where it points, the rose in gold, red or black.
  compass(s, d, act) {
    const at = (k, r) => { const a = ((k - 1) / 8) * 2 * Math.PI - Math.PI / 2; return [160 + Math.cos(a) * r, 110 + Math.sin(a) * r]; };
    const want = typeof d === 'number' ? d : null;
    const [nx, ny] = at(s.f.needle, 60); const [tx, ty] = at(((s.f.needle + 3) % 8) + 1, 40);
    const rose = Array.from({ length: 8 }, (_, k) => { const [x, y] = at(k + 1, k % 2 ? 34 : 56); const [l1, l2] = at(k + 0.5, 12); const [r1, r2] = at(k + 1.5, 12); return `M${l1.toFixed(1)} ${l2.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}L${r1.toFixed(1)} ${r2.toFixed(1)}`; }).join('');
    return `<circle class="u-dial" cx="160" cy="110" r="100"/><path class="u-rose" d="${rose}" style="stroke:${INK[s.f.rose]}"/>
      ${DIRS.map((dir, k) => { const [x, y] = at(k + 1, 84); return `<text class="u-hour sm ${want === k + 1 ? 'sel' : ''}" x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}">${dir}</text>${hitV(act, k + 1, `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16"/>`)}`; }).join('')}
      <path class="u-needle" d="M${tx.toFixed(1)} ${ty.toFixed(1)}L160 110L${nx.toFixed(1)} ${ny.toFixed(1)}"/><circle class="u-pin" cx="160" cy="110" r="5"/>`;
  },
  // Organ stops: knobs of ebony or oak, each with its sign; pulled out, or pushed in.
  organ(s, d, act) {
    const on = Array.isArray(d) ? d : s.items.map((x) => x.on);
    return `<rect class="u-console" x="14" y="40" width="292" height="150" rx="8"/>${s.items.map((it, i) => {
      const x = 46 + i * 57; const out = on[i];
      return `<g class="u-stop ${out ? 'out' : ''}"><rect class="u-shaft" x="${x - 5}" y="${out ? 104 : 116}" width="10" height="${out ? 40 : 28}"/><circle cx="${x}" cy="${out ? 98 : 110}" r="22" fill="${INK[it.wood]}" class="u-knob"/>
        ${sym(it.symbol, x, out ? 98 : 110, 0.9, 'u-inlay')}<text class="u-stopn" x="${x}" y="176">${ROMAN[i + 1]}</text></g>${hit(act, i, `<rect x="${x - 26}" y="60" width="52" height="128"/>`)}`;
    }).join('')}`;
  },
  // A spirit telegraph: four levers with coloured grips, each up or down.
  levers(s, d, act) {
    const on = Array.isArray(d) ? d : s.items.map((x) => x.on);
    return `<rect class="u-box brass" x="20" y="60" width="280" height="110" rx="10"/>${s.items.map((it, i) => {
      const x = 62 + i * 66; const up = on[i];
      return `<g class="u-lever"><rect class="u-slot" x="${x - 6}" y="78" width="12" height="74" rx="6"/><path class="u-arm" d="M${x} 116L${x} ${up ? 50 : 182}"/><circle cx="${x}" cy="${up ? 46 : 186}" r="13" fill="${INK[it.colour]}" class="u-grip"/>
        <text class="u-stopn" x="${x}" y="166">${ROMAN[i + 1]}</text></g>${hit(act, i, `<rect x="${x - 30}" y="30" width="60" height="170"/>`)}`;
    }).join('')}`;
  },
  // A rose window of six panes, lit or dark.
  glass(s, d, act) {
    const on = Array.isArray(d) ? d : s.items.map((x) => x.on);
    const sect = (k) => { const a0 = (k / 6) * 2 * Math.PI - Math.PI / 2; const a1 = a0 + (2 * Math.PI) / 6; const p = (a, r) => `${(160 + Math.cos(a) * r).toFixed(1)} ${(110 + Math.sin(a) * r).toFixed(1)}`; return `M${p(a0, 30)}L${p(a0, 96)}A96 96 0 0 1 ${p(a1, 96)}L${p(a1, 30)}A30 30 0 0 0 ${p(a0, 30)}z`; };
    return `${s.items.map((it, i) => `<path class="u-pane ${on[i] ? 'lit' : ''}" d="${sect(i)}" fill="${INK[it.colour]}"/>${(() => { const a = ((i + 0.5) / 6) * 2 * Math.PI - Math.PI / 2; return `<text class="u-stopn" x="${(160 + Math.cos(a) * 64).toFixed(1)}" y="${(114 + Math.sin(a) * 64).toFixed(1)}">${ROMAN[i + 1]}</text>`; })()}${hit(act, i, `<path d="${sect(i)}"/>`)}`).join('')}
      <circle class="u-lead" cx="160" cy="110" r="30"/><circle class="u-lead" cx="160" cy="110" r="100"/>${sym('star', 160, 110, 1.3)}`;
  },
  // A coffin lock: three wheels of digits.
  padlock(s, d, act) {
    const ds = Array.isArray(d) ? d : [s.f.w1, s.f.w2, s.f.w3];
    return `<path class="u-shackle" d="M110 90V60a50 50 0 0 1 100 0v30" style="stroke:${INK[s.f.metal]}"/><rect class="u-lockbody" x="70" y="88" width="180" height="116" rx="12" fill="${INK[s.f.metal]}"/>
      ${ds.map((v, w) => { const x = 104 + w * 56; return `<rect class="u-wheel" x="${x - 20}" y="116" width="40" height="60" rx="5"/><text class="u-digit" x="${x}" y="158">${v}</text>
        ${act ? `<path class="u-step" d="M${x - 10} 112l10-12 10 12z"/><rect class="u-hit" x="${x - 22}" y="92" width="44" height="26" data-act="${act}" data-w="${w}" data-d="1" role="button" tabindex="0"/>
        <path class="u-step" d="M${x - 10} 180l10 12 10-12z"/><rect class="u-hit" x="${x - 22}" y="176" width="44" height="26" data-act="${act}" data-w="${w}" data-d="-1" role="button" tabindex="0"/>` : ''}`; }).join('')}`;
  },
  // The funeral bell: its ribbon, its word.
  bell(s) {
    return `<path class="u-iron" d="M100 24h120M160 24v20"/><path class="u-bell" d="M160 44q-50 0-54 70q-2 40-26 54h160q-24-14-26-54q-4-70-54-70z"/><path class="u-bell-lip" d="M80 168h160"/><circle class="u-clapper" cx="160" cy="184" r="10"/>
      <text class="u-bellword" x="160" y="132">${esc(s.f.word)}</text><path class="u-ribbon" d="M196 52q30 10 24 50l-8-6-6 10q4-34-16-44" fill="${INK[s.f.ribbon]}"/>`;
  },
};

/**
 * The shared etching kit, in every seal and lid: a pencil filter (the line trembles a little, the stroke is grainy, as in
 * the WHERE etchings), cross-hatching for shade, and a vignette of hatching round the edge of the vellum. The ids are
 * the same in every drawing and so are the definitions, so whichever copy the page finds first is the right one.
 */
const ETCH = `<defs>
  <filter id="u-pen" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="2.6" numOctaves="1" seed="19"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1.7 1.75" result="g"/><feComposite in="d" in2="g" operator="in"/></filter>
  <pattern id="u-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0v5" class="u-hl"/></pattern>
  <pattern id="u-xhatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><path d="M0 0v6M0 0h6" class="u-hl"/></pattern>
  <radialGradient id="u-vigg" cx="50%" cy="46%" r="62%"><stop offset=".62" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient>
  <mask id="u-vig"><rect width="320" height="220" fill="url(#u-vigg)"/></mask>
  <linearGradient id="u-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="u-st-brass-hi"/><stop offset=".5" class="u-st-brass"/><stop offset="1" class="u-st-brass-lo"/></linearGradient>
  <linearGradient id="u-wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="u-st-wood-hi"/><stop offset="1" class="u-st-wood-lo"/></linearGradient>
</defs>`;

/** One seal, drawn: etched in pencil on vellum, a hatched vignette round the edge. */
export function sealArt(seal, { draft = null, act = '', cls = '', key = '' } = {}) {
  const draw = DRAW[seal.type];
  if (!draw) return '';
  return `<svg class="u-art u-${seal.type} ${cls} ${seal.broken ? 'broken' : ''}" viewBox="0 0 320 220" ${key ? `data-key="${esc(key)}"` : ''} role="img">${ETCH}
    <rect class="u-etch" width="320" height="220" fill="url(#u-hatch)" mask="url(#u-vig)"/><g class="u-ink" filter="url(#u-pen)">${draw(seal, draft, act)}</g></svg>`;
}

/** The moon in four phases, lit side in bone, the dark side hatched. */
function moonPhase(k, r = 17) {
  const lit = { 1: `M0 ${-r}a${r} ${r} 0 0 1 0 ${2 * r}a${r * 0.45} ${r} 0 0 0 0 ${-2 * r}z`, 3: `M0 ${-r}a${r} ${r} 0 0 0 0 ${2 * r}a${r * 0.45} ${r} 0 0 1 0 ${-2 * r}z` }[k];
  return `<circle class="u-moon-dark" r="${r}"/><circle r="${r}" fill="url(#u-xhatch)" class="u-moon-hatch"/>${k === 2 ? `<circle class="u-moon-lit" r="${r}"/><circle class="u-crater" cx="-5" cy="-4" r="3"/><circle class="u-crater" cx="6" cy="5" r="2.2"/><circle class="u-crater" cx="2" cy="-9" r="1.4"/>` : lit ? `<path class="u-moon-lit" d="${lit}"/>` : `<circle class="u-moon-ring" r="${r}"/>`}`;
}

/**
 * The reliquary's lid, as an object: a carved lid of dark wood with brass corners, the moon behind glass in the
 * brass clasp, four brass sockets along the top edge (a candle stub burning in as many as the omen says), the
 * inscription engraved on a riveted brass plate, and, if it is cracked, a split running through the grain.
 */
export function omensArt(om, key = 'uomens') {
  const sockets = [214, 248, 282, 316].map((x, k) => {
    const lit = k < om.lid; const h = [22, 16, 26, 19][k];
    return `<g class="u-socket"><path class="u-cup" d="M${x - 11} 52h22l-4 7h-14z"/>${lit ? `<path class="u-stubwax" d="M${x - 7} 52v-${h}q0-3 3-3h8q3 0 3 3v${h}z"/><path class="u-drip" d="M${x + 3} ${52 - h + 2}v${6 + k * 2}q0 3 2 3v-${8 + k}"/><path class="u-wick" d="M${x} ${49 - h}v-4"/><path class="u-flame lid" d="M${x} ${33 - h}q-6 9 0 15q6-6 0-15z"/>` : '<circle class="u-socket-hole" cx="' + x + '" cy="50" r="3"/>'}</g>`;
  }).join('');
  const crack = om.cracked ? `<path class="u-crack" d="M182 60l-7 14 9 9-12 14 8 10-6 13 4 6"/><path class="u-crack-hi" d="M184 60l-7 14 9 9-12 14 8 10-6 13"/><path class="u-crack" d="M175 74l-12 5M172 97l10 6"/>` : '';
  const letters = [...om.ins];
  return `<svg class="u-lid" viewBox="0 0 360 150" role="img" data-key="${esc(key)}" aria-label="${esc(`${MOONS[om.moon]} · ${om.lid} · ${om.cracked ? 'cracked' : 'intact'} · ${om.ins}`)}">${ETCH}
    <g class="u-ink" filter="url(#u-pen)">
    ${sockets}
    <path class="u-lidwood" d="M14 58h332q8 0 8 8v70q0 8-8 8H14q-8 0-8-8V66q0-8 8-8z" fill="url(#u-wood)"/>
    <path class="u-lidbevel" d="M22 66h316v68H22z"/>
    <path class="u-grain" d="M24 78q60-6 120 2t190-4M24 96q80 8 150-2t160 6M24 120q70-8 140 0t170-6M150 70q20 22 0 42t10 22"/>
    <rect x="22" y="66" width="316" height="68" fill="url(#u-hatch)" class="u-lidshade"/>
    ${[[14, 58, 1, 1], [346, 58, -1, 1], [14, 144, 1, -1], [346, 144, -1, -1]].map(([x, y, sx, sy]) => `<path class="u-corner" d="M${x} ${y}h${22 * sx}v${6 * sy}h${-16 * sx}v${16 * sy}h${-6 * sx}z" fill="url(#u-brass)"/><circle class="u-rivet" cx="${x + 9 * sx}" cy="${y + 9 * sy}" r="2"/>`).join('')}
    <g transform="translate(58 100)"><circle class="u-clasp" r="34" fill="url(#u-brass)"/>${Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return `<path class="u-tick" d="M${(Math.cos(a) * 30).toFixed(1)} ${(Math.sin(a) * 30).toFixed(1)}L${(Math.cos(a) * (i % 2 ? 27 : 25)).toFixed(1)} ${(Math.sin(a) * (i % 2 ? 27 : 25)).toFixed(1)}"/>`; }).join('')}
      <circle class="u-clasp-in" r="23"/>${moonPhase(om.moon)}<circle class="u-glassglint" cx="-8" cy="-10" r="6"/></g>
    <path class="u-plate" d="M108 82h220q9 0 9 9v20q0 9-9 9H108q-9 0-9-9V91q0-9 9-9z" fill="url(#u-brass)"/>
    ${[[106, 101], [330, 101]].map(([x, y]) => `<circle class="u-rivet" cx="${x}" cy="${y}" r="2.4"/>`).join('')}
    ${letters.map((c, i) => { const x = 136 + i * 33; return `<text class="u-eng-hi" x="${x + 0.8}" y="${111.8}">${esc(c)}</text><text class="u-eng" x="${x}" y="111">${esc(c)}</text>`; }).join('')}
    ${crack}</g></svg>`;
}

/** The strikes as candles: one per strike the table can take; a strike snuffs the next, and it smokes. */
export function strikeCandles(n, max, key = 'ucandles', big = false) {
  const w = 30;
  return `<svg class="u-strikec ${big ? 'big' : ''}" viewBox="0 0 ${max * w + 10} 64" data-key="${esc(key)}" role="img" aria-label="${n}/${max}">${ETCH}<g class="u-ink" filter="url(#u-pen)">
    ${Array.from({ length: max }, (_, i) => { const x = 20 + i * w; const out = i < n; const h = 26 - (i % 2) * 4;
    return `<g class="u-scandle ${out ? 'out' : ''}" style="--i:${i}"><path class="u-cup" d="M${x - 10} 58h20l-4 5h-12z"/><path class="u-stubwax" d="M${x - 6} 58v-${h}q0-2 2-2h8q2 0 2 2v${h}z"/><path class="u-wick" d="M${x} ${56 - h}v-4"/>
      ${out ? `<path class="u-smoke" d="M${x} ${50 - h}q-5-8 0-14q5-6 0-12"/>` : `<path class="u-flame lid" d="M${x} ${38 - h}q-6 9 0 14q6-5 0-14z"/>`}</g>`; }).join('')}</g></svg>`;
}

/**
 * The reliquary itself, for the end of a curse. Bound: the lid is flung open, light pours out and the wax seals fly
 * off. Taken: the box shakes, cracks run across it, chains close round it, and ink rises.
 */
export function reliquaryArt(bound, key = 'urel') {
  const seals = [[132, 214], [200, 222], [268, 214]];
  return `<svg class="u-relic ${bound ? 'bound' : 'taken'}" viewBox="0 0 400 320" data-key="${esc(key)}" aria-hidden="true">${ETCH}
    ${bound ? `<g class="u-rays">${Array.from({ length: 13 }, (_, i) => { const a = -170 + i * 13; const r = (d) => [200 + Math.cos((a * Math.PI) / 180) * d, 168 + Math.sin((a * Math.PI) / 180) * d]; const [x1, y1] = r(320); const [x2, y2] = r(320).map((v, j) => v + (j ? 0 : 26)); return `<path d="M200 168L${x1.toFixed(0)} ${y1.toFixed(0)}L${x2.toFixed(0)} ${y2.toFixed(0)}z" style="--i:${i}"/>`; }).join('')}</g>` : ''}
    <g class="u-box3">
      <g class="u-ink" filter="url(#u-pen)">
      <path class="u-boxfront" d="M84 168h232v104q0 8-8 8H92q-8 0-8-8z" fill="url(#u-wood)"/>
      <rect x="84" y="168" width="232" height="112" fill="url(#u-hatch)" class="u-lidshade"/>
      <path class="u-band" d="M84 196h232M84 252h232" />
      <path class="u-keyhole" d="M200 226a7 7 0 1 1 0.1 0l5 22h-10z"/>
      ${[[84, 168], [316, 168], [84, 280], [316, 280]].map(([x, y], k) => `<circle class="u-rivet big" cx="${x + (k % 2 ? -10 : 10)}" cy="${y + (k > 1 ? -10 : 10)}" r="4"/>`).join('')}
      </g>
      <g class="u-lid3"><g class="u-ink" filter="url(#u-pen)"><path class="u-lidwood" d="M76 140h248q8 0 8 8v20H68v-20q0-8 8-8z" fill="url(#u-wood)"/><path class="u-band" d="M68 160h264"/></g></g>
      ${seals.map(([x, y], i) => `<g class="u-flyseal" style="--i:${i}"><circle cx="${x}" cy="${y}" r="13" class="u-waxbody red"/>${sym(['skull', 'cross', 'star'][i], x, y, 0.7, 'u-stamp')}</g>`).join('')}
      ${bound ? '' : `<g class="u-cracks"><path pathLength="1" d="M150 168l14 22-12 16 18 20-10 24 8 30"/><path pathLength="1" d="M262 168l-10 30 16 14-14 26 10 42"/><path pathLength="1" d="M84 230l30 6 10-8 26 10"/></g>
        <g class="u-chains"><path pathLength="1" d="M60 150l280 140"/><path pathLength="1" d="M340 150L60 290"/></g>`}
    </g>
    ${bound ? `<g class="u-sparks">${Array.from({ length: 14 }, (_, i) => `<circle cx="${150 + (i * 37) % 100}" cy="160" r="${1.5 + (i % 3)}" style="--i:${i};--dx:${((i * 53) % 120) - 60}px;--dy:${-60 - ((i * 29) % 90)}px"/>`).join('')}</g>` : ''}
  </svg>`;
}

export { RUNES, ROMAN };
