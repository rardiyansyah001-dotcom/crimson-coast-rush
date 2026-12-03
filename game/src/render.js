// CRIMSON COAST RUSH — pseudo-3D renderer.
// One job: turn the track's segments into the picture on the canvas —
// sky, sun and hills, the road, the roadside, the cars — plus the
// player car drawn as vector art at the bottom of the frame.

import {
  VIEW_W, VIEW_H, SEGMENT_LENGTH, RUMBLE_LENGTH, DRAW_DISTANCE,
  ROAD_WIDTH, CAMERA_HEIGHT, CAMERA_DEPTH, PLAYER_Z, FOG_DENSITY,
} from './config.js';

function project(p, cameraX, cameraY, cameraZ, width, height) {
  p.camera.x = p.world.x - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = p.world.z - cameraZ;
  p.screen.scale = CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(width / 2 + p.screen.scale * p.camera.x * (width / 2));
  p.screen.y = Math.round(height / 2 - p.screen.scale * p.camera.y * (height / 2));
  p.screen.w = Math.round(p.screen.scale * ROAD_WIDTH * (width / 2));
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function fogAlpha(n) {
  return 1 - Math.exp(-FOG_DENSITY * (n / DRAW_DISTANCE) * (n / DRAW_DISTANCE));
}

function drawSky(ctx, route, skyOffset, speedRatio) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.52);
  g.addColorStop(0, route.skyTop);
  g.addColorStop(0.55, route.skyMid);
  g.addColorStop(1, route.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H * 0.52);
  // Sun or moon, riding low over the horizon.
  const sunX = VIEW_W * 0.72 - skyOffset * 40;
  const sunY = VIEW_H * route.sunY;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, route.sun);
  glow.addColorStop(0.35, route.sun + 'cc');
  glow.addColorStop(1, route.sun + '00');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 150, sunY - 150, 300, 300);
  ctx.fillStyle = route.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, route.id === 'neon-bay' ? 26 : 44, 0, Math.PI * 2);
  ctx.fill();
  // Stars on the night route.
  if (route.id === 'neon-bay') {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 137.5 + skyOffset * 30) % VIEW_W;
      const sy = (i * 89.3) % (VIEW_H * 0.3);
      ctx.globalAlpha = 0.3 + ((i * 7) % 10) / 14;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Layered hills, parallaxed by the road's curve.
  drawHills(ctx, route.mountainFar, skyOffset, 0.24, VIEW_H * 0.5, 90, 7);
  drawHills(ctx, route.mountainNear, skyOffset, 0.5, VIEW_H * 0.5, 60, 13);
}

function drawHills(ctx, color, offset, parallax, baseY, amp, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= VIEW_W; x += 16) {
    const t = (x + offset * parallax * 400) / 260 + seed;
    const y = baseY - (Math.sin(t) * 0.5 + Math.sin(t * 2.7) * 0.5) * amp - amp * 0.4;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, baseY);
  ctx.closePath();
  ctx.fill();
}

// Sizes here are world units: k is pixels per world unit at this
// segment (screen scale times half the viewport width), so a palm 2400
// units tall stands about one road-width tall, wherever it sits.
function drawRoadsideSprite(ctx, sprite, k, destX, destY, route, roadHalfW) {
  if (sprite.type === 'palm') {
    const h = 2400 * k;
    const lean = 500 * k;
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = Math.max(1.5, 130 * k);
    ctx.beginPath();
    ctx.moveTo(destX, destY);
    ctx.quadraticCurveTo(destX + lean * 0.4, destY - h * 0.6, destX + lean, destY - h);
    ctx.stroke();
    ctx.strokeStyle = '#2d8a4e';
    ctx.lineWidth = Math.max(1.5, 90 * k);
    const topX = destX + lean;
    const topY = destY - h;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 6 - (i * Math.PI) / 7;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.quadraticCurveTo(
        topX + Math.cos(a) * 600 * k, topY + Math.sin(a) * 360 * k - 140 * k,
        topX + Math.cos(a) * 950 * k, topY + Math.sin(a) * 620 * k + 260 * k,
      );
      ctx.stroke();
    }
  } else if (sprite.type === 'cactus') {
    const h = 1500 * k;
    ctx.fillStyle = '#2d8a4e';
    ctx.fillRect(destX - 110 * k, destY - h, 220 * k, h);
    ctx.fillRect(destX - 400 * k, destY - h * 0.62, 300 * k, 150 * k);
    ctx.fillRect(destX - 400 * k, destY - h * 0.62, 150 * k, 440 * k);
    ctx.fillRect(destX + 110 * k, destY - h * 0.45, 300 * k, 150 * k);
    ctx.fillRect(destX + 260 * k, destY - h * 0.45, 150 * k, 360 * k);
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath();
    ctx.arc(destX, destY - h - 90 * k, 90 * k, 0, Math.PI * 2);
    ctx.fill();
  } else if (sprite.type === 'rock') {
    ctx.fillStyle = '#8a6a4a';
    ctx.beginPath();
    ctx.moveTo(destX - 600 * k, destY);
    ctx.lineTo(destX - 220 * k, destY - 760 * k);
    ctx.lineTo(destX + 320 * k, destY - 580 * k);
    ctx.lineTo(destX + 640 * k, destY);
    ctx.closePath();
    ctx.fill();
  } else if (sprite.type === 'building') {
    const h = (2600 + ((Math.abs(sprite.offset) * 997) % 2000)) * k;
    const bw = 1400 * k;
    ctx.fillStyle = '#0e0e24';
    ctx.fillRect(destX - bw / 2, destY - h, bw, h);
    ctx.fillStyle = '#1d1d42';
    ctx.fillRect(destX - bw / 2, destY - h, bw, 110 * k);
    const lit = ['#00f5d4', '#f15bb5', '#ffe66d', '#9bf6ff'];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 4; c++) {
        if ((r * 4 + c + Math.abs(Math.floor(sprite.offset * 10))) % 3 === 0) {
          ctx.fillStyle = lit[(r + c) % lit.length];
          ctx.fillRect(destX - bw / 2 + 180 * k + c * 300 * k, destY - h + 260 * k + r * 300 * k, 160 * k, 180 * k);
        }
      }
    }
  } else if (sprite.type === 'sign') {
    const h = 1700 * k;
    ctx.fillStyle = '#222222';
    ctx.fillRect(destX - 45 * k, destY - h, 90 * k, h);
    ctx.fillStyle = '#ff9e00';
    ctx.fillRect(destX - 750 * k, destY - h - 560 * k, 1500 * k, 560 * k);
    ctx.fillStyle = '#1a1a1a';
    ctx.font = `bold ${Math.max(8, Math.round(330 * k))}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText('RUSH', destX, destY - h - 150 * k);
  } else if (sprite.type === 'gantry') {
    // Chequered start/finish arch spanning the road. 2600 units tall so
    // the chequered band still fits in frame when the line is a dozen
    // segments ahead.
    const h = 2600 * k;
    const roadW = roadHalfW * 1.08;
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(destX - roadW - 220 * k, destY - h, 260 * k, h);
    ctx.fillRect(destX + roadW - 40 * k, destY - h, 260 * k, h);
    const squares = 14;
    const sw = (roadW * 2) / squares;
    for (let i = 0; i < squares; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#111111';
      ctx.fillRect(destX - roadW + i * sw, destY - h, sw, 400 * k);
      ctx.fillStyle = i % 2 === 0 ? '#111111' : '#ffffff';
      ctx.fillRect(destX - roadW + i * sw, destY - h + 400 * k, sw, 400 * k);
    }
  }
}

// Draw one roadside sprite or car at its projected spot, clipped by the
// hill in front of it.
function drawSpriteAt(ctx, sprite, segment, route) {
  const scale = segment.p1.screen.scale;
  const destX = segment.p1.screen.x + scale * sprite.offset * ROAD_WIDTH * (VIEW_W / 2);
  const destY = segment.p1.screen.y;
  const clipH = segment.clip ? Math.max(0, segment.clip) : 0;
  ctx.save();
  if (clipH > 0) {
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_W, clipH);
    ctx.clip();
  }
  drawRoadsideSprite(ctx, sprite, scale * (VIEW_W / 2), destX, destY, route, segment.p1.screen.w);
  ctx.restore();
}

export function renderRoad(ctx, race) {
  const { route, track, player } = race;
  const baseSegment = Math.floor(player.z / SEGMENT_LENGTH) % track.count;
  const basePercent = (player.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const playerSegment = track.segments[baseSegment];
  const playerPercent = basePercent;
  const playerY = playerSegment.p1.world.y + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;
  const playerX = player.x * ROAD_WIDTH;

  // Camera looks ahead from just behind the player.
  const cameraX = playerX;
  const cameraY = CAMERA_HEIGHT + playerY;
  const cameraZ = player.z - PLAYER_Z;

  drawSky(ctx, route, race.skyOffset, player.speed / player.car.topSpeed);

  let maxY = VIEW_H;
  let x = 0;
  let dx = -(playerSegment.curve * basePercent);
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segment = track.segments[(baseSegment + n) % track.count];
    const looped = segment.index < baseSegment;
    segment.looped = looped;
    segment.fog = fogAlpha(n);
    segment.clip = maxY;
    project(segment.p1, cameraX - x, cameraY, cameraZ - (looped ? track.trackLength : 0), VIEW_W, VIEW_H);
    project(segment.p2, cameraX - x - dx, cameraY, cameraZ - (looped ? track.trackLength : 0), VIEW_W, VIEW_H);
    x += dx;
    dx += segment.curve;
    if (segment.p1.camera.z <= CAMERA_DEPTH || segment.p2.screen.y >= segment.p1.screen.y || segment.p2.screen.y >= maxY) {
      continue;
    }
    drawSegment(ctx, segment, route, n);
    maxY = segment.p1.screen.y;
  }
  // Sprites and cars, far to near so nearer ones overlap correctly.
  // Segments behind the camera plane are never drawn.
  for (let n = DRAW_DISTANCE - 1; n >= 0; n--) {
    const segment = track.segments[(baseSegment + n) % track.count];
    if (segment.p1.camera.z <= CAMERA_DEPTH) continue;
    for (const sprite of segment.sprites) {
      drawSpriteAt(ctx, sprite, segment, route);
    }
    for (const car of segment.cars) {
      drawRaceCar(ctx, segment, car, race);
    }
  }
  return { playerY };
}

function drawSegment(ctx, segment, route, n) {
  const x1 = segment.p1.screen.x;
  const y1 = segment.p1.screen.y;
  const w1 = segment.p1.screen.w;
  const x2 = segment.p2.screen.x;
  const y2 = segment.p2.screen.y;
  const w2 = segment.p2.screen.w;
  const alt = Math.floor(segment.index / RUMBLE_LENGTH) % 2 === 0;
  // Ground on both sides of the road.
  ctx.fillStyle = alt ? route.grassLight : route.grassDark;
  ctx.fillRect(0, y2, VIEW_W, y1 - y2);
  // Road surface.
  polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, alt ? route.roadLight : route.roadDark);
  // Start/finish chequers on segment 0.
  if (segment.index === 0) {
    const squares = 12;
    for (let i = 0; i < squares; i++) {
      const t0 = i / squares;
      const t1 = (i + 1) / squares;
      const lx1 = x1 - w1 + (2 * w1 * t0);
      const lx2 = x1 - w1 + (2 * w1 * t1);
      const rx1 = x2 - w2 + (2 * w2 * t0);
      const rx2 = x2 - w2 + (2 * w2 * t1);
      polygon(ctx, lx1, y1, lx2, y1, rx2, y2, rx1, y2, i % 2 === 0 ? '#ffffff' : '#111111');
    }
  }
  // Rumble strips.
  const r1 = w1 * 1.14;
  const r2 = w2 * 1.14;
  polygon(ctx, x1 - w1, y1, x1 - r1, y1, x2 - r2, y2, x2 - w2, y2, alt ? route.rumbleLight : route.rumbleDark);
  polygon(ctx, x1 + w1, y1, x1 + r1, y1, x2 + r2, y2, x2 + w2, y2, alt ? route.rumbleLight : route.rumbleDark);
  // Lane markers.
  if (alt) {
    const l1 = w1 * 0.33;
    const l2 = w2 * 0.33;
    const laneW1 = Math.max(1, w1 * 0.02);
    const laneW2 = Math.max(1, w2 * 0.02);
    polygon(ctx, x1 - l1 - laneW1, y1, x1 - l1 + laneW1, y1, x2 - l2 + laneW2, y2, x2 - l2 - laneW2, y2, route.lane);
    polygon(ctx, x1 + l1 - laneW1, y1, x1 + l1 + laneW1, y1, x2 + l2 + laneW2, y2, x2 + l2 - laneW2, y2, route.lane);
  }
  // Fog wash over the far distance.
  if (segment.fog > 0.01) {
    ctx.globalAlpha = segment.fog * 0.85;
    ctx.fillStyle = route.fog;
    ctx.fillRect(0, y2, VIEW_W, y1 - y2);
    ctx.globalAlpha = 1;
  }
}

// A rival or traffic car sitting on a segment, drawn as a small rear view.
// The car's width is 820 world units against the road's 4400, so its
// screen width follows the road's projected width at that segment.
const CAR_WORLD_W = 820;
function drawRaceCar(ctx, segment, car, race) {
  const scale = segment.p1.screen.scale;
  const destX = segment.p1.screen.x + scale * car.x * ROAD_WIDTH * (VIEW_W / 2);
  const destY = segment.p1.screen.y;
  const clipH = segment.clip ? Math.max(0, segment.clip) : 0;
  ctx.save();
  if (clipH > 0) {
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_W, clipH);
    ctx.clip();
  }
  drawCarShape(ctx, destX, destY, (scale * CAR_WORLD_W * (VIEW_W / 2)) / 340, car.color, car.dark, car.accent, false, false);
  ctx.restore();
}

// Rear-view car, drawn with canvas paths. widthScale is relative to the
// player's on-screen car: 1 is the hero car, smaller for distant cars.
export function drawCarShape(ctx, cx, groundY, widthScale, color, dark, accent, braking, nitro) {
  const w = 340 * widthScale;
  const h = 200 * widthScale;
  const x = cx - w / 2;
  const y = groundY - h;
  ctx.save();
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, groundY - 4 * widthScale, w * 0.52, 10 * widthScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#111111';
  ctx.fillRect(x + w * 0.04, groundY - h * 0.28, w * 0.09, h * 0.28);
  ctx.fillRect(x + w * 0.87, groundY - h * 0.28, w * 0.09, h * 0.28);
  // Body: low wide rear with haunches.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.03, groundY - h * 0.06);
  ctx.lineTo(x + w * 0.05, groundY - h * 0.52);
  ctx.quadraticCurveTo(x + w * 0.12, groundY - h * 0.62, x + w * 0.24, groundY - h * 0.62);
  ctx.lineTo(x + w * 0.76, groundY - h * 0.62);
  ctx.quadraticCurveTo(x + w * 0.88, groundY - h * 0.62, x + w * 0.95, groundY - h * 0.52);
  ctx.lineTo(x + w * 0.97, groundY - h * 0.06);
  ctx.closePath();
  ctx.fill();
  // Cabin and rear window.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.26, groundY - h * 0.62);
  ctx.lineTo(x + w * 0.32, groundY - h * 0.92);
  ctx.lineTo(x + w * 0.68, groundY - h * 0.92);
  ctx.lineTo(x + w * 0.74, groundY - h * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(180,220,255,0.85)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.33, groundY - h * 0.66);
  ctx.lineTo(x + w * 0.37, groundY - h * 0.88);
  ctx.lineTo(x + w * 0.63, groundY - h * 0.88);
  ctx.lineTo(x + w * 0.67, groundY - h * 0.66);
  ctx.closePath();
  ctx.fill();
  // Spoiler.
  ctx.fillStyle = dark;
  ctx.fillRect(x + w * 0.08, groundY - h * 0.78, w * 0.84, h * 0.05);
  ctx.fillRect(x + w * 0.14, groundY - h * 0.74, w * 0.05, h * 0.14);
  ctx.fillRect(x + w * 0.81, groundY - h * 0.74, w * 0.05, h * 0.14);
  // Taillight bar.
  ctx.fillStyle = braking ? '#ff2e2e' : '#7a0e18';
  ctx.fillRect(x + w * 0.12, groundY - h * 0.34, w * 0.76, h * 0.07);
  ctx.fillStyle = braking ? '#ffb3b3' : '#c9182e';
  ctx.fillRect(x + w * 0.14, groundY - h * 0.325, w * 0.30, h * 0.04);
  ctx.fillRect(x + w * 0.56, groundY - h * 0.325, w * 0.30, h * 0.04);
  // Accent stripe and exhausts.
  ctx.fillStyle = accent;
  ctx.fillRect(x + w * 0.46, groundY - h * 0.62, w * 0.08, h * 0.56);
  ctx.fillStyle = '#333333';
  ctx.beginPath();
  ctx.arc(x + w * 0.32, groundY - h * 0.05, w * 0.035, 0, Math.PI * 2);
  ctx.arc(x + w * 0.68, groundY - h * 0.05, w * 0.035, 0, Math.PI * 2);
  ctx.fill();
  // Nitro flame.
  if (nitro) {
    ctx.fillStyle = '#4cc9f0';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.28, groundY - h * 0.02);
    ctx.lineTo(x + w * 0.32, groundY + h * 0.22);
    ctx.lineTo(x + w * 0.36, groundY - h * 0.02);
    ctx.closePath();
    ctx.moveTo(x + w * 0.64, groundY - h * 0.02);
    ctx.lineTo(x + w * 0.68, groundY + h * 0.22);
    ctx.lineTo(x + w * 0.72, groundY - h * 0.02);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.30, groundY - h * 0.02);
    ctx.lineTo(x + w * 0.32, groundY + h * 0.12);
    ctx.lineTo(x + w * 0.34, groundY - h * 0.02);
    ctx.closePath();
    ctx.moveTo(x + w * 0.66, groundY - h * 0.02);
    ctx.lineTo(x + w * 0.68, groundY + h * 0.12);
    ctx.lineTo(x + w * 0.70, groundY - h * 0.02);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawPlayerCar(ctx, race, braking, nitro) {
  const { player } = race;
  // The hero car sits low-centre, drifting sideways with the steering and
  // leaning into the road's curve.
  const lean = Math.max(-1, Math.min(1, player.steerVisual * 0.6 + race.curveLean * 0.4));
  const cx = VIEW_W / 2 + lean * 46 + player.x * 30;
  const scale = 0.92;
  ctx.save();
  ctx.translate(cx, VIEW_H);
  ctx.rotate(lean * 0.045);
  ctx.translate(-cx, -VIEW_H);
  drawCarShape(ctx, cx, VIEW_H - 8, scale, player.car.color, player.car.dark, player.car.accent, braking, nitro);
  ctx.restore();
}
