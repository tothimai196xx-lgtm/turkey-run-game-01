# Gobble Run — The Great Thanksgiving Escape

A 3-lane Thanksgiving runner game. You are Gobbles the turkey. The farmer is behind you with a pitchfork, the oven is lit at 450°F, and dinner is in 2 minutes 30 seconds. Run 1,200 metres across 5 farm zones, dodge hazards, grab pickups, and keep the farmer behind you.

## How to play

- **Move:** Arrow keys / WASD to switch lanes, Space to jump / dash. Mouse also works: click a lane to steer, click the turkey to dash.
- **Goal:** Reach 1,200 m before the 150-second dinner countdown ends.
- **Lives:** 3 — hitting a hazard costs one life; lose all 3 and the run ends.
- **Pickups:** corn, grain, feathers (feather dash) and golden drumsticks.
- **HUD:** score, distance, lives, dinner timer and a live farmer-gap meter.

## Features

- 3-lane runner over a fixed 1,200 m course
- 5 distinct zones: Farmyard, Cornfield, Pumpkin Patch, Barn, Farmhouse Kitchen
- 12 hazard types (fences, hay bales, the farm dog, crows, pitchforks, the oven, the carving knife, and more)
- 4 pickup types with different effects
- 3 lives, 150-second countdown, feather dash, farmer-gap meter
- Title screen, HUD, caught-or-escaped end screen with restart
- All art drawn in code, all sound synthesised WebAudio — no files, no network (0 network requests)
- 4 real gameplay screenshots in `screenshots/` (each ≤ 256 KB)

## Run / test

```sh
node serve.ts
```

Then open http://localhost:8080 — or open `game/index.html` from any static server. No build step, no dependencies, no network requests.

## Files

- `game/index.html` — game entry point
- `game/src/` — game logic (`main.js`, `world.js`, `render.js`, `input.js`, `config.js`, `audio.js`, `random.js`, `shots.js`)
- `screenshots/` — 4 gameplay screenshots
- `serve.ts` — tiny static server for local play-testing only (not part of the graded hand-in)

Built for the make.fun turkey-run-game bounty (program/v1).
