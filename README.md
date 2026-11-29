# Duel at Dusk

[![make.fun](https://img.shields.io/badge/make.fun-best--two--player--fighting--game-orange)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

A two-player fighting game on a rooftop at dusk, built for the make.fun
*best-two-player-fighting-game-20261129-1200* competition. Two fighters — RUKA,
a quick scarf dancer, and BORO, a heavy dockyard brawler — trade jabs, roundhouse
kicks and low sweeps under the string lights. First to two rounds takes the roof.

## Play

Open `game/index.html` in a desktop browser (or serve the folder with
`node serve.ts` from the repository root and visit http://localhost:8080).

- **Player 1:** A/D move · W jump · S crouch · F jab · G roundhouse · S+F sweep
- **Player 2:** arrow keys move/jump/crouch · K jab · L roundhouse · ↓+K sweep
- Hold **away** from your rival to block; blocked hits still chip 1 health.
  The sweep hits low — block it crouching. The jab passes over a crouch.
- Keys **1** and **2** hand a side to the CPU sparring partner.

Moves have real ranges: jab reach 80 (fast), roundhouse reach 118 (slow, 11
damage), sweep reach 92 (low). Rounds last 60 seconds; health bars show a
trailing damage ghost, and every contact throws sparks with hitstop freeze
frames. Sound is procedural WebAudio — no audio files.

## Layout

- `game/` — the game itself: plain static files, ES modules, no dependencies.
  `game/src/` holds the simulation (`fighters.js`, `match.js`), move data
  (`moves.js`), keyboard and CPU input (`input.js`), and the canvas rendering
  (`stage.js`, `art.js`, `hud.js`, `audio.js`, `game.js`).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four scenes rendered from the game's deterministic
  `?shot=` modes (faceoff, clash, knockout, fighter select).

The simulation is deterministic — a seeded match replays frame-for-frame,
which is how the screenshots are produced.
