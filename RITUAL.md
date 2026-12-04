# Dead Set: The Ritual — rules

**Status: built 2026-12-04** (from design/NEXT-SIX-MODES.md §2). Family: *Hidden Allegiances*. Nobody dies, nobody is voted out, and there is no accusation at the end: the game is decided in the stones.

## The game

- **5–10 players, about 25 minutes.** The **Living** must close a gate; one **Cultist** sits among them (two from 9 players, who know each other).
- **Runes:** five kinds (Sun, Moon, Key, Ash, Veil); six from 8 players (the Star joins).
- **Winning:** three **held** rites close the gate (the Living win). Two **broken** rites open it against a lone Cultist; three against two (the Cultists win).

## A rite

1. **The recipe** (a full scene, *The recipe*): three different runes, public. Everyone is dealt **two different runes** of their own, in secret, fresh every rite.
   - **The fair deal:** at least one trio of the Living can lay the recipe between them, and at most three such trios exist (twelve at 9–10 players, where there are far more trios to choose from). The deal is redrawn until that holds. So the table has to find the *right* hands, not any hands.
2. **The council** (120 s). Talk. Anyone may post a **claim** of two runes on the TV (true or not), change or withdraw it. The **Conductor** (the role passes round the table, seat by seat, every rite) may choose at any time, which ends the council.
3. **The Conductor's last call** (30 s): choose three different players, possibly yourself. On a timeout the Conductor and the next two seats lay.
4. **The stones are laid** (30 s): each of the three lays one of their own runes face down, and can change it until all three are in. On a timeout a random rune of theirs is laid.
   - **Corruption:** once per game, a Cultist may lay **any** rune instead, held or not, including one the recipe needs.
5. **The stones turn** (a full scene, *The stones turn*): shuffled, knocked in face down, turned together. The rite **holds** only if the three stones are exactly the recipe (one of each); a stone outside the recipe or a doubled one **breaks** it, and cracks. Nobody learns whose stone was whose.

## What is public

The recipe, the Conductor, the claims, the chosen three, how many stones are laid, the shuffled stones and which ones did not belong, and the score. Hands, lays and corruption stay secret until the end, when the Cultists are unmasked and the record shows every chosen hand and every stone laid (corrupted ones marked).

## Screens

- **Phone:** a cover card to flip for your allegiance (a Cultist also sees their fellow and the corruption power). In the council: the recipe in its sockets, your two runes, your claim card (two taps to post), and the table of hands with everyone's claim and history; the Conductor taps three hands and confirms. Laying: your two runes as big stones (marked *in the recipe* or not), and for a Cultist with corruption left, the six runes behind a *Corrupt your stone* switch. After the turn: the shuffled stones, the score and the record.
- **TV:** the chapel: a track of candles (held) against crack seals (broken), the altar slab with three sockets and the recipe's runes floating around its rim, the chosen three above it, and the table of hands with claims and history. The ledger shows the current step and the rites so far.

## Honours

*Steady hand* (a true stone in two or more held rites, the Living only), *Silver tongue* (a Cultist chosen for two or more rites), *Blind Conductor* (a Living Conductor who chose the hands for two or more broken rites, timeouts excluded).

## Balance

A 200-game bot simulation per table size (scratch tool, not in the repo) gave the Living 51 % (5 players), 49 % (6), 42 % (7), 53 % (8), 44 % (9) and 57 % (10), over 3.2–3.4 rites a game (about 4.1 with two Cultists). When a rite broke, a Cultist was among the three 82–94 % of the time. Bots: the Living claim truthfully and pick trios whose claims can complete the recipe, steering away from hands that sat in broken rites; a Cultist claims a recipe rune the table seems short of, Conducts so that exactly one Cultist sits in the trio, usually lays a wrong stone when chosen (always in a decisive rite; with two Cultists in the trio, one breaks and one covers), and corrupts only when both its runes are wanted.

## Code

`engine/ritual.js` (state `m.R`, phases `RI_ROLES`, `RI_COUNCIL`, `RI_PICK`, `RI_LAY`, `RI_RESULT`, commands `r.ack`, `r.claim`, `r.pick`, `r.lay`), `public/ritual.js` (phones, TV, scenes, lobby, end), tests in `test/ritual.test.js`.
