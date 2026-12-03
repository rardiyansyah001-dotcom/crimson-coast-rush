// CRIMSON COAST RUSH — game entry point and state machine.
// One job: own the race object, run the frame loop, switch between the
// menu, countdown, racing, pause and results screens, and stage the
// deterministic screenshot states (?shot=) and the autopilot driver.

import { VIEW_W, VIEW_H, ROUTES, CARS, SEGMENT_LENGTH } from './config.js';
import { buildTrack, segmentAt } from './track.js';
import { renderRoad, drawPlayerCar } from './render.js';
import {
  createPlayer, resetRivals, updatePlayer, updateRivals,
  updateTraffic, checkCollisions, placeOnSegments, playerPosition,
} from './physics.js';
import { createRivals, createTraffic, placeTrafficAtStart } from './cars.js';
import { createInput, consumePress, consumeClick } from './input.js';
import { createAudio } from './audio.js';
import { drawRaceHud, drawCountdown, drawMenu, drawResults, drawPaused } from './hud.js';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const input = createInput();
const audio = createAudio();

const game = {
  mode: 'menu',
  routeIndex: 0,
  carIndex: 0,
  race: null,
  menu: { routes: ROUTES, cars: CARS, routeIndex: 0, carIndex: 0, hover: { x: -1, y: -1 }, routeCards: [], carCards: [], startButton: null },
};

function newRace(routeIndex, carIndex) {
  const route = ROUTES[routeIndex];
  const car = CARS[carIndex];
  const track = buildTrack(route);
  const player = createPlayer(car);
  const rivals = createRivals(20261203 + routeIndex * 13 + carIndex, car.topSpeed);
  const traffic = createTraffic(20261203 + routeIndex * 7, car.topSpeed);
  const race = {
    route, car, track, player, rivals, traffic,
    mode: 'countdown',
    elapsedMs: 0,
    countdownMs: 0,
    countdownLights: 0,
    countdownText: 'READY...',
    banner: '',
    bannerMs: 0,
    position: 8,
    events: [],
    skyOffset: 0,
    curveLean: 0,
    standings: null,
    againButton: null,
    shakeMs: 0,
  };
  resetRivals(track, rivals);
  placeTrafficAtStart(race);
  player.lapStartMs = 0;
  return race;
}

function startCountdown() {
  game.race = newRace(game.routeIndex, game.carIndex);
  game.race.mode = 'countdown';
  game.mode = 'countdown';
}

function buildStandings(race) {
  const entries = race.rivals.map((rival) => {
    let ms = rival.finishMs;
    if (ms === null) {
      const remaining = race.track.trackLength * race.route.laps - rival.totalS;
      ms = race.elapsedMs + (remaining / Math.max(1, rival.pace)) * 1000;
    }
    return { name: rival.name, car: rival.carName, ms, you: false };
  });
  entries.push({
    name: 'YOU', car: race.player.car.name, ms: race.player.finishMs, you: true,
  });
  entries.sort((a, b) => a.ms - b.ms);
  return entries;
}

function stepRace(race, dt) {
  if (race.mode !== 'racing') return;
  race.elapsedMs += dt * 1000;
  const segment = updatePlayer(race, dt, input);
  updateRivals(race, dt);
  updateTraffic(race, dt);
  checkCollisions(race);
  placeOnSegments(race);
  race.position = playerPosition(race);
  race.curveLean += (Math.max(-1, Math.min(1, segment.curve / 4)) - race.curveLean) * Math.min(1, dt * 3);
  race.skyOffset += segment.curve * (race.player.speed / race.player.car.topSpeed) * dt * 0.02;
  if (race.bannerMs > 0) race.bannerMs -= dt * 1000;
  // Sounds and banners from this frame's events.
  for (const event of race.events) {
    if (event.type === 'lap') {
      audio.lapChime();
      race.banner = event.lap > race.route.laps ? 'FINISH!' : event.lap === race.route.laps ? 'FINAL LAP' : `LAP ${event.lap}`;
      race.bannerMs = 1800;
    } else if (event.type === 'finish') {
      audio.fanfare();
      race.banner = 'FINISH!';
      race.bannerMs = 2200;
      race.standings = buildStandings(race);
      race.mode = 'results';
      game.mode = 'results';
    } else if (event.type === 'bump') {
      audio.bump();
    }
  }
  race.events.length = 0;
  audio.update(
    race.player.speed / race.player.car.topSpeed,
    race.player.drifting,
    race.player.boosting,
  );
}

function autopilotDrive(race) {
  // A simple driver for headless playtests: full throttle, steer to the
  // centre of the road and into the curve, brake for hairpins, nitro on
  // the straights.
  const segment = segmentAt(race.track, race.player.z + SEGMENT_LENGTH * 6);
  const curve = segment.curve;
  input.throttle = true;
  input.brake = Math.abs(curve) > 3.4 && race.player.speed > race.player.car.topSpeed * 0.55;
  input.nitro = Math.abs(curve) < 0.6 && race.player.nitro > 55;
  const wantX = -curve * 0.12;
  input.left = race.player.x > wantX + 0.06;
  input.right = race.player.x < wantX - 0.06;
  input.drift = false;
}

let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000 || 0.016));
  lastTs = ts;
  const race = game.race;

  if (game.mode === 'menu') {
    game.menu.routeIndex = game.routeIndex;
    game.menu.carIndex = game.carIndex;
    game.menu.hover = input.mouse;
    const click = consumeClick(input);
    if (click) {
      audio.unlock();
      for (const card of game.menu.routeCards || []) {
        if (click.x >= card.x && click.x <= card.x + card.w && click.y >= card.y && click.y <= card.y + card.h) {
          game.routeIndex = card.index;
        }
      }
      for (const card of game.menu.carCards || []) {
        if (click.x >= card.x && click.x <= card.x + card.w && click.y >= card.y && click.y <= card.y + card.h) {
          game.carIndex = card.index;
        }
      }
      const b = game.menu.startButton;
      if (b && click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
        audio.unlock();
        startCountdown();
      }
    }
    if (consumePress(input, 'Enter')) {
      audio.unlock();
      startCountdown();
    }
    drawMenu(ctx, game.menu);
  } else if (game.mode === 'countdown') {
    race.countdownMs += dt * 1000;
    const step = Math.floor(race.countdownMs / 700);
    if (step !== race.countdownLights && step <= 3) {
      race.countdownLights = step;
      if (step < 3) audio.countBeep(false);
      if (step === 3) {
        audio.countBeep(true);
        race.countdownText = 'GO!';
        race.mode = 'racing';
        game.mode = 'racing';
        race.player.lapStartMs = 0;
        race.elapsedMs = 0;
      }
    }
    renderRoad(ctx, race);
    drawPlayerCar(ctx, race, false, false);
    drawCountdown(ctx, race);
  } else if (game.mode === 'racing') {
    if (consumePress(input, 'KeyP')) {
      game.mode = 'paused';
    } else if (consumePress(input, 'KeyR')) {
      startCountdown();
    } else {
      if (params.get('autopilot') === '1') autopilotDrive(race);
      stepRace(race, dt);
      const shake = race.player.shake;
      ctx.save();
      if (shake > 0.05) {
        ctx.translate((Math.random() - 0.5) * shake * 10, (Math.random() - 0.5) * shake * 8);
      }
      renderRoad(ctx, race);
      drawPlayerCar(ctx, race, input.brake, race.player.boosting);
      drawRaceHud(ctx, race);
      ctx.restore();
    }
  } else if (game.mode === 'paused') {
    if (consumePress(input, 'KeyP')) {
      game.mode = 'racing';
    } else if (consumePress(input, 'KeyR')) {
      startCountdown();
    } else {
      renderRoad(ctx, race);
      drawPlayerCar(ctx, race, false, false);
      drawRaceHud(ctx, race);
      drawPaused(ctx);
    }
  } else if (game.mode === 'results') {
    if (consumePress(input, 'KeyR')) startCountdown();
    const click = consumeClick(input);
    if (click && race.againButton) {
      const b = race.againButton;
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
        startCountdown();
      }
    }
    drawResults(ctx, race);
  }

  if (consumePress(input, 'KeyM')) {
    audio.setMuted(!audio.muted);
  }
  requestAnimationFrame(frame);
}

// Deterministic staged states for screenshots: each one renders once
// from fixed numbers, so the cover and the other shots are repeatable.
function stageShot(shot) {
  const routeIndex = shot === 'results' ? 2 : 0;
  const race = newRace(routeIndex, 0);
  race.mode = 'racing';
  game.race = race;
  game.mode = 'racing';
  if (shot === 'start') {
    race.mode = 'countdown';
    game.mode = 'countdown';
    race.countdownLights = 2;
    race.countdownText = 'READY...';
    placeOnSegments(race);
  } else if (shot === 'race') {
    // Lap 2, mid-pack, flat out on a gentle sweeper with a rival just
    // ahead to overtake: the car must sit ON the road, not on the sand.
    let curveSeg = 100;
    for (let i = 0; i < race.track.count; i++) {
      const c = Math.abs(race.track.segments[i].curve);
      if (c > 1.2 && c < 2.2) { curveSeg = i; break; }
    }
    const curveDir = Math.sign(race.track.segments[curveSeg].curve) || 1;
    race.player.totalS = race.track.trackLength * 1 + curveSeg * SEGMENT_LENGTH + SEGMENT_LENGTH * 8;
    race.player.z = race.player.totalS % race.track.trackLength;
    race.player.speed = race.player.car.topSpeed * 0.86;
    race.player.lap = 2;
    race.player.lapStartMs = 0;
    race.player.bestLapMs = 21480;
    race.player.nitro = 62;
    race.player.x = -curveDir * 0.3;
    race.elapsedMs = 45230;
    // Three rivals ahead (one right in front, mid-overtake), the rest behind.
    const ahead = [900, 2200, 3600];
    race.rivals.forEach((rival, i) => {
      if (i < 3) {
        rival.totalS = race.player.totalS + ahead[i];
        rival.x = [0.5, -0.55, 0.2][i];
      } else {
        rival.totalS = race.player.totalS - (i - 2) * 1600;
        rival.x = [-0.5, 0.45, -0.15, 0.6][i - 3];
      }
      rival.z = ((rival.totalS % race.track.trackLength) + race.track.trackLength) % race.track.trackLength;
      rival.speed = rival.pace;
    });
    race.traffic.forEach((t, i) => {
      t.totalS = race.player.totalS + 5200 + i * 1800;
      t.z = t.totalS % race.track.trackLength;
      t.x = [-0.5, 0.45, -0.15][i % 3];
    });
    race.position = 4;
    placeOnSegments(race);
  } else if (shot === 'finish') {
    // Final lap, flat out, the chequered gantry just ahead.
    race.player.totalS = race.track.trackLength * 3 - SEGMENT_LENGTH * 12;
    race.player.z = race.player.totalS % race.track.trackLength;
    race.player.speed = race.player.car.topSpeed * 0.97;
    race.player.lap = 3;
    race.player.lapStartMs = 0;
    race.player.bestLapMs = 20840;
    race.player.nitro = 18;
    race.player.x = 0.1;
    race.elapsedMs = 65400;
    race.rivals.forEach((rival, i) => {
      rival.totalS = race.player.totalS - (i + 1) * 2200;
      rival.z = ((rival.totalS % race.track.trackLength) + race.track.trackLength) % race.track.trackLength;
      rival.x = [-0.5, 0.4, 0.1, -0.3, 0.6, -0.6, 0.3][i];
      rival.speed = rival.pace;
    });
    race.traffic.forEach((t, i) => {
      t.totalS = race.player.totalS + 6000 + i * 2400;
      t.z = t.totalS % race.track.trackLength;
      t.x = [0.5, -0.4, 0.2][i % 3];
    });
    race.position = 1;
    race.banner = 'FINAL LAP';
    race.bannerMs = 1800;
    placeOnSegments(race);
  } else if (shot === 'results') {
    race.player.finished = true;
    race.player.finishMs = 68420;
    race.player.bestLapMs = 20930;
    race.player.lap = 3;
    race.standings = [
      { name: 'Mira', car: 'Titan', ms: 67110, you: false },
      { name: 'YOU', car: 'Comet', ms: 68420, you: true },
      { name: 'Kaito', car: 'Vortex', ms: 69880, you: false },
      { name: 'Sable', car: 'Comet', ms: 70150, you: false },
      { name: 'Rook', car: 'Titan', ms: 71420, you: false },
      { name: 'Iris', car: 'Vortex', ms: 72900, you: false },
      { name: 'Dante', car: 'Comet', ms: 74110, you: false },
      { name: 'Nova', car: 'Titan', ms: 75630, you: false },
    ];
    race.mode = 'results';
    game.mode = 'results';
  }
  // One deterministic render, then signal the screenshot tool.
  if (game.mode === 'countdown') {
    renderRoad(ctx, race);
    drawPlayerCar(ctx, race, false, false);
    drawCountdown(ctx, race);
  } else if (game.mode === 'racing') {
    renderRoad(ctx, race);
    drawPlayerCar(ctx, race, false, race.player.boosting);
    drawRaceHud(ctx, race);
  } else if (game.mode === 'results') {
    drawResults(ctx, race);
  }
  window.__shotDone = true;
}

// What the playtest reads: the live race, in plain numbers.
window.__game = {
  get race() {
    const race = game.race;
    if (!race) return { mode: game.mode };
    return {
      mode: game.mode,
      route: race.route.name,
      car: race.player.car.name,
      elapsedMs: race.elapsedMs,
      player: {
        speed: race.player.speed,
        topSpeed: race.player.car.topSpeed,
        totalS: race.player.totalS,
        lap: race.player.lap,
        x: race.player.x,
        finished: race.player.finished,
        finishMs: race.player.finishMs,
        bestLapMs: race.player.bestLapMs,
        crossings: race.player.crossings,
        drifting: race.player.drifting,
        offTrack: race.player.offTrack,
        nitro: race.player.nitro,
      },
      cars: [...race.rivals, ...race.traffic].map((c) => ({ name: c.name, finished: c.finished, totalS: c.totalS })),
      positions: [...race.rivals, { name: 'YOU', totalS: race.player.totalS }]
        .sort((a, b) => b.totalS - a.totalS)
        .map((c) => c.name),
      position: race.position,
      trackLength: race.track.trackLength,
      laps: race.route.laps,
    };
  },
};

const shot = params.get('shot');
if (shot) {
  stageShot(shot);
} else {
  requestAnimationFrame(frame);
}
