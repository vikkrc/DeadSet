// Dead Set: Treasure Hunters — the client (phones, TV, scenes, lobby, end). See TREASURE.md.
//
// The crypt is drawn in cross-section as a staircase of vaults going down to the right, one vault per card turned;
// the vaults still dark show how deep this expedition may go. The company hangs on the rope at the newest vault,
// the floor's treasure heaps at the bottom left, and those who climbed out wait at the surface with their take.
// Choices are secret until they all turn together; the TV only ever counts how many have decided.

import { tvFrame, nowCard, panel, tvPodium } from './tvframe.js';
import { glyph } from './icons.js';
import { emblem } from './emblems.js';
import { cardArt } from './cards.js';
import { backdropSvg } from './backdrops.js';
import { t, th, tp, setNamer } from './i18n.js';
import { esc, rawName, pname, disc, doNow, scoreLedger, explainer, settingRow, waiting } from './kit.js';

export const isHuntPhase = (ph) => typeof ph === 'string' && ph.startsWith('H_');
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const rom = (n) => ROMAN[n] ?? String(n);
/** The three hazards: their etching and their name in the reader's language. */
const HZ = { WRAITH: 'shade', CAVEIN: 'brittle', CURSE: 'curse' };
const hzName = (h) => ({ WRAITH: t('Wraith'), CAVEIN: t('Cave-in'), CURSE: t('Hex') }[h] ?? h);
setNamer('hazard', (h) => hzName(String(h)));
const HZ_ORDER = ['WRAITH', 'CAVEIN', 'CURSE'];

// ── Cards ──────────────────────────────────────────────────────────────────
/** A card's name for assistive technology. */
function cardLabel(c) {
  if (!c) return t('A dark vault');
  if (c.k === 'gold') return th('Grave goods worth {n}', { n: c.v });
  if (c.k === 'relic') return th('A relic worth {n}', { n: c.v });
  return c.collapse ? th('A second {h}: the crypt collapses', { h: hzName(c.h) }) : th('A warning: {h}', { h: hzName(c.h) });
}
/** A name that always fits its card: long words set narrower, never wider; two words may take two lines. */
const fitName = (name) => {
  const str = String(name); const n = [...str].length; const words = str.split(/\s+/);
  const two = words.length > 1 && n > 8; const w = two ? Math.max(...words.map((x) => [...x].length)) : n;
  return `<span class="nm fit ${two ? 'two' : w > 6 ? 'long' : ''}" style="--nl:${w}">${esc(str)}</span>`;
};

/**
 * One crypt card, an arcana of the house deck: grave goods in the ochre suit, their worth as the card's number,
 * a hazard in rubric red, the collapse in black with the crack through it, a relic edged in gilt.
 * Sizes: micro and thumb (the etching, the worth struck across its foot), small, hand, reveal. No card: the lattice back.
 */
export function cryptCard(c, { size = 'small', cls = '', key = '', vault = 0 } = {}) {
  const sz = size === 'micro' ? 'tarot--thumb hcard--micro' : size === 'reveal' ? 'tarot--hand hcard--reveal' : `tarot--${size}`;
  const k = key ? `data-key="${key}"` : '';
  if (!c) return `<span class="tarot back hcard ${sz} ${cls}" ${k} role="img" aria-label="${esc(t('A dark vault'))}"><span class="sig" aria-hidden="true">DS</span></span>`;
  const face = c.k === 'hazard' ? `hz hz-${c.h} ${c.collapse ? 'fatal noir' : 'rubric'}` : `k-${c.k}`;
  const emb = c.k === 'gold' ? 'coin' : c.k === 'relic' ? (c.art ?? 'p_watch') : HZ[c.h];
  const worth = c.k === 'hazard' || c.v === '' ? '' : `${c.k === 'relic' ? '+' : ''}${c.v}`;
  const crack = c.collapse ? '<i class="hc-crack" aria-hidden="true"></i>' : '';
  const label = `role="img" aria-label="${esc(cardLabel(c))}"`;
  if (size === 'micro' || size === 'thumb') return `<span class="tarot hcard ${sz} ${face} ${cls}" ${k} ${label}><span class="hc-win">${cardArt(emb, { rays: false })}${worth ? `<b class="hc-pip">${worth}</b>` : ''}</span>${crack}</span>`;
  const top = c.k === 'relic' ? t('Relic') : vault ? rom(vault) : '';
  const name = worth ? `<span class="nm hc-val">${worth}</span>` : fitName(hzName(c.h));
  return `<span class="tarot hcard ${sz} ${face} ${cls}" ${k} ${label}><span class="arc-num">${esc(top)}</span>${cardArt(emb)}${name}${crack}</span>`;
}

/** The phone's descent: a card per vault this expedition may reach, each on its own step of a stone stair going down; the dark ones face down, the newest in the lamp light. */
function track(T, { key = 'htrack' } = {}) {
  const cells = Array.from({ length: T.depth }, (_, i) => {
    const c = T.drawn[i];
    const last = i === T.drawn.length - 1;
    return `<li class="hx-slot ${c ? '' : 'dark'} ${last ? 'now' : ''}" style="--i:${i}" ${c ? `data-key="${key}-${T.exp}-${i}"` : ''}>${cryptCard(c, { size: 'micro' })}<span class="hx-step"><small>${rom(i + 1)}</small></span></li>`;
  }).join('');
  return `<ol class="hx-track" style="--n:${T.depth}" data-key="${key}" aria-label="${esc(th('Cards turned: {n} of {m}', { n: T.drawn.length, m: T.depth }))}">${cells}</ol>`;
}

/** The heap: gold coins drawn in pencil, piled bottom row first; it grows with the floor (one coin per three). */
const HEAP = [[40, 38], [28, 38], [52, 38], [16, 38], [64, 38], [34, 33], [46, 33], [22, 33], [58, 33], [40, 28], [28, 28], [52, 28], [34, 23], [46, 23], [40, 18]];
function heap(floor) {
  const n = floor > 0 ? Math.min(HEAP.length, 1 + Math.floor(floor / 3)) : 0;
  const coin = ([x, y], i) => `<g class="hp-c" style="--i:${i}" transform="translate(${x} ${y})"><path class="hp-rim" d="M-7 0v2.4a7 2.8 0 0 0 14 0V0"/><path class="hp-edge" d="M-5 3.6v1M-2 4.1v1M1 4.1v1M4 3.7v1"/><ellipse class="hp-face" rx="7" ry="2.8"/><ellipse class="hp-ring" rx="4.4" ry="1.6"/></g>`;
  const cup = n >= 9 ? '<g class="hp-cup" transform="translate(70 22)"><path class="hp-face" d="M-6 0h12c0 7-3 10-6 10S-6 7-6 0z"/><path class="hp-rim" d="M-1 10h2v6h-2zM-5 16h10v2.4h-10z"/><path class="hp-ring" d="M-4 3c1 4 3 5 4 5"/></g>' : '';
  return `<svg class="hp" viewBox="0 0 80 44" aria-hidden="true"><ellipse class="hp-shadow" cx="40" cy="41" rx="${n ? 30 : 22}" ry="3"/>${HEAP.slice(0, n).map(coin).join('')}${cup}</svg>`;
}

/** The floor: the heap of grave goods not yet taken, and the relic if one lies there. */
function floorPile(T, { key = 'hfloor', big = false } = {}) {
  const lost = !!T.collapsed;
  return `<div class="h-floor ${big ? 'big' : ''} ${lost ? 'lost' : ''}" data-key="${key}">
    <span class="hf-heap" aria-hidden="true">${heap(T.floor)}</span>
    <span class="hf-n"><small>${esc(t('On the floor'))}</small><b data-gain="${key}-n" data-n="${T.floor}">${T.floor}</b></span>
    ${T.relics ? `<span class="hf-relic">${cryptCard({ k: 'relic', v: T.relics }, { size: 'micro' })}</span>` : ''}
  </div>`;
}

/** What is left in the deck, and the odds the next card buries the company (all public): a ruled register. */
function deckRisk(T, { key = 'hrisk', tv = false } = {}) {
  const L = T.left;
  const deadly = T.wall.reduce((s, h) => s + (L[h] ?? 0), 0);
  const row = (cls, c, name, n, note = '') => `<li class="${cls}">${cryptCard(c, { size: 'micro' })}<b>${esc(name)}</b><span>${n}</span>${note ? `<em>${esc(note)}</em>` : '<em></em>'}</li>`;
  const rows = HZ_ORDER.map((h) => { const on = T.wall.includes(h); return row(on ? 'on' : '', { k: 'hazard', h }, hzName(h), L[h], on ? t('on the wall') : ''); }).join('');
  const odds = !T.wall.length ? t('The first hazard of each kind is only a warning.') : th('{d} of the {n} cards left would bury the company.', { d: deadly, n: L.total });
  return `<section class="h-risk ${tv ? 'tv' : ''}" data-key="${key}">
    <ul class="hr-list">${row('gold', { k: 'gold', v: '' }, t('Grave goods'), L.gold, th('worth {n}', { n: L.goldSum }))}${rows}${L.relic ? row('relic', { k: 'relic', v: '' }, t('Relic'), L.relic) : ''}</ul>
    <p class="hr-odds ${deadly ? 'warn' : ''}">${esc(odds)}</p></section>`;
}

/** The odds as a single readable fraction (the phone's headline). */
const riskLine = (T) => { const L = T.left; const d = T.wall.reduce((s, h) => s + (L[h] ?? 0), 0); return d ? th('{d} in {n}', { d, n: L.total }) : t('none yet'); };

// ── Phone ──────────────────────────────────────────────────────────────────
export function huntMain(v, me, h) {
  const { S: UI, head } = h;
  const T = v.treasure;
  if (!T) return head(v);
  const a = v.action || {};
  const mine = me?.h ?? {};
  const id = me?.id;
  const below = T.below.includes(id);
  const myOut = T.out.find((o) => o.id === id);
  const buried = T.collapsed?.buried?.includes(id);
  const bank = T.banked[id] ?? 0;
  if (UI.sel.hphase !== v.phaseId) { UI.sel.hphase = v.phaseId; UI.sel.hpick = a.choice ?? null; }
  const strip = `<div class="h-band" data-key="hstrip"><span class="kicker">${esc(th('Expedition {n} of {m}', { n: rom(T.exp), m: rom(T.exps) }))}</span><span class="h-bank">${emblem('coin')}<b data-gain="hbank-me" data-n="${bank}">${bank}</b><small>${esc(t('banked'))}</small></span></div>`;
  let stage = '';
  switch (v.phase) {
    case 'H_REVEAL': {
      const c = T.drawn.at(-1);
      if (!c) break;
      const fatal = !!c.collapse;
      const title = fatal ? (buried ? t('Buried') : myOut ? t('You got out in time') : t('The crypt collapses')) : c.k === 'gold' ? th('{n} on the floor', { n: c.v }) : c.k === 'relic' ? t('A relic') : th('A warning: {h}', { h: hzName(c.h) });
      const hint = fatal ? (buried ? th('A second {h}. Everything on the floor is lost; what you banked is safe.', { h: hzName(c.h) }) : th('A second {h}. Those still below lose this expedition\'s floor.', { h: hzName(c.h) }))
        : c.k === 'gold' ? (below ? th('The floor holds {n} now.', { n: T.floor }) : th('The floor holds {n} now, for those still below.', { n: T.floor }))
          : c.k === 'relic' ? th('Worth {n}, and it goes only to someone who climbs out alone.', { n: c.v })
            : th('A second {h} would bury everyone still below.', { h: hzName(c.h) });
      stage = `${strip}${doNow(esc(title), esc(hint), fatal ? 'h-fatal' : '')}
        <div class="h-turn ${c.k === 'hazard' ? 'hz' : `k-${c.k}`} ${fatal ? 'fatal' : ''} ${buried ? 'me-buried' : ''}" data-key="hturn-${T.exp}-${c.at}"><i class="hx-flare" aria-hidden="true"></i><span class="hx-flip">${cryptCard(null, { size: 'reveal', cls: 'hx-back' })}${cryptCard(c, { size: 'reveal', cls: 'hx-face', vault: T.drawn.length })}</span>${buried ? `<span class="stamp h-stamp" aria-hidden="true">${esc(t('Buried'))}</span>` : ''}</div>
        ${track(T)}${fatal ? '' : floorPile(T)}`;
      break;
    }
    case 'H_CHOICE': {
      if (!below) { stage = `${strip}${track(T)}${floorPile(T)}${outView(v, T, myOut)}`; break; }
      const n = T.below.length;
      const alone = T.floor + T.relics;
      const all = Math.floor(T.floor / n);
      const pick = UI.sel.hpick;
      stage = `${strip}${doNow(esc(t('Deeper, or climb out?')), esc(t('Secret until every choice turns at once.')))}
        ${track(T)}
        <section class="hx-ledger fr" data-key="hfacts">
          ${floorPile(T)}
          <dl class="hl-rows">
            <div><dt>${esc(t('Climb out alone'))}</dt><dd>${alone}${T.relics ? `<small>${esc(t('with the relic'))}</small>` : ''}</dd></div>
            <div><dt>${esc(th('All {n} climb', { n }))}</dt><dd>${all}</dd></div>
            <div class="${T.wall.length ? 'warn' : ''}"><dt>${esc(t('Next card buries'))}</dt><dd>${esc(riskLine(T))}</dd></div>
          </dl>
          <div class="hl-wall" aria-label="${esc(t('On the wall'))}">${T.wall.length ? `<span class="kicker">${esc(t('On the wall'))}</span>${T.wall.map((hz) => `<span class="hw-card" title="${esc(hzName(hz))}">${cryptCard({ k: 'hazard', h: hz }, { size: 'micro' })}<b>× ${T.left[hz]}</b></span>`).join('')}` : `<span class="hw-none">${esc(t('No warnings on the wall yet.'))}</span>`}</div>
        </section>
        <div class="hx-choices ${pick ? 'picked' : ''}" role="radiogroup" aria-label="${esc(t('Your choice'))}" data-key="hchoices">
          ${optCard('deeper', 'lantern', t('Deeper'), t('Turn the next card'), pick, 'noir')}
          ${optCard('climb', 'rope', t('Climb out'), t('Bank your share'), pick, '')}
        </div>
        ${a.choice ? waiting(v) : ''}`;
      break;
    }
    case 'H_SPLIT': {
      const L = T.last;
      if (!L) break;
      const iClimbed = L.climbers.includes(id);
      const myTake = T.out.find((o) => o.id === id && o.at === L.at);
      const title = L.forced ? t('The rope calls everyone up') : iClimbed ? th('You climb out with {n}', { n: myTake?.each ?? L.each }) : L.choices[id] === 'deeper' ? (L.climbers.length ? t('You go deeper') : t('Everyone goes deeper')) : L.climbers.length ? th('Out of the crypt: {n}', { n: L.climbers.length }) : t('Everyone goes deeper');
      const hint = L.relic ? th('{name} climbed out alone and takes the relic: +{n}.', { name: rawName(v, L.climbers[0]), n: L.relic }) : L.climbers.length > 1 && !L.forced ? th('{n} each; {r} stays on the floor.', { n: L.each, r: L.left }) : L.forced ? th('The last vault: {n} each.', { n: L.each }) : '';
      stage = `${strip}${doNow(esc(title), esc(hint))}${choicesTurned(v, T, L, { key: 'hsplit' })}${track(T)}${L.forced ? '' : floorPile(T)}`;
      break;
    }
    case 'H_TALLY': {
      const gain = T.gained[id] ?? 0;
      stage = `${strip}${doNow(esc(T.collapsed ? th('Expedition {n} ends under the rubble', { n: rom(T.exp) }) : th('Expedition {n} is over', { n: rom(T.exp) })), esc(gain ? th('You brought up {n}.', { n: gain }) : buried ? t('You were buried: nothing this time.') : t('Nothing this time.')))}
        ${track(T)}${scoreLedger(v, T.banked, { key: 'htally', extra: (pid) => (T.gained[pid] ? `<em class="h-plus">+${T.gained[pid]}</em>` : T.collapsed?.buried?.includes(pid) ? `<em class="h-buried">${esc(t('buried'))}</em>` : '') })}`;
      break;
    }
    default: break;
  }
  return `${head(v)}${stage}`;
}


/** A choice as a card: the black one with the lantern goes deeper, the vellum one with the rope climbs out. */
const optCard = (id, emb, name, hint, pick, face) => `<button class="hx-opt ${id} ${pick === id ? 'on' : ''}" data-act="hPick" data-id="${id}" role="radio" aria-checked="${pick === id}"><span class="tarot tarot--hand hx-optcard ${face} ${pick === id ? 'is-chosen' : ''}">${cardArt(emb)}${fitName(name)}</span><small>${esc(hint)}</small></button>`;

/** A climbed-out (or buried) player's phone while the others carry on. */
function outView(v, T, mine) {
  const rows = T.below.map((pid, i) => `<li style="--i:${i}" data-key="hbl-${pid}">${disc(v, pid, 'sm')}<b>${pname(v, pid)}</b><span class="hb-lamp" aria-hidden="true">${emblem('lantern')}</span></li>`).join('');
  return `<section class="h-outcard fr ${mine?.relic ? 'relic' : ''}" data-key="hout-${T.exp}">
      <span class="ho-ico" aria-hidden="true">${emblem('rope')}</span>
      <div><small>${esc(mine ? th('Climbed out of vault {n}', { n: rom(mine.at) }) : t('Out of the crypt'))}</small>
      <b class="h-plus">+${mine?.each ?? 0}</b>${mine?.relic ? `<em>${esc(th('with the relic: {n}', { n: mine.relic }))}</em>` : ''}</div>
    </section>
    <div class="rule">${esc(th('Still below: {n}', { n: T.below.length }))}</div>
    <ul class="h-below" data-key="hbelow">${rows}</ul>
    ${deckRisk(T, { key: 'houtrisk' })}`;
}

/** Everyone who was below, with the choice they made (now public): the rope or the lantern, and the take. */
function choicesTurned(v, T, L, { key }) {
  const ids = Object.keys(L.choices);
  return `<ul class="h-turned" data-key="${key}">${ids.map((pid, i) => {
    const up = L.choices[pid] === 'climb';
    const o = T.out.find((x) => x.id === pid && x.at === L.at);
    return `<li class="${up ? 'up' : 'down'} ${o?.relic ? 'relic' : ''}" style="--i:${i}" data-key="${key}-${pid}">${disc(v, pid, 'sm')}<b>${pname(v, pid)}</b>
      <span class="ht-mark" role="img" aria-label="${esc(up ? (L.timeouts.includes(pid) ? t('Climbed out (time ran out)') : t('Climbed out')) : t('Went deeper'))}">${emblem(up ? 'rope' : 'lantern')}</span>${up ? `<em class="h-plus">+${o?.each ?? L.each}</em>` : ''}</li>`;
  }).join('')}</ul>`;
}

export function huntDock(v, h) {
  const { S: UI, commitBtn, sealedNote } = h;
  const a = v.action || {};
  if (a.type !== 'hchoose') return [];
  const pick = UI.sel.hpick;
  if (a.choice && pick === a.choice) return [sealedNote(a.choice === 'climb' ? t('Sealed: climb out · you can change it until everyone is in') : t('Sealed: deeper · you can change it until everyone is in'), 'hsealed')];
  if (!pick) return [`<span class="dock-note" data-key="hdn">${esc(t('Choose: deeper, or climb out'))}</span>`];
  return [commitBtn('secret', 'hSeal', pick === 'climb' ? t('Seal: climb out') : t('Seal: go deeper'), { cls: pick === 'climb' ? 'h-seal-up' : '' })];
}

export function huntActs(h) {
  const { S: UI, send, render, haptic } = h;
  return {
    hPick(el) { UI.sel.hpick = el.dataset.id; haptic(6); render(); },
    async hSeal() { if (UI.sel.hpick) { haptic([10, 30, 10]); await send('h.choose', { choice: UI.sel.hpick }); } },
    hSet(el) { h.send('host.settings', { h: { [el.dataset.id]: Number(el.value) } }, { quiet: true }); },
  };
}
export const HUNT_QUIET = ['hPick'];

// ── Scenes and sounds ──────────────────────────────────────────────────────
export function huntMoment(l, v, h = {}) {
  if (l.ev === 'h-start') return { type: 'hstart', exp: l.exp, exps: l.exps, depth: l.depth, relic: l.relic, sealed: l.sealed ?? [], sound: 'rope' };
  // Mid-expedition there are no full scenes: the card turns on the crypt itself, with its own sound.
  if (l.ev === 'h-reveal') { h.sound?.(l.card?.k === 'gold' ? 'coins' : l.card?.k === 'relic' ? 'goodCard' : 'breath', l.card?.k === 'gold' ? l.card.v : undefined); return null; }
  if (l.ev === 'h-collapse') { h.sound?.('rumble'); return null; }
  if (l.ev === 'h-split') { if (l.climbers?.length) h.sound?.('rope'); return null; }
  return null;
}
export const H_MOMENT_TIME = { hstart: 4800 };

export function huntMomentHtml(m, h) {
  const { letters } = h;
  const sealed = (m.sealed ?? []).map((x) => hzName(x));
  return `<div class="m-art h-mart" aria-hidden="true"><span class="h-mcrypt">${backdropSvg(24, 'card')}</span><i class="h-mrope"></i><span class="h-mlamp">${emblem('lantern')}</span></div>
    <span class="kicker">${esc(th('Expedition {n} of {m}', { n: rom(m.exp), m: rom(m.exps) }))}</span>
    <h1 class="m-title">${letters(t('Down we go'))}</h1>
    <p class="m-sub">${esc(th('At most {k} vaults. A relic waits somewhere below, worth {r}.', { k: m.depth, r: m.relic }))}</p>
    <div class="hx-mdeck" style="--n:${m.depth ?? 6}" aria-hidden="true">${Array.from({ length: m.depth ?? 0 }, (_, i) => `<span style="--i:${i}">${cryptCard(null, { size: 'thumb' })}</span>`).join('')}</div>
    ${sealed.length ? `<p class="m-sub h-msealed">${esc(th('Fewer in the deck after a collapse: {list}.', { list: sealed.join(', ') }))}</p>` : ''}`;
}

// ── Lobby ──────────────────────────────────────────────────────────────────
export function explainerHtml() {
  return explainer(t('How Treasure Hunters works'), [
    ['lantern', t('Down together'), t('Each expedition, the crypt turns one card at a time: grave goods pile up on the floor.')],
    ['shade', t('Twice is fatal'), t('The first Wraith, Cave-in or Hex is a warning. A second of the same kind buries everyone still below.')],
    ['undertaker', t('Deeper, or climb out'), t('After every card, choose in secret. Climbers split the floor and bank it for good; a relic goes only to someone who climbs out alone.')],
    ['crown', t('The richest wins'), t('Three or five expeditions, each a little deeper than the last. The most treasure banked wins; ties share.')],
  ], glyph, 'hexplain');
}

export function huntLobbyDeck(v, isHost, h) {
  const n = v.players.length;
  const s = { expeditions: 5, ...(v.settings.h ?? {}) };
  const sel = `<select class="input lang-select" data-act-change="hSet" data-id="expeditions">${[3, 5].map((x) => `<option value="${x}" ${Number(s.expeditions) === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
  const rich = n <= 5 ? 1 : n <= 9 ? 2 : 3;
  const sample = [{ k: 'gold', v: 4 * rich }, { k: 'hazard', h: 'WRAITH' }, { k: 'relic', v: 5 * rich, art: 'p_compass' }, { k: 'hazard', h: 'CAVEIN' }, { k: 'gold', v: 7 * rich }];
  return `${explainerHtml()}
    <section class="lobby-deck" data-key="hdeck">
    <div class="rule lstep">${t(n === 1 ? 'The deck · {n} player' : 'The deck · {n} players', { n })}</div>
    <p class="small muted">${n >= 4 ? esc(t('Everyone plays for themself. Talk, bluff, dare each other deeper.')) : esc(t('Seat 4 to 12 players.'))}</p>
    <div class="h-sampler" data-key="hsampler">${sample.map((c, i) => cryptCard(c, { size: 'small', key: `hsmp-${i}`, vault: i + 1, cls: 'hx-smp' })).join('')}</div>
    ${n >= 4 ? `<p class="small muted" data-key="hrich">${esc(rich > 1 ? th('A bigger company finds a richer crypt: at this table every card is worth {k} times as much.', { k: rich }) : t('Fifteen grave goods, three of each hazard and one relic in every expedition\'s deck.'))}</p>` : ''}
    ${settingRow(isHost, t('Expeditions'), t('Each goes one vault deeper than the last.'), sel, String(s.expeditions))}
    ${h.music ?? ''}
    ${v.hScores ? scoreLedger(v, v.hScores, { title: t('Last game'), key: 'hlast' }) : ''}
  </section>`;
}

// ── End ────────────────────────────────────────────────────────────────────
export const huntTitle = (v) => { const w = v.treasure?.winners ?? []; return w.length ? tp('{names} wins', '{names} win', w.length, { names: w.map((id) => rawName(v, id)) }) : t('The End'); };

export function huntEndHtml(v) {
  const T = v.treasure;
  if (!T?.winners) return '';
  const back = v.deadline ? `<p class="center-text small muted">${t('Back to the lobby in')} <b class="clock" data-clock></b></p>` : '';
  const rows = (T.history ?? []).map((x) => `<li class="${x.collapsed ? 'lost' : ''}"><span class="kicker">${rom(x.exp)}</span>
    <span class="hx-hcards" style="--n:${Math.max(6, x.depth ?? (x.cards ?? []).length)}">${(x.cards ?? []).map((c) => cryptCard(c, { size: 'micro' })).join('')}</span>
    <small>${esc(x.collapsed ? th('Collapsed · buried: {n}', { n: x.collapsed.buried.length }) : t('Everyone out'))}</small></li>`).join('');
  return `${back}${scoreLedger(v, T.banked, { title: t('The treasure banked'), key: 'hend', winners: T.winners })}
    <section data-key="hhist"><div class="rule">${t('Every expedition')}</div><ol class="h-hist">${rows}</ol></section>`;
}

// ── TV ─────────────────────────────────────────────────────────────────────
/** The crypt in cross-section: the surface, the staircase of vaults, the company on the rope, the floor. */
// The stair runs from the top left (2%, 14%) to (2 + SX, 14 + SY) percent of the stage.
const SX = 78; const SY = 58;
/** The headframe over the shaft: an A-frame of timber, the winding drum and its crank, drawn in pencil. */
const HEADFRAME = `<svg class="hs-frame" viewBox="0 0 120 90" aria-hidden="true"><path class="hf-wood" d="M22 86L57 9h6l35 77h-7L60 18 29 86z"/><path d="M36 58h48M44 40h32M30 72h60" class="hf-beam"/><path d="M36 58l40-18M84 58L44 40" class="hf-brace"/><circle class="hf-drum" cx="60" cy="20" r="8"/><path d="M60 12v16M52 20h16M54.3 14.3l11.4 11.4M65.7 14.3L54.3 25.7" class="hf-spoke"/><path d="M68 20h10v8" class="hf-crank"/><circle class="hf-knob" cx="78" cy="29" r="2"/><path d="M14 86h92" class="hf-ground"/><path d="M50 86l2 4M70 86l-2 4M56 86v4M64 86v4" class="hf-brace"/></svg>`;
function crypt(v, T) {
  const n = T.depth;
  const step = (i) => (n > 1 ? i / (n - 1) : 0);
  const at = T.drawn.length - 1;
  const fatal = !!T.collapsed;
  const vaults = Array.from({ length: n }, (_, i) => {
    const c = T.drawn[i];
    const pos = `--x:${(2 + step(i) * SX).toFixed(2)}%;--y:${(14 + step(i) * SY).toFixed(2)}%`;
    if (!c) return `<li class="h-vault dark ${i === n - 1 ? 'last' : ''}" style="${pos}" data-key="hv-${T.exp}-${i}" aria-hidden="true"><span class="hv-arch"></span><small>${rom(i + 1)}</small></li>`;
    return `<li class="h-vault ${i === at ? 'now' : ''} ${c.collapse ? 'fatal' : ''}" style="${pos}" data-key="hv-${T.exp}-${i}-c"><span class="hv-niche" aria-hidden="true"></span>${cryptCard(c, { size: 'small', vault: i + 1, cls: i === at ? 'turn' : '' })}</li>`;
  }).join('');
  // The rope: from the surface down the stair to the newest vault.
  const ropeTo = Math.max(0, at);
  const rx = 2 + step(ropeTo) * SX + 3.6;
  const ry = 14 + step(ropeTo) * SY;
  const company = T.below.length ? `<div class="h-company" style="--x:${(rx + 6).toFixed(2)}%;--y:${ry.toFixed(2)}%" data-key="hcompany">${T.below.map((pid, i) => `<span class="h-head" style="--i:${i}" data-key="hhead-${pid}">${disc(v, pid, 'sm')}</span>`).join('')}</div>` : '';
  const buried = fatal ? `<div class="h-company buried" style="--x:${(rx + 6).toFixed(2)}%;--y:${ry.toFixed(2)}%" data-key="hburied">${T.collapsed.buried.map((pid, i) => `<span class="h-head" style="--i:${i}">${disc(v, pid, 'sm')}</span>`).join('')}<b class="stamp h-stamp">${esc(t('Buried'))}</b></div>` : '';
  const stones = [[13, -6], [21, 4], [28.5, -3], [36, 7], [43, -4]].map(([x, r], i) => `<span class="hs-stone" style="--x:${x}%;--r:${r}deg;--i:${i}">${emblem('headstone')}</span>`).join('');
  const surface = `<div class="h-surface" data-key="hsurface"><span class="hs-ground" aria-hidden="true"></span>${HEADFRAME}<span class="hs-stones" aria-hidden="true">${stones}</span>
    <ol class="h-up">${T.out.map((o, i) => `<li style="--i:${i}" class="${o.relic ? 'relic' : ''}" data-key="hup-${T.exp}-${o.id}">${disc(v, o.id, 'sm')}<b>${pname(v, o.id)}</b><em>+${o.each}</em></li>`).join('')}</ol></div>`;
  // The cutaway: the rock under the stair (stepped under each vault) and the tunnel's ceiling, in stage percent.
  const CW = 7.4; const CH = 18.5;
  const fl = []; const ce = [];
  for (let i = 0; i < n; i++) {
    const x = 2 + step(i) * SX; const y = 14 + step(i) * SY;
    fl.push(`${(x - 1.4).toFixed(2)},${(y + CH + 1).toFixed(2)} ${(x + CW + 1.4).toFixed(2)},${(y + CH + 1).toFixed(2)}`);
    ce.push(`${(x - 1.4).toFixed(2)},${(y - 2.5).toFixed(2)} ${(x + CW + 1.4).toFixed(2)},${(y - 2.5).toFixed(2)}`);
  }
  const rockPts = `0,100 0,${(14 + CH + 1).toFixed(2)} ${fl.join(' ')} 100,${(14 + SY + CH + 1).toFixed(2)} 100,100`;
  const rockClip = rockPts.split(' ').map((xy) => xy.split(',').map((q) => `${q}%`).join(' ')).join(', ');
  const rock = `<div class="h-rockfill" style="clip-path:polygon(${rockClip})" aria-hidden="true"></div><svg class="h-rock" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline class="st" points="${fl.join(' ')}"/><polyline class="gr" points="${ce.join(' ')}"/></svg>`;
  // The lantern: its light rides with the company down the stair; beyond it, the dark.
  const lx = at >= 0 ? 2 + step(at) * SX + CW / 2 : 3.6; const ly = at >= 0 ? 14 + step(at) * SY + CH / 2 : 10;
  const light = `<div class="h-light ${fatal ? 'out' : ''}" style="--lx:${lx.toFixed(2)}%;--ly:${ly.toFixed(2)}%" data-key="hlight" aria-hidden="true"></div>`;
  return `<div class="h-crypt ${fatal ? 'collapsed' : ''}" data-key="hcrypt-${T.exp}">
    ${rock}${light}${surface}
    <svg class="h-ropeline" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M3.6 3 L3.6 14 ${at >= 0 ? `L${rx.toFixed(2)} ${(ry + 2).toFixed(2)}` : ''}"/></svg>
    <ol class="h-vaults">${vaults}</ol>
    ${company}${buried}
    ${fatal ? '<i class="h-dust" aria-hidden="true"></i>' : ''}
    <div class="h-floorspot fr">${floorPile(T, { key: 'htvfloor', big: true })}</div>
  </div>`;
}

function huntNow(v, T) {
  const k = th('Expedition {n} of {m}', { n: rom(T.exp), m: rom(T.exps) });
  const c = T.drawn.at(-1);
  switch (v.phase) {
    case 'H_REVEAL':
      if (c?.collapse) return { kicker: k, title: esc(t('The crypt collapses')), line: esc(th('Buried: {n}. The floor is lost.', { n: T.collapsed.buried.length })), herald: t('The crypt is quiet. For now.'), tone: 'red' };
      return { kicker: k, title: esc(c ? cardLabel(c) : ''), line: esc(c?.k === 'hazard' ? th('A second {h} would bury everyone still below.', { h: hzName(c.h) }) : th('On the floor: {n}.', { n: T.floor })), herald: t('The card turns…') };
    case 'H_CHOICE': return { kicker: k, title: esc(t('Deeper, or climb out?')), line: esc(th('Still below: {n} · on the floor: {f}', { n: T.below.length, f: T.floor })), herald: t('Deeper, or climb out? Decide on your phone.') };
    case 'H_SPLIT': {
      const L = T.last;
      if (!L) return { kicker: k, title: '', line: '', herald: '' };
      return { kicker: k, title: esc(L.forced ? t('The rope calls everyone up') : L.climbers.length ? th('Out of the crypt: {n}', { n: L.climbers.length }) : t('Everyone goes deeper')),
        line: esc(L.relic ? th('Alone, with the relic: +{n}.', { n: L.relic }) : L.climbers.length ? (L.each ? th('{n} each.', { n: L.each }) : t('The floor was bare.')) : ''), herald: L.climbers.length ? t('The rope creaks.') : t('The lanterns go further down.') };
    }
    case 'H_TALLY': return { kicker: k, title: esc(T.collapsed ? t('Under the rubble') : t('Everyone is out')), line: esc(T.exp >= T.exps ? t('The last expedition.') : th('Next: expedition {n}, one vault deeper.', { n: rom(T.exp + 1) })), herald: T.exp >= T.exps ? t('The treasure is counted.') : t('The next expedition follows.') };
    default: return { kicker: t('The end'), title: '', line: '', herald: t('The host chooses: again, or another game.') };
  }
}

export function huntBoard(v, h) {
  const T = v.treasure;
  if (!T) return '';
  const ended = v.phase === 'ENDED';
  const now = huntNow(v, T);
  if (ended) {
    const rounds = (T.history ?? []).map((x) => x.gained ?? {});
    return tvFrame(v, h, { stage: tvPodium(v, { scores: T.banked, rounds }), ledger: `${nowCard({ ...now, title: '' })}${scoreLedger(v, T.banked, { title: t('The treasure banked'), key: 'htvend', winners: T.winners })}`, herald: now.herald, key: 'board-h', cls: 'hboard is-ended' });
  }
  const status = (pid) => (T.below.includes(pid) ? `<span class="h-st below" role="img" aria-label="${esc(t('Still below'))}">${emblem('lantern')}</span>`
    : T.collapsed?.buried?.includes(pid) ? `<span class="h-st buried">${esc(t('buried'))}</span>`
      : T.gained[pid] ? `<em class="h-plus">+${T.gained[pid]}</em>` : '');
  const ledger = `${nowCard(now)}${panel(t('Left in the deck'), deckRisk(T, { key: 'htvrisk', tv: true }), 'htvrisk-p')}${scoreLedger(v, T.banked, { title: t('Banked'), key: 'htvbank', extra: status })}`;
  return tvFrame(v, h, { stage: crypt(v, T), ledger, herald: now.herald, key: 'board-h', cls: `hboard ${T.collapsed ? 'is-collapse' : ''}` });
}
