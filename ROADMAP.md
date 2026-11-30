# Roadmap

Proposals for growing the collection. Nothing here is committed scope until picked. Exploratory non-game puzzles and simulations belong in the separate curiosity-lab repo; this repo stays a games collection.

## Recently done

The site audit's plan, end to end:

- **Foundations**: self-hosted Fira Mono, PNG and maskable icons, link-preview tags on every page, per-game CSS moved out of `soft.css`.
- **Design system**: board tokens and one control bar, styled selects, Easy / Medium / Hard everywhere, paper boards for the logic puzzles.
- **Puzzle shell**: `Gamekit.puzzlePage` runs all 25 daily puzzles (chips, daily seed, paint-first generation, clock, New/Reset, win line).
- **Play-through tests**: every puzzle solved through its UI on every level, card games won by drag (`play.mjs`).
- **Hub v2**: sections, today's dailies and streak, recently played, filter, two-column phone layout.
- **Original five**: 2048, chess, memory, minesweeper, and tic-tac-toe brought up to the standard controls, levels, and stored records.
- **Offline**: service worker with a CI-checked precache list (`offline.mjs`).
- **Online two-player**: WebRTC with copy-paste invites, no server (`net.js`, `online.mjs`).
- **Bigger norinori and LITS banks**: 365 boards per level, all CP-SAT-confirmed; the daily steps through the bank by day, so it doesn't repeat for a year.
- **Daily cache and sharing**: jigsaw-sudoku, star-battle, zip, skyscrapers, futoshiki, and nurikabe keep today's board (a revisit shows it in ~0.15 s instead of up to 1.5 s on a slow phone); every solved daily and daily card deal has a spoiler-free share button.

## Proposals

Nothing queued. Add proposals here with acceptance criteria first.

## Adding a game

1. A folder with `index.html` + `game.js`; load `shared.css`, `soft.css`, `manpage.css`, `manpage.js`, `gamekit.js` (and `net.js` for online play). Give `<body>` the class `g-<name>`.
2. Daily puzzles use `Gamekit.puzzlePage`; boards must be solver-checked unique.
3. A `<template id="man-<name>">` manual with Name, Rules, Controls, Strategy.
4. Keyboard play through `Gamekit.gridKeys`.
5. Tests: a `play.mjs` plan (daily puzzles), an `online.mjs` entry (online games), and logic checks for any generator or AI.
6. Everywhere the collection is described, in the same change:
   - a hub card in the right section, with the section count updated;
   - a README row in the same section;
   - a `docs/games.md` build-notes row (and a difficulty row if it has levels);
   - the total in words in the hub (lede, description, og:description), the README intro, and `manifest.json`;
   - the GitHub **About** description and topics (`gh repo edit wavde/games --description "..."`), which live in GitHub's settings, not in a file;
   - `node .github/tools/precache.mjs` for the offline list.
7. Run every check before pushing. `inventory.mjs` fails if any of step 6 is missed (it reads the GitHub description too), so CI catches what a person forgets.

The link-preview image (`icons/og.png`, made by `node .github/tools/icons.mjs`) names no count on purpose, so it never needs changing for a new game.

## Known future changes

- **Custom domain** (`wavde.sh`, planned in the wavde.github.io repo): when it goes live, every page's canonical and og:url, the README links, and `SITE` in `inventory.mjs` move from `wavde.github.io/games/` to the new address.
