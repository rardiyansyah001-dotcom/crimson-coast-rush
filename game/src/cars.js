// CRIMSON COAST RUSH — rivals and traffic.
// One job: build the field the player races against — 7 rivals with
// names, liveries and pace, and 6 slower traffic cars to overtake.

import { RIVAL_NAMES, RIVAL_COLORS, CARS, SEGMENT_LENGTH, TRAFFIC } from './config.js';
import { mulberry32 } from './random.js';

const TRAFFIC_COLORS = [
  { color: '#e0e1dd', dark: '#7a7d78', accent: '#ffffff' },
  { color: '#8d99ae', dark: '#3d405b', accent: '#edf2f4' },
  { color: '#dda15e', dark: '#7a4a12', accent: '#faedcd' },
  { color: '#588157', dark: '#283618', accent: '#dad7cd' },
];

export function createRivals(seed, playerTopSpeed) {
  const random = mulberry32(seed);
  return RIVAL_NAMES.map((name, i) => {
    const livery = RIVAL_COLORS[i];
    // Pace spreads the field: the fastest rival is a touch quicker than
    // the player's top speed, the slowest a touch behind it.
    const pace = playerTopSpeed * (0.9 + random() * 0.14);
    return {
      kind: 'rival',
      name,
      carName: CARS[i % CARS.length].name,
      ...livery,
      pace,
      lane: (random() < 0.5 ? -1 : 1) * (0.15 + random() * 0.55),
      phase: random() * Math.PI * 2,
      z: 0,
      totalS: 0,
      x: 0,
      speed: 0,
      finished: false,
      finishMs: null,
    };
  });
}

export function createTraffic(seed, playerTopSpeed) {
  const random = mulberry32(seed + 77);
  const lanes = [-0.6, -0.2, 0.2, 0.6];
  return Array.from({ length: TRAFFIC }, (_, i) => {
    const livery = TRAFFIC_COLORS[i % TRAFFIC_COLORS.length];
    return {
      kind: 'traffic',
      name: 'Traffic',
      ...livery,
      speed: playerTopSpeed * (0.42 + random() * 0.12),
      lane: lanes[i % lanes.length],
      slot: i,
      z: 0,
      totalS: 0,
      x: lanes[i % lanes.length],
      finished: false,
      finishMs: null,
    };
  });
}

export function placeTrafficAtStart(race) {
  // Traffic starts spread over the first half-lap, ahead of the grid.
  race.traffic.forEach((t, i) => {
    t.totalS = SEGMENT_LENGTH * (30 + i * 55);
    t.z = t.totalS % race.track.trackLength;
    t.x = t.lane;
  });
}
