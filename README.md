# Ink & Ivy — The Cartographer's Maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/weni2601/ink-and-ivy-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/weni2601/ink-and-ivy-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

A hedge-maze game about charting what you walk. You are a cartographer with a
lantern, surveying three dusk gardens — the Outer Hedge, the Ivy Court, and
the Cartographer's Deep. Every corridor you walk is inked in gold on the
parchment map beside the maze, so the map literally fills as you go. The
light gate glows with a beacon you can always see; getting there is the hard
part, because locked ivy gates block the way and only brass keys open them.

## How to play

- **Walk** with WASD or the arrow keys (or click a neighbouring corridor).
- **Compass pulse** — SPACE. The needle glows toward the exit for a few
  seconds, paid for in lantern oil.
- **Chalk marks** — C, or click a junction. Mark where you have been; chalk
  is limited, so spend it at real crossroads.
- **Mind the lantern.** Oil drains as you walk. Thorn-choked dead ends cost
  extra oil when you blunder in; oil flasks hidden in dead ends refill it.
  If the lantern goes out, the survey fails and you retry the maze.
- **Brass keys** open ivy gates. Each maze grows larger, with more gates,
  more thorns, and a faster-draining lantern.
- Runs are **timed and counted**: time, steps, oil, keys, chalk, and how much
  of the map you have inked are always on screen. Finish a maze to earn up to
  three stars — one for finishing, one for beating par time, one for keeping
  the lantern bright.

## Running it

The game is static files with no build step and no network requests. Serve
the `game/` folder with any static HTTP server and open `index.html` in a
desktop browser. Add `?demo=<seed>` to the address and the cartographer
walks the garden by herself — the same deterministic autopilot used for the
screenshots and playtests. `?seed=<seed>` grows a reproducible garden for
normal play.

## Layout

- `game/index.html` — the page and canvas.
- `game/src/maze.js` — seeded hedge-maze generation and the key-and-gate
  route finder that proves every level can be finished.
- `game/src/state.js` — run state and rules: oil, keys, chalk, compass,
  scoring.
- `game/src/draw-maze.js` — the garden: hedges, beacon, pickups, lantern.
- `game/src/draw-panel.js` — HUD and the parchment map that fills with ink.
- `game/src/draw-screens.js` — title, finish, and retry cards.
- `game/src/input.js`, `game/src/audio.js`, `game/src/autopilot.js`,
  `game/src/rng.js`, `game/src/render-utils.js` — input buffering,
  synthesised WebAudio sound, the demo walker, seeded randomness, layout.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.

All art is drawn in code and all sound is synthesised with WebAudio; there
are no external assets, fonts, or libraries.
