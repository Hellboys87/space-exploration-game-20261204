// Starlight Charter — the game itself: loop, scanning, docking, discoveries,
// the mission clock and the end of the charter. Wires ship physics, input,
// rendering, HUD and audio together. Nothing here draws directly.

import { buildSites, buildStarfield, harvestValue, scanValue, siteById, MISSION_SECONDS, CHARTER_TARGET, WORLD_WIDTH, WORLD_HEIGHT } from './world.js';
import { createShip, updateShip, SHIP_FUEL_MAX } from './ship.js';
import { createInput, bindKeyboard, bindButtons } from './input.js';
import { createAudio, unlockAudio, playScanPing, playDiscoveryFanfare, playDockClunk, playWarning, playClick, playThrustTick } from './audio.js';
import { createCamera, followCamera, renderWorld, drawMinimap } from './render.js';
import { refreshHud, addLogEntry, showScanResult, showScanPending, showEndScreen, hideEndScreen, formatClock } from './hud.js';

export const SCAN_RANGE = 320;
export const SCAN_COST = 1;
export const SCAN_COOLDOWN = 1.5;

export function createGameState() {
  const sites = buildSites();
  for (const s of sites) s.unlockedByBeacon = false;
  return {
    sites,
    stars: buildStarfield(420, 20261204),
    ship: createShip(),
    credits: 0,
    cargo: { helium: 0, xeno: 0, alloy: 0 },
    timeLeft: MISSION_SECONDS,
    target: CHARTER_TARGET,
    log: [],
    statusText: 'Depart Meridian. Scan a world, dock, bring the charter home.',
    scanCooldown: 0,
    scanPulse: null,
    scanPending: null, // { site, revealed, wasScanned, age, duration } while a sweep is running
    discoveryFlash: null,
    scanResultTimer: 0,
    nearSite: null,
    sitesVisited: 0,
    scansMade: 0,
    discoveries: 0,
    upgrades: { ionScoop: false, ancientBeacon: false, firstLight: false },
    paused: false,
    over: false,
    endedTitle: '',
    startedAt: 0,
  };
}

function nearestSiteInRange(state, range) {
  let best = null;
  let bestDist = Infinity;
  for (const site of state.sites) {
    if (site.outer && !site.unlockedByBeacon) continue;
    const d = Math.hypot(state.ship.x - site.x, state.ship.y - site.y);
    if (d < range + site.r && d < bestDist) {
      best = site;
      bestDist = d;
    }
  }
  return best;
}

function doScan(state, audio) {
  if (state.scanCooldown > 0 || state.over || state.paused) return;
  const site = nearestSiteInRange(state, SCAN_RANGE);
  state.scanCooldown = SCAN_COOLDOWN;
  state.ship.fuel = Math.max(0, state.ship.fuel - SCAN_COST);
  state.scanPulse = { x: state.ship.x, y: state.ship.y, range: SCAN_RANGE, age: 0, duration: 0.9 };
  playScanPing(audio);
  state.scansMade += 1;
  if (!site) {
    addLogEntry(state, 'Scan sweep — nothing but dust and old static.', 'info');
    state.statusText = 'Scan found nothing in range. Fly closer to a world.';
    return;
  }
  // The sweep takes a beat: the ring expands, the tag ticks over the
  // world, and only then does the result land — so a scan reads as an
  // action with an answer, not an instant label swap.
  state.scanPending = {
    site,
    revealed: scanValue(site),
    wasScanned: site.scanned,
    age: 0,
    duration: 0.8,
  };
  showScanPending(state, site);
  state.statusText = `Scanning ${site.name}…`;
}

function resolveScan(state, audio) {
  const pending = state.scanPending;
  state.scanPending = null;
  if (!pending) return;
  const { site, revealed, wasScanned } = pending;
  site.scanned = true;
  showScanResult(state, site, revealed);
  if (site.upgrade && !state.upgrades[site.upgrade]) {
    state.upgrades[site.upgrade] = true;
    state.discoveries += 1;
    applyDiscovery(state, audio, site);
  } else if (!wasScanned) {
    addLogEntry(state, `Scanned ${site.name}: ${site.resource}, worth ${revealed} CR docked.`, 'scan');
    state.statusText = `${site.name} mapped at ${revealed} CR. Dock (F) to harvest.`;
  } else {
    addLogEntry(state, `Re-scanned ${site.name}: still ${revealed} CR on the dock.`, 'scan');
  }
}

function applyDiscovery(state, audio, site) {
  playDiscoveryFanfare(audio);
  if (site.upgrade === 'ionScoop') {
    state.discoveryFlash = { title: 'DISCOVERY — ION SCOOP', detail: 'Salvaged from The Hollow. All harvests +50% from now on.', age: 0, duration: 3.2 };
    addLogEntry(state, 'DISCOVERY: Ion Scoop salvaged from The Hollow — harvests +50%.', 'discovery');
    state.statusText = 'Ion Scoop fitted. Every harvest now pays half again.';
  }
  if (site.upgrade === 'ancientBeacon') {
    for (const s of state.sites) {
      if (s.outer) s.unlockedByBeacon = true;
    }
    state.credits += 200;
    state.discoveryFlash = { title: 'DISCOVERY — ANCIENT BEACON', detail: 'The Pale Choir sang a map. The far ring is open. +200 CR.', age: 0, duration: 3.6 };
    addLogEntry(state, 'DISCOVERY: the Pale Choir unlocked the far ring — The Shimmer, Ossuary Ring, Farlight Beacon. +200 CR.', 'discovery');
    state.statusText = 'The far ring is open. The Shimmer waits beyond the veil.';
  }
  if (site.upgrade === 'firstLight') {
    state.credits += 500;
    state.discoveryFlash = { title: 'DISCOVERY — FIRST LIGHT', detail: 'A newborn star, singing. The charter’s prize. +500 CR.', age: 0, duration: 4 };
    addLogEntry(state, 'DISCOVERY: FIRST LIGHT at The Shimmer — a newborn star. +500 CR.', 'discovery');
    state.statusText = 'First Light found. Bring the charter home before the clock runs out.';
  }
}

function doDock(state, audio) {
  if (state.over || state.paused) return;
  const site = state.nearSite;
  if (!site) {
    addLogEntry(state, 'Dock clamps open on empty space — fly into a world’s ring first.', 'warn');
    playWarning(audio);
    return;
  }
  playDockClunk(audio);
  if (site.kind === 'station') {
    const missing = SHIP_FUEL_MAX - state.ship.fuel;
    if (missing < 1) {
      addLogEntry(state, `Tanks already full at ${site.name}.`, 'info');
      return;
    }
    const affordable = Math.floor(state.credits / 1);
    const buy = Math.min(Math.floor(missing / 2), affordable);
    if (buy <= 0) {
      addLogEntry(state, `No credits to refuel at ${site.name} — 1 CR buys 2 fuel.`, 'warn');
      playWarning(audio);
      state.statusText = 'Out of credits for fuel. Harvest a world first.';
      return;
    }
    const fuelBought = buy * 2;
    state.ship.fuel = Math.min(SHIP_FUEL_MAX, state.ship.fuel + fuelBought);
    state.credits -= buy;
    addLogEntry(state, `Refuelled at ${site.name}: +${fuelBought} fuel for ${buy} CR.`, 'info');
    state.statusText = `Tanks at ${Math.round(state.ship.fuel)}. The charter continues.`;
    return;
  }
  const value = harvestValue(site, state.upgrades.ionScoop);
  const firstVisit = !site.harvested;
  site.harvested = true;
  state.credits += value;
  state.sitesVisited += firstVisit ? 1 : 0;
  if (site.resource.includes('Helium')) state.cargo.helium += 1;
  else if (site.resource.includes('Xeno')) state.cargo.xeno += 1;
  else state.cargo.alloy += 1;
  addLogEntry(
    state,
    firstVisit
      ? `Docked at ${site.name}: harvested ${site.resource} — +${value} CR.`
      : `Docked at ${site.name} again: picked over, only +${value} CR.`,
    'harvest',
  );
  state.statusText = firstVisit
    ? `${site.name} harvested for ${value} CR. Where next, Captain?`
    : `${site.name} is picked over. Richer worlds lie further out.`;
  if (state.credits >= state.target && !state.over) {
    addLogEntry(state, `CHARTER COMPLETE — ${state.target} CR banked. Keep flying or rest on it.`, 'discovery');
  }
}

function endMission(state, title, detail) {
  state.over = true;
  state.endedTitle = title;
  showEndScreen(state, title, detail);
}

function updateGame(state, input, audio, dt) {
  if (state.paused || state.over) return;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    const made = state.credits >= state.target;
    endMission(
      state,
      made ? 'CHARTER COMPLETE' : 'MISSION CLOCK EXPIRED',
      made
        ? `The charter is done — ${state.credits} CR banked before the clock ran out.`
        : `The clock ran out at ${state.credits} CR of ${state.target} CR. The stars keep the rest.`,
    );
    return;
  }
  if (state.scanCooldown > 0) state.scanCooldown -= dt;
  if (state.scanPulse) {
    state.scanPulse.age += dt;
    if (state.scanPulse.age >= state.scanPulse.duration) state.scanPulse = null;
  }
  if (state.scanPending) {
    state.scanPending.age += dt;
    if (state.scanPending.age >= state.scanPending.duration) resolveScan(state, audio);
  }
  if (state.discoveryFlash) {
    state.discoveryFlash.age += dt;
    if (state.discoveryFlash.age >= state.discoveryFlash.duration) state.discoveryFlash = null;
  }

  updateShip(state.ship, input, dt, state.sites);
  if (state.ship.thrusting && Math.random() < dt * 6) playThrustTick(audio);

  // Mouse click: nearest site under the click becomes the autopilot target.
  if (input.click) {
    const click = input.click;
    input.click = null;
    const camera = state.camera;
    const wx = click.x + camera.x;
    const wy = click.y + camera.y;
    let target = null;
    let bestDist = Infinity;
    for (const site of state.sites) {
      if (site.outer && !site.unlockedByBeacon) continue;
      const d = Math.hypot(wx - site.x, wy - site.y);
      if (d < site.r + 26 && d < bestDist) {
        target = site;
        bestDist = d;
      }
    }
    if (target) {
      state.ship.autopilot = { x: target.x, y: target.y };
      state.statusText = `Autopilot set: ${target.name}. Thrust is automatic — watch the fuel.`;
      addLogEntry(state, `Course laid in for ${target.name}.`, 'info');
      playClick(audio);
    } else {
      state.ship.autopilot = { x: wx, y: wy };
      state.statusText = 'Autopilot set: open space. Click a world to fly to it.';
    }
  }

  if (input.scanPressed) {
    input.scanPressed = false;
    doScan(state, audio);
  }
  if (input.dockPressed) {
    input.dockPressed = false;
    doDock(state, audio);
  }

  state.nearSite = nearestSiteInRange(state, 60);
  if (state.ship.fuel <= 0 && !state.lowFuelWarned) {
    state.lowFuelWarned = true;
    addLogEntry(state, 'FUEL EMPTY — drifting. Dock at a station needs fuel to reach it… coast carefully.', 'warn');
    playWarning(audio);
    state.statusText = 'Fuel empty. You are drifting — restart (R) or coast to a station.';
  }
  if (state.ship.fuel > 5) state.lowFuelWarned = false;
  if (state.ship.fuel < 20 && state.ship.fuel > 0 && !state.lowFuelHint) {
    state.lowFuelHint = true;
    addLogEntry(state, 'Fuel low — Meridian Anchorage and Drift Market sell fuel, 1 CR for 2 fuel.', 'warn');
  }
  if (state.ship.fuel > 30) state.lowFuelHint = false;
}

// ---- Screenshot scenes: fixed starting states so the game's own code can
// render its best moments. These only run when the page is opened with
// ?scene=cover|scan|discovery|far, and they use the same state the game plays.
function applyScene(state, scene) {
  const byId = (id) => siteById(state.sites, id);
  const logSeed = (entries) => {
    for (const [time, text, kind] of entries) {
      state.log.unshift({ time, text, kind });
    }
  };
  if (scene === 'cover') {
    state.ship.x = 1250;
    state.ship.y = 620;
    state.ship.vx = 50;
    state.ship.vy = -25;
    state.ship.angle = -1.1;
    state.ship.thrusting = true;
    state.ship.fuel = 68;
    state.credits = 1240;
    state.cargo = { helium: 2, xeno: 1, alloy: 1 };
    state.timeLeft = 342;
    state.scansMade = 5;
    state.sitesVisited = 4;
    for (const id of ['vellmoor', 'kargath', 'thistledown']) byId(id).scanned = true;
    byId('vellmoor').harvested = true;
    byId('kargath').harvested = true;
    logSeed([
      ['05:42', 'Docked at Kargath Crags: harvested Ferric Ore — +330 CR.', 'harvest'],
      ['06:05', 'Scanned Thistledown Reef: Xenocrystals, worth 450 CR docked.', 'scan'],
      ['06:31', 'Docked at Vellmoor: harvested Helium-3 Ice — +270 CR.', 'harvest'],
      ['07:02', 'Scanned Vellmoor: Helium-3 Ice, worth 270 CR docked.', 'scan'],
      ['07:40', 'Departed Meridian Anchorage. The charter begins.', 'info'],
    ]);
    state.statusText = 'Thistledown Reef mapped at 450 CR. Dock (F) to harvest.';
    state.nearSite = byId('thistledown');
  }
  if (scene === 'scan') {
    state.ship.x = 700;
    state.ship.y = 620;
    state.ship.fuel = 81;
    state.credits = 270;
    state.cargo = { helium: 1, xeno: 0, alloy: 0 };
    state.timeLeft = 391;
    state.scansMade = 2;
    state.sitesVisited = 1;
    const vellmoor = byId('vellmoor');
    vellmoor.scanned = true;
    vellmoor.harvested = true;
    state.scanPulse = { x: state.ship.x, y: state.ship.y, range: SCAN_RANGE, age: 0.35, duration: 0.9 };
    showScanResult(state, vellmoor, scanValue(vellmoor));
    logSeed([
      ['06:31', 'Scanned Vellmoor: Helium-3 Ice, worth 270 CR docked.', 'scan'],
      ['06:58', 'Docked at Vellmoor: harvested Helium-3 Ice — +270 CR.', 'harvest'],
      ['07:40', 'Departed Meridian Anchorage. The charter begins.', 'info'],
    ]);
    state.statusText = 'Vellmoor mapped at 270 CR. Dock (F) to harvest.';
  }
  if (scene === 'discovery') {
    state.upgrades.ancientBeacon = true;
    for (const s of state.sites) if (s.outer) s.unlockedByBeacon = true;
    state.ship.x = 2400;
    state.ship.y = 500;
    state.ship.fuel = 44;
    state.credits = 2860;
    state.cargo = { helium: 2, xeno: 2, alloy: 2 };
    state.timeLeft = 148;
    state.scansMade = 8;
    state.sitesVisited = 7;
    state.discoveries = 2;
    for (const id of ['vellmoor', 'kargath', 'thistledown', 'hollow', 'emberline', 'palechoir']) byId(id).scanned = true;
    for (const id of ['vellmoor', 'kargath', 'thistledown', 'hollow', 'emberline']) byId(id).harvested = true;
    byId('shimmer').scanned = true;
    state.discoveryFlash = { title: 'DISCOVERY — FIRST LIGHT', detail: 'A newborn star, singing. The charter’s prize. +500 CR.', age: 0.4, duration: 30 };
    logSeed([
      ['02:28', 'DISCOVERY: FIRST LIGHT at The Shimmer — a newborn star. +500 CR.', 'discovery'],
      ['03:10', 'DISCOVERY: the Pale Choir unlocked the far ring — The Shimmer, Ossuary Ring, Farlight Beacon. +200 CR.', 'discovery'],
      ['04:02', 'DISCOVERY: Ion Scoop salvaged from The Hollow — harvests +50%.', 'discovery'],
      ['05:15', 'Docked at Emberline: harvested Magma Glass — +510 CR.', 'harvest'],
      ['06:31', 'Docked at Vellmoor: harvested Helium-3 Ice — +270 CR.', 'harvest'],
    ]);
    state.statusText = 'First Light found. Bring the charter home before the clock runs out.';
  }
  if (scene === 'far') {
    state.upgrades.ancientBeacon = true;
    for (const s of state.sites) if (s.outer) s.unlockedByBeacon = true;
    state.ship.x = 2280;
    state.ship.y = 1450;
    state.ship.vx = 40;
    state.ship.vy = 20;
    state.ship.thrusting = true;
    state.ship.fuel = 52;
    state.credits = 2360;
    state.cargo = { helium: 2, xeno: 2, alloy: 1 };
    state.timeLeft = 203;
    state.scansMade = 7;
    state.sitesVisited = 6;
    state.discoveries = 2;
    for (const id of ['vellmoor', 'kargath', 'thistledown', 'hollow', 'emberline', 'palechoir']) byId(id).scanned = true;
    for (const id of ['vellmoor', 'kargath', 'thistledown', 'hollow', 'emberline']) byId(id).harvested = true;
    byId('ossuary').scanned = true;
    logSeed([
      ['03:23', 'Scanned Ossuary Ring: Bone Relics, worth 720 CR docked.', 'scan'],
      ['03:10', 'DISCOVERY: the Pale Choir unlocked the far ring — The Shimmer, Ossuary Ring, Farlight Beacon. +200 CR.', 'discovery'],
      ['04:02', 'DISCOVERY: Ion Scoop salvaged from The Hollow — harvests +50%.', 'discovery'],
      ['05:15', 'Docked at Emberline: harvested Magma Glass — +510 CR.', 'harvest'],
    ]);
    state.statusText = 'Ossuary Ring mapped at 720 CR. Dock (F) to harvest.';
    state.nearSite = byId('ossuary');
  }
}

export function startGame() {
  const canvas = document.getElementById('game-canvas');
  const miniCanvas = document.getElementById('minimap');
  const ctx = canvas.getContext('2d');
  const miniCtx = miniCanvas.getContext('2d');
  const state = createGameState();
  const input = createInput();
  const audio = createAudio();
  const camera = createCamera(canvas.width, canvas.height);
  state.camera = camera;

  const params = new URLSearchParams(window.location.search);
  const scene = params.get('scene');
  if (scene) applyScene(state, scene);

  bindKeyboard(input, canvas,
    () => {
      if (state.over) return;
      state.paused = !state.paused;
      state.statusText = state.paused ? 'Paused (P to resume). The clock holds.' : 'Resumed. The clock is running.';
      refreshHud(state);
    },
    () => restartGame(state),
    () => {
      audio.muted = !audio.muted;
      const btn = document.getElementById('btn-mute');
      if (btn) btn.textContent = audio.muted ? 'SOUND OFF' : 'SOUND ON';
    });
  bindButtons(input, { scan: 'btn-scan', dock: 'btn-dock', brake: 'btn-brake' });

  const restartBtn = document.getElementById('btn-restart');
  if (restartBtn) restartBtn.addEventListener('click', () => restartGame(state));
  const muteBtn = document.getElementById('btn-mute');
  if (muteBtn) muteBtn.addEventListener('click', () => {
    audio.muted = !audio.muted;
    muteBtn.textContent = audio.muted ? 'SOUND OFF' : 'SOUND ON';
  });
  document.addEventListener('pointerdown', () => unlockAudio(audio), { once: true });
  document.addEventListener('keydown', () => unlockAudio(audio), { once: true });

  // Seed the visible log from the scene (or the opening line for a fresh run).
  if (state.log.length === 0) {
    addLogEntry(state, 'Departed Meridian Anchorage. The charter begins.', 'info');
  } else {
    const list = document.getElementById('log-list');
    if (list) {
      list.innerHTML = '';
      for (const entry of [...state.log].reverse()) {
        const li = document.createElement('li');
        li.className = `log-${entry.kind}`;
        const timeSpan = document.createElement('span');
        timeSpan.className = 'log-time';
        timeSpan.textContent = entry.time;
        li.appendChild(timeSpan);
        li.appendChild(document.createTextNode(` ${entry.text}`));
        list.prepend(li);
      }
    }
  }

  let last = performance.now();
  let elapsed = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    updateGame(state, input, audio, dt);
    followCamera(camera, state.ship);
    renderWorld(ctx, camera, state, elapsed);
    drawMinimap(miniCtx, state.sites, state.ship, miniCanvas.width);
    refreshHud(state);
    requestAnimationFrame(frame);
  }
  refreshHud(state);
  requestAnimationFrame(frame);

  // Exposed for play-testing and screenshots: the live game state, read-only
  // in practice — nothing in the game writes through it except the loop.
  window.__starlightCharter = {
    state,
    scan: () => doScan(state, audio),
    dock: () => doDock(state, audio),
  };
  return state;
}

function restartGame(state) {
  const fresh = createGameState();
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  state.camera = state.camera; // keep the camera object the loop holds
  const list = document.getElementById('log-list');
  if (list) list.innerHTML = '';
  const scanBox = document.getElementById('scan-result');
  if (scanBox) scanBox.classList.remove('visible', 'scanning');
  hideEndScreen();
  addLogEntry(state, 'Departed Meridian Anchorage. The charter begins.', 'info');
  state.statusText = 'Depart Meridian. Scan a world, dock, bring the charter home.';
  refreshHud(state);
}
