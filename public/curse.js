// Dead Set: The Curse and Fragmented Curse — the client (phones, TV, scenes, lobby, end). See CURSE.md.
//
// The holder's phone shows the reliquary's lid (its omens) and its seals as objects to act on. Every other phone
// shows torn pages of the grimoire, rendered here from rule data in the player's language. The TV shows the clock,
// the strikes and which seals are still whole: never a seal's details, never a page.

import { tvFrame, nowCard, panel, tvScores } from './tvframe.js';
import { glyph } from './icons.js';
import { emblem } from './emblems.js';
import { t, th, extra, setNamer } from './i18n.js';
import { esc, rawName, pname, disc, explainer, settingRow, waxSeal } from './kit.js';
import { SEALS, VOCAB, RUNES, DIRS, MOONS, uRecommend, uLimits } from './cursebank.js';
import { sealArt, omensArt, reliquaryArt, ROMAN } from './curseart.js';

export const isCursePhase = (ph) => typeof ph === 'string' && /^[UF]_/.test(ph);
const stepOf = (v) => (isCursePhase(v.phase) ? v.phase.slice(2) : null);

// ── The grimoire's words ───────────────────────────────────────────────────
/** A curse word in the player's language (the `curse` section), else English; {params} filled in. */
export function cu(key, p = {}) {
  const s = extra('curse', null)?.[key] ?? VOCAB[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (p[k] ?? m));
}
const sealName = (type) => cu(`${type}.name`);
// The record names seals by their kind ({seal} in the engine's messages): say it in the reader's language.
setNamer('seal', (type) => (VOCAB[`${type}.name`] ? sealName(type) : String(type)));
/** An item attribute's value as the seal shows it. */
function valText(type, a, v) {
  const spec = SEALS[type].attrs?.[a];
  if (a === 'letter') return v;
  if (spec && !Array.isArray(spec)) return spec.fmt === 'roman' ? ROMAN[v] : spec.fmt === 'year' ? `18${v}` : String(v);
  return cu(`v.${v}`);
}
/** A scalar feature's value as the seal shows it. */
function featText(type, f, v) {
  const spec = SEALS[type].feats?.[f];
  if (f === 'quarter') return `:${v}`;
  if (f === 'word') return v;
  if (spec && !Array.isArray(spec)) return spec.fmt === 'hour' || spec.fmt === 'house' ? ROMAN[v] : spec.fmt === 'dir' ? cu(`v.${DIRS[v - 1]}`) : String(v);
  return cu(`v.${v}`);
}
const ringText = (type, v) => { const d = SEALS[type]; return d.fmt === 'dir' ? cu(`v.${DIRS[v - 1]}`) : ROMAN[v]; };
const opText = (op, k) => (op === 'eq' && k === 0 ? cu('op.none') : cu(`op.${op}`, { k }));
const opTextN = (type, a, op, k) => cu(`op.${op === 'ge' ? 'gev' : op === 'le' ? 'lev' : op}`, { k: valText(type, a, k) });

/** One condition, as a line of the grimoire. */
export function condText(type, c) {
  const items = cu(`${type}.items`); const item = cu(`${type}.item`);
  const attr = (a) => cu(`a.${a}`);
  switch (c.t) {
    case 'n': return cu('c.n', { items, op: opText(c.op, c.k) });
    case 'cnt': return cu('c.cnt', { items, attr: attr(c.a), val: valText(type, c.a, c.v), op: opText(c.op, c.k) });
    case 'at': return cu(c.i > 0 ? 'c.at' : 'c.atEnd', { item, i: Math.abs(c.i), attr: attr(c.a), val: valText(type, c.a, c.v) });
    case 'atn': return cu(c.i > 0 ? 'c.atn' : 'c.atnEnd', { item, i: Math.abs(c.i), attr: attr(c.a), op: opTextN(type, c.a, c.op, c.k) });
    case 'par': return cu(c.odd ? 'c.parOdd' : 'c.parEven', { attr: attr(c.a) });
    case 'vow': return cu('c.vow', { op: opText(c.op, c.k) });
    case 'on': return cu('c.on', { items, op: opText(c.op, c.k) });
    case 'f': return cu('c.f', { feat: cu(`f.${c.f}`), op: cu(`op.${c.op === 'ge' ? 'gev' : 'lev'}`, { k: featText(type, c.f, c.k) }) });
    case 'fv': return cu(c.not ? 'c.fvNot' : 'c.fv', { feat: cu(`f.${c.f}`), val: featText(type, c.f, c.v) });
    case 'moon': return cu(c.not ? 'c.moonNot' : 'c.moon', { val: cu(`moon.${c.v}`) });
    case 'lid': return cu('c.lid', { op: opText(c.op, c.k) });
    case 'crack': return cu(c.v ? 'c.cracked' : 'c.intact');
    case 'vowel': return cu(c.v ? 'c.vowel' : 'c.noVowel');
    case 'odd': return cu(c.v ? 'c.odd' : 'c.even');
    case 'letter': return cu('c.letter', { L: c.L });
    default: return '';
  }
}

/** A rule's action, as the grimoire says it. */
export function actText(type, a) {
  const verb = cu(`${type}.verb`); const item = SEALS[type].n ? cu(`${type}.item`) : '';
  const attr = (x) => cu(`a.${x}`);
  switch (a.t) {
    case 'pos': return cu(a.i > 0 ? 'a.pos' : 'a.posEnd', { verb, item, i: Math.abs(a.i) });
    case 'first': case 'last': return cu(`a.${a.t}`, { verb, attr: attr(a.a), val: valText(type, a.a, a.v) });
    case 'max': case 'min': return cu(`a.${a.t}`, { verb, attr: attr(a.a) });
    case 'ord': return cu('a.ord', { verb, order: cu(`o.${a.o}`) });
    case 'val': return cu('a.val', { verb, val: ringText(type, a.v) });
    case 'plus': return cu('a.plus', { verb, feat: cu(`fn.${a.f}`), k: a.k });
    case 'lidplus': case 'digplus': return cu(`a.${a.t}`, { verb, k: a.k });
    case 'only': return cu('a.only', { verb, attr: attr(a.a), val: valText(type, a.a, a.v) });
    case 'idx': return cu('a.idx', { verb, list: a.list.map((x) => ROMAN[x]).join(', ') });
    case 'flip': return cu('a.flip', { verb, i: ROMAN[a.i] });
    case 'invert': return cu('a.invert', { verb });
    case 'code': return cu('a.code', { verb, code: a.d.join(' · ') });
    case 'shift': case 'insd': case 'rev': return cu(`a.${a.t}`, { verb, k: a.k });
    case 'digit': return cu('a.digit', { verb, d: a.d });
    case 'any': return cu('a.any', { verb });
    default: return '';
  }
}

/** One fragment of the grimoire: a numbered rule (its lines, then →), "Otherwise", or the rune row. */
function fragHtml(f, { heardBy = '' } = {}) {
  if (f.row) return `<li class="u-frag row" data-key="uf-${esc(f.id)}"><span class="u-rn">${esc(cu('p.row', { row: '' }))}</span><span class="u-runerow">${f.row.map((r, i) => `<i title="${esc(cu(`v.${r}`))}">${i + 1}·${esc(cu(`v.${r}`))}</i>`).join('')}</span></li>`;
  const lines = f.c.map((c) => `<span class="u-cond">${esc(condText(f.type, c))}</span>`).join('');
  return `<li class="u-frag ${f.last ? 'other' : ''}" data-key="uf-${esc(f.id)}">${heardBy ? `<small class="u-heard">${esc(heardBy)}</small>` : ''}
    <span class="u-rn">${esc(f.last ? cu('p.otherwise') : cu('p.rule', { n: f.n }))}</span>${lines ? `<span class="u-conds">${lines}</span>` : ''}<span class="u-act">→ ${esc(actText(f.type, f.a))}</span></li>`;
}

/** The pages a player holds, grouped by seal, each page in rule order (the torn edges show where rules are missing). */
function grimoire(v, frags, UI, { heard = false } = {}) {
  if (!frags.length) return '';
  const byType = new Map();
  for (const f of frags) (byType.get(f.type) ?? byType.set(f.type, []).get(f.type)).push(f);
  const order = [...byType.keys()].sort((a, b) => sealName(a).localeCompare(sealName(b)));
  const open = UI.ui.upage && byType.has(UI.ui.upage) ? UI.ui.upage : null;
  const index = heard ? '' : `<nav class="u-index" data-key="uindex">${order.map((type) => `<button type="button" class="u-tab ${open === type ? 'on' : ''}" data-act="uPage" data-id="${type}" aria-pressed="${open === type}">${glyph('scroll')}<span>${esc(sealName(type))}</span><b>${byType.get(type).length}</b></button>`).join('')}</nav>`;
  const pages = order.filter((type) => !open || type === open).map((type) => {
    const list = byType.get(type).sort((a, b) => (a.row ? -1 : b.row ? 1 : a.n - b.n));
    return `<section class="u-page" data-key="upage-${type}"><header><i class="u-initial">${esc(sealName(type).replace(/^(The|Der|Die|Das|La|Le|Les|L’|El|Los|Las|Az|A)\s*/i, '').slice(0, 1).toUpperCase())}</i><b>${esc(sealName(type))}</b></header>
      <ol class="u-rules">${list.map((f) => fragHtml(f, { heardBy: heard ? rawName(v, f.by) : '' })).join('')}</ol></section>`;
  }).join('');
  return `${index}<p class="u-how small" data-key="uhow">${esc(cu('p.how'))}</p>${pages}`;
}

// ── The holder: the reliquary ──────────────────────────────────────────────
const draftOf = (UI, seal) => {
  const k = SEALS[seal.type].kind;
  const d = (UI.sel.uans ||= {})[seal.id];
  if (d !== undefined) return d;
  if (k === 'set') return seal.items.map((x) => !!x.on);
  if (k === 'code') return [seal.f.w1, seal.f.w2, seal.f.w3];
  if (k === 'seq') return [];
  return null;
};
/** What this phone has chosen on a seal so far, in words (so the Breaker can say it, and see it). */
function draftText(seal, d) {
  const k = SEALS[seal.type].kind;
  const item = cu(`${seal.type}.item`);
  if (k === 'pick') return d == null ? '' : cu('p.no', { item, i: d + 1 });
  if (k === 'seq') return d?.length ? d.map((i) => (seal.type === 'ouija' ? seal.items[i].letter : cu('p.no', { item, i: i + 1 }))).join(' → ') : '';
  if (k === 'ring') return d == null ? '' : ringText(seal.type, d);
  if (k === 'set') return d.map((x, i) => (x ? ROMAN[i + 1] : null)).filter(Boolean).join(' · ') || '—';
  if (k === 'code') return d.join(' · ');
  return '';
}
const draftReady = (seal, d) => {
  const k = SEALS[seal.type].kind;
  if (k === 'seq') return Array.isArray(d) && d.length === seal.items.length;
  if (k === 'set' || k === 'code') return Array.isArray(d);
  if (k === 'time') return true;
  return d != null;
};

/**
 * The strikes: one Death skull for each wrong move the table can afford; a wrong move marks the next one in blood.
 * When one skull is left, it pulses.
 */
function strikeRow(C, big = false) {
  const n = C.strikes, max = C.maxStrikes;
  const skulls = Array.from({ length: max }, (_, i) => `<i class="u-skull ${i < n ? 'hit' : ''} ${i === n - 1 ? 'new' : ''} ${n === max - 1 && i === max - 1 ? 'last' : ''}">${glyph('death')}</i>`).join('');
  return `<div class="u-strikes ${big ? 'big' : ''}" data-key="${big ? 'utvstrikes' : 'ustrikes'}" role="img" aria-label="${esc(th('Strikes: {n} of {m}', { n, m: max }))}">${big ? '' : `<small>${esc(t('Strikes'))}</small>`}<span class="u-skulls">${skulls}</span></div>`;
}

function reliquary(v, me, UI, { can = false } = {}) {
  const u = me?.u ?? {};
  if (!u.holder) return '';
  const open = u.seals.find((s) => s.id === UI.ui.useal && !s.broken) ?? u.seals.find((s) => !s.broken) ?? u.seals[0];
  const tiles = u.seals.map((s) => `<button type="button" class="u-tile ${s.id === open?.id ? 'on' : ''} ${s.broken ? 'broken' : ''}" data-act="uFocus" data-id="${s.id}" aria-pressed="${s.id === open?.id}" data-key="ut-${s.id}">
      ${sealArt(s, { cls: 'mini' })}<span>${esc(sealName(s.type))}</span>${s.broken ? waxSeal('s') : ''}</button>`).join('');
  const k = open ? SEALS[open.type].kind : null;
  const hint = { pick: t('Tap one, then break the seal.'), seq: t('Tap them in order, then break the seal.'), ring: t('Tap the mark to set, then break the seal.'), set: t('Tap to switch each one, then break the seal.'), code: t('Turn the wheels, then break the seal.'), time: t('Toll the bell at the right moment.') }[k] ?? '';
  const big = open ? `<section class="u-focus ${open.broken ? 'broken' : ''}" data-key="ufocus-${open.id}"><header><b>${esc(sealName(open.type))}</b>${open.broken ? `<em>${esc(t('Broken'))}</em>` : `<small>${esc(hint)}</small>`}</header>
      ${sealArt(open, { draft: draftOf(UI, open), act: can && !open.broken ? 'uDraft' : '', key: `uart-${open.id}` })}
      ${can && !open.broken && k !== 'time' ? `<p class="u-draft" data-key="udraft">${esc(t('Your move'))}: <b>${esc(draftText(open, draftOf(UI, open)) || '…')}</b></p>` : ''}</section>` : '';
  return `<div class="u-reliq" data-key="ureliq">${omensArt(u.omens)}<div class="u-tiles" data-key="utiles">${tiles}</div>${big}</div>`;
}

// ── Phone ──────────────────────────────────────────────────────────────────
export function curseMain(v, me, h) {
  const { S: UI, head } = h;
  const C = v.curse;
  if (!C) return head(v);
  const u = me?.u ?? {};
  const step = stepOf(v);
  const frags = u.frags ?? [];
  const tab = C.variant === 'fragments' && u.holder ? (UI.ui.utab ?? 'seals') : u.holder ? 'seals' : 'pages';
  const tabs = C.variant === 'fragments' && u.holder ? `<div class="seg u-tabs" role="tablist" data-key="utabs"><button role="tab" data-act="uTab" data-id="seals" aria-pressed="${tab === 'seals'}">${esc(t('My seals'))}</button><button role="tab" data-act="uTab" data-id="pages" aria-pressed="${tab === 'pages'}">${esc(t('My pages'))} · ${frags.length}</button></div>` : '';
  const strikes = strikeRow(C);
  let stage = '';
  if (step === 'BRIEF' || step === 'CURSE') {
    const lead = step === 'BRIEF'
      ? `<p class="small muted center-text" data-key="ubrief">${esc(u.holder ? t('Study your seals. The clock starts in a moment; nothing can be broken before.') : t('Sort your pages while you can. The clock starts in a moment.'))}</p>`
      : C.variant === 'curse' && !u.holder ? `<p class="small muted center-text" data-key="uwho">${esc(th('{name} holds the reliquary. Ask what they see; read what applies.', { name: rawName(v, C.breaker) }))}</p>` : '';
    const heard = u.heard?.length && tab === 'seals' ? `<section class="u-heardlist" data-key="uheard"><div class="rule">${esc(t('Read to you'))}</div>${grimoire(v, u.heard, UI, { heard: true })}</section>` : '';
    stage = `${tabs}${strikes}${lead}${tab === 'seals' ? `${reliquary(v, me, UI, { can: step === 'CURSE' })}${heard}` : `<div class="u-book" data-key="ubook">${grimoire(v, frags, UI) || `<p class="muted center-text">${esc(t('No pages.'))}</p>`}</div>`}`;
  } else if (step === 'END') {
    const r = C.results.at(-1);
    stage = r ? `<section class="u-result ${r.bound ? 'bound' : 'taken'}" data-key="ures-${r.round}">${reliquaryArt(r.bound, `uresrel-${r.round}`)}<span class="kicker">${esc(th('Curse {n} of {m}', { n: r.round, m: C.rounds }))}</span>
      <b>${esc(r.bound ? t('Bound') : t('Taken'))}</b><p>${esc(r.bound ? th('{s} seconds to spare.', { s: Math.ceil(r.left / 1000) }) : r.why === 'strikes' ? t('Too many wrong moves.') : t('The clock ran out.'))}</p></section>` : '';
  }
  return `${head(v)}${stage}`;
}

export function curseDock(v, h) {
  const { S: UI, btn } = h;
  const a = v.action || {};
  if (a.type !== 'useals') return [];
  const u = v.me?.u ?? {};
  const open = u.seals.find((s) => s.id === UI.ui.useal && !s.broken) ?? u.seals.find((s) => !s.broken);
  if (!open) return [];
  const kind = SEALS[open.type].kind;
  if (kind === 'time') return [btn(esc(t('Toll the bell')), 'uToll', 'btn-blood', false, 'utoll', `data-id="${open.id}"`)];
  const d = draftOf(UI, open);
  const parts = [];
  if (kind === 'seq' && d?.length) parts.push(btn(esc(t('Start again')), 'uClear', 'btn-ghost', false, 'uclear', `data-id="${open.id}"`));
  parts.push(btn(esc(t('Break the seal')), 'uAct', 'btn-solid', !draftReady(open, d), 'uact', `data-id="${open.id}"`));
  return parts;
}

export function curseActs(h) {
  const { S: UI, V, send, render, haptic } = h;
  const seal = (id) => V()?.me?.u?.seals?.find((s) => s.id === id);
  const focus = () => { const u = V()?.me?.u; return u?.seals?.find((s) => s.id === UI.ui.useal && !s.broken) ?? u?.seals?.find((s) => !s.broken); };
  return {
    uTab(el) { UI.ui.utab = el.dataset.id; render(); },
    uPage(el) { UI.ui.upage = UI.ui.upage === el.dataset.id ? null : el.dataset.id; haptic(4); render(); },
    uFocus(el) { UI.ui.useal = el.dataset.id; haptic(4); render(); },
    /** Compose the answer on the seal itself. */
    uDraft(el) {
      const s = focus();
      if (!s) return;
      const kind = SEALS[s.type].kind;
      const ans = (UI.sel.uans ||= {});
      const d = draftOf(UI, s);
      if (kind === 'pick') ans[s.id] = Number(el.dataset.i);
      else if (kind === 'ring') ans[s.id] = Number(el.dataset.v);
      else if (kind === 'seq') { const i = Number(el.dataset.i); ans[s.id] = d.includes(i) ? d : [...d, i]; }
      else if (kind === 'set') { const i = Number(el.dataset.i); ans[s.id] = d.map((x, k) => (k === i ? !x : x)); }
      else if (kind === 'code') { const w = Number(el.dataset.w); ans[s.id] = d.map((x, k) => (k === w ? (x + Number(el.dataset.d) + 10) % 10 : x)); }
      haptic(6); render();
    },
    uClear(el) { (UI.sel.uans ||= {})[el.dataset.id] = []; render(); },
    async uAct(el) {
      const s = seal(el.dataset.id);
      if (!s) return;
      const d = draftOf(UI, s);
      if (!draftReady(s, d)) return;
      haptic([10, 30, 10]);
      await send('u.act', { seal: s.id, ans: d }, { quiet: true });
      if (UI.sel.uans) delete UI.sel.uans[s.id];
      render();
    },
    async uToll(el) { haptic([20, 40, 20]); await send('u.act', { seal: el.dataset.id }, { quiet: true }); },
    uSet(el) { send('host.settings', { u: { [el.dataset.id]: Number(el.value) } }, { quiet: true }); },
  };
}
export const CURSE_QUIET = ['uTab', 'uPage', 'uFocus', 'uDraft', 'uClear'];

// ── Scenes ─────────────────────────────────────────────────────────────────
export function curseMoment(l, v, h = {}) {
  // The Curse: before each curse the lottery wheel picks who holds the reliquary.
  if (l.ev === 'u-start' && l.breaker && l.order) {
    const order = l.order.map((id) => ({ id, name: rawName(v, id), av: v.players.find((p) => p.id === id)?.avatar ?? null }));
    return [{ type: 'mlottery', order, leader: l.breaker, leaderName: rawName(v, l.breaker), idx: l.order.indexOf(l.breaker), spins: l.spins ?? 2, sound: null,
      kickerText: th('Curse {n} of {m}', { n: l.round, m: v.curse?.rounds ?? l.round }), titleText: t('Who holds the reliquary?'), resultText: '{name} holds the reliquary' }];
  }
  // Mid-curse there are no scenes (the clock is running): a seal breaking and a strike are heard, not shown.
  if (l.ev === 'u-break') { h.sound?.('approve'); return null; }
  if (l.ev === 'u-strike') { h.sound?.('crack'); return null; }
  if (l.ev === 'u-start') return { type: 'ustart', round: l.round, breaker: l.breaker, seals: l.seals, sound: 'lowBell' };
  if (l.ev === 'u-end') return { type: 'uend', round: l.round, bound: !!l.bound, left: l.left, why: l.why, breaker: l.breaker, cls: l.bound ? 'bound' : 'taken', sound: l.bound ? 'missionOk' : 'missionFail' };
  return null;
}
export const U_MOMENT_TIME = { ustart: 5600, uend: 6400 };

export function curseMomentHtml(m, h) {
  const { letters, V } = h;
  const v = V();
  const C = v?.curse;
  if (!C) return '';
  if (m.type === 'ustart') {
    return `<div class="m-art u-mart">${emblem('curse')}</div><span class="kicker">${esc(th('Curse {n} of {m}', { n: m.round, m: C.rounds }))}</span>
      <h1 class="m-title">${letters(C.variant === 'curse' ? rawName(v, m.breaker) : t('Every hand'))}</h1>
      <p class="m-sub">${esc(C.variant === 'curse' ? th('The reliquary · seals: {n}', { n: m.seals }) : th('Seals at the table: {n}', { n: m.seals }))}</p>`;
  }
  // The reliquary itself: flung open in light, or shaken, cracked and chained while the ink rises.
  return `${reliquaryArt(m.bound, `urel-${m.round}`)}<span class="kicker">${esc(th('Curse {n} of {m}', { n: m.round, m: C.rounds }))}</span>
    <h1 class="m-title ${m.bound ? '' : 'blood'}">${letters(m.bound ? t('Bound') : t('Taken'))}</h1>
    ${m.bound ? `<b class="u-bigtime">${Math.floor(Math.ceil((m.left ?? 0) / 1000) / 60)}:${String(Math.ceil((m.left ?? 0) / 1000) % 60).padStart(2, '0')}</b>` : ''}
    <p class="m-sub">${esc(m.bound ? th('{s} seconds to spare.', { s: Math.ceil((m.left ?? 0) / 1000) }) : m.why === 'strikes' ? t('Too many wrong moves.') : t('The clock ran out.'))}</p>`;
}

// ── Lobby ──────────────────────────────────────────────────────────────────
export function explainerHtml(v = null) {
  const frag = (v?.mode ?? v) === 'fragments';
  return frag
    ? explainer(t('How Fragmented Curse works'), [
      ['curse', t('Seals in every hand'), t('Everyone keeps a small reliquary with a few seals of their own. Only you see yours.')],
      ['scroll', t('Pages for someone else'), t('Your torn pages of the grimoire never concern your own seals. Someone else holds yours.')],
      ['whispers', t('Everyone talks at once'), t('Describe your seals, find who holds their pages, and read yours to whoever needs them. Rules are checked in order; the first that fully applies is the one.')],
      ['hourglass', t('One clock for the table'), t('A wrong move is a strike and costs a fifth of the time left. Too many strikes, or the clock, and the curse wins.')],
    ], glyph, 'uexplain')
    : explainer(t('How The Curse works'), [
      ['necro', t('One Breaker'), t('Each curse, one player holds the reliquary: its seals, its moon, its candles, its inscription. Only their phone shows it.')],
      ['scroll', t('A torn grimoire'), t('Everyone else holds pages of the book: true, but mostly about other seals, or rules that do not apply.')],
      ['whispers', t('Describe, find, read'), t('The Breaker says what they see; the readers find the page and check its rules in order. The first rule whose every line holds is the one.')],
      ['hourglass', t('Before the clock'), t('Break every seal in time. A wrong move is a strike: the clock loses a fifth, and three strikes lose the box.')],
    ], glyph, 'uexplain');
}

export function curseLobbyDeck(v, isHost, h) {
  const n = v.players.length;
  const frag = v.mode === 'fragments';
  const s = { rounds: 3, minutes: 0, seals: 0, each: 0, ...(v.settings.u ?? {}) };
  // Seals and minutes default to "recommended", which follows the table as people join; the host can pin either.
  const rec = uRecommend(frag ? 'fragments' : 'curse', Math.max(2, n));
  const { minEach, maxEach } = uLimits(Math.max(2, n));
  const recSeals = frag ? rec.each : rec.seals;
  const label = (key, x) => (x ? String(x) : th('Recommended ({k})', { k: key === 'minutes' ? rec.minutes : recSeals }));
  const off = (key, x) => key === 'each' && x && (x < minEach || x > maxEach);
  const sel = (key, value, opts) => `<select class="input lang-select" data-act-change="uSet" data-id="${key}">${opts.map((x) => `<option value="${x}" ${Number(value) === x ? 'selected' : ''} ${off(key, x) ? 'disabled' : ''}>${esc(label(key, x))}</option>`).join('')}</select>`;
  const recLine = th(frag ? 'Recommended at this table: {s} seals in each hand, {m} minutes a curse.' : 'Recommended at this table: {s} seals on the reliquary, {m} minutes a curse.', { s: recSeals, m: rec.minutes });
  const two = n === 2 ? `<p class="small u-two" data-key="utwo">${esc(frag ? t('A table of two: three seals or more each, and each of you holds every page the other needs.') : t('A table of two: one of you breaks the seals; the other holds the whole grimoire, padded with far more pages that do not apply.'))}</p>` : '';
  return `${explainerHtml(v)}
    <section class="lobby-deck" data-key="udeck">
    <div class="rule lstep">${t(n === 1 ? 'The deck · {n} player' : 'The deck · {n} players', { n })}</div>
    <p class="small muted">${n >= 2 ? esc(th('{n} kinds of seal, and a new grimoire every game.', { n: Object.keys(SEALS).length })) : esc(t('Seat 2 to 10 players.'))}</p>
    <div class="u-sampler" data-key="usampler">${['clock', 'threads', 'ouija'].map((type, i) => sealArt(SAMPLES[i], { cls: 'mini' })).join('')}</div>
    ${n >= 2 ? `<p class="small u-rec" data-key="urec">${esc(recLine)}</p>${two}` : ''}
    ${settingRow(isHost, t('Curses'), t('How many reliquaries the table faces.'), sel('rounds', s.rounds, [1, 2, 3, 4, 5]), String(s.rounds))}
    ${frag
    ? settingRow(isHost, t('Seals in each hand'), n <= 2 ? t('At least three each at a table of two.') : th('At most {k} each at this table.', { k: maxEach }), sel('each', s.each, [0, 2, 3, 4, 5]), label('each', s.each))
    : settingRow(isHost, t('Seals on the reliquary'), t('More seals, more pages to find.'), sel('seals', s.seals, [0, 3, 4, 5, 6, 7, 8]), label('seals', s.seals))}
    ${settingRow(isHost, t('Minutes on the clock'), t('For each curse.'), sel('minutes', s.minutes, [0, 3, 4, 5, 6, 7, 8, 10]), label('minutes', s.minutes))}
    ${h.music ?? ''}
  </section>`;
}
/** Three seals for the lobby's sampler. */
const SAMPLES = [
  { id: 'smp0', type: 'clock', items: [], f: { hour: 4, quarter: '30' } },
  { id: 'smp1', type: 'threads', items: [{ colour: 'red' }, { colour: 'black' }, { colour: 'gold' }, { colour: 'white' }], f: {} },
  { id: 'smp2', type: 'ouija', items: [{ letter: 'M' }, { letter: 'O' }, { letter: 'R' }], f: {} },
];

// ── End ────────────────────────────────────────────────────────────────────
export const curseTitle = (v) => { const o = v.curse?.outcome; return o ? (o.bound * 2 >= o.of ? t('The curses are bound') : t('The curse prevails')) : t('The End'); };

export function curseEndHtml(v) {
  const C = v.curse;
  if (!C?.outcome) return '';
  const back = v.deadline ? `<p class="center-text small muted">${t('Back to the lobby in')} <b class="clock" data-clock></b></p>` : '';
  const rows = C.results.map((r) => `<li class="${r.bound ? 'bound' : 'taken'}">${C.variant === 'curse' ? disc(v, r.breaker, 'xs') : glyph('curse')}<b>${esc(th('Curse {n}', { n: r.round }))}</b>
    <span>${esc(r.bound ? th('Bound · {s} s to spare', { s: Math.ceil(r.left / 1000) }) : r.why === 'strikes' ? t('Taken · too many strikes') : t('Taken · the clock ran out'))}</span></li>`).join('');
  return `${back}<section data-key="uhist"><div class="rule">${t('Every curse')}</div><ol class="u-hist">${rows}</ol></section>`;
}

// ── TV ─────────────────────────────────────────────────────────────────────
function curseNow(v) {
  const C = v.curse;
  const step = stepOf(v);
  const k = th('Curse {n} of {m}', { n: C.round, m: C.rounds });
  const holder = C.variant === 'curse' ? rawName(v, C.breaker) : '';
  switch (step) {
    case 'BRIEF': return { kicker: k, title: esc(C.variant === 'curse' ? th('{name} holds the reliquary', { name: holder }) : t('Every hand holds seals')), line: esc(t('The clock starts in a moment.')), herald: C.variant === 'curse' ? t('Readers: sort your pages. Breaker: study the seals.') : t('Study your seals and sort your pages.') };
    case 'CURSE': return { kicker: k, title: esc(th('Seals broken · {done}/{total}', v.progress ?? { done: 0, total: 0 })), line: esc(th('Strikes: {n} of {m}', { n: C.strikes, m: C.maxStrikes })), herald: C.variant === 'curse' ? th('Talk to {name}. Read what applies, in order.', { name: holder }) : t('Describe your seals; read your pages.'), tone: C.strikes ? 'red' : '' };
    case 'END': { const r = C.results.at(-1); return { kicker: k, title: esc(r?.bound ? t('Bound') : t('Taken')), line: esc(r?.bound ? th('{s} seconds to spare.', { s: Math.ceil(r.left / 1000) }) : ''), herald: C.round >= C.rounds ? t('The last curse. The verdict follows.') : t('The next curse follows.') }; }
    case null: return { kicker: t('The end'), title: '', line: '', herald: t('The host chooses: again, or another game.') };
    default: return { title: '', line: '', herald: '' };
  }
}

export function curseBoard(v, h) {
  const { ring } = h;
  const C = v.curse;
  if (!C) return '';
  const now = curseNow(v);
  const ended = v.phase === 'ENDED';
  const results = `<ol class="u-tvres" data-key="utvres">${C.results.map((r) => `<li class="${r.bound ? 'bound' : 'taken'}"><b>${esc(th('Curse {n}', { n: r.round }))}</b><span>${esc(r.bound ? t('Bound') : t('Taken'))}</span></li>`).join('')}</ol>`;
  if (ended) {
    return tvFrame(v, h, { stage: `<div class="u-tvend">${reliquaryArt(!!(C.outcome && C.outcome.bound * 2 >= C.outcome.of), 'utvrel')}<b>${esc(curseTitle(v))}</b>${results}</div>`, ledger: nowCard({ ...now, title: '' }), herald: now.herald, key: 'board-u', cls: 'uboard is-ended' });
  }
  // The clock is the hero; the seals are emblems only (whole or broken), by who holds them.
  const holders = [...new Set(C.seals.map((s) => s.holder))];
  const sealRow = (pid) => `<li data-key="utvh-${pid}">${disc(v, pid, 'sm')}<b>${pname(v, pid)}</b><span>${C.seals.filter((s) => s.holder === pid).map((s) => `<i class="u-tvseal ${s.broken ? 'broken' : ''}" title="${esc(sealName(s.type))}">${glyph(s.broken ? 'check' : 'curse')}<small>${esc(sealName(s.type))}</small></i>`).join('')}</span></li>`;
  const clock = `<div class="u-tvclock ${C.strikes ? 'quick' : ''}" data-key="utvclock"><svg viewBox="0 0 100 100" aria-hidden="true" data-ringfuse><circle class="trk" cx="50" cy="50" r="46"/><circle class="burn" cx="50" cy="50" r="46" pathLength="100"/></svg>
    <b class="clock" data-clock></b>${strikeRow(C, true)}</div>`;
  const stage = `<div class="u-tvstage">${clock}<ul class="u-tvseals" data-key="utvseals">${holders.map(sealRow).join('')}</ul></div>`;
  const ledger = `${nowCard(now)}${C.results.length ? panel(t('Curses'), results, 'utvres-p') : ''}`;
  return tvFrame(v, h, { stage, ledger, herald: now.herald, key: 'board-u', cls: 'uboard' });
}
