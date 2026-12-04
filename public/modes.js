// The mode registry (CONSISTENCY-PASS B7): one entry per game mode, pure data, importable by the server like
// interludes.js. Every list of modes elsewhere (the lobby's families, the rematch rule, the body's mode
// attribute, the lobby music, end-screen rules) reads from here, so a new mode is added in one place.
//
// Strings are English translation keys; callers pass them through t().

/** The lobby's families, in order: modes grouped by their core mechanic. */
export const FAMILIES = [
  { id: 'hidden', title: 'Hidden Allegiances', sub: 'Secret sides, a town that must find its killers.' },
  { id: 'hands', title: 'Changing Hands', sub: 'Role cards change owners while nobody is looking. Trust your memory.' },
  { id: 'reading', title: 'Reading the Room', sub: 'No hidden sides: read the people around you, and outguess them.' },
  { id: 'signs', title: 'Signs & Riddles', sub: 'Someone knows the secret and may only hint. Read the signs.' },
  { id: 'wager', title: 'Bluff & Wager', sub: 'Bury, bid and dare. A quick game of nerve.' },
  { id: 'clock', title: 'Against the Clock', sub: 'Co-operative, under the clock. Talk fast, read carefully.' },
];

/**
 * Per mode:
 * - family, emblem, blurb: the lobby card (the title is the preset's name; Classic's is `name`).
 * - accent, minutes, tags: the game's cover (A1) and the picker's filters (S1). accent mirrors the mode mood (B1);
 *   minutes is a typical game (placeholders until measured); tags: words, bluff, cards, elimination, nodeath, quick, easy.
 * - min, max: players.
 * - prefix: the engine's phase prefix (null for Classic's day/night phases).
 * - rematchReady: the end screen returns the table to the lobby with everyone ready.
 * - draw: the first-player scene ('wheel', 'coin', 'fan' or null).
 * - lobbyMood: the music the lobby plays while this mode is chosen.
 * - rolesAtEnd: the end screen turns every role card face up (and lists every secret).
 * - aliveCount: the header counts the living.
 * - story: the mode deals WHO / WHERE / WHY story cards.
 * - utility: the row under the table (C3), fixed slots in this order, each only when present: My card (the
 *   role sheet), The board (a mode reference sheet), Notes ('*' every private note, or one note kind), Story.
 * - remote: remote play (a chat) changes something here, so the lobby offers Same room / Remote (C7).
 * - unit, count, offset, roman: the header's word (C4) is the unit of play and its number, read from the view at
 *   `count` (plus `offset`); Roman only where the count stays small and is part of the story (C5).
 */
export const MODES = {
  classic: { family: 'hidden', emblem: 'death', accent: 'var(--blood-ink)', minutes: 45, tags: ['bluff','elimination'], name: 'Classic Dead Set', blurb: 'Hidden roles, night kills, Dreams and Rule cards. 5–25 players.', min: 5, max: 25,
    prefix: null, rematchReady: false, draw: null, lobbyMood: 'lobby', rolesAtEnd: true, aliveCount: true, story: true, utility: { card: true, notes: '*', story: true, rules: true }, remote: true },
  missions: { family: 'hidden', emblem: 'lantern', accent: '#d69c4c', minutes: 30, tags: ['bluff','nodeath'], blurb: 'Teams, votes and sabotage. Nobody dies. 5–12 players.', min: 5, max: 12,
    prefix: 'M_', rematchReady: false, draw: 'wheel', lobbyMood: 'mGather', rolesAtEnd: true, aliveCount: false, story: true, unit: 'Mission', count: 'missions.mission', offset: 1, roman: true, utility: { card: true, notes: '*', story: true }, remote: true },
  carnival: { family: 'hands', emblem: 'maskedvote', accent: '#c9587a', minutes: 20, tags: ['bluff','cards','nodeath'], blurb: 'A masked ball of bluff and memory: swap masks, claim powers, gather Souls. 4–12 players.', min: 4, max: 12,
    prefix: 'K_', rematchReady: true, draw: 'wheel', lobbyMood: 'kUnmask', unit: 'Turn', count: 'carnival.turnNo', utility: { board: 'masks', notes: 'look', notesIf: 'carnival.diary' } },
  midnight: { family: 'hands', emblem: 'moon', accent: '#9aa6dc', minutes: 10, tags: ['bluff','cards','quick'], blurb: 'One night, one vote: cards change hands in the dark. 4–12 players.', min: 4, max: 12,
    prefix: 'N_', rematchReady: true, draw: null, lobbyMood: 'nDeal', utility: { board: 'ncards', notes: 'nsee' } },
  omen: { family: 'reading', emblem: 'p_compass', accent: '#dcb65e', minutes: 20, tags: ['nodeath','easy'], blurb: 'A wheel of Life, Death and Rebirth that anyone may secretly turn. Predict where it stops. 4–12 players.', min: 4, max: 12,
    prefix: 'O_', rematchReady: true, draw: null, lobbyMood: 'oShow', unit: 'Round', count: 'omen.round' },
  mirror: { family: 'reading', emblem: 's_self', accent: 'var(--mirror)', minutes: 20, tags: ['nodeath','easy'], blurb: 'Answer a dilemma, and predict how a friend answers it. 4–12 players.', min: 4, max: 12,
    prefix: 'W_', rematchReady: true, draw: null, lobbyMood: 'wTalk', unit: 'Dilemma', count: 'mirror.round' },
  sketches: { family: 'signs', emblem: 'witness', accent: '#c99a6e', minutes: 15, tags: ['bluff','nodeath','easy'], blurb: 'A police sketch drawn one stroke at a time; one of you never saw the thing. 5–10 players.', min: 5, max: 10,
    prefix: 'D_', rematchReady: true, draw: null, lobbyMood: 'dSketch', unit: 'Sketch', count: 'sketches.round', roman: true },
  exorcism: { family: 'signs', emblem: 'demon', accent: '#b49ae8', minutes: 10, tags: ['words','bluff','nodeath','quick','easy'], blurb: 'A word game of bluff: one word each, then name the Demon. 3–12 players.', min: 3, max: 12,
    prefix: 'X_', rematchReady: true, draw: 'wheel', lobbyMood: 'xLobby', rolesAtEnd: true, unit: 'Round', count: 'exorcism.round', utility: { card: true, notes: '*' }, remote: true },
  seance: { family: 'signs', emblem: 'shade', accent: '#e4b46a', minutes: 30, tags: ['nodeath'], blurb: 'A silent Ghost sends visions; find who, where and why, and the Deceiver. 4–10 players.', min: 4, max: 10,
    prefix: 'S_', rematchReady: true, draw: 'wheel', lobbyMood: 'sGather', unit: 'Round', count: 'seance.round', utility: { board: 'sboard', notes: '*' } },
  graverobbers: { family: 'signs', emblem: 'headstone', accent: '#93b272', minutes: 25, tags: ['words','nodeath'], blurb: 'Two crews dig a cemetery of words or icons; one word and a number from the Undertaker. 4–12 players.', min: 4, max: 12,
    prefix: 'G_', rematchReady: true, draw: 'coin', lobbyMood: 'gYard', unit: 'Turn', count: 'graverobbers.turnNo' },
  mimic: { family: 'signs', emblem: 'mimic', accent: '#a2b8a9', minutes: 10, tags: ['words','bluff','nodeath','quick','easy'], blurb: 'Everyone knows the place except the Mimic. Ask, answer, accuse. 4–12 players.', min: 4, max: 12,
    prefix: 'Q_', rematchReady: true, draw: 'fan', lobbyMood: 'qDeal', unit: 'Question', count: 'mimic.askCount', offset: 1 },
  curse: { family: 'clock', emblem: 'curse', accent: '#a8423c', minutes: 20, tags: ['nodeath'], blurb: 'One of you holds a cursed reliquary; the rest hold its torn grimoire. Break every seal before the clock runs out. 2–10 players.', min: 2, max: 10,
    prefix: 'U_', rematchReady: true, draw: null, lobbyMood: 'uWait', unit: 'Curse', count: 'curse.round' },
  fragments: { family: 'clock', emblem: 'whispers', accent: '#a8423c', minutes: 20, tags: ['nodeath'], blurb: 'Everyone holds seals, and pages that only concern someone else\'s. Talk, all at once, before the clock runs out. 2–10 players.', min: 2, max: 10,
    prefix: 'F_', rematchReady: true, draw: null, lobbyMood: 'uWait', unit: 'Curse', count: 'curse.round' },
  treasure: { family: 'wager', emblem: 'coin', accent: '#d9a441', minutes: 20, tags: ['nodeath','easy'], blurb: 'Down a crypt one vault at a time: climb out with your share, or go deeper and risk being buried. 4–12 players.', min: 4, max: 12,
    prefix: 'H_', rematchReady: true, draw: null, lobbyMood: 'hDescend', unit: 'Expedition', count: 'treasure.exp', roman: true },
  ritual: { family: 'hidden', emblem: 'cult', accent: '#4fa3a0', minutes: 25, tags: ['bluff','nodeath'], blurb: 'Three rites, three runes, three hands at once, and one of you wants the gate open. 5–10 players.', min: 5, max: 10,
    prefix: 'RI_', rematchReady: true, draw: null, lobbyMood: 'rChant', rolesAtEnd: true, unit: 'Rite', count: 'ritual.rite', roman: true, utility: { card: true } },
  coffins: { family: 'wager', emblem: 'undertaker', accent: '#a3b4c2', minutes: 15, tags: ['bluff','nodeath','easy'], blurb: 'A quick bluffing game: bury gold, hide your curse, bid and dig. 3–10 players.', min: 3, max: 10,
    prefix: 'C_', rematchReady: true, draw: 'wheel', lobbyMood: 'cLobby', unit: 'Round', count: 'coffins.round', utility: { card: true, notes: '*' } },
};

export const MODE_IDS = Object.keys(MODES);
export const modeInfo = (id) => MODES[id] ?? MODES.classic;
/** The mode a phase belongs to (by its prefix), or null for Classic's and shared phases. */
export const modeOfPhase = (phase) => MODE_IDS.find((id) => MODES[id].prefix && String(phase ?? '').startsWith(MODES[id].prefix)) ?? null;
/** Modes whose end screen sends everyone back to the lobby ready to go again. */
export const REMATCH_READY = MODE_IDS.filter((id) => MODES[id].rematchReady);
/** The collection at a glance, for the home page. */
export const COLLECTION = { modes: MODE_IDS.length, min: Math.min(...MODE_IDS.map((id) => MODES[id].min)), max: Math.max(...MODE_IDS.map((id) => MODES[id].max)) };
