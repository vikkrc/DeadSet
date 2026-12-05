# Dead Set: Treasure Hunters — rules

**Status: built 2026-12-04** (from design/NEXT-SIX-MODES.md §1). Family: *Bluff & Wager*. Everyone plays for themself; no roles, no eliminations. Not related to Graverobbers.

## The game

- **4–12 players, about 20 minutes.** The company goes down into a crypt together, **3 or 5 expeditions** (default 5).
- **The deck** (rebuilt and shuffled every expedition): 15 **grave goods** (1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 7), one **relic** (worth 5 on expeditions I–III, 10 on IV–V) and three kinds of **hazard** (the Wraith, the Cave-in and the Hex), three of each.
- **Richness:** a bigger company finds a richer crypt, so shares stay worth having: every coin and the relic are worth ×1 at 4–5 players, ×2 at 6–9, ×3 at 10–12.
- **Depth:** expedition *k* turns at most 5 + *k* cards (six on the first, ten on the fifth).

## An expedition

1. **The card turns** (everyone sees it). Grave goods go on the floor; the relic lies beside them; the first hazard of a kind is a **warning** and goes up on the wall.
2. **Deeper, or climb out.** Everyone still below chooses in secret (20 s); the choice can be changed until everyone is in, and the phase closes early when all have chosen. The choices turn at once.
   - Climbers split the floor evenly (rounded down) and **bank** it: banked treasure is never lost. The remainder stays on the floor for those still below.
   - The **relic** goes only to a climber who climbs out **alone** and of their own accord. A player whose time runs out climbs out, and never takes the relic.
   - If everyone climbs, the expedition ends.
3. **Twice is fatal.** A second hazard of a kind already on the wall **collapses** the crypt: everyone still below is buried and brings up nothing from this expedition; the floor and the relic are lost. One card of that hazard is then **sealed** out of the deck for the rest of the game (at most two per kind).
4. **The last vault.** When the depth limit is reached, the rope calls everyone up: those still below split the floor, without the relic; the remainder is lost.

After the last expedition the most treasure banked wins; **ties share the victory**.

## What is public

The deck is public knowledge: the TV (and a climbed-out player's phone) shows how many cards of each kind are left, the hazards on the wall, and how many of the remaining cards would bury the company. Choices stay sealed until they all turn; the TV shows only how many have decided.

## Screens

- **Phone:** the expedition and your bank on a struck tablet; the vault track as a stair of house cards going down to the right, each on its own block of pencil masonry (the turned ones face up, the dark vaults on the lattice back, the newest in the lantern's glow); for a choice, the reckoning in the ornate frame (the floor as an engraved heap of coins that grows with the take, what a lone climber and a full split would take, the odds of the next card burying everyone, the warnings on the wall), then two cards: the black one with the lantern goes deeper, the vellum one with the rope climbs out. A turned card flips from its back into its own light: lamp-gold for grave goods, turning gilt rays for the relic, a red bloom for a hazard; a collapse cracks and is stamped *Buried*. Climbed out, you watch who is still below and the deck. *Down we go* opens on the Royal Crypt etching, lit only where the lowered lantern reaches. The tally shows each expedition's gains.
- **Cards:** every crypt card is an arcana of the house deck: grave goods in the ochre suit with their worth as the card's number, hazards in rubric red, the collapse black with a crack through it, the relic edged in gilt. Small cards show the etching with the worth struck across its foot.
- **TV:** the crypt in cross-section, cut in pencil masonry: a headframe over the shaft and a few leaning headstones above the ground line, a staircase of vaults going down to the right, each turned card in its own lit niche, the lantern's light following the company down (dust turning in the beam, dimmed on a collapse), the company's portraits swaying on the rope by the newest vault, climbers surfacing at the top with their take, the floor's heap in the ornate frame, and on a collapse the falling card, dust and a *Buried* stamp. The ledger shows the deck's odds and every hunter's bank and whereabouts. The only full scene is *Down we go* at the start of each expedition.

## Honours

*Greedy to the last* (climbed out from the deepest vault, vault V or deeper), *Grave robber* (most relics), *Buried alive* (buried twice or more), *First on the rope* (the earliest climber on average, over two climbs or more).

## Balance

A 200-game bot simulation per table size (scratch tool, not in the repo) gave a collapse on about half of the expeditions and an average climb after 3.5–3.9 cards, with winners banking about 28 (4 players), 50 (6) and 52 (12). Bots: appetite varies by seat; they weigh the expected gain of one more card against the chance of being buried, are tempted by a relic, never climb with an empty wall, and make an occasional odd call.

## Code

`engine/treasure.js` (state `m.H`, phases `H_REVEAL`, `H_CHOICE`, `H_SPLIT`, `H_TALLY`, command `h.choose`), `public/treasure.js` (phones, TV, scene, lobby, end), tests in `test/treasure.test.js`.
