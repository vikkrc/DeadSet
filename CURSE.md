# Dead Set: The Curse and Fragmented Curse — rules

**Status: built 2026-12-01** (from design/NEXT-SIX-MODES.md §5 and §6, where they were *The Binding* and *Poltergeist*). Family: *Against the Clock* (new). Co-operative: the table wins or loses together.

## The Curse

- **2–10 players.** Each curse, one player is the **Breaker** and holds a cursed reliquary with **3–8 seals**. Only the Breaker's phone shows it.
- Everyone else is an **Archivist** holding torn pages of the **grimoire**, the book that says how each seal is broken. The Breaker describes; the Archivists find the page and read its rules out; the Breaker acts.
- **The clock:** 3–10 minutes, on the TV and every phone. A wrong move is a **strike**: the clock keeps four fifths of what is left. **Three strikes**, or the clock at zero, and the curse takes the box. Every seal broken binds it.
- **Curses:** 1–5 (default 3). The Breaker changes each curse: the lottery wheel draws among whoever has held the reliquary least.
- **A table of two:** the one Archivist holds every rule, padded with far more pages that do not apply: at least twice as many pages of seals not on the box as pages of seals on it (eight at least).
- **The table wins** if it binds at least half of its curses.

## Fragmented Curse

- **2–10 players.** Everyone keeps their own small reliquary with **2–5 seals** (never fewer than three at a table of two; at most 20 seals at the table, so the bank keeps pages for decoys), and pages of the grimoire that **never** concern their own seals: every rule of a seal goes to someone who does not hold it.
- One shared clock; every seal at the table must break. The table can take **3 strikes, plus one per four players**.
- Everyone describes and reads at once. Phones have two tabs: *My seals* and *My pages*.

## Setup: seals and minutes

Seals and minutes default to **Recommended**, which follows the table as people join; the host can pin either. The lobby spells out the recommendation for the current table.

| Players | The Curse: seals on the reliquary | minutes | Fragmented Curse: seals in each hand | minutes |
|---|---|---|---|---|
| 2 | 3 | 5 | 3 | 6 |
| 3–4 | 4 | 5 | 3 | 6 |
| 5–6 | 5 | 6 | 2 | 5 |
| 7–8 | 6 | 7 | 2 | 6 |
| 9–10 | 6 | 7 | 2 | 7 |

The Curse runs about a minute a seal plus one, since one Breaker works through them all; a lone reader at a table of two gets a minute more. In Fragmented Curse everyone works at once.

## The reliquary

Every reliquary has its **omens**, which many rules read: the **moon** on its clasp (new, waxing, full, waning), **0–4 candle stubs** on the lid, the lid **cracked** or intact, and a six-character **inscription** (three letters and three digits). In Fragmented Curse each player's reliquary has its own.

## The seals (public/cursebank.js)

23 kinds, in six ways to act on them:

| Kind | Seals | What the holder does |
|---|---|---|
| Pick one | The spirit box (wires), the candelabrum, the tarot spread, the broken mirror, the apothecary's shelf, the ring of keys, the sealed letter, the churchyard, the scales of judgement, the ravens, the gallery, the hourglasses | Tap one, then break the seal |
| A sequence | The talking board, the rune stones, the chalk circle | Tap every marked one in the right order |
| A dial | The long-case clock (I–XII), the astrolabe (I–XII), the spirit compass (eight points) | Set it to one mark |
| Switches | The organ stops, the telegraph levers, the rose window | Leave exactly the right ones on |
| A code | The coffin lock | Turn three wheels to three digits |
| Timing | The funeral bell | Toll it when the clock's last digit is right (judged on the server's clock, ±0.4 s) |

Every seal is rolled fresh: how many items, and each item's colours, signs, numbers, metals, heights and so on (for example 3–6 wires in five colours; 4–6 keys in four metals with 1–5 teeth), plus features such as where the clock's hands stand or which way the scales tilt. That gives thousands of variants per kind.

## The grimoire

- **Written per game.** At the start of a game, every seal kind gets a page from the game's seed: **5–7 numbered rules and "Otherwise"**. The pages hold for every curse of that game (so a table learns as it plays) and are new next game (so nothing is memorised).
- **True, and mostly useless.** Rules are checked **in order**; the first whose every line holds is the one. Every rule is true for every seal of its kind. Most simply do not apply to the seal in front of you, and pages for seals that are not on the box are dealt too.
- **Compound.** A rule asks one, two or three things (mostly two or three, a test keeps it over half), about the seal (counts, positions, colours, sums, features) and the omens. Example: *Rule 3 · Wires: exactly 4 · Wire No. 1 — colour: red · The moon on the clasp: full → Cut Wire No. 2*.
- **Every rule matters.** When a seal is dealt, a target rule is drawn first and seals are rolled until one falls to it, so the long rules decide seals as often as "Otherwise".
- **Torn up.** Each rule (and the rune row) is a fragment. Every fragment of every seal in play goes to at least one reader who does not hold that seal (two once six or more could read it); then whole pages of three seals not in play fill the hands, so everyone holds about the same number. The pages are grouped by seal on the phone, in rule order, with the gaps showing where someone else holds the missing rules.
- **Language.** Rules are data rendered as notation ("label: value"), so all seven languages read them without grammar to agree; the words are the `curse` section of each `public/i18n/<lang>.content.js` (checked by `scripts/i18n-check.mjs`).

## Screens

- **Holder:** the reliquary's lid (moon, candle stubs, crack, inscription), the seals as tiles, the chosen seal large in an ornate frame as a skeuomorphic object (pencil and vellum, brass, wax, glass and iron), a line saying what you have chosen, and *Break the seal* (or *Toll the bell*).
- **Reader:** an index of the pages you hold (by seal, with counts), the pages as illuminated vellum with a rubric initial, each rule numbered.
- **TV:** the clock as the hero with the strikes, and each holder's seals as names only (whole or broken), never a seal's details or a page.
- **Scenes:** the start of each curse (who holds the reliquary), and its end (bound, with the time to spare, or taken). Mid-curse there are no scenes: a seal breaking and a strike are heard (a chime, a crack).

## Bots

A bot holder breaks its seals one at a time after a while (now and then wrongly; a bell only at the right digit). A bot reader reads its pages aloud, rule by rule, to a human holder whose seal they concern: they appear on that phone under *Read to you*.

## Honours

*Steady hand* (The Curse: the fastest binding; Fragmented: most seals broken), *The Librarian* (whose pages held the rule that broke the most seals), *By a thread* (The Curse: bound in its last fifteen seconds).
