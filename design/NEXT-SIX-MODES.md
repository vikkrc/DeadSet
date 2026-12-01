# Dead Set: six modes, worked out

**Version 1.0, 1 December 2026.** Design only: nothing here is built. Rules, loops, player experience, the Dead Set framing,
and the new technology the modes need.

| Mode | Players | Length | Kind | Family | New tech |
|---|---:|---|---|---|---|
| **Treasure Hunters** | 4–12 | 15–20 min | Push your luck, everyone for themselves | Bluff & Wager | None |
| **The Ritual** | 5–10 | 20–30 min | Co-operative runes with hidden Cultists | Hidden Allegiances | None |
| **Ectoplasm** (was *Sketches*) | 5–10 | 10–15 min | Draw the word; one of you is faking | Signs & Riddles | **Live shared drawing** |
| **The Vault** | 4–10 | 15–25 min | Co-operative logic locks | Quiet Hands | Puzzle solver and generator (offline) |
| **The Binding** (new, after *Keep Talking and Nobody Explodes*) | 3–10 | 10–20 min | One player breaks a curse; everyone else holds scattered pages of the grimoire | **Against the Clock** (new) | Seal engine, timed touch input, grimoire generator |
| **Poltergeist** (new, after *Spaceteam*, with a grimoire) | 3–10 | 15–20 min | Everyone has controls and orders; the orders are for someone else's controls, and half are in code | **Against the Clock** (new) | Live delta channel, fast commands, device features |

It builds on `design/TWELVE-MODES-SPEC.md` (the shared implementation contract, §A, still applies to all six) and
fixes or changes that spec where marked **Change**. Where a rule is a tuning value, it says so and names what the bot
simulations must show before it is final.

---

## 0. Common to all six: the Dead Set frame

Every mode below uses the platform as it now stands. They are listed once here so each mode can just name them.

- **The Codex look.** Vellum cards with a gilt hairline, ink grounds, oxblood for danger, gilt for success, pencil
  etchings (`public/emblems.js`), blackletter titles, the Garamond text face. No photographic or realistic art; no new
  colours beyond the existing tokens (each mode picks one accent, as the TV frame's lozenge corners do).
- **The TV frame** (`tvFrame`): header (wordmark, phase word, step line, clock, bell), stage + ledger, band (herald,
  progress beads, join code). Each mode names its **stage hero**, its **ledger panels** and its **herald lines**.
- **Scenes** on the TV use the scene kit: a kicker, a title in blackletter, an object on a medallion, a held breath,
  a turn, a stamp. The **arch** carries every phase change.
- **Ends**: the peak (faces, not a title), the honours one at a time (`engine/awards.js` gets each mode's honours),
  the podium and race for points games (`tvPodium`), the evening across games.
- **The Gazette** prints one headline per round or game for the evening's front page.
- **Sound**: each mode gets a mood in `scorethemes.js` and three or four stings (the list is under each mode).
- **Privacy rule** (unchanged): nothing secret is readable from the TV, from sound, from timing or from motion. Every
  simultaneous choice reveals at once; "waiting for" lists appear only where who is waiting is no secret.
- **Bots** play every mode from legal information only, so the practice table and the simulations both work.

---

## 1. Treasure Hunters

> *The crypt goes down further than the maps. The deeper you go, the richer the dead, and the angrier.*

**4–12 players · 15–20 min · push your luck · everyone for themselves · Bluff & Wager · talking allowed.**

### 1.1 The Dead Set framing

A company of grave-diggers descends a crypt under the town's chapel, one vault at a time, by lantern. Each vault
holds grave goods, or something that does not want to be woken. Everyone goes down together; each decides alone
when to climb out.

- **Cast (reused):** players as their portraits, each with a **lantern** (`lantern`). Grave goods are **coins**
  (`coin`). Relics are the personal-item etchings (`p_key`, `p_watch`, `p_compass`, `p_box`, `p_candle`…).
- **Hazards (three kinds, reused art):** the **Wraith** (`shade`), the **Cave-in** (`brittle`), the **Curse** (`curse`).
- **Accent:** ochre-gilt (lamp light) on ink.
- **New art:** the crypt section (a vertical cutaway of stacked vaults) and a rope ladder. Small.

### 1.2 Components

- **The crypt deck**, reshuffled for every expedition: 15 grave-good cards `[1,1,2,2,3,3,3,4,4,4,5,5,6,6,7]`,
  3 Wraiths, 3 Cave-ins, 3 Curses, plus **one relic** for this expedition (**Change**, see 1.6).
- **Banked treasure** per player, kept across the five expeditions. Unbanked treasure is never kept.
- **The floor**: treasure revealed in this expedition and not yet taken.

### 1.3 Setup

Five expeditions. Everyone starts with 0 banked. The deck's contents are public (the ledger shows what is left in it);
its order is secret and server-shuffled.

### 1.4 The loop (one expedition)

| Phase | Time | What happens |
|---|---|---|
| `TH_DESCEND` | 4 s scene | "Expedition III": everyone's lantern lights, the rope drops. The first card is revealed. |
| `TH_REVEAL` | 3–4 s scene | One card turns. Grave goods: the coins fall onto the floor pile. First hazard of a kind: a warning (it stays on the wall). **Second of the same kind: the crypt collapses** (see below). A relic: it sits on the floor, unclaimed. |
| `TH_CHOICE` | 20 s | Everyone still below decides privately: **Deeper** or **Climb out**. Changeable until it locks. Timeout = Climb out (and no relic, see below). |
| `TH_SPLIT` | 4 s scene | All choices turn at once. The climbers share the floor; the rest go deeper. Then the next card. |

- **Climbing out:** climbers split the floor equally, rounded down (`floor(floor / climbers)` each); the remainder stays
  on the floor for those who stay. Climbers bank immediately and watch the rest of the expedition.
- **The relic** (**Change**): it can only be taken by **one climber alone**. If exactly one player climbs out
  (voluntarily, not by timeout), they also take every relic on the floor. If two or more climb out, the relic stays.
  Relic values: 5 in expeditions I–III, 10 in IV–V. This replaces the old flat +2 "lone leaver" bonus with something
  you can see on the floor and want.
- **Collapse:** the second card of a hazard kind already seen in this expedition ends the expedition at once. Everyone
  still below gets nothing from this expedition; the floor and any relic are lost. Earlier climbers keep what they banked.
- **The sealed hazard** (**Change**): after a collapse, one card of the hazard that caused it is removed from the
  deck for the rest of the game. Later expeditions are slightly safer, which pulls everyone deeper.
- **Depth** (**Change**): expedition *k* allows at most **5 + k** reveals (6, 7, 8, 9, 10). After the last allowed
  reveal, if nobody has collapsed, everyone still below climbs out together and splits the floor. A relic is not
  taken on this forced climb.
- **Everyone out:** if all players have climbed, the expedition ends; the floor's remainder is lost.

After five expeditions the most banked treasure wins. Ties share the win (contract §A2).

### 1.5 The player's experience

- **Phone, deciding:** two large cards side by side, the lantern (**Deeper**) and the rope (**Climb out**), and above
  them the facts that matter: floor value, "your share if you climb now (alone / with everyone)", the hazards already
  on the wall, how many cards remain of each kind. A hold-to-confirm seal. After locking, the card you chose stays
  face down with "Sealed. You can change it until 0:00".
- **Phone, climbed out:** your lantern is on the rope at the top; you watch the rest live. Your bank counts up.
- **TV stage:** the crypt in cross-section. Each reveal adds a vault one storey lower; grave goods heap in the floor
  pile at the bottom; warnings hang on the wall of the vault where they appeared; the relic glows in its vault.
  Explorers are portraits on the rope; climbers rise to the top. The disc of the frame shows the floor value.
- **TV ledger:** the Now card ("Expedition III · 5 still below · floor 11"); the deck count by kind (the risk
  everyone is reading); banked treasure as coin rows.
- **Scenes:** the card turn (lift, held breath, turn); a first hazard (the etching flares, a low sting); a
  **collapse** (the cutaway cracks, dust falls, the portraits still below grey out with a stamp: *Buried*); the split
  (coins fly up the rope to each climber's bank).
- **Herald lines:** "Deeper, or climb out? Decide on your phone." · "The crypt is quiet. For now."
- **Sound:** a dripping, creaking bed under the lantern; coin clink per treasure; a breathing sting for the first
  hazard of a kind; a deep rumble and a single bell for a collapse; a rope creak for climbers.
- **Privacy:** no early lock-ins are shown; all choices turn together; the band counts "x of y have decided" only.
- **End:** the podium and the race (`tvPodium`, rounds = expeditions). Honours: *Greedy to the last* (deepest
  survived), *First rope* (climbed earliest on average), *Grave robber* (most relics), *Buried twice* (collapsed most).
- **Gazette:** "Cave-in under the chapel: three buried, Ilka climbs out rich".

### 1.6 Why the changes

The old spec's six-card limit made every expedition short and every decision small; the flat +2 for a lone leaver
was invisible. A relic on the floor that only a lone climber can take creates the best moment of the genre (two
players eyeing each other: who climbs first?). Growing depth and a sealed hazard give the five expeditions an arc.

### 1.7 Bots and balance

- **Bot:** estimates P(collapse on next card) from the remaining deck and the hazards on the wall; climbs when
  `share now > expected value of staying × risk appetite` (personality: cautious 0.8, steady 1.0, greedy 1.3); climbs
  early when alone it could take a relic of 10.
- **Sim targets** (1,000 games per table size): average banked treasure of the winner 30–45; at least one collapse
  in 50–70% of expeditions; average climb-out after reveal 3–5; no fixed strategy (always climb at floor ≥ X)
  wins more than 35% against mixed bots.

---

## 2. The Ritual

> *Three rites to close the gate. One of you wants it open.*

**5–10 players · 20–30 min · co-operative runes with hidden Cultists · Hidden Allegiances · talking allowed.**

### 2.1 The Dead Set framing

The town's Living gather in the chapel to close a gate between worlds. Each rite needs three runes laid on the altar
by three hands at once. Among them are Cultists, who want the gate open. Nobody dies; the rite itself is the contest.

- **Runes (reused emblems):** **Sun** (`sun`), **Moon** (`moon`), **Key** (`key`), **Ash** (`smoke`), **Veil**
  (`veiled`), and at 8–10 players a sixth, **Star** (`star`).
- **Cast:** the Living (`living`), the Cultist (`cult`), the Conductor wears the stole (`magistrate`).
- **Accent:** candle-gold; failures in oxblood.
- **New art:** the altar with three sockets; rune stones (an emblem on a round stone). Small.

### 2.2 Sides

| Players | Living | Cultists | Rune kinds | Corruptions |
|---|---|---|---|---|
| 5–7 | N−1 | 1 | 5 | 1 |
| 8–10 | N−2 | 2 (they know each other) | 6 | 1 each |

**Change:** two Cultists at 8–10. With one Cultist at a big table the Living simply avoid the three people on any
failed rite and win; the bot simulations of the old rules point that way.

### 2.3 The loop

| Phase | Time | What happens |
|---|---|---|
| `RI_DEAL` | 8 s | A public **recipe** of three different runes; every player gets two private runes. |
| `RI_COUNCIL` | 120 s | Everyone talks: who holds what (truth or lies), who should lay the stones. |
| `RI_PICK` | 30 s | The **Conductor** (rotating clockwise) picks three players, themself allowed. Timeout: the Conductor and the next two seats. |
| `RI_LAY` | 30 s | The three each lay one of their two runes face down. A Cultist may spend their Corruption to lay any rune kind instead. Timeout: a random one of your two (never a Corruption). |
| `RI_REVEAL` | 6 s scene | The three stones are **shuffled** and turned on the altar. Success only if the three are exactly the recipe. |

- **Anonymous reveal** (**Change**): the stones are shown in a shuffled order, never by who laid them. In the old
  spec each stone sat next to its player, so a single sabotage exposed the Cultist at once. Now a failure only says
  "one of these three", and honest failures are possible (a Living who had none of the needed runes, or two players
  laying the same rune), which is the Cultists' cover.
- **The fair deal:** the server guarantees at least one trio of Living players that could complete the recipe
  (exhaustive check; redeal if not). **Scarcity** (**Change**, tuning): it also caps the number of such Living trios at
  3, so the table has to find the right hands rather than any hands.
- **Win:** three successes for the Living, three failures for the Cultists, whichever first (at most five rites).
- **No final accusation** (unchanged): the rite is the contest.

### 2.4 The player's experience

- **Phone, council:** your two runes as stones in your hand; your role card behind a cover (tap to look). The
  Cultists see each other's portraits marked. The recipe above.
- **Phone, Conductor:** the table ring; tap three seats; a seal.
- **Phone, chosen:** your two stones; tap one; hold to lay. A Cultist sees a third option, *Corrupt*: pick any rune
  kind, with "You can do this once" and the stone turning oxblood under the thumb.
- **TV stage:** the altar in the disc of the ring with three empty sockets etched with the recipe's runes; the chosen
  three get a gilt halo at their seats. Three candles (successes) on the left of the altar, three cracks (failures)
  on the right.
- **Reveal scene:** three stones drop into the sockets in a shuffled order; a held breath; they turn together; on
  success the sockets glow and a candle lights; on failure the wrong stone (or stones) cracks in oxblood and a crack
  runs across the altar. The scene never says which hand laid which stone.
- **Ledger:** the Now card; the rite record: each past rite's trio and its result (the deduction the table is doing,
  like Missions' grid); the rune key (which emblem is which rune).
- **Herald lines:** "The Conductor chooses three hands." · "Lay your stone on your phone."
- **Sound:** a low choir bed; a stone knock per stone; a bright chord for success; a cracking organ note for failure.
- **End:** the peak (Living: the candles; Cultists: the gate opening behind their faces). Honours: *Steady hand*
  (most successful rites laid), *Silver tongue* (a Cultist never on a failed rite yet the gate opened), *Blind
  Conductor* (picked the most failed trios).
- **Gazette:** "Second rite fails: the altar cracks; the chapel whispers of Bram".

### 2.5 Bots and balance

- **Living bot:** claims its true runes; as Conductor picks the trio with the best claimed coverage that avoids
  players on failed rites, weighted by how often.
- **Cultist bot:** claims runes the recipe needs (lies) to get picked; lays a wrong rune when its partner isn't on
  the rite or when the score is 2–2; otherwise sometimes lays right to keep cover; corrupts on the decisive rite.
- **Sim targets:** Living win 45–55% at every table size with mixed bots; a Cultist is on at least 60% of failed
  rites (sabotage isn't free) but no more than 85% (cover exists). Levers: scarcity cap, Corruptions, recipe size.

---

## 3. Ectoplasm (was *Sketches*)

> *The spirits draw through the living. One hand at this table is only pretending.*

**5–10 players · 10–15 min a game (3–5 rounds) · draw and bluff · Signs & Riddles · talking allowed between turns.**

### 3.1 The name

*Sketches* is plain. **Ectoplasm** names the stuff spirits draw with, fits the Séance family of the brand, and is
funny on a TV. Alternatives: *Spirit Drawing*, *Automatic Hand*. The faker is **the Forger**.

### 3.2 Framing

A table of mediums lets a spirit guide their hands: each adds one stroke of ectoplasm to a shared drawing. Every
medium knows what the spirit is drawing. One does not: the Forger, who must add strokes that look as if they do.

- **Cast:** Mediums (`medium`), the Forger (`charlatan`).
- **Look:** the drawing grows on a vellum sheet in pencil, each player's ink a distinct muted colour (oxblood, lapis,
  verdigris, ochre, plum, slate, rust, moss, sepia, ash; the seat ring uses the same colours), with the pencil filter
  the WHERE etchings use, so even bad drawings look like the brand.
- **New art:** none beyond the sheet frame; the drawing is the art.

### 3.3 Content

The word pool from Exorcism and Graverobbers, filtered to **drawable** nouns (a curated `draw` tag: concrete,
visual, not text-dependent), grouped by category (*Animals*, *In the kitchen*, *At the cemetery*…), in all seven
languages. Target 300 drawable words per language.

### 3.4 The loop (one round)

| Phase | Time | What happens |
|---|---|---|
| `EC_WORD` | 10 s | Everyone sees the **category**. Mediums see the **word**; the Forger sees "You are the Forger". |
| `EC_DRAW` | 2 laps | In seat order from a random first artist, each player draws **one continuous stroke**: finger down, draw, finger up (max 6 s of ink or a length cap). Then the next player. Two laps. |
| `EC_VOTE` | 30 s | Everyone points at who they think is the Forger. |
| `EC_GUESS` | 20 s | If the Forger is caught (most votes, ties = not caught), they pick the word from **8 words of the category** (no typing, no spelling, language-safe). |
| `EC_REVEAL` | 6 s scene | The word, the Forger, the vote; the drawing replays stroke by stroke. |

- **Scoring per round:** the Forger escapes: Forger +2. Caught but names the word: Forger +1. Caught and wrong:
  every Medium +1. A Medium who voted for the Forger: +1 more.
- **A game:** 3–5 rounds (host choice); the Forger is drawn at random, never twice in a row.
- **Stroke limits:** a turn ends at finger-up, at 6 s, or at the length cap. Tapping without moving draws a dot (allowed).
  A timeout draws nothing ("the spirit was silent").

### 3.5 The player's experience

- **Phone, your turn:** the sheet fills the screen in your ink colour; a soft countdown ring around it; a ghost
  outline of the last stroke. Your word (or "Forger") sits behind a tap-to-peek cover at the top.
- **Phone, others' turns:** the sheet live, the current artist's colour glowing at their seat chip.
- **TV stage:** the sheet large in the ornate frame; strokes appear **live** as they are drawn, in pencil; the seat
  ring at the side shows whose turn (ink colour halo). Category in the header step line.
- **Vote:** the tally columns; the guess (8 word cards); the reveal (the Forger's portrait, the word stamped, then the
  drawing replays in time-lapse with each stroke labelled by colour).
- **Herald lines:** "Bram draws. One stroke." · "Who never knew the word?"
- **Sound:** a quill scratch while ink flows (from the stroke's real length, never its content); a breath at each
  hand-over; a harpsichord sting for the reveal.
- **End:** the podium; the evening keeps the best drawing of the night (see 3.7: export).
- **Gazette:** "Spirit draws a *lighthouse*; Forger draws a *carrot*".

### 3.6 New technology: live shared drawing

Everything else in Dead Set changes a few times a minute and sends a full filtered snapshot per change over SSE.
A stroke is 30–120 points a second; that model cannot carry it. What is needed:

1. **Stroke capture on the phone** (`public/ink.js`):
   - Pointer Events with `setPointerCapture`; `getCoalescedEvents()` for smooth lines; `touch-action: none` on
     the sheet; ignore second fingers; palm rejection by `pointerType` and contact size.
   - Normalise points to a 0–1000 square (independent of screen size), quantise to integers, drop points closer
     than 2 units, simplify with Ramer–Douglas–Peucker (ε = 1.5) at the end.
   - Draw locally at once (no round trip) on a `<canvas>`, so the artist never feels lag.
2. **Streaming to the server:**
   - While drawing, the phone sends **chunks** every 80 ms: `{stroke: id, seq: n, pts: [x,y,dt,…]}` (about 0.5 KB).
     The final chunk carries `end: true` and the simplified full stroke, which replaces the chunks.
   - Sent as a new lightweight endpoint `POST /api/rooms/:code/ink` (not the command path: no idempotency store, no
     state version bump), authenticated by the seat token, rejected unless it is that seat's turn and within the time
     and length caps. Server stores only the final simplified stroke in the match state (persisted with the room),
     and keeps chunks in memory.
3. **Fan-out (the live delta channel, shared with Poltergeist, §6.6):**
   - A new SSE event type `event: ink` carrying the chunk, sent to every client of the room **without** rebuilding
     the view. Snapshots (`event: state`) still carry the full committed drawing for anyone joining late or
     reconnecting.
   - Ordering by `(stroke, seq)`; a missing chunk is simply skipped (the final stroke repairs it).
   - Budget: 10 players × 2 laps × ~120 points × 3 numbers ≈ 7,000 integers a round. Trivial.
4. **Rendering:**
   - Phones: one `<canvas>` (devicePixelRatio-aware) kept **outside** the morphing DOM (a stable node the renderer
     skips), redrawn from strokes.
   - TV: an SVG with one `<path>` per stroke (a Catmull-Rom spline through the points), the pencil displacement filter
     the WHERE etchings use, and `stroke-dasharray` animation for the live tip and the end replay.
5. **Latency target:** under 150 ms from finger to TV on the same Wi-Fi. Test with Playwright driving synthetic
   pointer paths on a phone page and timing their arrival on a TV page.
6. **Export:** at the end the SVG is rasterised to a PNG (canvas `drawImage` of the serialised SVG) for the share
   card and the evening's front page.
7. **Safety:** a drawing can be anything. The host's phone has *Veil the sheet* (hides it on the TV for the rest of
   the round). Drawings are never stored beyond the room's life.

### 3.7 Bots and balance

- **Bots** can't draw meaningfully, so practice bots draw from a small library of stroke recordings per word (made by
  us, about 3 strokes for 50 words); the Forger bot draws a generic loop. Bots vote by "who drew least like the
  library strokes" (a cheap shape-distance score); this keeps the practice table alive, not clever.
- **Balance targets** (human playtests, not sims): the Forger escapes 30–45% of rounds; when caught, names the word
  25–40% of the time. Levers: the 8-word guess list's similarity (same category vs mixed), the number of laps.

---

## 4. The Vault

> *Three chambers under the abbey. Every one of you holds a true word about the lock, and nobody holds enough.*

**4–10 players · 15–25 min · co-operative logic · Quiet Hands · talking allowed (it's the point).**

### 4.1 Framing

The abbey's reliquary vault has three chambers, each sealed with a four-dial lock. The abbot's notes about the
combinations were torn up and handed out. Every note is true. Together they open the lock exactly one way.

- **Cast:** the **Locksmith** (rotating; `key` on the medallion), everyone a **Scribe** (`whispers`).
- **Look:** each chamber its own door (crypt door, reliquary, organ loft) as a pencil etching on the TV with four
  brass dials; clue cards are vellum slips with a wax seal; wrong attempts are three wax seals that crack.
- **Accent:** brass.
- **New art:** three chamber doors and the dial. Medium.

### 4.2 The puzzles (unchanged in principle from the twelve-modes spec, made concrete)

- A code is 1000–9999. **Clues** are typed predicates from a small vocabulary, each with one translated sentence:

| Predicate | Example text |
|---|---|
| `DIGIT_EQ(p,v)` | "The third dial shows 7." |
| `DIGIT_PARITY(p,even)` | "The second dial is even." |
| `DIGIT_IN(p,set)` | "The first dial is 2, 5 or 8." |
| `LESS(p,q)` | "The first dial is lower than the fourth." |
| `SUM2(p,q,v)` | "The first and third dials add up to 9." |
| `DIFF(p,q,v)` | "The second and fourth dials are 3 apart." |
| `TOTAL(v)` | "All four dials add up to 21." |
| `DISTINCT` / `ONE_PAIR` | "No dial repeats." / "Exactly two dials match." |
| `COUNT(v,c)` | "The digit 4 appears twice." |
| `NOT_EQ(p,v)` | "The fourth dial is not 0." |

- **Validity** (every shipped chamber, checked in a test): the clues together allow **exactly one** code out of
  9,000; no single player's clues alone pin it down; every clue rules out at least one code the others allow
  (no dead clues).
- **Difficulty** is measured, not guessed: the solver counts propagation steps and branching needed; chambers are
  graded *Novice*, *Adept*, *Master*, and a game draws one of each in rising order.

### 4.3 The loop (one chamber)

| Phase | Time | What happens |
|---|---|---|
| `VA_OPEN` | 8 s scene | The chamber door; the new Locksmith; clue slips dealt privately. |
| `VA_STUDY` | 240 s (host may extend +60 once) | Everyone reads their slips and talks. Each player may **lay one slip on the table** per chamber (it appears on the TV for all). The Locksmith sets the dials at any time and seals an attempt. |
| `VA_TRY` | 5 s scene | The dials turn into place; the lock opens, or a seal cracks. |

- **Attempts:** three per chamber. The third wrong attempt or the timer running out loses the whole game. A repeated
  wrong code is refused ("Already tried") without costing an attempt. A wrong attempt gives **no** positional
  feedback (unchanged; it would change the puzzle).
- **Win:** all three chambers opened. **Score** (for the evening): chambers opened, attempts spared, time left.

### 4.4 The player's experience

- **Phone:** your slips as a little stack of sealed vellum; tap to read; **Lay on the table** (once). A private
  **scratch ledger**: four columns 0–9 where you strike digits per dial (only you see it; it is just a notepad).
- **Phone, Locksmith:** the four dials (swipe each up/down), the three seals, **Seal the attempt** (hold).
- **TV stage:** the chamber door large with its dials showing the Locksmith's current setting **live** (everyone talks
  around one object); the laid slips pinned around the door; the three wax seals; the chamber's clock.
- **TV ledger:** the Now card ("Chamber II · Adept · Mara holds the key"); the laid slips list; attempts tried (the
  wrong codes struck out).
- **Scenes:** the door opening (a slow gilt line around the frame, the dials clicking home, the door swinging into
  dark with a relic inside, one of the `p_*` etchings); a wrong attempt (a seal cracks, a dull bolt sound).
- **End:** win or loss shows **every clue** in the deduction order the solver found, as a walkthrough on the TV (one
  step at a time), so the table sees how it could have been done.
- **Sound:** a quiet abbey bed (organ drone, rain); dial clicks; bolt; door.
- **Gazette:** "Abbey vault opened with one seal to spare".

### 4.5 New technology (offline): solver and generator

- `scripts/vault-gen.mjs`: picks a code, builds a candidate predicate pool true for that code, adds predicates at
  random weighted by kind until exactly one code remains, removes redundant predicates, then **partitions** them among
  4–10 players so that no player's subset is unique (retry otherwise), and pads small tables with harmless true clues.
  It writes `engine/vault-chambers.js` (data only). The solver (constraint propagation over 4 digit domains, then
  enumeration) also writes the **walkthrough** steps used at the end.
- A test re-checks every shipped chamber against all 9,000 codes for every table size.
- Clue text is rendered from the predicate through translation templates (positions as ordinal words), never stored
  as free text.

### 4.6 Bots

A bot Scribe lays its most informative slip and "says" its others into a public bot channel (the practice table only);
a bot Locksmith solves from what has been laid and said. Enough to practise; humans carry the game.

---

## 5. The Binding (new: one player breaks a curse, everyone else holds the grimoire)

> *The box is cursed and it is counting down. Only one of you can see it. Only the rest of you can read the book.*

**3–10 players · 10–20 min (one curse is 4–6 min) · co-operative, under the clock · Against the Clock (new family) ·
talking is everything.**

Inspired by *Keep Talking and Nobody Explodes*: one player defuses, the others hold the manual. Here the manual is
torn into pages scattered across everyone's phones, mixed with pages that don't apply.

### 5.1 Framing

A cursed reliquary has been found in the crypt. It is sealed with several **seals**: small mechanisms of thread, wax,
bone and bells. The **Binder** holds the box (on their phone, and only theirs) and must break every seal before the
curse clock runs out. The rest are **Archivists**: each holds a few pages of the grimoire, the only book that says how
each seal is broken. Some pages are for other boxes, other editions, or nothing at all.

- **Cast:** the Binder (`necro`), Archivists (`whispers`), the curse itself (`curse`).
- **Look:** the reliquary on the Binder's phone as a pencil-etched box you can turn (four faces), each seal an object
  on a face; the grimoire pages as illuminated vellum with a rubric initial, tables ruled in sepia.
- **Accent:** oxblood and brass.
- **New art:** the box (four faces), one etching per seal type (eight), page ornaments. The most art of the six.

### 5.2 The box

- **The inscription band** (the "serial number" of the game): a band of six glyphs round the lid, the **moon phase**
  engraved on the clasp (one of four), the number of **candle stubs** fixed to the corners (0–4), and whether the lid
  is **cracked**. Many rules read these ("If the moon is full…", "If there are more than two candles…").
- **Seals:** 4 (short curse), 5 or 6 (long), drawn without repeats from:

| Seal | What the Binder sees and does | What the grimoire holds |
|---|---|---|
| **Threads** | 3–6 coloured threads across a slot; cut one | Rules by thread count and colours ("If there are four threads and the last is red, cut the second") |
| **Candles** | Four candles flicker in a sequence; the Binder repeats it on four wicks, mapped | A mapping table per stage and per strike count (Simon-like) |
| **Planchette** | A planchette on a hidden 6×6 board; move it to the exit with arrows; only two marks show | Nine maze maps, identified by where the two marks sit |
| **Runes** | Four rune buttons; press in the right order | Six columns of runes; the column containing all four gives the order |
| **The Bell** | A bell with a coloured ribbon; tap, or hold and release when the curse clock shows a given digit | Rules by ribbon colour and the word on the bell; the release digit by the light that appears while holding |
| **Tarot** | Three cards face up; pick the right one | Rules by suits, numbers and the inscription |
| **Whisper** | A candle flickers a long/short pattern (a word); tune the bell dial to the right frequency | The flicker alphabet and a word → frequency table (Morse-like) |
| **The Hourglass** (always-on, from 5 seals up) | An hourglass that must be turned before it empties | Only the warning: "Turn it before the sand runs out" (it can't be broken) |

- **Editions** (the anti-memorising rule): the grimoire's rules for each seal come in **editions** (I–IV), generated
  from a seed for the game. The box names its edition by a mark on its base ("the Moon edition"). So the same seal
  needs different rules each game, and last game's knowledge doesn't carry over.

### 5.3 The grimoire and how it is scattered

- **Relevant pages:** for each seal on the box, its page in the box's edition, split into **fragments** (a rule, a row
  of a table, a map).
- **Decoys:** the same seals' pages from the other editions, pages for seals not on this box, and lore pages
  ("Of the binding of lesser spirits", which says nothing useful).
- **The deal:** every relevant fragment goes to at least one Archivist (two at 7+ Archivists, so one distracted
  player can't sink the table). Each Archivist gets the same number of fragments in total, about **40% relevant**
  (tuning). Each fragment shows its seal emblem and edition mark, so the Archivists can sort: the skill is knowing what
  to look for and saying it fast.
- **Phone, Archivist:** the grimoire as a book: an index of your pages by seal emblem, swipe to turn, tap to enlarge.
  No search box (on purpose).
- **With 2 players** it doesn't work; with **3** there are 2 Archivists, each holding more.

### 5.4 The loop

| Phase | Time | What happens |
|---|---|---|
| `BI_DEAL` | 10 s | The Binder is chosen (rotating); the box is generated; pages dealt. The Binder sees the box; Archivists see their pages. |
| `BI_CURSE` | 4–6 min (clock) | Real time. The Binder describes, Archivists read out, the Binder acts. Each action is a command; the server checks it. |
| `BI_END` | 6 s scene | **Bound** (every seal broken) or **The curse takes the box** (clock at zero or three strikes). |

- **Strikes:** a wrong action is a strike: a crack runs across the box, the Binder's phone buzzes, and the clock runs
  **20% faster** per strike. Three strikes end the curse.
- **A game:** as many curses as the host sets (default: one per player, each as Binder once, up to 5). The table's
  score is curses bound and time left; it is co-operative, so the end is a shared result, and the evening ledger records
  each Binder's time.

### 5.5 The player's experience

- **Binder:** the box in their hands. Swipe to turn it; pinch to look closer at a seal; the seals react to the
  thumb (threads snip, wax gives, the bell swings). The clock is **not** on the Binder's phone (it's on the TV, so the
  room watches it together); the Binder feels it through the bed of sound and a heartbeat buzz in the last 30 s.
- **Archivists:** pages, fast. Their phones show nothing of the box, ever.
- **TV stage:** the curse clock large (the Doomsday astrolabe dial reused: the hand sweeping, the rim filling oxblood),
  the three strike cracks, and a ring of the box's seals as **emblems only** (sealed / broken), never their details. The
  band says whose turn as Binder and what kind of curse it is.
- **Scenes:** a seal breaking (its emblem turns gilt with a chord); a strike (the TV cracks across, a glass sound);
  **Bound** (the box's lid opens, light, the Binder's portrait and the clock frozen at its time); **Taken** (the clock
  hand stops at zero, ink floods the frame from the edges, a bell tolls).
- **Sound:** a ticking bed that speeds with the clock; a heartbeat in the last minute; the strikes; the breaks.
- **Gazette:** "Reliquary bound with 0:42 on the clock; Tomi steady to the last thread".
- **Honours:** *Steady hand* (fastest binding), *The Librarian* (an Archivist whose pages broke the most seals,
  counted from which fragments the solving rule came from), *By a thread* (bound with under 10 s).

### 5.6 New technology

1. **The seal engine** (`engine/binding/`): each seal type is a module with `generate(rng, box, edition)`,
   `rulesFor(edition)` (structured rules), `apply(state, action) → ok | strike | broken`, and a `page(edition)` that
   renders the rules as structured content. Rules are data, rendered through translation templates (like the Vault's
   clues), so all seven languages work without free text. Every seal type gets an exhaustive test: for every generated
   instance, the rules give exactly one correct action sequence.
2. **Timed input** (the Bell, the Hourglass): actions that depend on the clock are judged **on the server** using the
   server clock. The phone sends the press and the release as commands; the server compares the release time with the
   digit the clock showed, with a tolerance of 300 ms either side (the existing clock-skew estimate on the phone keeps
   what the Binder hears in step). Release rules use digits that stay on the clock for a full second, so network
   jitter can't decide them.
3. **The clock with strikes:** a server deadline that is recomputed on each strike (time left × 0.8), pushed to every
   client as an absolute end time.
4. **Touch objects on the Binder's phone:** a small kit of gesture components (swipe-to-rotate box, pinch zoom,
   drag-to-cut, hold-and-release, arrow pad) drawn in SVG with the pencil look; haptics through `navigator.vibrate`
   where available (Android; iOS ignores it, the sound carries it).
5. **Grimoire layout:** a book component with an index, page turns, and zoom, rendered from the structured page data.
6. **Generator tests:** for each edition seed, every seal is solvable and every relevant fragment is dealt to at least
   the required number of Archivists.

### 5.7 Bots and balance

Bots can't talk, so practice is limited: a bot Archivist "reads" its relevant fragments into the bot channel after a
delay; a bot Binder acts on what it is told. Balance is by playtest: a first-time table should bind a 4-seal curse
about 50% of the time; levers are the clock (4–6 min), the relevant-page ratio and the seal mix.

---

## 6. Poltergeist (new: everyone has controls, orders and torn pages)

> *The house is waking up. Every room is yours, and every order is for someone else's room.*

**3–10 players · 15–20 min (five Nights) · co-operative chaos · Against the Clock (new family) · shouting encouraged.**

Inspired by *Spaceteam*, with a grimoire layer like The Binding: every player has controls and orders; the orders are
mostly for other players' controls, some are in code, and the code book is scattered among everyone, mixed with
pages that don't matter.

### 6.1 Framing

A poltergeist is loose in the manor. Each player keeps one room of the house; their phone shows that room's
**fittings** (the controls). The house makes demands (**orders**) that appear on someone's phone, usually not the
phone of the player who keeps that fitting. Fulfil enough orders before the **Dread** fills, and the house settles
for the night. Fail, and it takes the manor.

- **Cast:** everyone a Keeper (`ward`), the poltergeist itself (`haunted`).
- **Look:** each room a pencil interior with its fittings drawn as objects (a grandfather clock, curtains, an organ, a
  birdcage); the TV shows the manor in cross-section, each room lit by its keeper's portrait.
- **Accent:** a sickly green-gilt (gaslight).
- **New art:** about 24 fitting etchings, the manor cutaway. Large, but each fitting is small.

### 6.2 Fittings (the controls)

Every fitting has a **name** (shown on its owner's phone and spoken aloud), an **emblem**, and a **state**:

| Fitting | States | Gesture |
|---|---|---|
| Grandfather clock | I–XII | Turn the hand |
| Curtains | open / drawn | Swipe |
| Candelabra | 0–5 candles lit | Tap candles |
| Organ stops | three stops, each in/out | Toggle |
| Birdcage | raven fed / hungry / free | Tap |
| Mirror | veiled / bare | Swipe the cloth |
| Music box | wound 0–4 | Wind |
| Portrait | straight / tilted left / right | Tilt |
| Bell rope | pull (momentary) | Pull |
| Ouija board | planchette on one of 8 letters | Drag |

Names are generated from parts so they're unique and shoutable: "the **Widow's** clock", "the **Abbot's** curtains",
"the **Crimson** organ". Each player has 4 fittings in Night I, 5 from Night III, 6 in Night V.

### 6.3 Orders

- An order appears on **one** player's phone with a countdown (15 s in Night I, 9 s in Night V): "Set the Widow's
  clock to III", "Bare the Abbot's mirror". About 75% of orders are for fittings on another player's phone.
- **Coded orders** (from Night II): "The raven demands the second hymn." The meaning comes from the **house rules**,
  pages of the manor's book scattered across all phones ("The second hymn is the Crimson organ, middle stop out"),
  mixed with outdated rules (from earlier Nights, marked with the Night's numeral) and irrelevant lore.
- Every player holds **orders and pages at once**: you shout your orders, listen for orders about your fittings, and
  answer questions about your pages. That's the point.
- **Fulfilled:** an order is fulfilled the moment the named fitting reaches the named state (whoever moves it).
  **Missed:** its countdown runs out.
- **Noise:** changing a fitting that no current order needs adds a little Dread (spamming controls is punished).

### 6.4 The loop

| Phase | Time | What happens |
|---|---|---|
| `PG_DUSK` | 8 s scene | Night *n*: rooms shown, fittings dealt, the night's quota (orders to fulfil). Pages dealt. |
| `PG_NIGHT` | until quota or Dread | Real time. Orders appear on phones; everyone acts and shouts. |
| `PG_DAWN` | 6 s scene | The house settles (quota met) or the manor is taken (Dread full). |

- **Dread:** starts at 0, max 10. Missed order +2, noise +0.5, fulfilled order −1 (never below 0). Quota per Night:
  `players × (3 + Night)`.
- **Night events** (one per Night from Night II, announced on the TV):
  - *Lights out*: every phone dims to a candle's glow for 8 s.
  - *The mirror*: one player's phone shows mirrored text for a while.
  - *The house shifts*: two players swap a fitting.
  - *Possession*: one player's fitting names are scrambled to synonyms for the Night.
- **Win:** survive five Nights. The evening records the Night reached and the Dread left.
- **Optional variant, *The Possessed*** (off by default, 6+ players): one player is secretly the poltergeist's
  vessel; some of their orders are false and cost Dread when fulfilled. A final vote at dawn names the vessel. Only
  after the co-operative version is solid.

### 6.5 The player's experience

- **Phone:** the top third is your **orders** (one or two at a time, each a vellum strip burning down from the right);
  the middle is your **room** with its fittings, big and touchable; a tab at the bottom flips to your **pages** (the
  house rules you hold). The phone buzzes on a new order and when one of yours is about to burn out.
- **TV stage:** the manor in cross-section, every room with its keeper's portrait; a fitting's change shows in its room
  (curtains move, the clock hand jumps), so the TV is a live picture of the house; fulfilled orders flash gilt in the
  room that did it; missed ones send a wisp of ectoplasm drifting up into the Dread mist.
- **TV ledger:** Night *n* · quota count · Dread as a rising mist gauge · the night's event.
- **The TV never shows orders or pages** (they would make the phones redundant).
- **Sound:** a frantic music-box bed whose tempo follows Dread; a creak per fitting change; a sting for a missed order;
  silence and a single chime at dawn.
- **Gazette:** "Manor survives the fourth night; the Widow's clock struck thirteen".
- **Honours:** *Quick hands* (most orders fulfilled), *Town crier* (orders of yours fulfilled by others), *The noisy
  one* (most noise).

### 6.6 New technology

1. **The live delta channel** (shared with Ectoplasm):
   - Poltergeist runs at many actions a second across the table. The full-snapshot-per-change model would rebuild and
     send every player's filtered view on every curtain swipe.
   - Add per-mode **deltas**: `event: delta` on the same SSE stream with small typed messages (`{fit: id, state}`,
     `{order: id, new|done|missed}`, `{dread: n}`), sent only to the audiences that may see them (the order only to its
     holder; fitting changes to everyone, the TV included). Full `state` snapshots go out at phase changes and on
     reconnect only.
   - The engine stays pure: `command → {state, deltas}`; the room manager fans deltas out per audience using the
     same view filters.
2. **A fast command path:** fitting changes bypass the idempotency store (they are idempotent by value: "set clock to
   III") and are rate-limited per seat (10 a second). Target: 100 ms from tap to every screen on the same Wi-Fi.
3. **Server-run timers for many small deadlines:** orders expire on the server (a timer wheel per room, 100 ms
   resolution), so expiry is the same for everyone and nobody's slow phone decides it.
4. **The order generator:** picks a fitting and a reachable target state that no live order already wants, chooses
   whose phone it lands on (mostly someone else's), and for coded orders picks a house rule that is dealt to at least
   one player this Night. Tested so every coded order is always resolvable.
5. **Device features (all optional, all degrade):** Screen Wake Lock API (phones must not sleep mid-Night);
   `navigator.vibrate` for new orders; *Lights out* is a CSS overlay, not a brightness change; no motion sensors
   (iOS asks permission for them, which breaks the flow).
6. **Load test:** 10 bot players acting at full speed for five Nights, checking delta latency and the server's CPU
   in Playwright with a phone page and a TV page open.

### 6.7 Bots and balance

Bots are good at this one: a bot Keeper fulfils orders about its own fittings after a human-like delay (0.8–2 s) and
"reads" coded orders against its own pages. Practice tables work; simulations tune the quota, countdowns and Dread
costs so a mixed table survives about 50% of the time to Night V on Normal.

---

## 7. Shared new technology, in build order

| # | Piece | Needed by | Size | Notes |
|---|---|---|---|---|
| 1 | **Live delta channel** (`event: delta` / `event: ink` on SSE, per-audience fan-out, engine returns deltas) | Ectoplasm, Poltergeist (and later anything fast) | Medium | Keep snapshots for joins and reconnects; deltas are only an accelerator |
| 2 | **Fast, non-idempotent command path** with per-seat rate limits | Ectoplasm (ink), Poltergeist | Small | Value-idempotent actions only |
| 3 | **Room timer wheel** (many short server deadlines) | Poltergeist, The Binding | Small | Today each room has one phase deadline |
| 4 | **Structured rules → translated text** (templates for clues, seal rules, house rules) | Vault, Binding, Poltergeist | Medium | One renderer, shared; no free text in content |
| 5 | **Offline generators and solvers** with exhaustive tests | Vault (chambers), Binding (seals), Poltergeist (orders) | Medium each | Data checked in; tests re-verify |
| 6 | **Ink module** (capture, simplify, render, replay, export) | Ectoplasm | Medium | Canvas on phones, SVG on the TV |
| 7 | **Gesture kit** (rotate, pinch, drag-cut, hold-release, dial) | Binding, Poltergeist, Vault (dials) | Medium | SVG, pencil look, reduced-motion aware |
| 8 | **Device features** (Wake Lock, vibrate) | Binding, Poltergeist | Small | Optional, feature-detected |

---

## 8. Suggested order of building

1. **Treasure Hunters** first: no new technology, little art, a strong party moment, and it tests the podium and
   race on a new kind of game. Good while the delta channel is designed.
2. **The Ritual**: reuses Missions' machinery and the deal-checking pattern; needs the bot simulations above to
   settle the Cultist count and scarcity.
3. **The Vault**: the generator and solver are self-contained and can be written alongside 1–2.
4. **Ectoplasm**: the first mode on the delta channel; its ink traffic is the simplest real-time load, so the channel
   is proven here.
5. **Poltergeist**: the delta channel under real load; the timer wheel; the order generator.
6. **The Binding**: the most art and content; reuses the rules renderer (from the Vault), the gesture kit and the
   timer wheel; best last.

## 9. Open questions for you

- **Names:** *Ectoplasm* for Sketches? *The Binding* and *Poltergeist* for the two new ones? A family name for them:
  **Against the Clock**?
- **Treasure Hunters:** happy with relics replacing the +2 bonus, growing depth and sealed hazards?
- **The Ritual:** two Cultists at 8–10 and the anonymous reveal (both change the old spec)?
- **The Binding:** one Binder per curse (as in the original) or a pair (one holds, one acts) at big tables?
- **Poltergeist:** ship the co-operative version only, and the *Possessed* traitor variant later?
