// Dead Set: The Ritual — the client (phones, TV, scenes, lobby, end). See RITUAL.md.
//
// Runes are carved stones, each with its own sigil and a faint tint so a table can tell them apart at a glance.
// Every rite the recipe is etched into three sockets on a round altar; the chosen three stand over it in gilt, lay
// their stones face down, and the stones turn together: they glow when the recipe holds, and the wrong ones crack.
// Held rites light candles, broken ones crack seals. The table of hands (what each player claims to hold, and the
// rites they were part of) is the evidence everyone argues over; who laid which stone stays hidden until the end.

import { tvFrame, nowCard, panel } from './tvframe.js';
import { glyph } from './icons.js';
import { emblem } from './emblems.js';
import { t, th, tp, tm, list, setNamer } from './i18n.js';
import { esc, rawName, pname, disc, doNow, explainer, waiting } from './kit.js';

export const isRitualPhase = (ph) => typeof ph === 'string' && ph.startsWith('RI_');
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const rom = (n) => ROMAN[n] ?? String(n);

const RUNE_EMB = { SUN: 'sun', MOON: 'moon', KEY: 'key', ASH: 'smoke', VEIL: 'veiled', STAR: 'star' };
export const runeName = (r) => ({ SUN: t('Sun'), MOON: t('Moon'), KEY: t('Key'), ASH: t('Ash'), VEIL: t('Veil'), STAR: t('Star') }[r] ?? String(r));
setNamer('runes', (v) => list((Array.isArray(v) ? v : [v]).map(runeName)));
setNamer('rune', (v) => runeName(v));

// ── Pieces ─────────────────────────────────────────────────────────────────
/** A carved rune stone. `down` shows its back (a laid stone, still hidden). */
export function stone(r, { cls = '', key = '', label = true, down = false, style = '' } = {}) {
  if (down) return `<span class="ri-stone down ${cls}" ${key ? `data-key="${key}"` : ''} ${style ? `style="${style}"` : ''} aria-label="${esc(t('A stone, face down'))}"><i class="rs-sig" aria-hidden="true"></i></span>`;
  return `<span class="ri-stone ${cls}" data-rune="${esc(r)}" ${key ? `data-key="${key}"` : ''} ${style ? `style="${style}"` : ''} role="img" aria-label="${esc(runeName(r))}">${emblem(RUNE_EMB[r] ?? 'star')}${label ? `<small>${esc(runeName(r))}</small>` : ''}</span>`;
}
const chip = (r) => `<span class="ri-chip" data-rune="${esc(r)}" title="${esc(runeName(r))}">${emblem(RUNE_EMB[r] ?? 'star')}</span>`;

/** The recipe, etched in three sockets; filled with stones when given (the turned stones, with the wrong ones). */
function sockets(R, { stones = null, wrong = null, down = 0, key = 'risockets', cls = '' } = {}) {
  return `<div class="ri-sockets ${cls}" data-key="${key}" role="list" aria-label="${esc(t('The recipe'))}">${R.recipe.map((r, i) => {
    const s = stones?.[i];
    const bad = wrong?.[i];
    const inner = s ? stone(s, { cls: `turned ${bad ? 'wrong' : 'right'}`, style: `--i:${i}` }) : i < down ? stone(null, { down: true, cls: 'laid', style: `--i:${i}` }) : '';
    return `<span class="ri-socket ${s ? 'full' : ''} ${bad ? 'bad' : ''}" role="listitem" data-rune="${esc(r)}"><span class="rk-etch" aria-hidden="true">${emblem(RUNE_EMB[r] ?? 'star')}</span><small>${esc(runeName(r))}</small>${inner}${bad ? '<i class="ri-crack" aria-hidden="true"></i>' : ''}</span>`;
  }).join('')}</div>`;
}

const candleSvg = (lit) => `<svg class="ri-candle ${lit ? 'lit' : ''}" viewBox="0 0 24 48" aria-hidden="true"><path class="fl" d="M12 3c3 5 4 8 0 13-4-5-3-8 0-13z"/><rect class="wx" x="7" y="18" width="10" height="26" rx="2"/><path class="wk" d="M12 16v3"/></svg>`;
const crackSvg = (on) => `<svg class="ri-seal ${on ? 'on' : ''}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><path d="M20 3l-3 9 5 5-6 6 4 6-3 8"/></svg>`;

/** Held rites (three candles) against broken ones (two or three seals). */
function riteTrack(R, { key = 'ritrack', tv = false } = {}) {
  const breaks = R.breaks ?? 3;
  return `<div class="ri-track ${tv ? 'tv' : ''}" data-key="${key}">
    <span class="rt-side held" role="img" aria-label="${esc(th('Held: {n} of {m}', { n: R.score.S, m: 3 }))}">${[0, 1, 2].map((i) => candleSvg(i < R.score.S)).join('')}<small>${esc(t('Held'))}</small></span>
    <span class="rt-side broken" role="img" aria-label="${esc(th('Broken: {n} of {m}', { n: R.score.F, m: breaks }))}"><small>${esc(t('Broken'))}</small>${Array.from({ length: breaks }, (_, i) => crackSvg(i < R.score.F)).join('')}</span>
  </div>`;
}

/** What each player has been part of: a candle per held rite, a crack per broken one. */
function history(R, pid) {
  const rs = R.results.filter((r) => r.trio.includes(pid));
  if (!rs.length) return '';
  return `<span class="ri-hist" aria-label="${esc(th('Held: {a} · broken: {b}', { a: rs.filter((r) => r.success).length, b: rs.filter((r) => !r.success).length }))}">${rs.map((r) => `<i class="${r.success ? 'ok' : 'bad'}"></i>`).join('')}</span>`;
}

/** The table of hands: every seat, what they claim to hold, what they were part of. Selectable for the Conductor. */
function hands(v, R, { sel = null, act = '', key = 'rihands', me = null } = {}) {
  return `<ul class="ri-hands ${act ? 'pickable' : ''}" data-key="${key}">${R.order.map((pid, i) => {
    const c = R.claims[pid];
    const on = sel?.includes(pid);
    const inner = `${disc(v, pid, 'sm')}<b>${pname(v, pid)}${pid === me ? ` <small>${esc(t('you'))}</small>` : ''}</b>
      <span class="rh-claim">${c ? c.map(chip).join('') : `<em>${esc(t('no claim'))}</em>`}</span>${history(R, pid)}
      ${pid === R.conductor ? `<span class="rh-cond" title="${esc(t('Conductor'))}">${emblem('bell')}</span>` : ''}`;
    return act
      ? `<li style="--i:${i}" data-key="${key}-${pid}"><button class="rh-row ${on ? 'on' : ''}" data-act="${act}" data-id="${pid}" aria-pressed="${!!on}">${inner}</button></li>`
      : `<li style="--i:${i}" class="${R.pick?.includes(pid) ? 'chosen' : ''}" data-key="${key}-${pid}"><span class="rh-row">${inner}</span></li>`;
  }).join('')}</ul>`;
}

/** The record of rites so far: who conducted, the three, the stones as they turned. */
function record(v, R, { key = 'rirec', open = false, secrets = false, bare = false } = {}) {
  if (!R.results.length) return '';
  const rows = R.results.map((r) => `<li class="${r.success ? 'held' : 'broken'}" data-key="${key}-${r.rite}">
    <span class="rl-n">${rom(r.rite)}</span>
    <span class="rl-trio">${r.trio.map((pid) => `<span class="rl-who">${disc(v, pid, 'xs')}<small>${pname(v, pid)}${secrets && r.lays ? ` · ${esc(runeName(r.lays[pid]?.rune))}${r.lays[pid]?.corrupt ? ' ✶' : ''}` : ''}</small></span>`).join('')}</span>
    <span class="rl-stones">${r.stones.map((s, i) => `<i class="${r.wrong[i] ? 'bad' : ''}">${chip(s)}</i>`).join('')}</span>
    <b class="rl-res">${esc(r.success ? t('Held') : t('Broken'))}</b></li>`).join('');
  const body = `<ol class="ri-record">${rows}</ol>`;
  if (bare) return body;
  return open ? `<section data-key="${key}"><div class="rule">${esc(t('The rites so far'))}</div>${body}</section>` : `<details class="more" data-key="${key}"><summary>${esc(t('The rites so far'))}</summary>${body}</details>`;
}

const band = (R) => `<div class="ri-band" data-key="riband"><span class="kicker">${esc(th('Rite {n}', { n: rom(R.rite) }))}</span>${riteTrack(R)}</div>`;

// ── Phone ──────────────────────────────────────────────────────────────────
export function ritualMain(v, me, h) {
  const { S: UI, head, chips } = h;
  const R = v.ritual;
  if (!R) return head(v);
  const a = v.action || {};
  const mine = me?.r ?? {};
  const id = me?.id;
  if (UI.sel.rphase !== v.phaseId) {
    UI.sel.rphase = v.phaseId;
    UI.sel.rpick = a.type === 'rpick' ? (R.pick ?? []) : [];
    UI.sel.rlay = a.lay ? (a.lay.corrupt ? `c:${a.lay.rune}` : a.lay.rune) : null;
  }
  if (UI.sel.rrite !== R.rite) { UI.sel.rrite = R.rite; UI.sel.rclaim = null; UI.ui.rcorrupt = false; }
  let stage = '';
  switch (v.phase) {
    case 'RI_ROLES': {
      const open = !!UI.ui.rflip?.[v.phaseId];
      const cult = !!mine.cultist;
      const mates = (mine.mates ?? []).map((pid) => rawName(v, pid));
      const face = cult
        ? `<span class="rl-emb">${emblem('cult')}</span><span class="kicker">${esc(t('Your allegiance'))}</span><h2>${esc(t('Cultist'))}</h2>
           <p>${esc(R.breaks === 2 ? t('Open the gate: break two rites. Get chosen, and lay a stone the rite does not need.') : t('Open the gate: break three rites. Get chosen, and lay a stone the rite does not need.'))}</p>
           <p class="rl-mates">${esc(mates.length ? th('Your fellow Cultist: {names}.', { names: mates }) : t('You serve the other side alone.'))}</p>
           <p class="rl-power">${emblem('curse')}<span>${esc(t('Once per game you may corrupt your stone into any rune.'))}</span></p>`
        : `<span class="rl-emb">${emblem('living')}</span><span class="kicker">${esc(t('Your allegiance'))}</span><h2>${esc(t('The Living'))}</h2>
           <p>${esc(t('Close the gate: three rites must hold. Find the hands that hold the recipe.'))}</p>
           <p class="rl-mates">${esc(R.cultists === 1 ? t('One of you is a Cultist, and lies.') : th('Cultists among you: {n}. They lie.', { n: R.cultists }))}</p>`;
      stage = `${doNow(esc(open ? (a.done ? t('Ready') : t('Remember it, then tap I have seen it')) : t('Shield your screen')), esc(open ? t('Tap the card to cover it again.') : t('Tap the card to see your allegiance.')))}
        <button class="ri-role ${open ? 'open' : ''} ${cult ? 'cult' : 'living'}" data-act="rFlip" data-key="rirole" aria-pressed="${open}">
          <span class="rl-back" aria-hidden="true">${emblem('star')}<small>${esc(t('Tap to look'))}</small></span>
          <span class="rl-face">${open ? face : ''}</span>
        </button>
        ${a.done ? waiting(v) : ''}`;
      break;
    }
    case 'RI_COUNCIL': case 'RI_PICK': {
      const cond = R.conductor === id;
      const sel = UI.sel.rpick ?? [];
      const title = cond ? (a.final ? t('Choose three hands, now') : t('You conduct this rite')) : th('{a} conducts this rite', { a: rawName(v, R.conductor) });
      const hint = cond ? t('Listen to the claims, then choose the three who can lay the recipe between them. You may choose yourself.')
        : v.phase === 'RI_PICK' ? t('The council is over. The Conductor chooses.') : t('Say what you hold. Help the Conductor find three hands that can lay the recipe.');
      stage = `${band(R)}${doNow(esc(title), esc(hint), cond ? 'ri-cond' : '')}
        <section class="ri-altarbar" data-key="rialtar"><span class="kicker">${esc(t('The recipe'))}</span>${sockets(R)}</section>
        ${myHand(R, mine)}
        ${claimCard(v, R, mine, UI)}
        <div class="rule">${esc(cond ? th('Choose three · {k} chosen', { k: sel.length }) : t('The table of hands'))}</div>
        ${hands(v, R, { sel: cond ? sel : null, act: cond ? 'rPick' : '', me: id })}
        ${record(v, R)}`;
      break;
    }
    case 'RI_LAY': {
      const inTrio = R.pick.includes(id);
      if (!inTrio) {
        stage = `${band(R)}${doNow(esc(th('{names} lay the stones', { names: R.pick.map((pid) => rawName(v, pid)) })), esc(t('Watch the altar. Whom would you trust with the next rite?')))}
          <section class="ri-altarbar" data-key="rialtar"><span class="kicker">${esc(th('Stones laid: {n} of {m}', { n: R.laid ?? 0, m: 3 }))}</span>${sockets(R, { down: R.laid ?? 0 })}</section>
          ${trioRow(v, R)}
          ${myHand(R, mine)}
          ${record(v, R)}`;
        break;
      }
      const pick = UI.sel.rlay;
      const corrupting = !!UI.ui.rcorrupt || String(pick ?? '').startsWith('c:');
      const runes = mine.hand ?? [];
      const opts = runes.map((r) => `<button class="ri-opt ${pick === r ? 'on' : ''} ${R.recipe.includes(r) ? 'wanted' : ''}" data-act="rLayPick" data-id="${r}" aria-pressed="${pick === r}">${stone(r)}<small>${esc(R.recipe.includes(r) ? t('in the recipe') : t('not in the recipe'))}</small></button>`).join('');
      const corrupt = a.corrupt ? `<section class="ri-corrupt ${corrupting ? 'open' : ''}" data-key="ricorrupt">
          <button class="ri-ctoggle" data-act="rCorrupt" aria-expanded="${corrupting}">${emblem('curse')}<span><b>${esc(t('Corrupt your stone'))}</b><small>${esc(t('Once per game: lay any rune, held or not.'))}</small></span></button>
          ${corrupting ? `<div class="ri-cgrid" style="--cols:${R.kinds.length > 5 ? 3 : 5}">${R.kinds.map((r) => `<button class="ri-opt sm ${pick === `c:${r}` ? 'on' : ''}" data-act="rLayPick" data-id="c:${r}" aria-pressed="${pick === `c:${r}`}">${stone(r)}</button>`).join('')}</div>` : ''}
        </section>` : '';
      stage = `${band(R)}${doNow(esc(t('Lay your stone')), esc(t('Face down. The three stones are shuffled before they turn, so nobody sees whose is whose.')))}
        <section class="ri-altarbar" data-key="rialtar"><span class="kicker">${esc(t('The recipe'))}</span>${sockets(R, { down: R.laid ?? 0 })}</section>
        <div class="ri-opts" role="radiogroup" aria-label="${esc(t('Your stone'))}" data-key="riopts">${opts}</div>
        ${corrupt}
        ${a.lay ? waiting(v) : ''}`;
      break;
    }
    case 'RI_RESULT': {
      const r = R.results.at(-1);
      if (!r) break;
      const bad = r.wrong.filter(Boolean).length;
      const was = r.trio.includes(id);
      const title = r.success ? th('Rite {n} holds', { n: rom(r.rite) }) : th('Rite {n} breaks', { n: rom(r.rite) });
      const hint = r.success ? t('The recipe was laid exactly. A candle is lit.') : bad ? tp('One stone did not belong.', '{n} stones did not belong.', bad, { n: bad }) : t('A stone was doubled.');
      stage = `${band(R)}${doNow(esc(title), esc(hint), r.success ? 'ri-held' : 'ri-broke')}
        <section class="ri-altarbar result ${r.success ? 'held' : 'broken'}" data-key="riresult-${r.rite}"><span class="kicker">${esc(t('The stones, shuffled'))}</span>${sockets({ ...R, recipe: r.recipe }, { stones: r.stones, wrong: r.wrong, key: `rires-${r.rite}` })}</section>
        ${trioRow(v, R, r.trio)}
        ${was ? `<p class="small muted center-text" data-key="riwas">${esc(t('You laid one of these. Only you know which.'))}</p>` : ''}
        <div class="rule">${esc(t('The table of hands'))}</div>
        ${hands(v, R, { me: id })}
        ${record(v, R)}`;
      break;
    }
    default: break;
  }
  return `${head(v)}${stage}${chips ? chips(v) : ''}`;
}

function myHand(R, mine) {
  const runes = mine.hand ?? [];
  if (!runes.length) return '';
  return `<section class="ri-mine" data-key="rimine"><span class="kicker">${esc(t('Your runes'))}</span>
    <div class="rm-stones">${runes.map((r) => stone(r, { cls: R.recipe.includes(r) ? 'wanted' : 'idle' })).join('')}</div>
    ${mine.cultist ? `<small class="rm-note">${emblem('cult')}${esc(mine.corrupt ? t('Cultist · your corruption is unused') : t('Cultist · your corruption is spent'))}</small>` : ''}</section>`;
}

function claimCard(v, R, mine, UI) {
  const editing = UI.sel.rclaim != null;
  const cur = mine.claim;
  if (!editing) {
    return `<section class="ri-claim" data-key="riclaim"><span class="kicker">${esc(t('Your claim on the TV'))}</span>
      <span class="rc-now">${cur ? cur.map((r) => stone(r, { cls: 'sm' })).join('') : `<em>${esc(t('Nothing claimed yet. Say what you hold, true or not.'))}</em>`}</span>
      <button class="btn btn-sm" data-act="rClaimEdit">${esc(cur ? t('Change') : t('Claim'))}</button></section>`;
  }
  const sel = UI.sel.rclaim;
  return `<section class="ri-claim editing" data-key="riclaim"><span class="kicker">${esc(t('Claim two runes'))}</span>
    <div class="ri-cgrid" style="--cols:${R.kinds.length > 5 ? 3 : 5}">${R.kinds.map((r) => `<button class="ri-opt sm ${sel.includes(r) ? 'on' : ''} ${(mine.hand ?? []).includes(r) ? 'mine' : ''}" data-act="rClaimPick" data-id="${r}" aria-pressed="${sel.includes(r)}">${stone(r)}</button>`).join('')}</div>
    <div class="rc-btns">${cur ? `<button class="btn btn-sm btn-ghost" data-act="rClaimClear">${esc(t('Withdraw'))}</button>` : ''}<button class="btn btn-sm btn-ghost" data-act="rClaimCancel">${esc(t('Cancel'))}</button><button class="btn btn-sm btn-solid" data-act="rClaimPost" ${sel.length === 2 ? '' : 'disabled'}>${esc(t('Post'))}</button></div></section>`;
}

/** The three over the altar, with gilt halos (and, while they lay, a mark on those who have). */
function trioRow(v, R, trio = R.pick) {
  if (!trio?.length) return '';
  return `<ul class="ri-trio" data-key="ritrio">${trio.map((pid, i) => `<li style="--i:${i}" data-key="ritrio-${pid}">${disc(v, pid)}<b>${pname(v, pid)}</b></li>`).join('')}</ul>`;
}

export function ritualDock(v, h) {
  const { S: UI, btn, commitBtn, sealedNote } = h;
  const a = v.action || {};
  const R = v.ritual;
  switch (a.type) {
    case 'rack': return a.done ? [] : [btn(t('I have seen it'), 'rAck', `btn-solid ${UI.ui.rflip?.[v.phaseId] ? '' : 'ri-late'}`)];
    case 'rpick': {
      const sel = UI.sel.rpick ?? [];
      if (sel.length !== 3) return [`<span class="dock-note" data-key="ridn">${esc(th('Choose three hands · {k} chosen', { k: sel.length }))}</span>`];
      return [commitBtn('', 'rChoose', th('Choose {names}', { names: R.order.filter((pid) => sel.includes(pid)).map((pid) => rawName(v, pid)) }), { cls: 'ri-choose' })];
    }
    case 'rlay': {
      const pick = UI.sel.rlay;
      const cur = a.lay ? (a.lay.corrupt ? `c:${a.lay.rune}` : a.lay.rune) : null;
      if (cur && pick === cur) return [sealedNote(a.lay.corrupt ? th('Laid, corrupted: {rune} · you can change it until all three are in', { rune: a.lay.rune }) : th('Laid: {rune} · you can change it until all three are in', { rune: a.lay.rune }), 'risealed')];
      if (!pick) return [`<span class="dock-note" data-key="ridn">${esc(t('Choose the stone you lay'))}</span>`];
      const corrupt = pick.startsWith('c:');
      const rune = corrupt ? pick.slice(2) : pick;
      return [commitBtn('secret', 'rLay', corrupt ? th('Lay, corrupted: {rune}', { rune }) : th('Lay: {rune}', { rune }), { cls: corrupt ? 'ri-corrupting' : '' })];
    }
    default: return [];
  }
}

export function ritualActs(h) {
  const { S: UI, V, send, render, haptic, sound } = h;
  return {
    rFlip() { const id = V().phaseId; (UI.ui.rflip ||= {})[id] = !UI.ui.rflip[id]; haptic(10); sound?.play?.(UI.ui.rflip[id] ? 'reveal' : 'tap'); render(); },
    async rAck() { await send('r.ack', {}); },
    rClaimEdit() { UI.sel.rclaim = [...(V().me?.r?.claim ?? V().me?.r?.hand ?? [])]; render(); },
    rClaimCancel() { UI.sel.rclaim = null; render(); },
    rClaimPick(el) {
      const r = el.dataset.id; const s = UI.sel.rclaim ?? [];
      UI.sel.rclaim = s.includes(r) ? s.filter((x) => x !== r) : [...s, r].slice(-2);
      haptic(6); render();
    },
    async rClaimPost() { const s = UI.sel.rclaim; if (s?.length === 2 && await send('r.claim', { runes: s })) { UI.sel.rclaim = null; render(); } },
    async rClaimClear() { if (await send('r.claim', { runes: [] })) { UI.sel.rclaim = null; render(); } },
    rPick(el) {
      const pid = el.dataset.id; const s = UI.sel.rpick ?? [];
      UI.sel.rpick = s.includes(pid) ? s.filter((x) => x !== pid) : s.length >= 3 ? s : [...s, pid];
      haptic(6); render();
    },
    async rChoose() { const s = UI.sel.rpick ?? []; if (s.length === 3) { haptic([10, 30, 10]); await send('r.pick', { ids: s }); } },
    rLayPick(el) { UI.sel.rlay = el.dataset.id; haptic(6); render(); },
    rCorrupt() { UI.ui.rcorrupt = !UI.ui.rcorrupt; if (!UI.ui.rcorrupt && String(UI.sel.rlay ?? '').startsWith('c:')) UI.sel.rlay = null; haptic(8); render(); },
    async rLay() {
      const p = UI.sel.rlay; if (!p) return;
      haptic([10, 30, 10]);
      await send('r.lay', p.startsWith('c:') ? { rune: p.slice(2), corrupt: true } : { rune: p });
    },
  };
}
export const RITUAL_QUIET = ['rFlip', 'rClaimEdit', 'rClaimCancel', 'rClaimPick', 'rPick', 'rLayPick', 'rCorrupt'];

// ── Scenes and sounds ──────────────────────────────────────────────────────
export function ritualMoment(l, v, h = {}) {
  if (l.ev === 'r-rite') return { type: 'rrite', rite: l.rite, recipe: l.recipe, conductor: l.conductor, score: l.score, breaks: v.ritual?.breaks ?? 3, sound: 'choir' };
  if (l.ev === 'r-reveal') return { type: 'rreveal', rite: l.rite, recipe: l.recipe, stones: l.stones, wrong: l.wrong, success: l.success, trio: l.trio, score: l.score, breaks: v.ritual?.breaks ?? 3, sound: l.success ? 'riteHold' : 'riteBreak' };
  if (l.ev === 'r-pick') { h.sound?.('passBell'); return null; }
  return null;
}
export const R_MOMENT_TIME = { rrite: 5200, rreveal: 7400 };

export function ritualMomentHtml(m, h) {
  const { letters, V } = h;
  const v = V?.();
  const nm = (pid) => (v ? rawName(v, pid) : '');
  const track = riteTrack({ score: m.score ?? { S: 0, F: 0 }, breaks: m.breaks }, { key: 'rmtrack' });
  if (m.type === 'rrite') {
    return `<div class="m-art ri-mart" aria-hidden="true"><span class="ri-mring"></span></div>
      <span class="kicker">${esc(th('Rite {n}', { n: rom(m.rite) }))}</span>
      <h1 class="m-title">${letters(t('The recipe'))}</h1>
      <div class="ri-mrecipe">${(m.recipe ?? []).map((r, i) => stone(r, { cls: 'm-in', style: `--i:${i}` })).join('')}</div>
      <p class="m-sub">${esc(th('{a} conducts, and chooses three hands.', { a: nm(m.conductor) }))}</p>${track}`;
  }
  // The reveal: three stones drop into the sockets face down, turn together, then glow or crack.
  const stones = (m.stones ?? []).map((s, i) => `<span class="ri-mslot ${m.wrong?.[i] ? 'bad' : 'good'}" style="--i:${i}"><span class="ri-mdrop">${stone(s, { cls: 'm-turn' })}</span>${m.wrong?.[i] ? '<i class="ri-crack" aria-hidden="true"></i>' : ''}</span>`).join('');
  return `<span class="kicker">${esc(th('Rite {n}', { n: rom(m.rite) }))} · ${esc((m.trio ?? []).map(nm).join(' · '))}</span>
    <div class="ri-mstones ${m.success ? 'held' : 'broken'}">${stones}</div>
    <h1 class="m-title ri-mverdict ${m.success ? 'held' : 'broken'}">${letters(m.success ? t('The rite holds') : t('The rite breaks'))}</h1>
    <div class="ri-mtrack">${riteTrack({ score: m.score ?? { S: 0, F: 0 }, breaks: m.breaks }, { key: 'rmtrack2' })}</div>`;
}

// ── Lobby ──────────────────────────────────────────────────────────────────
export function explainerHtml() {
  return explainer(t('How The Ritual works'), [
    ['star', t('Three runes, three hands'), t('Every rite asks for three different runes. You hold two. Say what you hold on your phone, true or not.')],
    ['bell', t('The Conductor chooses'), t('The Conductor passes round the table each rite and chooses three players to lay a stone each, face down.')],
    ['cult', t('One of you lies'), t('The stones are shuffled before they turn. A Cultist lays the wrong one, and once may corrupt a stone into any rune.')],
    ['p_candle', t('Three held, or the gate opens'), t('Three held rites close the gate. Two broken (three against two Cultists) open it.')],
  ], glyph, 'riexplain');
}

export function ritualLobbyDeck(v) {
  const n = v.players.length;
  const c = n >= 9 ? 2 : 1;
  const kinds = n >= 8 ? ['SUN', 'MOON', 'KEY', 'ASH', 'VEIL', 'STAR'] : ['SUN', 'MOON', 'KEY', 'ASH', 'VEIL'];
  return `${explainerHtml()}
    <section class="lobby-deck" data-key="rideck">
    <div class="rule lstep">${t(n === 1 ? 'The chapel · {n} player' : 'The chapel · {n} players', { n })}</div>
    ${n >= 5 && n <= 10 ? `<div class="ri-sides" data-key="risides">
        <span class="rs-side living">${emblem('living')}<b>${n - c}</b><small>${esc(t('The Living'))}</small></span>
        <span class="rs-vs">${esc(t('against'))}</span>
        <span class="rs-side cult">${emblem('cult')}<b>${c}</b><small>${esc(tp('Cultist', 'Cultists', c))}</small></span>
      </div>
      <p class="small muted center-text" data-key="ribrk">${esc(c === 1 ? t('Three held rites close the gate; two broken open it.') : t('Three held rites close the gate; three broken open it. The two Cultists know each other.'))}</p>` : `<p class="small muted">${esc(t('Seat 5 to 10 players.'))}</p>`}
    <div class="ri-runes" data-key="rirunes">${kinds.map((r) => stone(r, { cls: 'sm' })).join('')}</div>
    <p class="small muted center-text">${esc(n >= 8 ? t('Six runes at this table.') : t('Five runes at this table; six from eight players.'))}</p>
  </section>`;
}

// ── End ────────────────────────────────────────────────────────────────────
export const ritualTitle = (v, side = v.ritual?.side) => (side === 'LIVING' ? t('The Living win') : side === 'CULT' ? tp('The Cultist wins', 'The Cultists win', v.ritual?.cultists?.length ?? 1) : t('The End'));

export function ritualEndHtml(v) {
  const R = v.ritual;
  if (!R?.winners) return '';
  const back = v.deadline ? `<p class="center-text small muted">${t('Back to the lobby in')} <b class="clock" data-clock></b></p>` : '';
  const cult = R.cultists ?? [];
  return `${back}<section class="ri-unmask" data-key="riunmask"><div class="rule">${esc(tp('The Cultist', 'The Cultists', cult.length))}</div>
      <ul>${cult.map((pid, i) => `<li style="--i:${i}">${disc(v, pid)}<b>${pname(v, pid)}</b><small>${esc(th('Chosen for rites: {n}', { n: R.results.filter((r) => r.trio.includes(pid)).length }))}${R.corruptLeft?.[pid] === false ? ` · ${esc(t('corrupted a stone'))}` : ''}</small></li>`).join('')}</ul></section>
    ${riteTrack(R, { key: 'riendtrack' })}
    ${record(v, R, { key: 'riendrec', open: true, secrets: true })}`;
}

// ── TV ─────────────────────────────────────────────────────────────────────
/** The altar: a round slab, a ring of every rune carved around its edge, the three sockets of the recipe. */
function altar(v, R) {
  const res = v.phase === 'RI_RESULT' ? R.results.at(-1) : null;
  const ring = R.kinds.map((r, i) => `<span class="ra-rune" style="--a:${(i * 360) / R.kinds.length}deg" data-rune="${r}" aria-hidden="true">${emblem(RUNE_EMB[r])}</span>`).join('');
  const trio = (res ? res.trio : v.phase === 'RI_LAY' ? R.pick : null) ?? [];
  const over = trio.length ? `<ul class="ra-trio" data-key="ratrio-${R.rite}">${trio.map((pid, i) => `<li style="--i:${i}" data-key="ratrio-${pid}">${disc(v, pid)}<b>${pname(v, pid)}</b></li>`).join('')}</ul>` : '';
  const cond = !trio.length ? `<div class="ra-cond" data-key="racond-${R.rite}">${disc(v, R.conductor)}<span><small>${esc(t('Conductor'))}</small><b>${pname(v, R.conductor)}</b></span></div>` : '';
  return `<div class="ri-altar ${res ? (res.success ? 'held' : 'broken') : ''}" data-key="rialtar-${R.rite}">
    ${over}${cond}
    <div class="ra-slab"><span class="ra-ring">${ring}</span>
      ${res ? sockets({ ...R, recipe: res.recipe }, { stones: res.stones, wrong: res.wrong, key: `ratv-${R.rite}`, cls: 'tv' }) : sockets(R, { down: v.phase === 'RI_LAY' ? (R.laid ?? 0) : 0, key: `ratv-${R.rite}`, cls: 'tv' })}
    </div>
  </div>`;
}

function ritualNow(v, R) {
  const k = th('Rite {n}', { n: rom(R.rite) });
  switch (v.phase) {
    case 'RI_ROLES': return { kicker: t('The Ritual'), title: esc(t('Look at your allegiance')), line: esc(R.cultists === 1 ? t('One of you is a Cultist.') : th('Cultists among you: {n}.', { n: R.cultists })), herald: t('Shield your phone. Remember what you are.') };
    case 'RI_COUNCIL': return { kicker: k, title: esc(t('The council')), line: esc(th('{a} conducts. Say what you hold; the Conductor chooses three.', { a: rawName(v, R.conductor) })), herald: t('Talk. Claim your runes on your phone, true or not.') };
    case 'RI_PICK': return { kicker: k, title: esc(th('{a} chooses', { a: rawName(v, R.conductor) })), line: esc(t('Three hands, now.')), herald: t('The Conductor chooses three hands.'), tone: 'red' };
    case 'RI_LAY': return { kicker: k, title: esc(t('The stones are laid')), line: esc(th('Stones laid: {n} of {m}', { n: R.laid ?? 0, m: 3 })), herald: t('Face down. They turn together.') };
    case 'RI_RESULT': {
      const r = R.results.at(-1);
      return { kicker: k, title: esc(r?.success ? t('The rite holds') : t('The rite breaks')), line: esc(r?.success ? t('A candle is lit.') : t('Who laid the wrong stone?')), herald: r?.success ? t('The gate narrows.') : t('The altar cracks.'), tone: r?.success ? '' : 'red' };
    }
    default: return { kicker: t('The end'), title: '', line: '', herald: t('The host chooses: again, or another game.') };
  }
}

export function ritualBoard(v, h) {
  const R = v.ritual;
  if (!R) return '';
  const now = ritualNow(v, R);
  const ended = v.phase === 'ENDED';
  if (ended) {
    const stage = `<div class="ri-tvend ${R.side === 'LIVING' ? 'held' : 'broken'}" data-key="ritvend">${riteTrack(R, { key: 'ritvtrack', tv: true })}
      <ul class="ri-unmask tv">${(R.cultists ?? []).map((pid, i) => `<li style="--i:${i}">${disc(v, pid)}<b>${pname(v, pid)}</b><small>${esc(t('Cultist'))}</small></li>`).join('')}</ul>
      ${record(v, R, { key: 'ritvendrec', open: true, secrets: true })}</div>`;
    return tvFrame(v, h, { stage, ledger: nowCard({ ...now, kicker: t('The Ritual'), title: esc(ritualTitle(v)), line: esc(v.endReason ? tm(v.endReason) : '') }), herald: now.herald, key: 'board-ri', cls: 'riboard is-ended' });
  }
  const stage = `<div class="ri-chapel" data-key="richapel">${riteTrack(R, { key: 'ritvtrack', tv: true })}${altar(v, R)}${hands(v, R, { key: 'ritvhands' })}</div>`;
  const ledger = `${nowCard(now)}${R.results.length ? panel(t('The rites so far'), record(v, R, { key: 'ritvrec', bare: true }), 'ritvrec-p') : panel(t('How a rite holds'), `<p class="ri-how">${esc(t('The three stones must be exactly the recipe: one of each rune, nothing else.'))}</p>`, 'ritvhow')}`;
  return tvFrame(v, h, { stage, ledger, herald: now.herald, key: 'board-ri', cls: `riboard ph-${v.phase.toLowerCase()}` });
}
