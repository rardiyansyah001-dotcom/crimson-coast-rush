// CRIMSON COAST RUSH — track builder.
// One job: turn a route's sections into the looped list of road segments
// the renderer and the physics read, with roadside dressing and the
// start/finish gantry.

import { SEGMENT_LENGTH, ROUTE_SECTIONS } from './config.js';
import { mulberry32 } from './random.js';

function easeInOut(a, b, t) {
  return a + (b - a) * (t * t * (3 - 2 * t));
}

function buildSections(routeId) {
  const sections = ROUTE_SECTIONS[routeId];
  const segments = [];
  let baseY = 0;
  for (const [length, curve, hill] of sections) {
    for (let n = 0; n < length; n++) {
      const y1 = baseY + easeInOut(0, hill, n / length);
      const y2 = baseY + easeInOut(0, hill, (n + 1) / length);
      segments.push({
        index: segments.length,
        curve: easeInOut(0, curve, n / length),
        p1: { world: { x: 0, y: y1, z: segments.length * SEGMENT_LENGTH }, camera: {}, screen: {} },
        p2: { world: { x: 0, y: y2, z: (segments.length + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
        sprites: [],
        cars: [],
        fog: 0,
        clip: 0,
      });
    }
    baseY += hill;
  }
  return segments;
}

// Walk the sections again and accumulate the road's lateral drift so the
// world x of each segment follows its curves: p1 is the near edge, p2 the
// far edge, so consecutive segments share an edge and the road is smooth.
function layRoad(segments) {
  let x = 0;
  let dx = 0;
  for (const seg of segments) {
    seg.p1.world.x = x;
    dx += seg.curve;
    x += dx;
    seg.p2.world.x = x;
  }
  // Close the loop: the last segment must meet the first, so shift the
  // whole road so start and end share x.
  const endX = segments[segments.length - 1].p2.world.x;
  const startX = segments[0].p1.world.x;
  const shift = (endX - startX) / segments.length;
  for (let i = 0; i < segments.length; i++) {
    segments[i].p1.world.x -= shift * i;
    segments[i].p2.world.x -= shift * (i + 1);
  }
}

function dressRoadside(segments, route) {
  const random = mulberry32(20261203);
  const sideKind = route.roadside;
  for (let i = 6; i < segments.length; i++) {
    const seg = segments[i];
    // A sign every ~90 segments, alternating sides.
    if (i % 90 === 45) {
      seg.sprites.push({ type: 'sign', offset: i % 180 === 45 ? -1.35 : 1.35 });
      continue;
    }
    if (i % 7 !== 0) continue;
    const side = random() < 0.5 ? -1 : 1;
    const offset = side * (1.25 + random() * 1.6);
    seg.sprites.push({ type: sideKind, offset });
    if (random() < 0.3) {
      seg.sprites.push({ type: sideKind, offset: -side * (1.3 + random() * 1.4) });
    }
  }
}

export function buildTrack(route) {
  const segments = buildSections(route.id);
  layRoad(segments);
  dressRoadside(segments, route);
  // The start/finish gantry lives on segment 0: a chequered arch the
  // player drives under every lap, so the finish line means something.
  segments[0].sprites.push({ type: 'gantry', offset: 0 });
  const trackLength = segments.length * SEGMENT_LENGTH;
  return { segments, trackLength, count: segments.length };
}

export function segmentAt(track, z) {
  const n = Math.floor(z / SEGMENT_LENGTH) % track.count;
  return track.segments[(n + track.count) % track.count];
}
