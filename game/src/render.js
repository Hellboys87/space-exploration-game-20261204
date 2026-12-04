// Starlight Charter — rendering: the starfield, the planets, the Kestrel,
// the scan pulse, the discovery flash and the minimap. All drawing is canvas
// 2D, all art is drawn in code — no images anywhere in the game.

import { WORLD_WIDTH, WORLD_HEIGHT } from './world.js';

export function createCamera(viewW, viewH) {
  return { x: 0, y: 0, w: viewW, h: viewH };
}

export function followCamera(camera, ship) {
  camera.x = Math.max(0, Math.min(WORLD_WIDTH - camera.w, ship.x - camera.w / 2));
  camera.y = Math.max(0, Math.min(WORLD_HEIGHT - camera.h, ship.y - camera.h / 2));
}

function drawStarfield(ctx, camera, stars, time) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, camera.w, camera.h);
  for (const s of stars) {
    const sx = s.x - camera.x;
    const sy = s.y - camera.y;
    if (sx < -4 || sx > camera.w + 4 || sy < -4 || sy > camera.h + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.4 + s.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = s.warm ? '#ffd9a0' : '#cfe4ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebula(ctx, camera, time) {
  // Two slow-breathing colour washes so deep space is not flat black.
  const blobs = [
    { x: 900, y: 500, r: 620, color: 'rgba(64, 48, 140, 0.16)' },
    { x: 2050, y: 1300, r: 700, color: 'rgba(20, 110, 110, 0.13)' },
    { x: 2350, y: 420, r: 420, color: 'rgba(200, 130, 40, 0.10)' },
  ];
  for (const b of blobs) {
    const sx = b.x - camera.x;
    const sy = b.y - camera.y;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, b.r);
    grad.addColorStop(0, b.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx - b.r, sy - b.r, b.r * 2, b.r * 2);
  }
  void time;
}

function drawSite(ctx, camera, site, time, ship) {
  const sx = site.x - camera.x;
  const sy = site.y - camera.y;
  if (sx < -160 || sx > camera.w + 160 || sy < -160 || sy > camera.h + 160) return;
  const locked = site.outer && !site.unlockedByBeacon;
  const dist = Math.hypot(ship.x - site.x, ship.y - site.y);

  if (locked) {
    // The far ring, veiled: a dashed ring and a question mark, nothing more.
    ctx.save();
    ctx.strokeStyle = 'rgba(160, 180, 220, 0.5)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, site.r + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(200, 210, 235, 0.75)';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', sx, sy);
    ctx.restore();
    return;
  }

  // Halo for the site in scan range — the "worth reaching" cue.
  if (dist < 320) {
    ctx.save();
    ctx.strokeStyle = 'rgba(140, 220, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(sx, sy, site.r + 10 + Math.sin(time * 3) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const grad = ctx.createRadialGradient(
    sx - site.r * 0.35, sy - site.r * 0.35, site.r * 0.1, sx, sy, site.r,
  );
  grad.addColorStop(0, site.color);
  grad.addColorStop(1, site.color2);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, site.r, 0, Math.PI * 2);
  ctx.fill();

  if (site.kind === 'gas') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(sx, sy + i * site.r * 0.45, site.r * 0.95, site.r * 0.22, 0.12, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (site.kind === 'planet') {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.arc(sx + site.r * 0.3, sy + site.r * 0.2, site.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (site.kind === 'station') {
    ctx.save();
    ctx.strokeStyle = '#e8f4ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(sx, sy, site.r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8f4ff';
    ctx.beginPath();
    ctx.arc(sx, sy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (site.kind === 'derelict') {
    ctx.save();
    ctx.strokeStyle = 'rgba(230, 235, 240, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - site.r * 0.7, sy);
    ctx.lineTo(sx + site.r * 0.7, sy - site.r * 0.25);
    ctx.moveTo(sx, sy - site.r * 0.5);
    ctx.lineTo(sx + site.r * 0.3, sy + site.r * 0.5);
    ctx.stroke();
    ctx.restore();
  }
  if (site.kind === 'maw') {
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(sx, sy, site.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a5cff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, sy, site.r * 1.05, site.r * 0.3, 0.3 + Math.sin(time) * 0.1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (site.kind === 'anomaly') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.85)';
    ctx.lineWidth = 2;
    const pulse = 1 + Math.sin(time * 2.4) * 0.08;
    ctx.beginPath();
    ctx.arc(sx, sy, site.r * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 240, 180, 0.9)';
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Name plate, always legible — clamped inside the viewport so a world
  // sliding in from the edge never shows a half-cut name (Sable Maw used
  // to lose its tail off the right edge). Flips above the world if the
  // plate would run past the bottom edge.
  ctx.save();
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(4, 8, 18, 0.65)';
  const label = site.scanned ? site.name : `${site.name} — unscanned`;
  const w = ctx.measureText(label).width + 12;
  const labelX = Math.max(w / 2 + 4, Math.min(camera.w - w / 2 - 4, sx));
  let labelTop = sy + site.r + 6;
  if (labelTop + 44 > camera.h - 4) labelTop = sy - site.r - 44;
  if (labelTop < 4) labelTop = 4;
  ctx.fillRect(labelX - w / 2, labelTop, w, 19);
  ctx.fillStyle = site.scanned ? '#d7ecff' : '#9fb4c7';
  ctx.fillText(label, labelX, labelTop + 3);
  if (site.scanned && site.kind !== 'station') {
    ctx.fillStyle = '#ffd27a';
    ctx.font = '12px monospace';
    ctx.fillText(site.harvested ? 'picked over' : `${site.resource} · ${site.value * 1.5} CR`, labelX, labelTop + 22);
  }
  ctx.restore();
}

function drawShip(ctx, camera, ship, time) {
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);
  // Exhaust flame while thrusting — the visible thrust.
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 5;
    const grad = ctx.createLinearGradient(0, 10, 0, 10 + flick + 12);
    grad.addColorStop(0, '#ffe9a8');
    grad.addColorStop(0.5, '#ff9a3c');
    grad.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-5, 10);
    ctx.lineTo(0, 10 + flick + 12);
    ctx.lineTo(5, 10);
    ctx.closePath();
    ctx.fill();
  }
  // The Kestrel: a long dart hull, swept wings, amber cockpit.
  ctx.fillStyle = '#dfe9f2';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(6, 8);
  ctx.lineTo(13, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-13, 12);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7fa8c9';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(0, -6, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Autopilot line to the clicked target.
  if (ship.autopilot) {
    ctx.save();
    ctx.strokeStyle = 'rgba(120, 220, 255, 0.55)';
    ctx.setLineDash([5, 7]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(ship.autopilot.x - camera.x, ship.autopilot.y - camera.y);
    ctx.stroke();
    ctx.restore();
  }
}

function drawScanPulse(ctx, camera, pulse) {
  if (!pulse) return;
  const sx = pulse.x - camera.x;
  const sy = pulse.y - camera.y;
  const progress = pulse.age / pulse.duration;
  const radius = 40 + progress * pulse.range;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - progress);
  ctx.strokeStyle = '#8ce8ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#8ce8ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx, sy, radius * 0.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawScanningTag(ctx, camera, pending, time) {
  if (!pending) return;
  const sx = pending.site.x - camera.x;
  const sy = pending.site.y - camera.y;
  // Animated dots so the sweep reads as work in progress, not a freeze.
  const dots = '.'.repeat(1 + Math.floor(time * 3) % 3);
  const text = `SCANNING ${pending.site.name.toUpperCase()}${dots}`;
  ctx.save();
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  const w = ctx.measureText(text).width + 16;
  const tagX = Math.max(w / 2 + 4, Math.min(camera.w - w / 2 - 4, sx));
  const tagY = sy - pending.site.r - 12;
  ctx.fillStyle = 'rgba(4, 14, 26, 0.85)';
  ctx.fillRect(tagX - w / 2, tagY - 19, w, 19);
  ctx.strokeStyle = 'rgba(140, 232, 255, 0.8)';
  ctx.lineWidth = 1;
  ctx.strokeRect(tagX - w / 2 + 0.5, tagY - 19 + 0.5, w - 1, 19 - 1);
  ctx.fillStyle = '#8ce8ff';
  ctx.fillText(text, tagX, tagY - 4);
  ctx.restore();
}

function drawDiscoveryFlash(ctx, camera, flash, time) {
  if (!flash) return;
  const alpha = Math.max(0, 1 - flash.age / flash.duration);
  ctx.save();
  ctx.globalAlpha = alpha * 0.28;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(0, 0, camera.w, camera.h);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#1a1206';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const bannerW = 620;
  ctx.fillRect((camera.w - bannerW) / 2, camera.h * 0.18 - 34, bannerW, 68);
  ctx.fillStyle = '#ffd27a';
  ctx.fillText(flash.title, camera.w / 2, camera.h * 0.18 - 8);
  ctx.font = '15px monospace';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(flash.detail, camera.w / 2, camera.h * 0.18 + 18);
  ctx.restore();
  void time;
}

export function drawMinimap(ctx, sites, ship, size) {
  const scale = size / WORLD_WIDTH;
  const h = WORLD_HEIGHT * scale;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 10, 22, 0.85)';
  ctx.fillRect(0, 0, size, h);
  ctx.strokeStyle = 'rgba(140, 190, 230, 0.4)';
  ctx.strokeRect(0.5, 0.5, size - 1, h - 1);
  for (const site of sites) {
    if (site.outer && !site.unlockedByBeacon) continue;
    ctx.fillStyle = site.kind === 'station' ? '#8fd8ff' : '#ffd27a';
    ctx.beginPath();
    ctx.arc(site.x * scale, site.y * scale, site.kind === 'station' ? 3.5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ship.x * scale, ship.y * scale, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ship.x * scale, ship.y * scale, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function renderWorld(ctx, camera, state, time) {
  drawStarfield(ctx, camera, state.stars, time);
  drawNebula(ctx, camera, time);
  for (const site of state.sites) drawSite(ctx, camera, site, time, state.ship);
  drawShip(ctx, camera, state.ship, time);
  drawScanPulse(ctx, camera, state.scanPulse);
  drawScanningTag(ctx, camera, state.scanPending, time);
  drawDiscoveryFlash(ctx, camera, state.discoveryFlash, time);
}
