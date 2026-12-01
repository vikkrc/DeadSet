# Dead Set: Criminal Sketches — rules

**Status: built 2026-12-01** (from design/NEXT-SIX-MODES.md §3, where it was called *Ectoplasm*). Family: *Signs & Riddles*.

A police sketch is drawn at the table, one line at a time. Every Witness saw the thing; the Forger saw nothing and draws as if they had. Not every sketch is of a person: "criminal" is the crime of the drawing as much as the lineup.

## Rules

- **5–10 players.** Each round is one **sketch** with a new secret word and a new **Forger** (whoever has forged least, never twice in a row). 3, 4 or 5 sketches a game (host choice, default 4).
- **The word:** every Witness reads the same word on their phone (tap the case file to read it). The Forger reads only the category, which is public.
- **The sketch:** from a random first artist, in seat order, each player draws **one continuous stroke**: finger down, draw, finger up. At most **6 s of ink**; a stroke is simplified to at most 600 points. The pencil goes round the table **1, 2 or 3 times** (host choice, default 2). A turn that runs out of time draws nothing; a player may also pass.
- **Pointing:** everyone secretly points at another player. Only a **single** player with the most votes is accused; a tie, or nobody, lets the Forger go.
- **The guess:** a caught Forger names the word from **eight words of its category** (no typing, so every language works).
- **Scores per sketch:** the Forger gets away: **Forger +2**. Caught but names the word: **Forger +1**. Caught and wrong: **every Witness +1**. A Witness who pointed at the Forger: **+1 more**, whatever happens.
- **The end:** the most points after the last sketch wins; ties share the victory.

## Timers (lobby)

Reading the word 12 s · each stroke 15 s · pointing 60 s · the Forger's guess 30 s · the reveal 14 s.

## The words

The word pool of Exorcism and Graverobbers (`engine/words.js`, index-aligned across seven languages), minus the words one ink line can't carry: ideas, weather, sounds, colours, and realistic weapons. The exclusions are the `DRAW` map in `engine/sketches.js`; a category needs at least eight drawable words. 19 categories, over 300 words. The words come in the table's language, so every phone switches to it for this game. A table does not see the same word again for its last 120 words.

## Live ink

Everything else in Dead Set sends a full snapshot per change. A stroke cannot travel that way, so it has its own channel:

1. **Capture** (`public/ink.js`): pointer events with pointer capture and coalesced events on the sheet (`touch-action: none`), points normalised to a 0–1000 square, near points dropped, the line drawn locally at once.
2. **Streaming:** every 80 ms the artist's phone posts the new points to `POST /api/rooms/:code/ink` (`server/rooms.js`, `ink()`): only the seat whose turn it is, never during a shared scene, at most 480 numbers a chunk and 25 chunks a second a room. Nothing is stored; the chunk goes straight out to every screen of the room as an SSE `event: ink`.
3. **The stroke:** at finger-up (or 6 s) the stroke is simplified (Ramer–Douglas–Peucker) and sent as the command `d.stroke`; that is the only copy kept, and the turn passes. A phone that joins late gets every finished stroke in its snapshot.
4. **Drawing:** every screen draws the sketch as an SVG, one path per stroke in its artist's ink (ten muted inks, one per seat, which also ring the seats on the TV), under the pencil filter of the etchings. The live stroke is painted straight into its path as chunks arrive, without a render.
5. **The reveal** draws the sketch again, stroke after stroke, in about five seconds.

## Screens

- **Phone:** the case file (a manila folder: tap it and the cover swings half open while the statement slides out with the word; for the Forger, a blacked-out page), then during play the word in an ornate frame behind a tap, the sheet full width when it is your turn, the order of artists in their inks; at the vote, the sketch small and the suspects as a grid; a caught Forger picks from eight word cards.
- **TV:** the sheet as the hero, the table beside it with each seat ringed in its ink and the turn bead on the artist, the Now card and the score ledger. Strokes appear live, in pencil.
- **Scenes:** the sketch's number, category and first artist; the table pointing (the tally, then the accused); the reveal (the word, the Forger, the sketch drawn again).
- **Privacy:** the TV never shows the word before the reveal; the Forger's phone looks the same as a Witness's until it is opened; the quill sound follows a stroke's length, never what it draws.

## Keepsakes

At each reveal, and for every sketch on the end screen, a phone can save the sketch as an image (`drawSketchCard` in `public/share.js`): the drawing on vellum in its inks, the word, how the round ended, and the Dead Set wordmark and seal. It is shared where the phone can, downloaded elsewhere.

## Bots

Practice bots draw a random smooth walk that stays on the sheet, point at random, and a caught bot guesses at random. They keep the table moving, not clever.

## Not built yet

- *Veil the sheet* (the host hides a drawing on the TV for the rest of the round; design §3.6, item 7).
