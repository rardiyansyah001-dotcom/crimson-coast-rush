// CRIMSON COAST RUSH — screens and HUD.
// One job: everything drawn on top of the road — the title menu, the
// race HUD (lap, speed, position, time, nitro, progress), the countdown
// lights and the results table. The interface stays off the road.

import { VIEW_W, VIEW_H, kmh, formatTime } from './config.js';

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(8,8,20,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function ordinal(n) {
  if (n === 1) return '1ST';
  if (n === 2) return '2ND';
  if (n === 3) return '3RD';
  return `${n}TH`;
}

export function drawRaceHud(ctx, race) {
  const { player, route } = race;
  const pos = race.position;
  const speed = kmh(player.speed, player.car.topSpeed);
  // Top-left: lap and position.
  panel(ctx, 24, 20, 250, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Arial';
  ctx.textAlign = 'left';
  ctx.fillText(`LAP ${Math.min(player.lap, route.laps)}/${route.laps}`, 44, 58);
  ctx.font = 'bold 20px Arial';
  ctx.fillStyle = pos <= 3 ? '#ffd166' : '#9bf6ff';
  ctx.fillText(ordinal(pos), 44, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Arial';
  ctx.fillText('POSITION', 150, 92);
  // Top-centre: race time and best lap.
  panel(ctx, VIEW_W / 2 - 150, 20, 300, 64);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial';
  ctx.fillText(formatTime(race.elapsedMs), VIEW_W / 2, 50);
  ctx.font = '13px Arial';
  ctx.fillStyle = '#c9c9d6';
  ctx.fillText(player.bestLapMs ? `BEST LAP ${formatTime(player.bestLapMs)}` : 'BEST LAP --:--.---', VIEW_W / 2, 72);
  // Top-right: route name.
  panel(ctx, VIEW_W - 274, 20, 250, 64);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Arial';
  ctx.fillText(route.name.toUpperCase(), VIEW_W - 44, 48);
  ctx.font = '13px Arial';
  ctx.fillStyle = '#c9c9d6';
  ctx.fillText(route.tag, VIEW_W - 44, 70);
  // Bottom-right: big speed readout.
  panel(ctx, VIEW_W - 250, VIEW_H - 128, 226, 104);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px Arial';
  ctx.fillText(String(speed), VIEW_W - 96, VIEW_H - 60);
  ctx.font = 'bold 16px Arial';
  ctx.fillStyle = '#c9c9d6';
  ctx.fillText('KM/H', VIEW_W - 44, VIEW_H - 60);
  // Bottom-left: nitro bar.
  panel(ctx, 24, VIEW_H - 96, 250, 72);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Arial';
  ctx.fillText(player.boosting ? 'NITRO!' : 'NITRO — HOLD SHIFT', 44, VIEW_H - 68);
  ctx.fillStyle = '#1c1c2e';
  ctx.fillRect(44, VIEW_H - 56, 210, 14);
  ctx.fillStyle = player.boosting ? '#4cc9f0' : '#4361ee';
  ctx.fillRect(44, VIEW_H - 56, 210 * (player.nitro / 100), 14);
  // Top-centre, under the timer: lap progress with the field on it.
  const lapProgress = (player.totalS % race.track.trackLength) / race.track.trackLength;
  const barW = 420;
  const barX = VIEW_W / 2 - barW / 2;
  const barY = 112;
  panel(ctx, barX - 12, barY - 22, barW + 24, 46, 0.7);
  ctx.fillStyle = '#2a2a3d';
  ctx.fillRect(barX, barY, barW, 8);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(barX, barY, barW * lapProgress, 8);
  // Rivals as dots on the same bar.
  for (const rival of race.rivals) {
    const rel = (rival.totalS - player.totalS) / race.track.trackLength;
    const rx = barX + barW * (((lapProgress + rel) % 1) + 1) % 1;
    ctx.fillStyle = rival.color;
    ctx.beginPath();
    ctx.arc(rx, barY + 4, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(barX + barW * lapProgress, barY + 4, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = 'bold 12px Arial';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c9c9d6';
  ctx.fillText('LAP PROGRESS', VIEW_W / 2, barY + 26);
  // Off-road and drift flashes.
  if (player.offTrack) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 24px Arial';
    ctx.fillText('OFF ROAD — SLOWING', VIEW_W / 2, 150);
  } else if (player.drifting) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9bf6ff';
    ctx.font = 'bold 24px Arial';
    ctx.fillText('DRIFT!', VIEW_W / 2, 150);
  }
  // Lap / finish banners.
  if (race.bannerMs > 0) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, race.bannerMs / 300);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 54px Arial';
    ctx.fillText(race.banner, VIEW_W / 2, VIEW_H / 2 - 60);
    ctx.globalAlpha = 1;
  }
}

export function drawCountdown(ctx, race) {
  const lights = race.countdownLights;
  const cx = VIEW_W / 2;
  const cy = 220;
  panel(ctx, cx - 190, cy - 70, 380, 130, 0.85);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < lights ? '#ff2e2e' : '#3a3a4a';
    ctx.beginPath();
    ctx.arc(cx - 110 + i * 110, cy - 5, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Arial';
  ctx.fillText(race.countdownText, cx, cy + 48);
  drawRaceHud(ctx, race);
}

export function drawMenu(ctx, menu) {
  const { routeIndex, carIndex, hover } = menu;
  // Dusk gradient backdrop with a low sun.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#2b1055');
  g.addColorStop(0.55, '#c94b7c');
  g.addColorStop(1, '#ff7e2a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(VIEW_W * 0.72, VIEW_H * 0.4, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d1c46';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H * 0.72);
  for (let x = 0; x <= VIEW_W; x += 32) {
    ctx.lineTo(x, VIEW_H * 0.72 - Math.sin(x / 260) * 34 - 20);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();
  // Title.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 74px Arial';
  ctx.fillText('CRIMSON COAST', VIEW_W / 2, 108);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 74px Arial';
  ctx.fillText('RUSH', VIEW_W / 2, 182);
  ctx.fillStyle = '#ffe9ec';
  ctx.font = '20px Arial';
  ctx.fillText('A pseudo-3D sunset grand prix — 3 routes, 3 cars, 8 racers, 3 laps', VIEW_W / 2, 222);
  // Route cards.
  ctx.font = 'bold 16px Arial';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PICK A ROUTE', VIEW_W / 2, 268);
  menu.routeCards = [];
  const routes = menu.routes;
  routes.forEach((route, i) => {
    const x = 200 + i * 300;
    const y = 286;
    const w = 280;
    const h = 132;
    const selected = i === routeIndex;
    const hot = hover.x >= x && hover.x <= x + w && hover.y >= y && hover.y <= y + h;
    ctx.fillStyle = selected ? 'rgba(255,209,102,0.92)' : hot ? 'rgba(255,255,255,0.28)' : 'rgba(8,8,20,0.72)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = selected ? '#1a1a2e' : '#ffffff';
    ctx.font = 'bold 24px Arial';
    ctx.fillText(route.name, x + w / 2, y + 44);
    ctx.font = '15px Arial';
    ctx.fillText(route.tag, x + w / 2, y + 74);
    ctx.font = '13px Arial';
    ctx.fillText(route.sideNote, x + w / 2, y + 100);
    menu.routeCards.push({ x, y, w, h, index: i });
  });
  // Car cards.
  ctx.font = 'bold 16px Arial';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PICK A CAR', VIEW_W / 2, 462);
  menu.carCards = [];
  menu.cars.forEach((car, i) => {
    const x = 200 + i * 300;
    const y = 480;
    const w = 280;
    const h = 108;
    const selected = i === carIndex;
    const hot = hover.x >= x && hover.x <= x + w && hover.y >= y && hover.y <= y + h;
    ctx.fillStyle = selected ? 'rgba(255,209,102,0.92)' : hot ? 'rgba(255,255,255,0.28)' : 'rgba(8,8,20,0.72)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(x + 20, y + 18, 46, 30, 6);
    ctx.fill();
    ctx.fillStyle = selected ? '#1a1a2e' : '#ffffff';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(car.name, x + 82, y + 44);
    ctx.font = '14px Arial';
    ctx.fillText(car.tag, x + 82, y + 70);
    ctx.fillText(`Top ${Math.round(car.topSpeed / 12000 * 340)} km/h`, x + 20, y + 92);
    ctx.textAlign = 'center';
    menu.carCards.push({ x, y, w, h, index: i });
  });
  // Start button.
  const bx = VIEW_W / 2 - 150;
  const by = 624;
  const hot = hover.x >= bx && hover.x <= bx + 300 && hover.y >= by && hover.y <= by + 64;
  ctx.fillStyle = hot ? '#ffbf3d' : '#ffd166';
  ctx.beginPath();
  ctx.roundRect(bx, by, 300, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#1a1a2e';
  ctx.font = 'bold 30px Arial';
  ctx.fillText('START RACE', VIEW_W / 2, by + 42);
  menu.startButton = { x: bx, y: by, w: 300, h: 64 };
  // Controls line.
  ctx.fillStyle = '#ffe9ec';
  ctx.font = '16px Arial';
  ctx.fillText('Arrows / WASD drive · SPACE drift · SHIFT nitro · P pause · R restart · M mute', VIEW_W / 2, 736);
}

export function drawResults(ctx, race) {
  const { player, standings } = race;
  ctx.fillStyle = 'rgba(8,8,24,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 330, 70, 660, 620, 0.95);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 46px Arial';
  ctx.fillText('RACE COMPLETE', VIEW_W / 2, 140);
  const pos = standings.findIndex((s) => s.you) + 1;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial';
  ctx.fillText(`YOU FINISHED ${ordinal(pos)} OF 8`, VIEW_W / 2, 186);
  ctx.font = '20px Arial';
  ctx.fillStyle = '#c9c9d6';
  ctx.fillText(`${race.route.name} — ${race.player.car.name} — Total ${formatTime(player.finishMs)} · Best lap ${formatTime(player.bestLapMs)}`, VIEW_W / 2, 218);
  // Standings table.
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px Arial';
  ctx.fillStyle = '#9bf6ff';
  ctx.fillText('POS', VIEW_W / 2 - 290, 262);
  ctx.fillText('DRIVER', VIEW_W / 2 - 220, 262);
  ctx.fillText('CAR', VIEW_W / 2 + 60, 262);
  ctx.textAlign = 'right';
  ctx.fillText('TIME', VIEW_W / 2 + 290, 262);
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 290, 274);
  ctx.lineTo(VIEW_W / 2 + 290, 274);
  ctx.stroke();
  standings.forEach((s, i) => {
    const y = 306 + i * 38;
    ctx.textAlign = 'left';
    ctx.fillStyle = s.you ? '#ffd166' : '#ffffff';
    ctx.font = s.you ? 'bold 20px Arial' : '20px Arial';
    ctx.fillText(ordinal(i + 1), VIEW_W / 2 - 290, y);
    ctx.fillText(s.you ? 'YOU' : s.name, VIEW_W / 2 - 220, y);
    ctx.fillText(s.car, VIEW_W / 2 + 60, y);
    ctx.textAlign = 'right';
    ctx.fillText(formatTime(s.ms), VIEW_W / 2 + 290, y);
  });
  // Race again button.
  const bx = VIEW_W / 2 - 150;
  const by = 624;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.roundRect(bx, by, 300, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#1a1a2e';
  ctx.font = 'bold 26px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('RACE AGAIN', VIEW_W / 2, by + 38);
  race.againButton = { x: bx, y: by, w: 300, h: 56 };
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,8,24,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px Arial';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '20px Arial';
  ctx.fillText('Press P to resume · R to restart', VIEW_W / 2, VIEW_H / 2 + 32);
}
