// CRIMSON COAST RUSH — shared constants, routes and cars.
// One job: every number and name the rest of the game reads.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// Pseudo-3D road geometry. A segment is one slice of road; the camera
// sits a little behind the player car and looks down the track.
export const SEGMENT_LENGTH = 200;
export const RUMBLE_LENGTH = 3;
export const DRAW_DISTANCE = 170;
export const ROAD_WIDTH = 2200;
export const CAMERA_HEIGHT = 1080;
export const CAMERA_DEPTH = 0.84;
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
export const FOG_DENSITY = 5;
export const LAPS = 3;
export const RIVALS = 7;
export const TRAFFIC = 6;

// World speed is units per second. Display speed maps top speed to ~340 km/h.
export const DISPLAY_TOP_KMH = 340;

export const ROUTES = [
  {
    id: 'crimson-coast',
    name: 'Crimson Coast',
    tag: 'Sunset ocean highway',
    laps: LAPS,
    skyTop: '#2b1055',
    skyMid: '#c94b7c',
    skyLow: '#ff7e2a',
    sun: '#ffd166',
    sunY: 0.42,
    mountainFar: '#5a2a63',
    mountainNear: '#3d1c46',
    grassLight: '#d9a066',
    grassDark: '#cf9455',
    roadLight: '#6e6e78',
    roadDark: '#67676f',
    rumbleLight: '#f5f0e6',
    rumbleDark: '#e63946',
    lane: '#ffe9a8',
    fog: '#e0703f',
    roadside: 'palm',
    sideNote: 'Palms lean over a burning sea',
  },
  {
    id: 'ember-dunes',
    name: 'Ember Dunes',
    tag: 'Dusk desert switchbacks',
    laps: LAPS,
    skyTop: '#1d1445',
    skyMid: '#7a2d6d',
    skyLow: '#e85d4a',
    sun: '#ff9e5e',
    sunY: 0.36,
    mountainFar: '#4a2358',
    mountainNear: '#33173f',
    grassLight: '#c98a4b',
    grassDark: '#bd7f42',
    roadLight: '#5f5a66',
    roadDark: '#58535f',
    rumbleLight: '#f5f0e6',
    rumbleDark: '#2ec4b6',
    lane: '#ffe9a8',
    fog: '#b34a5e',
    roadside: 'cactus',
    sideNote: 'Cacti, mesas and hairpins',
  },
  {
    id: 'neon-bay',
    name: 'Neon Bay',
    tag: 'Midnight city sprint',
    laps: LAPS,
    skyTop: '#03030f',
    skyMid: '#120a2e',
    skyLow: '#2a1050',
    sun: '#f4f1de',
    sunY: 0.2,
    mountainFar: '#150b33',
    mountainNear: '#0d0722',
    grassLight: '#1c1c2e',
    grassDark: '#181828',
    roadLight: '#3a3a4a',
    roadDark: '#343442',
    rumbleLight: '#00f5d4',
    rumbleDark: '#f15bb5',
    lane: '#9bf6ff',
    fog: '#1a1038',
    roadside: 'building',
    sideNote: 'Neon towers under a full moon',
  },
];

// Sections are [segments, curve, hill]. Curve: -6..6 (negative = left).
// Hill is the target elevation change across the section.
export const ROUTE_SECTIONS = {
  'crimson-coast': [
    [60, 0, 0], [50, 2, 12], [50, 0, -6], [60, -3, 0], [40, 0, 18],
    [50, 4, 0], [60, 0, -12], [50, -2, 6], [70, 0, 0], [50, 3, -18],
    [60, -4, 0], [40, 0, 12], [50, 2, 0], [60, 0, -6], [50, -3, 18],
    [60, 0, 0], [50, 4, -12], [40, 0, 6], [50, -2, 0], [60, 0, 0],
  ],
  'ember-dunes': [
    [50, 0, 0], [40, -4, 10], [40, 4, -8], [60, 0, 20], [40, -5, 0],
    [50, 5, -14], [40, 0, 8], [60, -3, 0], [40, 3, 16], [50, 0, -10],
    [40, -4, 0], [60, 4, 12], [40, 0, -16], [50, -2, 0], [60, 3, 8],
    [40, 0, 0], [50, -5, -6], [60, 0, 14], [40, 2, 0], [60, 0, 0],
  ],
  'neon-bay': [
    [70, 0, 0], [50, 3, 0], [50, -3, 0], [60, 0, 6], [40, 5, 0],
    [50, -5, -6], [70, 0, 0], [40, 2, 10], [50, -2, -10], [60, 0, 0],
    [50, 4, 0], [40, -4, 0], [60, 0, 6], [50, 3, -6], [70, 0, 0],
    [40, -3, 0], [50, 3, 0], [60, 0, 0], [50, 0, 0], [60, 0, 0],
  ],
};

export const CARS = [
  {
    id: 'comet',
    name: 'Comet',
    tag: 'Balanced all-rounder',
    color: '#ff4d4d',
    dark: '#b81f2e',
    accent: '#ffd166',
    topSpeed: 12000,
    accel: 2400,
    grip: 1.0,
    nitro: 1.0,
  },
  {
    id: 'vortex',
    name: 'Vortex',
    tag: 'Grip + launch, lower top end',
    color: '#2ec4b6',
    dark: '#147a72',
    accent: '#9bf6ff',
    topSpeed: 10900,
    accel: 3100,
    grip: 1.35,
    nitro: 1.0,
  },
  {
    id: 'titan',
    name: 'Titan',
    tag: 'Slow launch, fastest straight',
    color: '#4361ee',
    dark: '#1d2f8f',
    accent: '#f15bb5',
    topSpeed: 13300,
    accel: 1900,
    grip: 0.85,
    nitro: 1.15,
  },
];

// Rival names and liveries, in grid order.
export const RIVAL_NAMES = ['Mira', 'Kaito', 'Sable', 'Rook', 'Iris', 'Dante', 'Nova'];
export const RIVAL_COLORS = [
  { color: '#ffd166', dark: '#a67c00', accent: '#fff3b0' },
  { color: '#80ed99', dark: '#2d7a3d', accent: '#c7f9cc' },
  { color: '#f15bb5', dark: '#8f1d5e', accent: '#ffc6ff' },
  { color: '#9bf6ff', dark: '#2a7a8c', accent: '#caf0f8' },
  { color: '#ff9e00', dark: '#9c5f00', accent: '#ffe66d' },
  { color: '#b5179e', dark: '#5f0a52', accent: '#ff70d6' },
  { color: '#e0e1dd', dark: '#7a7d78', accent: '#ffffff' },
];

export function kmh(speed, topSpeed) {
  return Math.round((speed / topSpeed) * DISPLAY_TOP_KMH);
}

export function formatTime(ms) {
  if (ms == null || !Number.isFinite(ms)) return '--:--.---';
  const total = Math.max(0, Math.floor(ms));
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const t = total % 1000;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(t).padStart(3, '0')}`;
}
