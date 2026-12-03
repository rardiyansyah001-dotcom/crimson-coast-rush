// CRIMSON COAST RUSH — driving physics.
// One job: move the player car along the track — throttle, brake,
// steering, nitro, off-road drag, curve push, collisions — and advance
// the rivals and traffic around it.

import { SEGMENT_LENGTH, ROAD_WIDTH } from './config.js';
import { segmentAt } from './track.js';

export function createPlayer(car) {
  return {
    car,
    z: 0,
    totalS: 0,
    x: 0,
    speed: 0,
    lap: 1,
    lapStartMs: 0,
    lastLapMs: null,
    bestLapMs: null,
    finished: false,
    finishMs: null,
    nitro: 100,
    boosting: false,
    braking: false,
    drifting: false,
    offTrack: false,
    steerVisual: 0,
    shake: 0,
    crossings: 0,
  };
}

export function resetRivals(track, rivals) {
  // Grid: player last, rivals ahead in two columns, like a real start.
  rivals.forEach((rival, i) => {
    const row = Math.floor(i / 2) + 1;
    rival.z = -row * SEGMENT_LENGTH * 2.2;
    rival.totalS = rival.z;
    rival.x = i % 2 === 0 ? -0.45 : 0.45;
    rival.speed = 0;
    rival.finished = false;
    rival.finishMs = null;
  });
}

export function updatePlayer(race, dt, input) {
  const { player, track } = race;
  const car = player.car;
  const segment = segmentAt(track, player.z + SEGMENT_LENGTH);
  const speedRatio = player.speed / car.topSpeed;

  // Steering: sharper at low speed, looser at full speed; grip scales it.
  const steerRate = 2.4 * car.grip * (1 - speedRatio * 0.45);
  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  player.x += steer * steerRate * speedRatio * dt;
  player.steerVisual += (steer - player.steerVisual) * Math.min(1, dt * 8);

  // Throttle and brake.
  player.braking = input.brake;
  if (input.throttle) {
    player.speed += car.accel * dt;
  } else {
    player.speed -= car.topSpeed * 0.16 * dt;
  }
  if (input.brake) {
    player.speed -= car.topSpeed * 0.9 * dt;
  }
  // Drift: handbrake kills grip, bleeds speed slowly, looks fast.
  player.drifting = input.drift && speedRatio > 0.35 && steer !== 0;
  if (player.drifting) {
    player.x += steer * 0.9 * dt;
    player.speed -= car.topSpeed * 0.08 * dt;
  }
  // Nitro: Shift spends the meter for a real top-speed lift.
  player.boosting = input.nitro && player.nitro > 1 && player.speed > car.topSpeed * 0.25;
  if (player.boosting) {
    player.speed += car.accel * 0.9 * car.nitro * dt;
    player.nitro = Math.max(0, player.nitro - 34 * dt);
  } else {
    player.nitro = Math.min(100, player.nitro + 7 * dt);
  }
  const topSpeed = player.boosting ? car.topSpeed * 1.38 : car.topSpeed;
  player.speed = Math.max(0, Math.min(topSpeed, player.speed));

  // The road's curve pushes the car outward; grip fights it.
  player.x -= dt * speedRatio * segment.curve * 0.32 / car.grip;
  // Off the road: sand and grass drag hard and shake the frame.
  player.offTrack = Math.abs(player.x) > 1;
  if (player.offTrack) {
    player.speed -= car.topSpeed * 0.55 * dt;
    player.shake = Math.min(1, player.shake + dt * 3);
  } else {
    player.shake = Math.max(0, player.shake - dt * 4);
  }
  player.x = Math.max(-2.4, Math.min(2.4, player.x));

  // Advance along the track and count laps at the start/finish line.
  const prevTotal = player.totalS;
  player.totalS += player.speed * dt;
  player.z = ((player.totalS % track.trackLength) + track.trackLength) % track.trackLength;
  const lapLen = track.trackLength;
  const prevLap = Math.floor(prevTotal / lapLen) + 1;
  const newLap = Math.floor(player.totalS / lapLen) + 1;
  if (newLap !== prevLap) {
    const lapMs = race.elapsedMs - player.lapStartMs;
    player.lastLapMs = lapMs;
    if (player.bestLapMs === null || lapMs < player.bestLapMs) player.bestLapMs = lapMs;
    player.lapStartMs = race.elapsedMs;
    player.lap = newLap;
    player.crossings += 1;
    player.nitro = Math.min(100, player.nitro + 25);
    race.events.push({ type: 'lap', lap: newLap, ms: lapMs });
    if (newLap > race.route.laps) {
      player.finished = true;
      player.finishMs = race.elapsedMs;
      race.events.push({ type: 'finish', ms: race.elapsedMs });
    }
  }
  return segment;
}

export function updateRivals(race, dt) {
  const { player, track } = race;
  for (const rival of race.rivals) {
    if (rival.finished) continue;
    // Rubber band: rivals ahead ease off, rivals behind catch up, so the
    // field stays close for the whole race.
    const gap = rival.totalS - player.totalS;
    const band = gap > 4000 ? 0.92 : gap < -4000 ? 1.07 : 1.0;
    const target = rival.pace * band;
    rival.speed += (target - rival.speed) * Math.min(1, dt * 0.5);
    rival.totalS += rival.speed * dt;
    rival.z = ((rival.totalS % track.trackLength) + track.trackLength) % track.trackLength;
    // Rivals weave gently and stay on the road.
    const seg = segmentAt(track, rival.z);
    const wantX = rival.lane + Math.sin(rival.totalS / 9000 + rival.phase) * 0.22;
    rival.x += (wantX - rival.x) * Math.min(1, dt * 1.2);
    rival.x = Math.max(-0.85, Math.min(0.85, rival.x));
    if (rival.totalS >= track.trackLength * race.route.laps && !rival.finished) {
      rival.finished = true;
      rival.finishMs = race.elapsedMs - (rival.totalS - track.trackLength * race.route.laps) / Math.max(1, rival.speed) * 1000;
    }
  }
}

export function updateTraffic(race, dt) {
  const { player, track } = race;
  for (const t of race.traffic) {
    t.z += t.speed * dt;
    t.totalS += t.speed * dt;
    // Keep traffic ahead of the player: recycle it far ahead when passed.
    if (t.totalS < player.totalS - 3000) {
      t.totalS = player.totalS + 9000 + t.slot * 2600;
      t.z = ((t.totalS % track.trackLength) + track.trackLength) % track.trackLength;
    }
    t.z = ((t.totalS % track.trackLength) + track.trackLength) % track.trackLength;
    // Traffic never sits on the racing line twice in a row.
    t.x += (t.lane - t.x) * Math.min(1, dt * 0.8);
  }
}

export function checkCollisions(race) {
  const { player, track } = race;
  const near = [];
  for (const other of [...race.rivals, ...race.traffic]) {
    const dz = other.totalS - player.totalS;
    if (Math.abs(dz) < SEGMENT_LENGTH * 0.9 && Math.abs(other.x - player.x) < 0.42) {
      near.push(other);
    }
  }
  if (near.length && player.speed > 1500) {
    player.speed *= 0.55;
    player.shake = 1;
    race.events.push({ type: 'bump' });
  }
  return near.length;
}

// Assign each road entity to the segment it sits on, for the renderer.
export function placeOnSegments(race) {
  const { track } = race;
  for (const seg of track.segments) seg.cars.length = 0;
  const base = Math.floor(race.player.z / SEGMENT_LENGTH) % track.count;
  for (const other of [...race.rivals, ...race.traffic]) {
    const rel = other.totalS - race.player.totalS;
    // Only what is ahead of the camera can be drawn; a car just behind
    // the player is off-screen and must not be placed on a stale segment.
    if (rel < 0 || rel > SEGMENT_LENGTH * 175) continue;
    const idx = (base + Math.round(rel / SEGMENT_LENGTH)) % track.count;
    const seg = track.segments[(idx + track.count) % track.count];
    seg.cars.push(other);
  }
  return base;
}

export function playerPosition(race) {
  let pos = 1;
  for (const rival of race.rivals) {
    if (rival.totalS > race.player.totalS) pos += 1;
  }
  return pos;
}
