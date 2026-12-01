// Dead Set: Criminal Sketches — the client (phones, TV, scenes, lobby, end). See SKETCHES.md.
//
// A police sketch drawn one stroke at a time. Every Witness saw the thing; the Forger saw only its category and
// draws as if they had. The sketch is the hero everywhere: full width on the artist's phone, the stage on the TV.

import { tvFrame, nowCard, panel, tvPodium, tvScores } from './tvframe.js';
import { glyph } from './icons.js';
import { emblem } from './emblems.js';
import { t, th, tp } from './i18n.js';
import { esc, rawName, pname, disc, seatArrows, scoreLedger, explainer, waiting, settingRow, waxSeal, SEAL_SVG } from './kit.js';
import { sketchSvg, liveFor, inkOf, drawnThisTurn, INKS, pathD } from './ink.js';
import { shareCard } from './share.js';

export const isSketchPhase = (ph) => typeof ph === 'string' && ph.startsWith('D_');
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

const turnsTotal = (D) => D.order.length * D.laps;
const strokeNo = (D) => Math.min(D.turn + 1, turnsTotal(D));

/** The sheet: vellum under the sketch, the ink bar while this phone draws. */
function sheet(v, { key = 'dsheet', draw = null, inkMs = 6000, replay = false, strokes = null, cls = '' } = {}) {
  const D = v.sketches;
  const list = strokes ?? (replay ? D.last?.strokes ?? [] : D.strokes);
  return `<div class="d-sheet ${cls} ${draw != null ? 'can-draw' : ''}" data-key="${key}-wrap"><i class="d-corners" aria-hidden="true"></i>
    ${sketchSvg(v, { strokes: list, live: replay ? null : liveFor(v), key, draw, inkMs, replay, artist: D.artist })}
    ${draw != null ? '<i class="d-inkbar" data-key="dinkbar" aria-hidden="true"></i>' : ''}</div>`;
}

/** The case file: the category for all; tap to read the word (or learn you are the Forger). */
function caseCard(v, me, open, { size = '' } = {}) {
  const D = v.sketches;
  const md = me?.d ?? {};
  if (!me || me.moderator) return '';
  const word = md.forger ? t('You are the Forger') : esc(md.word ?? '');
  return `<button type="button" class="d-case ${size} ${open ? 'open' : ''}" data-act="dPeek" data-key="dcase" aria-pressed="${open}">
    <span class="d-case-k">${esc(t('The category'))}</span><b class="d-case-cat">${esc(D.catName)}</b>
    <span class="d-case-w">${open ? `<b>${word}</b>${md.forger ? `<small>${esc(t('You never saw the word. Draw as if you had.'))}</small>` : ''}` : `<em>${esc(t('Tap to read your word'))}</em>`}</span></button>`;
}

/**
 * The case file (the word's reveal): a manila folder on the table. Tap it and the cover swings half open, and the
 * statement inside slides out: the word, typed, for a Witness; for the Forger, a blacked-out page. Tap again and
 * the paper slips back and the cover closes. Closed, every phone's file looks the same.
 */
function caseFile(v, me, open) {
  const D = v.sketches;
  const md = me?.d ?? {};
  if (!me || me.moderator) return '';
  const paper = md.forger
    ? `<span class="df-k">${esc(t('No statement'))}</span><i class="df-redact" aria-hidden="true"></i><i class="df-redact short" aria-hidden="true"></i><b class="df-forger">${esc(t('You are the Forger'))}</b><small>${esc(t('You never saw the word. Draw as if you had.'))}</small>`
    : `<span class="df-k">${esc(t('Witness statement'))}</span><small>${esc(D.catName)}</small><b class="df-word">${esc(md.word ?? '')}</b><i class="df-sign" aria-hidden="true"></i>`;
  return `<button type="button" class="d-file ${open ? 'open' : ''}" data-act="dPeek" data-key="dfile-${D.round}" aria-pressed="${open}" aria-label="${esc(open ? t('Close the file') : t('Open the file'))}">
    <span class="df-back" aria-hidden="true"></span>
    <span class="df-paper" aria-hidden="${!open}">${paper}</span>
    <span class="df-cover"><span class="df-tab">${esc(th('Case {n}', { n: ROMAN[D.round] ?? D.round }))}</span>
      <span class="df-stamp">${esc(t('Confidential'))}</span><span class="df-cat"><small>${esc(t('The category'))}</small><b>${esc(D.catName)}</b></span>
      <span class="df-hint kicker">${esc(t('Tap to open the file'))}</span></span></button>`;
}

/** Who draws, in order: one bead per stroke of this lap, in each artist's ink. */
function orderStrip(v, { key = 'dorder' } = {}) {
  const D = v.sketches;
  const lapOf = Math.floor(D.turn / D.order.length);
  const now = v.phase === 'D_DRAW' ? D.turn % D.order.length : -1;
  return `<div class="d-order" data-key="${key}"><ol>${D.order.map((id, i) => `<li class="${i === now ? 'now' : ''} ${v.phase === 'D_DRAW' && i < now ? 'past' : ''}" style="--pen:${inkOf(v, id)}" data-key="${key}-${id}">${disc(v, id, 'xs')}<b>${pname(v, id)}</b></li>`).join('')}</ol>
    ${D.laps > 1 ? `<span class="d-lap">${esc(th('Lap {n} of {m}', { n: Math.min(lapOf + 1, D.laps), m: D.laps }))}</span>` : ''}</div>`;
}

/** The eight words of a caught Forger's guess. */
function wordGrid(v, { act = '', sel = null, mark = null, guess = null } = {}) {
  const D = v.sketches;
  return `<div class="d-words" data-key="dwords">${(D.options ?? []).map((o) => {
    const cls = [sel === o.i ? 'sel' : '', mark === o.i ? 'truth' : '', guess === o.i && guess !== mark ? 'wrong' : ''].filter(Boolean).join(' ');
    return act ? `<button type="button" class="d-wordc ${cls}" data-act="${act}" data-id="${o.i}" aria-pressed="${sel === o.i}" data-key="dw-${o.i}">${esc(o.w)}</button>` : `<span class="d-wordc ${cls}" data-key="dw-${o.i}">${esc(o.w)}</span>`;
  }).join('')}</div>`;
}

/** The round's outcome in one line. */
function outcome(v, L) {
  const f = rawName(v, L.forger);
  if (!L.caught) return th('{name} forged the sketch and got away.', { name: f });
  return L.named ? th('{name} was caught, but named the word.', { name: f }) : th('{name} was caught and could not name the word.', { name: f });
}

// ── Phone ──────────────────────────────────────────────────────────────────
export function sketchesMain(v, me, h) {
  const { S: UI, head } = h;
  const D = v.sketches;
  if (!D) return head(v);
  const a = v.action || {};
  const peekKey = `${v.phaseId}`;
  const open = !!UI.ui.dpeek?.[peekKey];
  let stage = '';
  switch (v.phase) {
    case 'D_WORD':
      stage = `${caseFile(v, me, open)}<p class="small muted center-text" data-key="dwhint">${esc(open ? t('Remember it. Tap again to close the file.') : t('Shield your screen, then open your file.'))}</p>${orderStrip(v)}`;
      break;
    case 'D_DRAW': {
      const mine = a.type === 'ddraw';
      const sent = mine && drawnThisTurn(a.turn);
      const line = mine
        ? `<div class="d-turn me" data-key="dturn-me"><span class="kicker">${esc(th('Stroke {n} of {m}', { n: strokeNo(D), m: turnsTotal(D) }))}</span><h2>${esc(sent ? t('Your stroke is in') : t('Your stroke'))}</h2>${sent ? '' : `<p>${esc(t('One line: finger down, draw, finger up.'))}</p>`}</div>`
        : `<div class="d-turn" data-key="dturn" style="--pen:${inkOf(v, D.artist)}"><span class="kicker">${esc(th('Stroke {n} of {m}', { n: strokeNo(D), m: turnsTotal(D) }))}</span><h2>${disc(v, D.artist, 'sm')}${esc(th('{name} draws', { name: rawName(v, D.artist) }))}</h2></div>`;
      stage = `${caseCard(v, me, open)}${line}${sheet(v, { draw: mine && !sent ? a.turn : null, inkMs: a.inkMs })}${orderStrip(v)}`;
      break;
    }
    case 'D_VOTE': {
      const sel = UI.sel.dvote ?? a.vote;
      stage = `${caseCard(v, me, open)}${sheet(v, { cls: 'small' })}
        <div class="d-suspects" data-key="dsus">${(a.targets ?? []).map((id) => `<button type="button" class="d-suspect ${sel === id ? 'sel' : ''} ${a.vote === id ? 'stamped' : ''}" data-act="dPick" data-id="${id}" aria-pressed="${sel === id}" style="--pen:${inkOf(v, id)}" data-key="dsus-${id}">${disc(v, id, 'sm')}<b>${pname(v, id)}</b>${a.vote === id ? waxSeal('s') : ''}</button>`).join('')}</div>
        ${a.vote ? waiting(v) : ''}`;
      break;
    }
    case 'D_GUESS':
      if (a.type === 'dguess') {
        stage = `<div class="d-turn me caught" data-key="dguess-me"><span class="kicker blood">${esc(t('Caught'))}</span><h2>${esc(t('Name the word'))}</h2><p>${esc(t('One guess. Name it, and you still score.'))}</p></div>
          ${wordGrid(v, { act: 'dGuessPick', sel: UI.sel.dguess ?? null })}${sheet(v, { cls: 'small' })}`;
      } else {
        stage = `<div class="d-turn caught" data-key="dguess"><span class="kicker blood">${esc(t('Caught'))}</span><h2>${disc(v, D.forger, 'sm')}${pname(v, D.forger)}</h2><p>${esc(t('The Forger names the word from these eight…'))}</p></div>
          ${wordGrid(v)}${sheet(v, { cls: 'small' })}`;
      }
      break;
    case 'D_REVEAL': {
      const L = D.last;
      if (!L) break;
      const mine = L.deltas?.[me?.id] ?? 0;
      stage = `<section class="d-verdict ${L.caught ? 'caught' : 'escaped'}" data-key="dverdict-${L.round}">
          <span class="kicker">${esc(t('It was'))}</span><b class="d-stamp">${esc(L.wordText)}</b>
          <p>${disc(v, L.forger, 'sm')}<span>${esc(outcome(v, L))}${L.caught && L.guessText && !L.named ? ` <small>${esc(th('They said {word}.', { word: L.guessText }))}</small>` : ''}</span></p>
          ${me && !me.moderator ? `<em class="d-gain ${mine ? 'up' : ''}">${mine ? `+${mine}` : '+0'}</em>` : ''}</section>
        ${sheet(v, { replay: true, key: `dreplay-${L.round}` })}`;
      break;
    }
    default: break;
  }
  return `${head(v)}${stage}`;
}

export function sketchesDock(v, h) {
  const { S: UI, btn, holdBtn, commitBtn, sealedNote, rawName: rn } = h;
  const a = v.action || {};
  switch (a.type) {
    case 'ddraw':
      if (drawnThisTurn(a.turn)) return [sealedNote(t('Sent · the pencil passes on'), 'dsent')];
      return [btn(esc(t('Pass without drawing')), 'dPass', 'btn-ghost', false, 'dpass')];
    case 'dvote': {
      const sel = UI.sel.dvote ?? null;
      if (sel && sel !== a.vote) return [commitBtn('secret', 'dVote', th('Point at {name}', { name: rn(sel) }))];
      if (a.vote) return [sealedNote(th('You point at {name}', { name: rn(a.vote) }), `dv-${a.vote}`)];
      return [`<span class="dock-note" data-key="dvn">${esc(t('Who never saw the word?'))}</span>`];
    }
    case 'dguess': {
      const sel = UI.sel.dguess;
      const w = v.sketches?.options?.find((o) => o.i === sel)?.w;
      return [holdBtn('dGuess', w ? th('Hold to name {word}', { word: w }) : t('Pick a word'), 'btn-blood', { dis: sel == null })];
    }
    case 'dreveal': return v.sketches?.last?.strokes?.length ? [btn(esc(t('Save the sketch')), 'dSave', 'btn-ghost', false, 'dsave', `data-round="${v.sketches.last.round}"`)] : [];
    default: return [];
  }
}

export function sketchesActs(h) {
  const { S: UI, V, send, render, haptic } = h;
  return {
    dPeek() { const k = `${V().phaseId}`; (UI.ui.dpeek ||= {})[k] = !UI.ui.dpeek[k]; haptic(8); render(); },
    dPick(el) { UI.sel.dvote = el.dataset.id; haptic(6); render(); },
    async dVote() { if (UI.sel.dvote) { const ok = await send('d.vote', { target: UI.sel.dvote }); if (ok) UI.sel.dvote = null; } },
    dGuessPick(el) { UI.sel.dguess = Number(el.dataset.id); haptic(6); render(); },
    async dGuess() { if (UI.sel.dguess != null) await send('d.guess', { word: UI.sel.dguess }); },
    async dPass() { const a = V().action; if (a?.type === 'ddraw') await send('d.stroke', { turn: a.turn, pts: [] }); },
    /** Save one sketch as an image (shared where the phone can, downloaded elsewhere). */
    async dSave(el) {
      const v = V(); const D = v?.sketches;
      const r = [...(D?.history ?? []), D?.last].find((x) => x && String(x.round) === el.dataset.round);
      if (!r?.strokes?.length) return;
      haptic(8);
      await shareCard({ masthead: 'Dead Set', mode: `${t('Criminal Sketches')} · ${th('Sketch {n} of {m}', { n: ROMAN[r.round] ?? r.round, m: ROMAN[D.rounds] ?? D.rounds })}`,
        kicker: t('It was'), word: r.wordText, line: outcome(v, r), strokes: r.strokes.map((x) => ({ pts: x.pts, ink: inkOf(v, x.by) })), seal: SEAL_SVG, url: location.host },
      { sketch: true, path: pathD });
    },
    dSet(el) { send('host.settings', { d: { [el.dataset.id]: Number(el.value) } }, { quiet: true }); },
  };
}
export const SKETCHES_QUIET = ['dPeek', 'dPick', 'dGuessPick'];

// ── Scenes ─────────────────────────────────────────────────────────────────
export function sketchesMoment(l) {
  if (l.ev === 'd-start') return { type: 'dstart', round: l.round, first: l.first, sound: 'page' };
  if (l.ev === 'd-votes') return { type: 'dvotes', tally: l.tally, accused: l.accused, caught: !!l.caught, sound: l.caught ? 'stamp' : 'whoosh' };
  if (l.ev === 'd-reveal') return { type: 'dreveal', round: l.round, forger: l.forger, caught: !!l.caught, named: !!l.named, sound: l.caught && !l.named ? 'approve' : 'reveal' };
  return null;
}
export const D_MOMENT_TIME = { dstart: 5200, dvotes: 4600, dreveal: 7600 };

export function sketchesMomentHtml(m, h) {
  const { letters, V } = h;
  const v = V();
  const D = v?.sketches;
  if (!D) return '';
  if (m.type === 'dstart') {
    return `<div class="m-art d-mart">${emblem('witness')}</div><span class="kicker">${esc(th('Sketch {n} of {m}', { n: ROMAN[m.round] ?? m.round, m: ROMAN[D.rounds] ?? D.rounds }))}</span>
      <h1 class="m-title">${letters(D.catName)}</h1><p class="m-sub d-first" style="--pen:${inkOf(v, m.first)}">${disc(v, m.first, 'sm')}${esc(th('{name} draws first', { name: rawName(v, m.first) }))}</p>`;
  }
  if (m.type === 'dvotes') {
    const rows = Object.entries(m.tally ?? {}).sort((a, b) => b[1] - a[1]);
    const title = m.accused ? rawName(v, m.accused) : t('A tie');
    const sub = m.caught ? t('The Forger is caught.') : m.accused ? t('Wrong. The Forger slips away.') : t('No one is accused. The Forger slips away.');
    return `<span class="kicker">${esc(t('The table points'))}</span>
      <p class="d-tally">${rows.map(([id, n], i) => `<span class="${id === m.accused ? 'top' : ''}" style="--i:${i};--pen:${inkOf(v, id)}">${disc(v, id, 'lg')}<b>${n}</b></span>`).join('')}</p>
      <h1 class="m-title ${m.caught ? 'blood' : ''}">${letters(title)}</h1><p class="m-sub">${esc(sub)}</p>`;
  }
  const L = D.last;
  if (!L) return '';
  return `<span class="kicker">${esc(t('It was'))}</span><h1 class="m-title d-word-title">${letters(L.wordText)}</h1>
    <p class="m-sub d-forger">${disc(v, L.forger, 'sm')}${esc(outcome(v, L))}</p>
    <div class="d-scene-sheet">${sheet(v, { replay: true, key: `dmreplay-${L.round}`, cls: 'scene' })}</div>`;
}

// ── Lobby ──────────────────────────────────────────────────────────────────
/** How it works: the lobby's step 2 and the guide's chapter header. */
export function explainerHtml() {
  return explainer(t('How Criminal Sketches works'), [
    ['witness', t('A secret word'), t('Every Witness reads the same word. The Forger reads only its category.')],
    ['p_feather', t('One stroke each'), t('In turn, each player adds one continuous line to the sketch on their phone. Every stroke shows on the TV as it is drawn.')],
    ['maskedvote', t('Point at the Forger'), t('When the sketch is done, everyone points. Most votes is accused; a tie lets the Forger go.')],
    ['charlatan', t('One guess'), t('A caught Forger may still name the word from eight. Escape scores 2, naming it 1; catching it scores every Witness.')],
  ], glyph, 'dexplain');
}

/** The lobby's sample sketch: a cat, in five inks. */
const loop = (cx, cy, r, from = 0, to = Math.PI * 2, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return [Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.92)]; }).flat();
const DEMO = [
  { ink: INKS[0], pts: loop(500, 560, 250) },
  { ink: INKS[1], pts: [300, 420, 330, 190, 440, 330] },
  { ink: INKS[2], pts: [560, 330, 670, 190, 700, 420] },
  { ink: INKS[3], pts: [...loop(410, 520, 34), ...loop(590, 520, 34)] },
  { ink: INKS[4], pts: [500, 600, 470, 640, 500, 660, 530, 640, 500, 600] },
  { ink: INKS[5], pts: [250, 610, 420, 640] },
  { ink: INKS[6], pts: [580, 640, 760, 600] },
];

export function sketchesLobbyDeck(v, isHost, h) {
  const n = v.players.length;
  const s = { rounds: 4, laps: 2, ...(v.settings.d ?? {}) };
  const sel = (key, value, opts) => `<select class="input lang-select" data-act-change="dSet" data-id="${key}">${opts.map(([x, l]) => `<option value="${x}" ${Number(value) === x ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const rounds = [3, 4, 5].map((x) => [x, String(x)]);
  const laps = [1, 2, 3].map((x) => [x, String(x)]);
  return `${explainerHtml(v)}
    <section class="lobby-deck" data-key="ddeck">
    <div class="rule lstep">${t(n === 1 ? 'The deck · {n} player' : 'The deck · {n} players', { n })}</div>
    <p class="small muted">${n >= 5 ? esc(t('Every word can be drawn: no abstract ideas, no weather, no sounds.')) : esc(t('Seat 5 to 10 players.'))}</p>
    <div class="d-sheet lobby" data-key="ddemo-wrap"><i class="d-corners" aria-hidden="true"></i>${sketchSvg(v, { strokes: DEMO, key: 'ddemo', last: false })}</div>
    ${settingRow(isHost, t('Sketches'), t('Each round is one sketch with a new Forger.'), sel('rounds', s.rounds, rounds), rounds.find((x) => x[0] === s.rounds)?.[1] ?? '')}
    ${settingRow(isHost, t('Strokes per player'), t('How many times the pencil goes round the table for each sketch.'), sel('laps', s.laps, laps), laps.find((x) => x[0] === s.laps)?.[1] ?? '')}
    ${h.music ?? ''}
    ${v.dScores ? scoreLedger(v, v.dScores, { title: t('Last game'), key: 'dlast' }) : ''}
  </section>`;
}

// ── End ────────────────────────────────────────────────────────────────────
/** The end of the game: the case file slammed shut, a red stamp across it. */
export const caseClosedArt = () => `<div class="d-closed" aria-hidden="true"><div class="d-closed-file"><span class="df-tab">${esc(t('Case file'))}</span><i class="d-closed-lines"></i></div><b class="d-closed-stamp">${esc(t('Case closed'))}</b></div>`;


export const sketchesTitle = (v) => { const w = v.sketches?.winners ?? []; return w.length ? tp('{names} wins', '{names} win', w.length, { names: w.map((id) => rawName(v, id)) }) : t('The End'); };

export function sketchesEndHtml(v) {
  const D = v.sketches;
  if (!D?.winners) return '';
  const back = v.deadline ? `<p class="center-text small muted">${t('Back to the lobby in')} <b class="clock" data-clock></b></p>` : '';
  const escaped = Object.fromEntries(v.players.map((p) => [p.id, 0]));
  for (const r of D.history ?? []) if (!r.caught) escaped[r.forger]++;
  // Every sketch of the game, small, each one saved as an image with a tap.
  const rows = (D.history ?? []).map((r) => `<li class="${r.caught ? 'caught' : 'escaped'}" data-key="dh-${r.round}">
      ${sheet(v, { strokes: r.strokes ?? [], key: `dhist-${r.round}`, cls: 'thumb' })}
      <span class="dh-txt"><b>${esc(r.wordText)}</b><small>${disc(v, r.forger, 'xs')}${esc(outcome(v, r))}</small></span>
      ${r.strokes?.length ? `<button type="button" class="btn btn-sm btn-ghost" data-act="dSave" data-round="${r.round}">${esc(t('Save'))}</button>` : ''}</li>`).join('');
  return `${back}${scoreLedger(v, D.scores, { title: t('The sharpest eyes'), key: 'dend', winners: D.winners,
    extra: (id) => (escaped[id] ? `<small>${esc(th('got away {n}×', { n: escaped[id] }))}</small>` : '') })}
    <section data-key="dhist"><div class="rule">${t('Every sketch')}</div><ol class="d-hist">${rows}</ol></section>`;
}

// ── TV ─────────────────────────────────────────────────────────────────────
/** Each seat's ink as a ring round its portrait (a scoped rule per seat; the colours are public, like the seats). */
function inkRings(v) {
  const now = v.phase === 'D_DRAW' ? v.sketches?.artist : null;
  const rules = v.players.map((p) => `.dboard [data-key="tok-${CSS.escape(p.id)}"] .tok-disc{--pen:${inkOf(v, p.id)}}`).join('');
  return `<style data-key="dinks">${rules}${now ? `.dboard [data-key="tok-${CSS.escape(now)}"] .tok-disc{--pen-w:2}` : ''}</style>`;
}

function sketchesNow(v) {
  const D = v.sketches;
  const L = D.last;
  const k = th('Sketch {n} of {m}', { n: ROMAN[D.round] ?? D.round, m: ROMAN[D.rounds] ?? D.rounds });
  switch (v.phase) {
    case 'D_WORD': return { kicker: k, title: esc(t('Read your word')), line: esc(th('{name} draws first.', { name: rawName(v, D.order[0]) })), herald: t('Read your word on your phone. Tell no one.') };
    case 'D_DRAW': return { kicker: k, title: esc(th('{name} draws', { name: rawName(v, D.artist) })), line: esc(th('Stroke {n} of {m}', { n: strokeNo(D), m: turnsTotal(D) })), herald: t('One stroke each. Talk it over between turns.') };
    case 'D_VOTE': return { kicker: k, title: esc(t('Who never saw the word?')), line: esc(th('Votes in · {done}/{total}', v.progress ?? { done: 0, total: 0 })), herald: t('Point at the Forger on your phone.') };
    case 'D_GUESS': return { kicker: k, title: esc(th('{name} is caught', { name: rawName(v, D.forger) })), line: esc(t('One guess from eight words.')), herald: t('The Forger names the word.'), tone: 'red' };
    case 'D_REVEAL': return { kicker: k, title: esc(L?.wordText ?? ''), line: L ? esc(outcome(v, L)) : '', herald: D.round >= D.rounds ? t('The last sketch. The verdict follows.') : t('The next sketch follows.') };
    case 'ENDED': return { kicker: t('The end'), title: '', line: '', herald: t('The host chooses: again, or another game.') };
    default: return { title: '', line: '', herald: '' };
  }
}

export function sketchesBoard(v, h) {
  const { ring: table } = h;
  const D = v.sketches;
  if (!D) return '';
  const now = sketchesNow(v);
  if (v.phase === 'ENDED') {
    return tvFrame(v, h, { stage: tvPodium(v, { scores: D.scores, rounds: (D.history ?? []).map((r) => r.deltas ?? {}) }), ledger: `${nowCard({ ...now, title: '' })}${tvScores(v, D.scores)}`, herald: now.herald, key: 'board-d', cls: 'dboard is-ended' });
  }
  const L = v.phase === 'D_REVEAL' ? D.last : null;
  // The reveal draws the table's pointing as arrows (votes are secret until then).
  const pairs = L ? Object.entries(L.votes ?? {}).map(([from, to]) => ({ from, to, cls: to === L.forger ? 'hit' : 'miss' })) : [];
  const marks = v.phase === 'D_VOTE' ? Object.fromEntries((D.locked ?? []).map((id) => [id, '✓'])) : L || v.phase === 'D_GUESS' ? { [D.forger]: '?' } : {};
  const ringHtml = table(v, { center: `<span class="c-sub">${esc(D.catName)}</span>`, extra: pairs.length ? seatArrows(v, pairs, `darr-${D.round}`) : '', marks, turn: v.phase === 'D_DRAW' ? D.artist : null });
  const replay = !!L;
  const stage = `${inkRings(v)}<div class="duo d-duo"><div class="duo-t">${ringHtml}</div>
    <div class="duo-h">${sheet(v, replay ? { replay: true, key: `dtvreplay-${L.round}`, cls: 'tv' } : { key: 'dtvsheet', cls: 'tv' })}</div></div>`;
  const words = v.phase === 'D_GUESS' || L?.caught ? panel(t('The eight words'), wordGrid(v, L ? { mark: L.word, guess: L.guess } : {}), 'dtvwords') : '';
  const ledger = `${nowCard(now)}${words}${scoreLedger(v, D.scores, { title: t('The witnesses'), key: 'dtled' })}`;
  return tvFrame(v, h, { stage, ledger, herald: now.herald, key: 'board-d', cls: 'dboard' });
}
