# Crimson Coast Rush

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/rardiyansyah001-dotcom/crimson-coast-rush/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/rardiyansyah001-dotcom/crimson-coast-rush/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A pseudo-3D sunset grand prix for the make.fun **"Make the best racing game"** bounty. No top-down map, no flat circuit — you drive into the sunset down a curving coastal highway, past palms, dunes and neon towers, against seven rivals and live traffic.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server). No network, no build step.

- **Pick a route**: Crimson Coast (sunset ocean highway), Ember Dunes (dusk desert switchbacks), Neon Bay (midnight city sprint).
- **Pick a car**: Comet (balanced), Vortex (grip + launch), Titan (fastest straight).
- **Drive**: Arrows / WASD to steer and throttle, **Space** to drift, **Shift** for nitro, **P** pause, **R** restart, **M** mute.

## The race

- 3 laps against 7 rivals with rubber-banding, so the field stays close.
- 6 traffic cars to overtake; hit one and you lose half your speed.
- Nitro refills slowly and jumps +25 on every lap; off-road sand drags hard.
- Countdown lights, lap counter, speed readout, live position, best lap, lap-progress bar with the field on it, and a results table with everyone's finish time.
- Synthesized engine, skid, nitro and a 132 BPM bass loop — no audio files.

## Structure

- `game/src/config.js` — constants, routes, cars
- `game/src/track.js` — track builder (sections → looped segments)
- `game/src/render.js` — pseudo-3D road, sky, sprites, car art
- `game/src/physics.js` — driving, rivals, traffic, collisions
- `game/src/cars.js` — the field: rivals and traffic
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound
- `game/src/hud.js` — menu, HUD, countdown, results
- `game/src/main.js` — state machine, loop, screenshot staging
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
