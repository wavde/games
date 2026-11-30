# Browser Games

[![Pages](https://img.shields.io/badge/play-wavde.github.io%2Fgames-f5c542?style=flat)](https://wavde.github.io/games/)
[![License: MIT](https://img.shields.io/badge/license-MIT-8affc1?style=flat)](LICENSE)
[![No build](https://img.shields.io/badge/build-none-ffd166?style=flat)](#run-locally)
[![checks](https://github.com/wavde/games/actions/workflows/checks.yml/badge.svg)](https://github.com/wavde/games/actions/workflows/checks.yml)

Forty-four games built with vanilla **HTML, CSS, and JavaScript**: logic puzzles, brain teasers, board games against an AI or a friend, solitaire, and arcade classics. No frameworks, no build step, no runtime dependencies. Retro-terminal look, mobile first, and it works offline once visited.

**▶ Play now: [wavde.github.io/games](https://wavde.github.io/games/)**

More detail per game: [docs/games.md](docs/games.md). What's next: [ROADMAP.md](ROADMAP.md).

---

## The lineup

Every puzzle and teaser except minesweeper has a **daily** board (the same for everyone, from a hash of the UTC date, level, and game) at three levels, and **↻ new** rolls a random one. Logic puzzles have a solver-checked unique answer and undo. Solving a daily ticks its card on the hub and counts toward your streak.

### Number puzzles (6)

Fill the grid with digits.

| | Game | Highlights |
|---|---|---|
| ﹟ | **[mini-sudoku](mini-sudoku/)** | 6×6 with 2×3 boxes. Pencil marks, keyboard support. |
| ⧉ | **[jigsaw-sudoku](jigsaw-sudoku/)** | Sudoku with irregular regions, 6×6 / 8×8 / 9×9. Number pad, pencil notes. |
| ∑ | **[kakuro](kakuro/)** | Cross sums: fill each run with distinct digits 1-9 adding up to its clue. Number pad, pencil notes. |
| ➗ | **[calcudoku](calcudoku/)** | Latin square with arithmetic cages (+ − × ÷). Number pad, pencil notes. |
| 🏙 | **[skyscrapers](skyscrapers/)** | Latin square of tower heights; edge clues count how many towers each side can see. |
| ＞ | **[futoshiki](futoshiki/)** | Latin square with greater-than signs between neighbours. Number pad, pencil notes. |

### Grid puzzles (10)

Shade cells or place marks until every rule holds.

| | Game | Highlights |
|---|---|---|
| ♛ | **[queens](queens/)** | One queen per row, column, and colored region; queens never touch, not even diagonally. Hint button. |
| ★ | **[star-battle](star-battle/)** | Two stars in every row, column, and region; stars never touch, not even diagonally. |
| ☀ | **[tango](tango/)** | Suns & moons. No 3-in-a-row, balanced counts, `=` / `×` edge constraints. |
| ✺ | **[akari](akari/)** | Light Up: place bulbs so every cell is lit, no bulb sees another, numbered walls get their count. |
| ▦ | **[hitori](hitori/)** | Shade cells so no number repeats in a row or column; shaded cells never touch and the rest stay connected. |
| 🏝 | **[nurikabe](nurikabe/)** | Shade the sea so each island matches its number, the sea stays connected, and no 2×2 pool forms. |
| ⛺ | **[tents](tents/)** | One tent beside each tree; tents never touch; row and column counts. |
| ▚ | **[norinori](norinori/)** | Shade two cells per region so the shading forms dominoes that never touch side-on. |
| ⧈ | **[lits](lits/)** | Shade an L, I, T, or S in every region: all connected, no 2×2, matching shapes never touch. |
| ▩ | **[nonogram](nonogram/)** | Paint the picture from run-length clues. Drag to fill or mark a line. |

### Path puzzles (4)

Draw lines, bridges, and regions.

| | Game | Highlights |
|---|---|---|
| 🧵 | **[zip](zip/)** | Draw one Hamiltonian path through numbered waypoints in order. |
| ≡ | **[hashi](hashi/)** | Bridges: link numbered islands with up to two bridges each way, no crossings, one network. |
| ➰ | **[slitherlink](slitherlink/)** | Draw one closed loop through the dots; each number counts how many of its sides the loop uses. |
| ▦ | **[patches](patches/)** | Partition the grid into rectangles: clue number = rectangle area. |

### Brain teasers (6)

Push, slide, deduce, and spot what changed.

| | Game | Highlights |
|---|---|---|
| 👁 | **[second-look](second-look/)** | Night shift on a security camera: study the room, then report anything that changed (or call all clear). A new room every day; a wrong call resets your streak and shows what you missed. |
| 📦 | **[sokoban](sokoban/)** | Push every box onto a goal. Generated rooms, always solvable, with a solver-computed par. Keys, swipe, or tap. |
| 🔐 | **[code-breaker](code-breaker/)** | Mastermind-style. Daily code, 3 difficulties, best per difficulty. |
| 💡 | **[lights-out](lights-out/)** | 5×5 toggle grid. Turn every light off. Undo, fewest moves per level. |
| 🧩 | **[slide-15](slide-15/)** | Sliding tiles, 3×3 / 4×4 / 5×5. Daily scramble, undo, best moves. |
| 💣 | **[minesweeper](minesweeper/)** | 9×9 / 16×16 / 20×20. First-click safe, long-press to flag; best time and won/played per level. Starts on Easy on phones. |

### Board games (11)

Strategy against an AI, at three strengths in all but tic-tac-toe (one unbeatable AI). All but battleships can also be played by two people on one device or **online with a friend** (see below).

| | Game | Highlights |
|---|---|---|
| ♞ | **[chess](chess/)** | Full rules, including draws by repetition, the 50-move rule, and insufficient material. Local 2P or alpha-beta AI with piece-square tables (depths 1/2/3); undo, flip, W-D-L record per level. |
| ⛀ | **[checkers](checkers/)** | English draughts: forced jumps, multi-jumps, kings. Local 2P or alpha-beta AI (depths 2/4/8), W-L-D record. |
| ⚫ | **[reversi](reversi/)** | Othello rules. Local 2P or alpha-beta AI (depths 1/3/5), W-L-D record. |
| 🔴 | **[connect-four](connect-four/)** | Local 2P or alpha-beta AI (depths 2/4/6). |
| ⚪ | **[gomoku](gomoku/)** | Five in a row on 15×15. Local 2P or look-ahead AI, W-L-D record. |
| ⬢ | **[hex](hex/)** | Join your two edges of a hexagon diamond; no draws. 7×7 / 9×9 / 11×11, Monte-Carlo AI or local 2P. |
| ⊞ | **[morris](morris/)** | Nine men's morris: place, slide, and fly; mills take pieces. Local 2P or alpha-beta AI, W-L-D record. |
| ◎ | **[mancala](mancala/)** | Kalah: sow seeds, chain extra turns, capture across the board. Local 2P or alpha-beta AI, W-L-D record. |
| ▢ | **[dots-and-boxes](dots-and-boxes/)** | 3×3 / 4×4 / 5×5 boxes. Local 2P or chain-aware AI, W-L-D record. |
| ⚓ | **[battleships](battleships/)** | Hunt the AI's hidden fleet before it sinks yours. Hunt/target, checkerboard, or heat-map AI; W-L record and fewest shots. |
| ❌⭕ | **[tic-tac-toe](tic-tac-toe/)** | Local 2P or an unbeatable full-minimax AI. Play X or O, W-D-L record. |

### Solitaire (3)

Patience games with a daily deal, tap-or-drag moves, and unlimited undo.

| | Game | Highlights |
|---|---|---|
| 🂡 | **[klondike](klondike/)** | Solitaire, draw 1 or draw 3. Tap to auto-move or drag; unlimited undo; a daily deal. A solver checks every deal has a winning line. |
| 🃏 | **[freecell](freecell/)** | Every card face up, four free cells, the classic numbered deals #1-32000. Multi-card moves, tap or drag, unlimited undo, a daily deal. |
| 🕷 | **[spider](spider/)** | Two-deck solitaire: build king-to-ace runs of one suit to clear them. 1 / 2 / 4 suits, tap or drag, unlimited undo, a daily deal. |

### Arcade (4)

Quick games for a high score.

| | Game | Highlights |
|---|---|---|
| 🔢 | **[2048](2048/)** | Slide & merge. Keys or swipe; best score and top tile kept. |
| 🐍 | **[snake](snake/)** | The arcade classic on a canvas. Wrap-around easy, walls and speed-ups on medium/hard; keys, swipe, or on-screen pad; best score per speed. |
| 🧱 | **[breakout](breakout/)** | Paddle, ball, and a wall of bricks; endless levels that speed up. Mouse/touch, keys, or buttons; best score per speed. |
| 🧠 | **[memory](memory/)** | 4×4 / 6×6 / 8×8. Timer, moves, and best time per size. |

---

## Features

- **Daily boards and streaks**: solving a daily offers a **share** button that copies a spoiler-free result (game, level, date, time). The slowest generators keep today's board, so coming back is instant. The hub shows how many of today's dailies you've solved, your streak of days in a row, and your recently played games. A filter box (press `/`) finds a game by name or description.
- **Online two-player, no server**: pick *Online with a friend* in a versus game to get an invite link. Your friend opens it and sends back a reply code, and the two browsers connect directly over WebRTC (`net.js`). The host moves first. Networks that block direct connections can't connect.
- **Offline and installable**: a service worker (`sw.js`) caches the whole site (~1 MB) on the first visit; after that every game works with no connection, and the manifest makes it installable on phones and desktops.
- **Help pages**: every game has a `? man` button that opens a Unix-style manual (name, rules, controls, strategy). It opens by itself on a first visit; close it with Esc, `q`, or a tap outside.
- **Keyboard play**: most boards are one Tab stop; arrow keys move, Enter/Space plays, and F/X flags or marks where a game has a second action. 2048, snake, breakout, slide-15, sokoban, mini-sudoku, and code-breaker read their keys anywhere on the page instead.
- **Accessible**: every control has an accessible name and toggles expose `aria-pressed`; axe-core finds no violations on any page.
- **Look**: Fira Mono (self-hosted, no third-party requests), amber and mint on near-black, 1px hairlines. The hub follows the system light/dark setting or a footer toggle; game pages use a warm-dark theme with light "paper" puzzle boards.

## Run locally

```bash
git clone https://github.com/wavde/games.git
cd games
python -m http.server 8000    # then visit http://localhost:8000
```

Opening `index.html` straight from disk also works, except offline mode and online play, which need `http://localhost` or HTTPS.

## How it's built

```
games/
├── index.html      hub: seven sections, today's dailies and streak, recent games, filter
├── shared.css      design tokens, buttons, panels, light mode, @font-face
├── soft.css        the game pages' theme: board tokens, control bar, selects, online panel
├── gamekit.js      shared helpers (window.Gamekit), below
├── manpage.js/.css the help overlay
├── net.js          online two-player over WebRTC (window.Net)
├── sw.js           service worker: precaches the site, network-first, offline fallback
├── manifest.json   install manifest; favicon.svg, icons/ (PNG icons, link preview), fonts/
├── <game>/         one folder per game: index.html + game.js (norinori and lits add puzzles.js)
├── docs/games.md   per-game reference
└── .github/        checks/ (CI scripts), tools/ (offline generators, precache list), workflows/
```

`gamekit.js` holds what the games share:

- **`puzzlePage`**, the page shell for every daily puzzle. It owns the level chips, the daily seed, generating after the first paint (the board is marked `aria-busy` and the status reads *Generating…*), the clock and best time per level, New and Reset, and the win line, plus the share button and (with `cache: true`) keeping today's board in localStorage. A game supplies `generate(level, seed)` and `start(puzzle)` and keeps its own rules, rendering, and undo.
- A seeded PRNG (mulberry32) and `dailySeed`, `storage(prefix)` for localStorage that never throws, `wireDifficultyChips`, `puzzleClock`, `gridKeys` (keyboard play), and the solved-today, streak, and recently-played records the hub reads.
- For the digit puzzles: `domainSolver` (bitmask propagation, probing, then search), `latinSquare`, and `numberPad`.

Every script is an IIFE in strict mode; the only globals are `Gamekit`, `Manpage`, and `Net`.

## Checks

CI (`.github/workflows/checks.yml`) runs all of these on every push and pull request. The tools install only in CI; the site itself has no dependencies.

| Check | What it proves |
|---|---|
| `node --check`, ESLint, html-validate | Syntax, lint rules (`no-var`, `eqeqeq`, `no-implicit-globals`, …), and valid HTML on all 45 pages. |
| `inventory.mjs` | The hub, README, docs, manifest, page metadata, tests, and the GitHub description all agree with the games that exist (counts, sections, one entry per game), and no em or en dashes appear anywhere. |
| `browser.mjs` | Every page loads without errors, opens its manual, and passes axe-core, fresh and with the manual open. |
| `logic.mjs` | Every generated puzzle (3 levels × 10 seeds) has exactly one answer and meets its grade; all 2,190 banked norinori/lits boards are unique; checkers matches perft 1-9; mancala matches an independent Kalah model; the AIs only play legal moves; card, snake, breakout, morris, and hex rules hold. |
| `perf.mjs` | Every daily puzzle builds each board in under 600 ms at every level, timed on the next 60 days of real daily seeds plus 40 random ones (a phone runs about 4x slower). |
| `play.mjs` | Every puzzle is solved through its real UI (clicks, keys, drags) on every level; klondike is won by replaying its solver's line, three FreeCell deals by a best-first solver, and a spider near-win by dragging; New and Reset give a fresh board; every solved daily offers a well-formed share line; cached daily boards come back identical, still solvable, and are dropped the next day. |
| `online.mjs` | Two browsers connect through the real invite and reply-code flow, play each of the ten online-capable versus games to the end with both boards identical after every move, start a new game, and handle a player leaving. |
| `offline.mjs` | `sw.js` lists every site file, and with the server stopped the hub and every game still load from the cache. |

Run them locally from the repo root:

```bash
npm install --prefix .github/checks --no-save eslint @eslint/js globals html-validate axe-core puppeteer-core
.github/checks/node_modules/.bin/eslint --config .github/checks/eslint.config.mjs .
.github/checks/node_modules/.bin/html-validate --config .github/checks/htmlvalidate.json index.html */index.html
node .github/checks/inventory.mjs   # set GITHUB_TOKEN to avoid API rate limits
node .github/checks/browser.mjs     # set CHROME_PATH if Chrome isn't in a standard location
node .github/checks/logic.mjs
node .github/checks/perf.mjs        # or name games, like play.mjs
node .github/checks/play.mjs        # or name games: node .github/checks/play.mjs tango zip
node .github/checks/online.mjs
node .github/checks/offline.mjs
```

After adding or removing a site file, run `node .github/tools/precache.mjs` to refresh the offline list in `sw.js` (CI fails until you do).

## License

[MIT](LICENSE) © Tejas Wavde
