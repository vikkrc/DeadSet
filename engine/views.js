// Audience-filtered views (§20 "Event views"). Every payload sent to a client is
// built here. A player's view only ever contains: public facts, their own
// secrets, and — for active Death members — their teammates. Nothing else.
import { ROLES, DREAMS, RULE_CARDS, PRESETS, modeOf, roleInMode } from './content.js';
import {
  byId, nameOf, hasRule, deathTeam, upcomingNight, isDayPhase,
  quietDay,
} from './state.js';
import { setupReport, nominees, chatChannels, ballotWeight } from './game.js';
import { recommend } from './recommend.js';
import { exorcismPublic, exorcismAction, exorcismProgress, exorcismSecrets, xKnowledge, isExorcismPhase, X_ADVANCE_LABEL, X_REDRAW_PHASES } from './exorcism.js';
import { coffinsPublic, coffinsAction, coffinsProgress, coffinsSecrets, coffinsMe, isCoffinsPhase, C_ADVANCE_LABEL } from './coffins.js';
import { midnightPublic, midnightAction, midnightProgress, midnightSecrets, midnightMe, isMidnightPhase, N_ADVANCE_LABEL } from './midnight.js';
import { gravePublic, graveAction, graveProgress, graveSecrets, graveMe, isGravePhase, G_ADVANCE_LABEL } from './graverobbers.js';
import { mimicPublic, mimicAction, mimicProgress, mimicSecrets, mimicMe, isMimicPhase, Q_ADVANCE_LABEL } from './mimic.js';
import { omenPublic, omenAction, omenProgress, omenSecrets, omenMe, isOmenPhase, O_ADVANCE_LABEL } from './omen.js';
import { mirrorPublic, mirrorAction, mirrorProgress, mirrorSecrets, mirrorMe, isMirrorPhase, W_ADVANCE_LABEL } from './mirror.js';
import { sketchesPublic, sketchesAction, sketchesProgress, sketchesSecrets, sketchesMe, isSketchPhase, D_ADVANCE_LABEL } from './sketches.js';
import { cursePublic, curseAction, curseProgress, curseSecrets, curseMe, isCursePhase, U_ADVANCE_LABEL } from './curse.js';
import { huntPublic, huntAction, huntProgress, huntSecrets, huntMe, isHuntPhase, H_ADVANCE_LABEL } from './treasure.js';
import { ritualPublic, ritualAction, ritualProgress, ritualSecrets, ritualMe, isRitualPhase, RI_ADVANCE_LABEL } from './ritual.js';
import { seancePublic, seanceAction, seanceProgress, seanceSecrets, seanceMe, isSeancePhase, S_ADVANCE_LABEL } from './seance.js';
import { carnivalPublic, carnivalAction, carnivalProgress, carnivalSecrets, carnivalMe, carnivalPrivate, isCarnivalPhase, K_ADVANCE_LABEL } from './carnival.js';
import { missionPublic, missionAction, missionMe, missionSecrets, isMissionPhase, MISSION_ADVANCE_LABEL } from './missions.js';

const roleCard = (id) => {
  const r = ROLES[id];
  if (!r) return null;
  return { id: r.id, name: r.name, alias: r.alias ?? null, glyph: r.glyph, alignment: r.alignment, when: r.when, summary: r.summary, detail: r.detail };
};

/**
 * N3, DS-026: who the table is waiting for, only in steps every player takes alike (reading a card, a vote or ballot
 * everyone casts), so a name says nothing about a role. Never at night, never for a team or a secret subset.
 */
const notIn = (m, obj) => m.players.filter((p) => !(obj && p.id in obj)).map((p) => p.id);
const WAITING = {
  X_REVEAL: (m) => m.players.filter((p) => !p.acknowledged).map((p) => p.id),
  M_REVEAL: (m) => m.players.filter((p) => !p.acknowledged).map((p) => p.id),
  X_VOTE: (m) => notIn(m, m.X?.votes),
  M_VOTE: (m) => notIn(m, m.M?.votes),
  N_DEAL: (m) => notIn(m, m.N?.acks),
  N_VOTE: (m) => notIn(m, m.N?.votes),
  Q_INTRO: (m) => notIn(m, m.Q?.acks),
  Q_FINAL: (m) => notIn(m, m.Q?.finalVotes),
  O_SECRET: (m) => notIn(m, m.O?.ballots),
  W_CHOOSE: (m) => notIn(m, m.W?.ballots),
  S_INTRO: (m) => notIn(m, m.S?.acks),
  G_INTRO: (m) => notIn(m, m.G?.acks),
};
function progress(m) {
  const p = progressOf(m);
  if (p && !p.waiting && WAITING[m.phase]) { try { p.waiting = WAITING[m.phase](m); } catch { /* no list */ } }
  return p;
}
function progressOf(m) {
  if (isExorcismPhase(m.phase)) return exorcismProgress(m);
  if (isCoffinsPhase(m.phase)) return coffinsProgress(m);
  if (isCarnivalPhase(m.phase)) return carnivalProgress(m);
  if (isMidnightPhase(m.phase)) return midnightProgress(m);
  if (isSeancePhase(m.phase)) return seanceProgress(m);
  if (isGravePhase(m.phase)) return graveProgress(m);
  if (isMimicPhase(m.phase)) return mimicProgress(m);
  if (isOmenPhase(m.phase)) return omenProgress(m);
  if (isMirrorPhase(m.phase)) return mirrorProgress(m);
  if (isSketchPhase(m.phase)) return sketchesProgress(m);
  if (isCursePhase(m.phase)) return curseProgress(m);
  if (isHuntPhase(m.phase)) return huntProgress(m);
  if (isRitualPhase(m.phase)) return ritualProgress(m);
  const N = m.night;
  switch (m.phase) {
    case 'LOBBY': return { label: 'ready', done: m.players.filter((p) => p.ready).length, total: m.players.length };
    case 'M_REVEAL': return { label: 'have seen their role', done: m.players.filter((p) => p.acknowledged).length, total: m.players.length };
    case 'M_VOTE': return { label: 'votes in', done: Object.keys(m.M.votes).length, total: m.players.length };
    case 'M_MISSION': return { label: 'cards played', done: Object.keys(m.M.plays).length, total: m.M.proposal.team.length };
    case 'M_NIGHT': return { label: 'asleep', done: Object.keys(m.M.night.done).length, total: m.players.length };
    case 'M_LAST_STAND': return { label: 'votes in', done: Object.keys(m.M.stand.votes).length, total: m.players.length };
    // N3: who the table is waiting for, where that is no secret (reading your card; having voted). Never at night.
    case 'NIGHT_0_REVEAL': return { label: 'have seen their role', done: m.players.filter((p) => p.acknowledged).length, total: m.players.length, waiting: m.players.filter((p) => !p.acknowledged).map((p) => p.id) };
    case 'NIGHT_ACTIONS': return { label: 'asleep', done: N.aliveAtOpen.filter((id) => N.done[id]).length, total: N.aliveAtOpen.length };
    case 'DAY_VOTING': {
      const d = m.day;
      const ghosts = d.ghostVoters.length ? { ghostDone: Object.keys(d.ghostBallots).length, ghostTotal: d.ghostVoters.length } : {};
      return { label: 'ballots recorded', done: Object.keys(d.ballots).length, total: d.eligibleVoters.length, waiting: d.eligibleVoters.filter((id) => !(id in d.ballots)), ...ghosts };
    }
    default: return null;
  }
}

const ADVANCE_LABEL = {
  LOBBY: 'Start match',
  NIGHT_0_REVEAL: 'Force Day 1',
  DAY_PREP: 'Open discussion',
  DAY_DISCUSSION: 'Close nominations',
  DAY_DEFENSE: 'Next defence',
  DAY_VOTING: 'Lock the vote',
  DAY_RESOLVING: 'Skip final act',
  NIGHT_DREAM_SWAP: 'Open night actions now',
  NIGHT_ACTIONS: 'Bring the dawn',
  ...MISSION_ADVANCE_LABEL,
  ...X_ADVANCE_LABEL,
  ...C_ADVANCE_LABEL,
  ...K_ADVANCE_LABEL,
  ...N_ADVANCE_LABEL,
  ...S_ADVANCE_LABEL,
  ...G_ADVANCE_LABEL,
  ...Q_ADVANCE_LABEL,
  ...O_ADVANCE_LABEL,
  ...W_ADVANCE_LABEL,
  ...D_ADVANCE_LABEL,
  ...U_ADVANCE_LABEL,
  ...H_ADVANCE_LABEL,
  ...RI_ADVANCE_LABEL,
};

export function publicView(m, now = Date.now()) {
  const ended = m.phase === 'ENDED';
  const revealAll = ended && m.settings.endReveal && m.winner !== null;
  const revealDead = m.settings.revealOnDeath && !hasRule(m, 'HIDDEN_ROLES');
  const list = nominees(m);
  const v = {
    code: m.code, phase: m.phase, phaseId: m.phaseId, version: m.stateVersion, rulesVersion: m.rulesVersion, gameSeq: m.gameSeq ?? 0,
    dayNumber: m.dayNumber, nightNumber: m.nightNumber, deadline: m.deadline, serverNow: now,
    hostId: m.hostId, moderated: m.moderated,
    preset: m.config?.preset ?? m.settings.preset,
    transport: m.settings.transport,
    rec: m.phase === 'LOBBY' ? { n: m.players.length, tuned: !!m.recTuned, facts: recommend(modeOf(m.settings.preset), m.players.length).facts } : null,
    table: { threads: !!m.settings.threads, score: m.settings.score !== false, scoreTheme: m.settings.scoreTheme ?? 'classic', pace: m.settings.pace === 'brisk' ? 'brisk' : 'cinematic', lang: m.settings.lang || 'en', bloodMoon: m.config ? m.config.bloodMoon : m.settings.bloodMoon !== false, finalTwoDeath: m.config ? m.config.finalTwoDeath : !!m.settings.finalTwoDeath, tieBreak: m.config?.tieBreak ?? m.settings.tieBreak ?? 'none', psycho: m.config?.psycho ?? m.settings.psycho ?? 'once', quietFirstDay: m.config ? m.config.quietFirstDay : m.settings.quietFirstDay !== false, backdrops: m.settings.backdrops !== false, clues: m.settings.clues !== false, clueOdds: m.settings.clueOdds ?? 1, lovers: !!m.settings.lovers, cult: !!m.settings.cult, ripper: !!m.settings.ripper, leaderMode: m.config?.leaderMode ?? m.settings.leaderMode ?? 'next', dreams: !!(m.config ? m.config.dreams : m.settings.dreams) },
    bloodMoon: !!m.night?.bloodMoon,
    doomsday: m.config?.doomsday ? m.config.doomsdayDays : null,
    scenario: m.scenario, activeRules: m.activeRules.map((id) => RULE_CARDS[id]),
    players: m.players.map((p) => ({
      id: p.id, name: p.name, seat: p.seat, alive: p.alive, connected: p.connected || !!p.bot, avatar: p.avatar ?? null, bot: !!p.bot,
      lover: revealAll ? p.lover ?? null : undefined,
      ready: m.phase === 'LOBBY' ? p.ready : undefined,
      revived: !!p.tempRevival, immune: !!m.day?.immune.includes(p.id) && isDayPhase(m.phase),
      diedAt: p.alive ? null : p.diedAt ?? null,
      role: revealAll || (!p.alive && revealDead && m.phase !== 'LOBBY') ? roleCard(p.roleId) : null,
      originalRole: revealAll && p.originalRoleId !== p.roleId ? roleCard(p.originalRoleId) : null,
      alignment: revealAll ? p.alignment : null,
    })),
    progress: progress(m),
    log: m.publicLog.slice(-250),
    winner: m.winner, endReason: m.endReason, jesterId: m.jesterId ?? null,
    mode: m.phase === 'LOBBY' || !m.config ? modeOf(m.settings.preset) : m.config.mode ?? (m.config.missions ? 'missions' : 'classic'),
  };
  if (m.M && m.phase !== 'LOBBY') v.missions = missionPublic(m);
  if (m.X && m.phase !== 'LOBBY') v.exorcism = exorcismPublic(m);
  if (m.C && m.phase !== 'LOBBY') v.coffins = coffinsPublic(m);
  if (m.cScores && Object.keys(m.cScores).length) v.cScores = m.cScores;
  if (m.phase === 'LOBBY' && m.cMatch) v.cMatch = m.cMatch;
  if (m.K && m.phase !== 'LOBBY') v.carnival = carnivalPublic(m);
  if (m.kScores && Object.keys(m.kScores).length) v.kScores = m.kScores;
  if (m.phase === 'LOBBY' && m.kMatch) v.kMatch = m.kMatch;
  if (m.N && m.phase !== 'LOBBY') v.midnight = midnightPublic(m);
  if (m.nScores && Object.keys(m.nScores).length) v.nScores = m.nScores;
  if (m.phase === 'LOBBY' && m.nMatch) v.nMatch = m.nMatch;
  if (m.S && m.phase !== 'LOBBY') v.seance = seancePublic(m);
  if (m.sScores && Object.keys(m.sScores).length) v.sScores = m.sScores;
  if (m.phase === 'LOBBY' && m.sMatch) v.sMatch = m.sMatch;
  if (m.G && m.phase !== 'LOBBY') v.graverobbers = gravePublic(m);
  if (m.gScores && Object.keys(m.gScores).length) v.gScores = m.gScores;
  if (m.phase === 'LOBBY' && m.gMatch) v.gMatch = m.gMatch;
  if (m.Q && m.phase !== 'LOBBY') v.mimic = mimicPublic(m);
  if (m.qScores && Object.keys(m.qScores).length) v.qScores = m.qScores;
  if (m.phase === 'LOBBY' && m.qMatch) v.qMatch = m.qMatch;
  if (m.O && m.phase !== 'LOBBY') v.omen = omenPublic(m);
  if (m.W && m.phase !== 'LOBBY') v.mirror = mirrorPublic(m);
  if (m.D && m.phase !== 'LOBBY') v.sketches = sketchesPublic(m);
  if (m.U && m.phase !== 'LOBBY') v.curse = cursePublic(m);
  if (m.H && m.phase !== 'LOBBY') v.treasure = huntPublic(m);
  if (m.R && m.phase !== 'LOBBY') v.ritual = ritualPublic(m);
  if (m.phase === 'LOBBY' && m.hScores) v.hScores = m.hScores;
  if (m.phase === 'LOBBY' && m.oScores) v.oScores = m.oScores;
  if (m.phase === 'LOBBY' && m.wScores) v.wScores = m.wScores;
  if (m.phase === 'LOBBY' && m.dScores) v.dScores = m.dScores;
  if (m.xScores && Object.keys(m.xScores).length) v.xScores = m.xScores;
  // The end-of-game recap reveals every action, so it follows the role reveal.
  if (revealAll && m.history?.length) v.recap = m.history;
  if (m.day && isDayPhase(m.phase)) {
    v.day = {
      nominations: m.day.nominations.map((x) => ({ by: x.by, target: x.target })),
      nominees: list,
      defenseIndex: m.day.defenseIndex,
      speaking: m.phase === 'DAY_DEFENSE' ? list[m.day.defenseIndex] ?? null : null,
      majority: hasRule(m, 'MAJORITY_RULE') ? m.day.eligibleVoters.length / 2 : null,
      retaliation: !!m.day.retaliation,
    };
    // Open Ballot: every vote is public as it comes in.
    if (hasRule(m, 'OPEN_BALLOT') && ['DAY_VOTING', 'DAY_RESOLVING'].includes(m.phase)) v.day.openBallots = { ...m.day.ballots, ...m.day.ghostBallots };
  }
  if (m.phase === 'LOBBY') {
    v.settings = m.settings;
    v.setup = setupReport(m);
    v.presets = Object.values(PRESETS).map((p) => ({ id: p.id, name: p.name, blurb: p.blurb, min: p.min, max: p.max, rulesMin: p.rulesMin, rulesMax: p.rulesMax, ruleIds: p.ruleIds, recommended: !!p.recommended, custom: !!p.custom, missions: !!p.missions, exorcism: !!p.exorcism, coffins: !!p.coffins, carnival: !!p.carnival, midnight: !!p.midnight, seance: !!p.seance, graverobbers: !!p.graverobbers, mimic: !!p.mimic, omen: !!p.omen, mirror: !!p.mirror, pool: p.pool }));
  }
  return v;
}

/**
 * DS-004: what advancing (or the timer running out, which is the same handler) does to anyone who has not acted, in
 * each phase where that is more than a pass. Public wording only: it never says which card a random choice took.
 */
const ADVANCE_NOTE = {
  NIGHT_0_REVEAL: 'Day 1 begins for everyone, whether they have read their card or not.',
  NIGHT_ACTIONS: 'Anyone who has not chosen does nothing tonight.',
  DAY_VOTING: 'Anyone who has not voted abstains.',
  C_BURY: 'Anyone still choosing buries a random coffin from their hand.',
  C_TURN: 'The player on turn buries a random coffin from their hand; with none left, they challenge for one.',
  C_BID: 'The player on turn passes.',
  C_DIG: 'The digger opens the next coffin: their own first, then one picked at random.',
  C_LOSE: 'The game picks which coffin is lost.',
  K_TURN: 'The dancer on turn peeks at their own mask (in a forced first dance, they swap with someone at random).',
  M_VOTE: 'Anyone who has not voted counts as Approve.',
  M_MISSION: 'A team member who has not played a card plays Success.',
};
export function hostControls(m) {
  const c = { advance: null, extend: !!m.deadline, end: m.phase !== 'LOBBY' && m.phase !== 'ENDED', rematch: m.phase === 'ENDED' };
  if (ADVANCE_LABEL[m.phase]) { c.advance = ADVANCE_LABEL[m.phase]; c.note = ADVANCE_NOTE[m.phase] ?? null; }
  if (m.X && X_REDRAW_PHASES.includes(m.phase)) c.redraw = true;
  if (m.phase === 'DAY_DISCUSSION' && quietDay(m)) { c.advance = 'End the discussion'; c.note = 'There are no nominations today; the night follows.'; }
  if (m.phase === 'DAY_DEFENSE') {
    const list = nominees(m);
    if (m.day.defenseIndex >= list.length - 1) c.advance = 'Open the vote';
    else c.skipAll = 'Skip to vote';
  }
  return c;
}

/** Private view for one seated player. */
export function playerView(m, pid, now = Date.now()) {
  const p = byId(m, pid);
  const base = publicView(m, now);
  if (!p) return base;
  const started = m.phase !== 'LOBBY';
  const me = {
    id: p.id, name: p.name, seat: p.seat, alive: p.alive, isHost: m.hostId === p.id,
    role: started ? roleCard(p.roleId) : null,
    originalRole: started && p.originalRoleId !== p.roleId ? roleCard(p.originalRoleId) : null,
    alignment: started ? p.alignment : null,
    mimicPowerless: !!p.mimicPowerless,
    charges: p.charges,
    statuses: p.statuses.map((s) => s.type),
    revived: p.tempRevival ? { expiresAfterNight: p.tempRevival.expiresAfterNight } : null,
    acknowledged: p.acknowledged,
    ready: p.ready,
  };
  if (m.M && started) Object.assign(me, missionMe(m, p));
  if (m.X && started) me.x = xKnowledge(m, p);
  if (m.C && started) me.c = coffinsMe(m, p);
  if (m.K && started) me.k = carnivalMe(m, p);
  if (m.N && started) me.n = midnightMe(m, p);
  if (m.S && started) me.s = seanceMe(m, p);
  if (m.G && started) me.g = graveMe(m, p);
  if (m.Q && started) me.q = mimicMe(m, p);
  if (m.O && started) me.o = omenMe(m, p);
  if (m.W && started) me.w = mirrorMe(m, p);
  if (m.D && started) me.d = sketchesMe(m, p);
  if (m.U && started) me.u = curseMe(m, p);
  if (m.H && started) me.h = huntMe(m, p);
  if (m.R && started) me.r = ritualMe(m, p);
  if (started && p.lover) me.lover = { id: p.lover, name: nameOf(m, p.lover), alive: !!byId(m, p.lover)?.alive };
  if (started && p.alignment === 'CULT') me.cultmates = m.players.filter((x) => x.alignment === 'CULT' && x.id !== p.id).map((x) => ({ id: x.id, name: x.name, alive: x.alive }));
  // Death teammates: only for currently active (or about-to-be-active) members.
  if (started && p.alive && p.alignment === 'DEATH' && p.teamJoinNight != null && p.teamJoinNight <= upcomingNight(m)) {
    me.teammates = deathTeam(m).filter((x) => x.id !== p.id).map((x) => ({ id: x.id, name: x.name }));
  } else if (started && p.alignment === 'DEATH' && p.alive) {
    me.joinsTeamNight = p.teamJoinNight;
  }
  // Dream (night only; Snatchers see their card during the swap window).
  const N = m.night;
  // Everyone reads their drawn Dream during nightfall; a swap shows at the end.
  if (N && m.phase === 'NIGHT_DREAM_SWAP' && N.initialDreams[p.id]) me.dream = DREAMS[N.initialDreams[p.id]];
  if (N && m.phase === 'NIGHT_ACTIONS' && N.dreams[p.id]) {
    me.dream = DREAMS[N.dreams[p.id]];
    if (N.initialDreams[p.id] && N.initialDreams[p.id] !== N.dreams[p.id]) {
      me.dreamFrom = DREAMS[N.initialDreams[p.id]];
      me.dreamStole = N.initialSnatchers.includes(p.id) && !!N.swaps[p.id];
    }
  }
  if (N?.sleepwalk[p.id] && m.phase === 'NIGHT_ACTIONS') me.sleepwalkPartner = nameOf(m, N.sleepwalk[p.id]);

  // D3: a ghost sees only their own hunches until the end.
  if (m.config?.mode === 'classic' && !p.alive && m.phase !== 'ENDED') me.hunches = (m.ghostHunches ?? []).filter((h) => h.by === p.id && h.day === m.dayNumber).map((h) => h.target);
  const v = { ...base, me, private: (m.K && m.phase !== 'LOBBY' ? carnivalPrivate(m, p, m.privateLog[p.id] || []) : (m.privateLog[p.id] || [])).slice(-120), action: actionFor(m, p), chats: chatsFor(m, p) };
  if (me.isHost) v.host = hostControls(m);
  return v;
}

function actionFor(m, p) {
  if (isMissionPhase(m.phase)) return missionAction(m, p);
  if (isExorcismPhase(m.phase)) return exorcismAction(m, p);
  if (isCoffinsPhase(m.phase)) return coffinsAction(m, p);
  if (isCarnivalPhase(m.phase)) return carnivalAction(m, p);
  if (isMidnightPhase(m.phase)) return midnightAction(m, p);
  if (isSeancePhase(m.phase)) return seanceAction(m, p);
  if (isGravePhase(m.phase)) return graveAction(m, p);
  if (isMimicPhase(m.phase)) return mimicAction(m, p);
  if (isOmenPhase(m.phase)) return omenAction(m, p);
  if (isMirrorPhase(m.phase)) return mirrorAction(m, p);
  if (isSketchPhase(m.phase)) return sketchesAction(m, p);
  if (isCursePhase(m.phase)) return curseAction(m, p);
  if (isHuntPhase(m.phase)) return huntAction(m, p);
  if (isRitualPhase(m.phase)) return ritualAction(m, p);
  const N = m.night;
  const d = m.day;
  switch (m.phase) {
    case 'LOBBY': return { type: 'ready', ready: p.ready };
    case 'NIGHT_0_REVEAL': return { type: 'ack', done: p.acknowledged };
    case 'NIGHT_DREAM_SWAP':
      if (!p.alive || !N.aliveAtOpen.includes(p.id)) return { type: 'spectate' };
      return {
        type: 'swap', done: false, snatcher: N.initialSnatchers.includes(p.id),
        targets: N.initialSnatchers.includes(p.id) ? N.aliveAtOpen.filter((id) => id !== p.id) : [],
        choice: N.swaps[p.id] ?? null,
      };
    case 'NIGHT_ACTIONS': {
      if (!p.alive || !N.aliveAtOpen.includes(p.id)) return { type: 'spectate' };
      const schema = N.schemas[p.id];
      const a = { type: 'night', done: !!N.done[p.id], schema: null, submitted: N.actions[p.id]?.uses ?? null };
      if (schema && schema.kind !== 'death') {
        a.schema = { ...schema, role: roleCard(schema.roleId), charges: p.charges[schema.roleId] ?? null };
        if (schema.kind === 'chat') a.conspire = N.conspire[p.id] ?? null;
      }
      if (schema?.kind === 'death') {
        const D = N.death;
        a.death = {
          members: D.members.map((id) => ({ id, name: nameOf(m, id) })),
          capacity: D.capacity,
          proposals: D.proposals,
          confirmed: Object.fromEntries(D.members.map((id) => [id, Array.isArray(D.confirmed[id])])),
          targets: N.aliveAtOpen.filter((id) => !D.members.includes(id)),
          paralysed: N.dreams[p.id] === 'SLEEP_PARALYSIS',
        };
      }
      if (N.dreams[p.id] === 'SHARED_NIGHTMARE') {
        a.nightmare = { targets: N.aliveAtOpen.filter((id) => id !== p.id), choice: N.nightmare[p.id] ?? null };
      }
      return a;
    }
    case 'DAY_PREP': {
      if (!p.alive) return { type: 'spectate' };
      const out = { type: 'morning', abilities: [] };
      if (p.roleId === 'DIPLOMAT' && p.charges.DIPLOMAT > 0) out.abilities.push({ kind: 'immunity' });
      if (p.roleId === 'DIPLOMAT' && d.immune.includes(p.id)) out.abilities.push({ kind: 'immune' });
      if (p.roleId === 'VIGILANTE' && p.charges.VIGILANTE > 0 && p.alignment !== 'DEATH') {
        out.abilities.push({ kind: 'shoot', targets: m.players.filter((x) => x.alive && x.id !== p.id).map((x) => x.id), choice: d.shots[p.id] ?? null });
      }
      return out;
    }
    case 'DAY_DISCUSSION': {
      if (!p.alive) return { type: 'spectate' };
      if (quietDay(m)) return { type: 'talk' };
      const mine = d.nominations.find((x) => x.by === p.id);
      return {
        type: 'nominate', mine: mine?.target ?? null,
        targets: m.players.filter((x) => x.alive && (x.id !== p.id || m.settings.selfNomination) && !d.immune.includes(x.id)).map((x) => x.id),
      };
    }
    case 'DAY_DEFENSE': return { type: 'defense' };
    case 'DAY_VOTING': {
      const cands = nominees(m);
      if (p.alive && d.eligibleVoters.includes(p.id)) {
        return { type: 'ballot', candidates: cands, choice: d.ballots[p.id] ?? null, weight: ballotWeight(m, p), selfVote: m.settings.selfVote };
      }
      if (!p.alive && d.ghostVoters.includes(p.id)) {
        return { type: 'ballot', ghost: true, candidates: cands, choice: d.ghostBallots[p.id] ?? null, weight: 1, majority: hasRule(m, 'MAJORITY_RULE') };
      }
      return { type: p.alive ? 'novote' : 'spectate' };
    }
    case 'DAY_RESOLVING':
      if (d.retaliation?.actorId === p.id) return { type: 'retaliate', targets: d.retaliation.targets };
      return { type: 'wait' };
    default: return { type: 'none' };
  }
}

function chatsFor(m, p) {
  return chatChannels(m, p).map((ch) => {
    const c = m.chats[ch.id];
    const anon = c?.kind === 'conspire' && c.members[0] !== p.id;
    return {
      id: ch.id, label: ch.label, canSend: ch.canSend,
      messages: (c?.messages || []).slice(-80).map((x) => ({
        from: anon && x.from !== p.id ? null : x.from,
        name: x.from === p.id ? 'You' : anon ? 'Stranger' : nameOf(m, x.from),
        text: x.text, ts: x.ts,
      })),
    };
  });
}

/** Opt-in trusted moderator: a non-playing host who sees everything. */
export function moderatorView(m, now = Date.now()) {
  const v = publicView(m, now);
  const N = m.night;
  v.me = { id: m.moderatorId, isHost: true, moderator: true };
  v.host = hostControls(m);
  v.manualRoles = m.phase === 'LOBBY' ? m.manualRoles : undefined;
  // Only roles this mode can deal: the moderator never sees another mode's roles.
  v.allRoles = Object.values(ROLES).filter((r) => roleInMode(r.id, modeOf(m.settings.preset))).map((r) => ({ id: r.id, name: r.name, set: r.set }));
  v.secrets = m.phase === 'LOBBY' ? null : m.players.map((p) => ({
    id: p.id, role: roleCard(p.roleId)?.name, roleId: p.roleId, alignment: p.alignment, charges: p.charges,
    dream: N?.dreams[p.id] ? DREAMS[N.dreams[p.id]].name : null, dreamId: N?.dreams[p.id] ?? null,
    statuses: p.statuses.map((s) => s.type),
    action: N?.actions[p.id]?.uses ?? null, done: N ? !!N.done[p.id] : null,
    ballot: m.day?.ballots[p.id] ?? null,
  }));
  if (m.M && m.phase !== 'LOBBY') v.missionSecrets = missionSecrets(m);
  if (m.X && m.phase !== 'LOBBY') v.xSecrets = exorcismSecrets(m);
  if (m.C && m.phase !== 'LOBBY') v.cSecrets = coffinsSecrets(m);
  if (m.K && m.phase !== 'LOBBY') v.kSecrets = carnivalSecrets(m);
  if (m.N && m.phase !== 'LOBBY') v.nSecrets = midnightSecrets(m);
  if (m.S && m.phase !== 'LOBBY') v.sSecrets = seanceSecrets(m);
  if (m.G && m.phase !== 'LOBBY') v.gSecrets = graveSecrets(m);
  if (m.Q && m.phase !== 'LOBBY') v.qSecrets = mimicSecrets(m);
  if (m.O && m.phase !== 'LOBBY') v.oSecrets = omenSecrets(m);
  if (m.W && m.phase !== 'LOBBY') v.wSecrets = mirrorSecrets(m);
  if (m.D && m.phase !== 'LOBBY') v.dSecrets = sketchesSecrets(m);
  if (m.U && m.phase !== 'LOBBY') v.uSecrets = curseSecrets(m);
  if (m.H && m.phase !== 'LOBBY') v.hSecrets = huntSecrets(m);
  if (m.R && m.phase !== 'LOBBY') v.rSecrets = ritualSecrets(m);
  if (N?.death) v.deathTeam = { members: N.death.members, capacity: N.death.capacity, proposals: N.death.proposals, confirmed: N.death.confirmed };
  v.private = [];
  v.action = { type: 'moderator' };
  v.chats = [];
  return v;
}
