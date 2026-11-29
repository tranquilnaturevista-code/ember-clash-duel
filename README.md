[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/tranquilnaturevista-code/ember-clash-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/tranquilnaturevista-code/ember-clash-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# Ember Clash — Duel of Cinder & Tide

A complete two-player fighting game that runs in a desktop browser from
static files, with no network request. Two original fighters — **Kira the
Ember Fox** (fast, sharp) and **Bram the Tide Golem** (slow, heavy) — duel in
a torch-lit sunset arena: best of 3 rounds, 60 seconds a round, health bars,
round pips, a shared meter, and a winner at the end of every round.

## How to play

Open `game/index.html` in desktop Chrome (or serve the folder with
`node serve.ts` and open http://localhost:8080). No build step, no network.

| | Kira — Player 1 | Bram — Player 2 |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab (quick, short) | F | K |
| Kick (slower, longer) | G | L |
| Special (50 meter) | H — Ember Bolt | ; — Tide Shot |

Jabs are quick and short. Kicks reach further and hurt more. Specials fly
across the whole arena — two specials that meet in the air cancel each other
out. Blocking stops damage (1 chip). Meter builds by hitting or blocking.
P pauses, C shows the full guide, Space or click starts and rematches.

## What is in this repo

- `main.ts` — the entry program (Node 22): copies `game/` and `screenshots/`
  to `/output` and writes `/output/dossier.json` with the vendored make.fun
  library.
- `game/` — the playable game as static files: `index.html` plus ES modules
  under `src/` (rules in `world.js`, drawing in `render.js`, screenshot
  scenes in `shots.js`, synthesised Web Audio effects in `sound.js`).
- `screenshots/` — 4 screenshots, real renders of the game's own code in a
  browser (cover first): mid-fight, title, special clash, knockout.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `shots.json` — the scenes behind the screenshots (`?shot=…&seed=7`).

Everything — fighters, art, sounds, names — is original, drawn and written
for this entry. No borrowed characters, art or music.

Built for the [make.fun bounty "Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
