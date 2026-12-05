// Dead Set: The Ritual — the client (phones, TV, scenes, lobby, end). See RITUAL.md.
//
// Drawn in the house style. Runes are arcana cards of their own suit: vellum, the ink nine-slice frame, a lancet
// window in the rune's colour with its engraving inside, a Roman numeral and a blackletter name. The table is the
// astrolabe: a medallion per seat, each with the two runes its player claims fanned at its shoulder and a lozenge
// per rite they were part of (gilt held, oxblood broken); the Conductor's bell rides the turn bead round the rim.
// The altar is the astrolabe's centre: the recipe's three cards, the stones laid face down over them, and the
// stones as they turned. The score is the Missions track: a roundel per rite, gilt when held, oxblood when broken.

import { tvFrame, nowCard, panel } from './tvframe.js';
import { glyph } from './icons.js';
import { emblem } from './emblems.js';
import { cardArt } from './cards.js';
import { avatarSvg } from './avatar.js';
import { seatLayout, turnBead } from './layout.js';
import { t, th, tp, tm, list, setNamer } from './i18n.js';
import { esc, rawName, pname, doNow, explainer, waiting } from './kit.js';

export const isRitualPhase = (ph) => typeof ph === 'string' && ph.startsWith('RI_');
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const rom = (n) => ROMAN[n] ?? String(n);

const RUNES = ['SUN', 'MOON', 'KEY', 'ASH', 'VEIL', 'STAR'];
const RUNE_EMB = { SUN: 'sun', MOON: 'moon', KEY: 'key', ASH: 'smoke', VEIL: 'veiled', STAR: 'star' };
export const runeName = (r) => ({ SUN: t('Sun'), MOON: t('Moon'), KEY: t('Key'), ASH: t('Ash'), VEIL: t('Veil'), STAR: t('Star') }[r] ?? String(r));
setNamer('runes', (v) => list((Array.isArray(v) ? v : [v]).map(runeName)));
setNamer('rune', (v) => runeName(v));

// ── Pieces ─────────────────────────────────────────────────────────────────
/** A card title that always fits its card: long names are condensed, never shrunk under the legibility floor. */
const fitName = (name) => { const n = [...String(name)].length; return `<span class="nm fit ${n > 6 ? 'long' : ''}" style="--nl:${n}">${esc(name)}</span>`; };
/**
 * A rune: an arcana card of the rune's suit. Sizes: micro (a claim at a seat), thumb (emblem only), small, hand;
 * `fluid` takes its size from the grid it sits in. `down` is the common lattice back (a laid stone, still hidden).
 */
export function rune(r, { size = 'small', down = false, cls = '', key = '', act = '', id = '', sel = false, style = '', label = '' } = {}) {
  const tag = act ? 'button' : 'span';
  const sz = size === 'micro' ? 'tarot--thumb rune--micro' : `tarot--${size === 'fluid' ? 'small rune--fluid' : size}`;
  const attrs = `${act ? `type="button" data-act="${act}" data-id="${esc(id || r)}" aria-pressed="${!!sel}"` : 'role="img"'} ${key ? `data-key="${key}"` : ''} ${style ? `style="${style}"` : ''}`;
  if (down || !r) return `<${tag} class="tarot back rune ${sz} ${cls}" ${attrs} aria-label="${esc(t('A stone, face down'))}"><span class="sig" aria-hidden="true">DS</span></${tag}>`;
  const name = runeName(r);
  const small = size === 'micro' || size === 'thumb';
  return `<${tag} class="tarot rune ${sz} ${sel ? 'is-chosen' : ''} ${cls}" data-rune="${esc(r)}" ${attrs} aria-label="${esc(label || name)}">${small ? '' : `<span class="arc-num">${ROMAN[RUNES.indexOf(r) + 1] ?? ''}</span>`}${cardArt(RUNE_EMB[r] ?? 'star', { rays: !small })}${small ? '' : fitName(name)}</${tag}>`;
}

/** The rites as Missions roundels: gilt held, oxblood broken, the current one lit, the rest to come. */
function riteTrack(R, { big = false, key = 'ritrack', upTo = null, now = null } = {}) {
  const breaks = R.breaks ?? 3;
  const total = 3 + breaks - 1;
  const res = (R.results ?? []).filter((r) => upTo == null || r.rite <= upTo);
  const S = res.filter((r) => r.success).length;
  const F = res.length - S;
  const cur = now ?? R.rite;
  const discs = Array.from({ length: total }, (_, k) => {
    const r = res.find((x) => x.rite === k + 1);
    const state = r ? (r.success ? 'ok' : 'fail') : k + 1 === cur ? 'now' : '';
    return `<li class="md ${state}" data-key="rmd-${k}-${state}" title="${esc(th('Rite {n}', { n: rom(k + 1) }))}"><span class="md-n">${rom(k + 1)}</span></li>`;
  }).join('');
  return `<section class="mtrack ri-track ${big ? 'big' : ''}" data-key="${key}">
    <div class="mscore"><span class="rt-held" role="img" aria-label="${esc(th('Held: {n} of {m}', { n: S, m: 3 }))}">${glyph('candle')}<b>${S}</b><small>/3</small></span><ol class="discs">${discs}</ol><span class="rt-broke" role="img" aria-label="${esc(th('Broken: {n} of {m}', { n: F, m: breaks }))}"><b>${F}</b><small>/${breaks}</small>${glyph('crack')}</span></div></section>`;
}

/** The rites a player was part of: a gilt lozenge per held rite, an oxblood one per broken. */
function history(R, pid) {
  const rs = R.results.filter((r) => r.trio.includes(pid));
  if (!rs.length) return '';
  return `<span class="ri-hist" data-key="rhist-${rs.length}" aria-label="${esc(th('Held: {a} · broken: {b}', { a: rs.filter((r) => r.success).length, b: rs.filter((r) => !r.success).length }))}">${rs.map((r) => `<i class="${r.success ? 'ok' : 'bad'}"></i>`).join('')}</span>`;
}

/**
 * The chapel: the astrolabe table. Every seat a medallion, the two runes it claims fanned at its shoulder, its
 * rites beneath its name. `pick` makes seats tappable (the Conductor's phone only); `lit` marks the chosen three.
 */
function chapel(v, R, { pick = null, lit = [], center = '', big = false, tv = false } = {}) {
  const ids = R.order;
  const { pos, tok, dense } = seatLayout(ids.length);
  const can = new Set(pick?.ids ?? []);
  const sel = new Set([...(pick?.selected ?? []), ...lit].filter(Boolean));
  const meId = v.me?.id;
  const seats = ids.map((pid, i) => {
    const p = v.players.find((x) => x.id === pid);
    const selectable = !tv && can.has(pid);
    const cls = ['tok', 'riseat', pid === meId && !tv ? 'me' : '', selectable ? 'can' : pick ? 'mute' : '', sel.has(pid) ? 'sel' : '', pid === R.conductor ? 'cond' : '',
      p && p.connected === false ? 'away' : '', pos[i].inner ? 'inner' : '', pos[i].x > 50.5 ? 'east' : 'west'].filter(Boolean).join(' ');
    const claim = R.claims?.[pid];
    const inner = p?.avatar ? avatarSvg(p.avatar, 'tok-av') : `<span class="tok-ini">${esc((p?.name ?? '?').slice(0, 1))}</span>`;
    const held = claim ? `<span class="ri-held" data-key="rheld-${claim.join('-')}" aria-hidden="true">${claim.map((r, k) => rune(r, { size: 'micro', style: `--k:${k}` })).join('')}</span>` : '';
    const label = `${p?.name ?? '?'}${claim ? ` · ${list(claim.map(runeName))}` : ''}${pid === R.conductor ? ` · ${t('Conductor')}` : ''}${sel.has(pid) ? `, ${t('selected')}` : ''}`;
    const tag = selectable ? 'button' : 'div';
    return `<${tag} ${selectable ? `type="button" data-act="${pick.act}" data-id="${pid}" aria-pressed="${sel.has(pid)}"` : 'role="img"'} class="${cls}" data-key="tok-${pid}" style="left:${pos[i].x.toFixed(2)}%;top:${pos[i].y.toFixed(2)}%;--i:${i}" aria-label="${esc(label)}">
      <span class="tok-disc">${inner}</span>${held}<span class="tok-name">${esc(p?.name ?? '?')}</span>${history(R, pid)}</${tag}>`;
  }).join('');
  const orbit = dense ? 0 : (50 - Math.hypot(pos[0].x - 50, pos[0].y - 50)).toFixed(2);
  const ci = ids.indexOf(R.conductor);
  const bead = ci >= 0 && ['RI_COUNCIL', 'RI_PICK'].includes(v.phase) ? turnBead(pos[ci], emblem('bell')) : '';
  return `<div class="ring-wrap riring ${big ? 'big' : ''}" data-key="ring-wrap"><div class="ring ${dense ? 'dense' : ''} ${tok < 44 ? 'small-tok' : ''} ${pick && !tv ? 'picking' : ''}" style="--tok:${tok}px;--orbit:${orbit}%" data-key="ring">
    <svg class="ring-fuse off" viewBox="0 0 100 100" data-ringfuse aria-hidden="true"><circle class="track" cx="50" cy="50" r="49"/><circle class="burn" cx="50" cy="50" r="49" pathLength="100"/></svg>
    <div class="ring-table" aria-hidden="true"></div>
    ${seats}${bead}
    <div class="ring-center" data-key="center">${center}</div>
  </div></div>`;
}

/** The altar at the centre of the table: the recipe, the stones laid over it, or the stones as they turned. */
function altar(v, R, { tv = false } = {}) {
  const res = v.phase === 'RI_RESULT' ? R.results.at(-1) : null;
  if (res) {
    const cards = res.stones.map((s, i) => `<span class="ra-sock ${res.wrong[i] ? 'bad' : 'good'}" style="--i:${i}">${rune(s, { size: 'thumb', cls: `ra-turned ${res.wrong[i] ? 'is-struck' : ''}` })}${res.wrong[i] ? '<i class="ra-crack" aria-hidden="true"></i>' : ''}</span>`).join('');
    return `<div class="ri-altar result ${res.success ? 'held' : 'broken'}" data-key="ra-res-${res.rite}">
      <span class="ra-k">${esc(t('The stones, shuffled'))}</span><span class="ra-cards">${cards}</span>
      <span class="ra-stamp stamp ${res.success ? 'gold' : ''}" data-key="ra-stamp-${res.rite}">${esc(res.success ? t('Held') : t('Broken'))}</span></div>`;
  }
  const laying = v.phase === 'RI_LAY';
  const laid = laying ? R.laid ?? 0 : 0;
  const cards = R.recipe.map((r, i) => `<span class="ra-sock ${i < laid ? 'full' : ''}" style="--i:${i}">${rune(r, { size: 'thumb', cls: laying ? 'ra-etched' : 'ra-deal' })}${i < laid ? rune(null, { size: 'thumb', down: true, cls: 'ra-laid', key: `ra-laid-${i}` }) : ''}</span>`).join('');
  return `<div class="ri-altar ${laying ? 'laying' : ''}" data-key="ra-${R.rite}">
    <span class="ra-k">${esc(laying ? th('Stones laid: {n} of {m}', { n: laid, m: 3 }) : t('The recipe'))}</span><span class="ra-cards" role="list" aria-label="${esc(t('The recipe'))}">${cards}</span>
    ${tv ? '' : '<span class="ra-clock clock" data-clock></span>'}</div>`;
}

/** The record of rites: a ruled register, a rubric numeral per rite, the stones as they turned, the three. */
function record(v, R, { key = 'rirec', open = false, secrets = false, bare = false } = {}) {
  if (!R.results.length) return '';
  const rows = R.results.map((r) => `<li class="${r.success ? 'held' : 'broken'}" data-key="${key}-${r.rite}">
    <span class="rl-n">${rom(r.rite)}</span>
    <span class="rl-stones">${r.stones.map((s, i) => rune(s, { size: 'thumb', cls: r.wrong[i] ? 'is-struck' : '' })).join('')}</span>
    <span class="rl-trio">${r.trio.map((pid) => `<span>${pname(v, pid)}${secrets && r.lays ? ` <em>${esc(runeName(r.lays[pid]?.rune))}${r.lays[pid]?.corrupt ? ' ✶' : ''}</em>` : ''}</span>`).join('')}</span>
    <b class="rl-res">${esc(r.success ? t('Held') : t('Broken'))}</b></li>`).join('');
  const body = `<ol class="ri-record">${rows}</ol>`;
  if (bare) return body;
  return open ? `<section data-key="${key}"><div class="rule">${esc(t('The rites so far'))}</div>${body}</section>` : `<details class="more" data-key="${key}"><summary>${esc(t('The rites so far'))}</summary>${body}</details>`;
}

/** A grid of runes: one row up to five; six sit three a row, so every name stays readable. */
const cols = (n) => (n > 5 ? 3 : n);

/** Two empty card outlines: nothing claimed yet. */
const blanks = () => `<span class="ri-blank" aria-hidden="true"><b>?</b></span><span class="ri-blank" aria-hidden="true"><b>?</b></span>`;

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
      stage = `${doNow(esc(open ? (a.done ? t('Ready') : t('Remember it, then tap I have seen it')) : t('Shield your screen')), esc(open ? t('Tap the card to cover it again.') : t('Tap the card to see your allegiance.')))}
        ${roleCard(v, R, mine, open)}
        ${open && mine.cultist ? `<p class="ri-power fr" data-key="ripower">${emblem('curse')}<span>${esc(t('Once per game you may corrupt your stone into any rune.'))}</span></p>` : ''}
        ${a.done ? waiting(v) : ''}`;
      break;
    }
    case 'RI_COUNCIL': case 'RI_PICK': {
      const cond = R.conductor === id;
      const sel = UI.sel.rpick ?? [];
      const title = cond ? (a.final ? t('Choose three hands, now') : t('You conduct this rite')) : th('{a} conducts this rite', { a: rawName(v, R.conductor) });
      const hint = cond ? t('Listen to the claims, then choose the three who can lay the recipe between them. You may choose yourself.')
        : v.phase === 'RI_PICK' ? t('The council is over. The Conductor chooses.') : t('Say what you hold. Help the Conductor find three hands that can lay the recipe.');
      stage = `${riteTrack(R)}${doNow(esc(title), esc(hint), cond ? 'ri-cond' : '')}
        ${chapel(v, R, { pick: cond ? { ids: R.order, act: 'rPick', selected: sel } : null, center: altar(v, R) })}
        ${cond ? `<p class="ri-count" data-key="ricount">${esc(th('Choose three · {k} chosen', { k: sel.length }))}</p>` : ''}
        ${desk(v, R, mine, UI)}
        ${record(v, R)}`;
      break;
    }
    case 'RI_LAY': {
      const inTrio = R.pick.includes(id);
      if (!inTrio) {
        stage = `${riteTrack(R)}${doNow(esc(th('{names} lay the stones', { names: R.pick.map((pid) => rawName(v, pid)) })), esc(t('Watch the altar. Whom would you trust with the next rite?')))}
          ${chapel(v, R, { lit: R.pick, center: altar(v, R) })}
          ${desk(v, R, mine, UI, { locked: true })}
          ${record(v, R)}`;
        break;
      }
      const pick = UI.sel.rlay;
      const corrupting = !!UI.ui.rcorrupt || String(pick ?? '').startsWith('c:');
      const opts = (mine.hand ?? []).map((r) => {
        const wanted = R.recipe.includes(r);
        return `<span class="ri-opt ${wanted ? 'wanted' : 'idle'}">${rune(r, { size: 'hand', act: 'rLayPick', sel: pick === r, key: `rlay-${r}` })}<small>${esc(wanted ? t('in the recipe') : t('not in the recipe'))}</small></span>`;
      }).join('');
      const corrupt = a.corrupt ? `<section class="ri-corrupt ${corrupting ? 'open' : ''}" data-key="ricorrupt">
          <button type="button" class="ri-ctoggle" data-act="rCorrupt" aria-expanded="${corrupting}"><span class="ri-cem">${emblem('curse')}</span><span class="ri-ctx"><b>${esc(t('Corrupt your stone'))}</b><small>${esc(t('Once per game: lay any rune, held or not.'))}</small></span><i class="ri-chev" aria-hidden="true"></i></button>
          ${corrupting ? `<div class="ri-grid" style="--n:${cols(R.kinds.length)}" role="radiogroup" aria-label="${esc(t('Corrupt your stone'))}">${R.kinds.map((r) => rune(r, { size: 'fluid', act: 'rLayPick', id: `c:${r}`, sel: pick === `c:${r}`, key: `rc-${r}` })).join('')}</div>` : ''}
        </section>` : '';
      stage = `${riteTrack(R)}${doNow(esc(t('Lay your stone')), esc(t('Face down. The three stones are shuffled before they turn, so nobody sees whose is whose.')))}
        <section class="ri-ledge" data-key="riledge"><span class="kicker">${esc(t('The recipe'))}</span><span class="ledge-cards">${R.recipe.map((r) => rune(r, { size: 'fluid' })).join('')}</span></section>
        <div class="ri-opts" role="radiogroup" aria-label="${esc(t('Your stone'))}" data-key="riopts">${opts}</div>
        ${corrupt}
        ${a.lay ? waiting(v) : ''}`;
      break;
    }
    case 'RI_RESULT': {
      const r = R.results.at(-1);
      if (!r) break;
      const bad = r.wrong.filter(Boolean).length;
      const title = r.success ? th('Rite {n} holds', { n: rom(r.rite) }) : th('Rite {n} breaks', { n: rom(r.rite) });
      const hint = r.success ? t('The recipe was laid exactly. A candle is lit.') : bad ? tp('One stone did not belong.', '{n} stones did not belong.', bad, { n: bad }) : t('A stone was doubled.');
      stage = `${riteTrack(R)}${doNow(esc(title), esc(hint), r.success ? 'ri-held' : 'ri-broke')}
        ${chapel(v, R, { lit: r.trio, center: altar(v, R) })}
        ${r.trio.includes(id) ? `<p class="small muted center-text" data-key="riwas">${esc(t('You laid one of these. Only you know which.'))}</p>` : ''}
        ${record(v, R)}`;
      break;
    }
    default: break;
  }
  return `${head(v)}${stage}${chips ? chips(v) : ''}`;
}

/** The allegiance: the shared role card, turned from the lattice back. The Cultist's is the same vellum in red ink. */
function roleCard(v, R, mine, open) {
  const cult = !!mine.cultist;
  const mates = (mine.mates ?? []).map((pid) => rawName(v, pid));
  const goal = cult ? (R.breaks === 2 ? t('Open the gate: break two rites. Get chosen, and lay a stone the rite does not need.') : t('Open the gate: break three rites. Get chosen, and lay a stone the rite does not need.'))
    : t('Close the gate: three rites must hold. Find the hands that hold the recipe.');
  const fac = cult ? (mates.length ? th('Your fellow Cultist: {names}.', { names: mates }) : t('You serve the other side alone.'))
    : R.cultists === 1 ? t('One of you is a Cultist, and lies.') : th('Cultists among you: {n}. They lie.', { n: R.cultists });
  return `<div class="card-stage ri-stage" data-key="stage-ritual">
    <button class="flipcard ${open ? 'flipped' : ''}" data-act="rFlip" data-key="rirole" data-tilt aria-pressed="${open}" aria-label="${open ? esc(cult ? t('Cultist') : t('The Living')) : esc(t('Turn over your role card'))}">
      <span class="face back tarot back" ${open ? 'aria-hidden="true"' : ''}><span class="sig" aria-hidden="true">DS</span><span class="hint kicker">${t('Tap to turn over')}</span></span>
      <span class="face front tarot ${open && cult ? 'rubric' : ''}" ${open ? '' : 'aria-hidden="true"'}>${open ? `
        <span class="arc-num">${esc(t('Your allegiance'))}</span>
        ${cardArt(cult ? 'cult' : 'living')}
        <span class="nm">${esc(cult ? t('Cultist') : t('The Living'))}</span>
        <span class="shine" aria-hidden="true"></span>` : ''}
      </span>
    </button></div>
    ${open ? `<div class="ri-roleinfo ${cult ? 'cult' : ''}" data-key="riroleinfo"><b class="rf-mates">${esc(fac)}</b><p>${esc(goal)}</p></div>` : ''}`;
}

/** Your desk: the two runes you hold, and what you claim on the TV (with the picker while you change it). */
function desk(v, R, mine, UI, { locked = false } = {}) {
  const hand = mine.hand ?? [];
  if (!hand.length) return '';
  const cur = mine.claim;
  const editing = !locked && UI.sel.rclaim != null;
  if (editing) {
    const sel = UI.sel.rclaim;
    return `<section class="ri-desk fr editing" data-key="ridesk">
      <span class="kicker">${esc(t('Claim two runes'))}</span>
      <div class="ri-grid" style="--n:${cols(R.kinds.length)}" data-key="riclaimgrid">${R.kinds.map((r) => `<span class="ri-cell ${hand.includes(r) ? 'mine' : ''}">${rune(r, { size: 'fluid', act: 'rClaimPick', sel: sel.includes(r), key: `rcl-${r}` })}</span>`).join('')}</div>
      <p class="ri-legend"><i class="loz" aria-hidden="true"></i>${esc(t('Your runes'))}</p>
      <div class="rc-btns">${cur ? `<button class="btn btn-sm btn-ghost" data-act="rClaimClear">${esc(t('Withdraw'))}</button>` : ''}<button class="btn btn-sm btn-ghost" data-act="rClaimCancel">${esc(t('Cancel'))}</button><button class="btn btn-sm btn-solid" data-act="rClaimPost" ${sel.length === 2 ? '' : 'disabled'}>${esc(t('Post'))}</button></div></section>`;
  }
  return `<section class="ri-desk fr" data-key="ridesk">
    <div class="rd-col"><span class="kicker">${esc(t('Your runes'))}</span><span class="rd-cards">${hand.map((r) => rune(r, { size: 'fluid', cls: R.recipe.includes(r) ? 'wanted' : '' })).join('')}</span></div>
    <div class="rd-col claim"><span class="kicker">${esc(t('Your claim on the TV'))}</span><span class="rd-cards">${cur ? cur.map((r) => rune(r, { size: 'fluid' })).join('') : blanks()}</span>
      ${locked ? '' : `<button class="btn btn-sm" data-act="rClaimEdit">${esc(cur ? t('Change') : t('Claim'))}</button>`}</div>
    ${mine.cultist ? `<small class="rd-note">${emblem('cult')}${esc(mine.corrupt ? t('Cultist · your corruption is unused') : t('Cultist · your corruption is spent'))}</small>` : ''}
  </section>`;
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
      const r = corrupt ? pick.slice(2) : pick;
      return [commitBtn('secret', 'rLay', corrupt ? th('Lay, corrupted: {rune}', { rune: r }) : th('Lay: {rune}', { rune: r }), { cls: corrupt ? 'ri-corrupting' : '' })];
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
  const R = { breaks: m.breaks, results: v?.ritual?.results ?? [], rite: m.rite };
  if (m.type === 'rrite') {
    return `<span class="kicker">${esc(th('Rite {n}', { n: rom(m.rite) }))}</span>
      <h1 class="m-title">${letters(t('The recipe'))}</h1>
      <div class="ri-mdeal">${(m.recipe ?? []).map((r, i) => rune(r, { size: 'hand', style: `--i:${i}` })).join('')}</div>
      <p class="m-sub">${esc(th('{a} conducts, and chooses three hands.', { a: nm(m.conductor) }))}</p>
      ${riteTrack(R, { key: 'rmtrack', upTo: m.rite - 1, now: m.rite })}`;
  }
  // The reveal: three backs turn together; a held rite gilds them, a broken one strikes the stones that did not belong.
  const cards = (m.stones ?? []).map((s, i) => `<span class="ri-flip ${m.wrong?.[i] ? 'bad' : 'good'}" style="--i:${i}">${rune(null, { size: 'hand', down: true, cls: 'rf-back' })}${rune(s, { size: 'hand', cls: 'rf-face' })}${m.wrong?.[i] ? '<i class="ra-crack" aria-hidden="true"></i>' : ''}</span>`).join('');
  return `<span class="kicker">${esc(th('Rite {n}', { n: rom(m.rite) }))} · ${esc((m.trio ?? []).map(nm).join(' · '))}</span>
    <div class="ri-mflip ${m.success ? 'held' : 'broken'}">${cards}</div>
    <h1 class="m-title ri-mverdict ${m.success ? 'held' : 'broken'}">${letters(m.success ? t('The rite holds') : t('The rite breaks'))}</h1>
    <div class="ri-mtrack">${riteTrack(R, { key: 'rmtrack2', upTo: m.rite, now: m.rite + 1 })}</div>`;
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

/** A side as a card: the Living on vellum, the Cultists the one black card (in public, like Death). */
const sideCard = (emb, name, n, noir = false) => `<span class="ri-sidec"><span class="tarot tarot--small ri-side ${noir ? 'noir' : ''}">${cardArt(emb)}</span><b>${esc(name)}</b><small>× ${n}</small></span>`;

export function ritualLobbyDeck(v) {
  const n = v.players.length;
  const c = n >= 9 ? 2 : 1;
  const kinds = n >= 8 ? RUNES : RUNES.slice(0, 5);
  return `${explainerHtml()}
    <section class="lobby-deck" data-key="rideck">
    <div class="rule lstep">${t(n === 1 ? 'The chapel · {n} player' : 'The chapel · {n} players', { n })}</div>
    ${n >= 5 && n <= 10 ? `<div class="ri-sides" data-key="risides">${sideCard('living', t('The Living'), n - c)}<span class="rs-vs">${esc(t('against'))}</span>${sideCard('cult', tp('Cultist', 'Cultists', c), c, true)}</div>
      <p class="small muted center-text" data-key="ribrk">${esc(c === 1 ? t('Three held rites close the gate; two broken open it.') : t('Three held rites close the gate; three broken open it. The two Cultists know each other.'))}</p>` : `<p class="small muted">${esc(t('Seat 5 to 10 players.'))}</p>`}
    <div class="ri-grid ri-runes" style="--n:${cols(kinds.length)}" data-key="rirunes">${kinds.map((r) => rune(r, { size: 'fluid' })).join('')}</div>
    <p class="small muted center-text">${esc(n >= 8 ? t('Six runes at this table.') : t('Five runes at this table; six from eight players.'))}</p>
  </section>`;
}

// ── End ────────────────────────────────────────────────────────────────────
export const ritualTitle = (v, side = v.ritual?.side) => (side === 'LIVING' ? t('The Living win') : side === 'CULT' ? tp('The Cultist wins', 'The Cultists win', v.ritual?.cultists?.length ?? 1) : t('The End'));

/** The Cultists unmasked: each the black card in public, their name its title. */
function unmask(v, R, { size = 'small', key = 'riunmask' } = {}) {
  const cult = R.cultists ?? [];
  return `<ul class="ri-unmask" data-key="${key}">${cult.map((pid, i) => `<li style="--i:${i}"><span class="tarot tarot--${size} noir ri-cultcard">${cardArt('cult')}</span><b>${pname(v, pid)}</b>
    <small>${esc(th('Chosen for rites: {n}', { n: R.results.filter((r) => r.trio.includes(pid)).length }))}${R.corruptLeft?.[pid] === false ? ` · ${esc(t('corrupted a stone'))}` : ''}</small></li>`).join('')}</ul>`;
}

export function ritualEndHtml(v) {
  const R = v.ritual;
  if (!R?.winners) return '';
  const back = v.deadline ? `<p class="center-text small muted">${t('Back to the lobby in')} <b class="clock" data-clock></b></p>` : '';
  return `${back}<section data-key="riunmask-s"><div class="rule">${esc(tp('The Cultist', 'The Cultists', (R.cultists ?? []).length))}</div>${unmask(v, R)}</section>
    ${riteTrack(R, { key: 'riendtrack', now: 0 })}
    ${record(v, R, { key: 'riendrec', open: true, secrets: true })}`;
}

// ── TV ─────────────────────────────────────────────────────────────────────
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
  if (v.phase === 'ENDED') {
    const stage = `<div class="ri-tvend ${R.side === 'LIVING' ? 'held' : 'broken'}" data-key="ritvend">${riteTrack(R, { key: 'ritvtrack', big: true, now: 0 })}${unmask(v, R, { size: 'hand', key: 'ritvunmask' })}</div>`;
    const ledger = `${nowCard({ ...now, kicker: t('The Ritual'), title: esc(ritualTitle(v)), line: esc(v.endReason ? tm(v.endReason) : '') })}${panel(t('The rites so far'), record(v, R, { key: 'ritvendrec', bare: true, secrets: true }), 'ritvendrec-p')}`;
    return tvFrame(v, h, { stage, ledger, herald: now.herald, key: 'board-ri', cls: 'riboard is-ended' });
  }
  const lit = v.phase === 'RI_RESULT' ? R.results.at(-1)?.trio ?? [] : v.phase === 'RI_LAY' ? R.pick : [];
  const stage = `<div class="ri-chapel" data-key="richapel">${riteTrack(R, { key: 'ritvtrack', big: true })}${chapel(v, R, { lit, center: altar(v, R, { tv: true }), big: true, tv: true })}</div>`;
  const ledger = `${nowCard(now)}${R.results.length ? panel(t('The rites so far'), record(v, R, { key: 'ritvrec', bare: true }), 'ritvrec-p') : panel(t('How a rite holds'), `<p class="ri-how">${esc(t('The three stones must be exactly the recipe: one of each rune, nothing else.'))}</p>`, 'ritvhow')}`;
  return tvFrame(v, h, { stage, ledger, herald: now.herald, key: 'board-ri', cls: `riboard ph-${v.phase.toLowerCase()}` });
}
