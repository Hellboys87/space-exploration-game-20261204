// Starlight Charter — HUD and log: the in-world console.
// The top bar carries the resource figures (credits, cargo, fuel, clock);
// the right panel is the captain's log — every scan, dock and discovery
// lands there with its mission time, so the log is the game's memory.

export function formatClock(secondsLeft) {
  const total = Math.max(0, Math.ceil(secondsLeft));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatCredits(n) {
  return `${Math.round(n).toLocaleString('en-US')} CR`;
}

export function refreshHud(state) {
  const el = (id) => document.getElementById(id);
  const creditsEl = el('hud-credits');
  if (creditsEl) creditsEl.textContent = formatCredits(state.credits);
  const cargoEl = el('hud-cargo');
  if (cargoEl) {
    cargoEl.textContent = `He-3 ${state.cargo.helium} · Xeno ${state.cargo.xeno} · Alloy ${state.cargo.alloy}`;
  }
  const fuelEl = el('hud-fuel');
  if (fuelEl) {
    fuelEl.textContent = `${Math.round(state.ship.fuel)} / 100 FUEL`;
    fuelEl.classList.toggle('low', state.ship.fuel < 25);
  }
  const fuelBar = el('hud-fuel-bar');
  if (fuelBar) fuelBar.style.width = `${Math.max(0, state.ship.fuel)}%`;
  const clockEl = el('hud-clock');
  if (clockEl) {
    clockEl.textContent = formatClock(state.timeLeft);
    clockEl.classList.toggle('low', state.timeLeft < 60);
  }
  const targetEl = el('hud-target');
  if (targetEl) {
    const done = state.sites.filter((s) => s.harvested && s.kind !== 'station').length;
    const total = state.sites.filter((s) => s.kind !== 'station').length;
    targetEl.textContent = `CHARTER ${formatCredits(state.credits)} / ${formatCredits(state.target)} · SITES ${done}/${total}`;
  }
  const statusEl = el('hud-status');
  if (statusEl) {
    statusEl.textContent = state.statusText;
  }
  const scanBtn = el('btn-scan');
  if (scanBtn) scanBtn.disabled = state.scanCooldown > 0 || state.over;
  const dockBtn = el('btn-dock');
  if (dockBtn) dockBtn.disabled = !state.nearSite || state.over;
}

export function addLogEntry(state, text, kind) {
  const entry = { time: formatClock(state.timeLeft), text, kind: kind || 'info' };
  state.log.unshift(entry);
  if (state.log.length > 40) state.log.length = 40;
  const list = document.getElementById('log-list');
  if (!list) return;
  const li = document.createElement('li');
  li.className = `log-${entry.kind}`;
  const timeSpan = document.createElement('span');
  timeSpan.className = 'log-time';
  timeSpan.textContent = entry.time;
  li.appendChild(timeSpan);
  li.appendChild(document.createTextNode(` ${entry.text}`));
  list.prepend(li);
  while (list.children.length > 40) list.removeChild(list.lastChild);
}

export function showScanPending(state, site) {
  const box = document.getElementById('scan-result');
  if (!box) return;
  box.innerHTML = '';
  const title = document.createElement('div');
  title.className = 'scan-title scanning';
  title.textContent = `SCANNING — ${site.name.toUpperCase()}`;
  const value = document.createElement('div');
  value.className = 'scan-value';
  value.textContent = 'Sweeping the spectrum… hold course.';
  box.append(title, value);
  box.classList.add('visible', 'scanning');
  window.clearTimeout(state.scanResultTimer);
}

export function showScanResult(state, site, revealedValue) {
  const box = document.getElementById('scan-result');
  if (!box) return;
  box.innerHTML = '';
  box.classList.remove('scanning');
  const title = document.createElement('div');
  title.className = 'scan-title';
  title.textContent = `SCAN — ${site.name.toUpperCase()}`;
  const value = document.createElement('div');
  value.className = 'scan-value';
  value.textContent = site.kind === 'station'
    ? 'Refuel station. 1 CR = 2 fuel.'
    : `${site.resource} · worth ${revealedValue} CR docked`;
  const hint = document.createElement('div');
  hint.className = 'scan-hint';
  hint.textContent = site.hidden;
  box.append(title, value, hint);
  box.classList.add('visible');
  window.clearTimeout(state.scanResultTimer);
  state.scanResultTimer = window.setTimeout(() => box.classList.remove('visible'), 5200);
}

export function showEndScreen(state, title, detail) {
  const overlay = document.getElementById('end-overlay');
  if (!overlay) return;
  const titleEl = document.getElementById('end-title');
  const detailEl = document.getElementById('end-detail');
  const statsEl = document.getElementById('end-stats');
  if (titleEl) titleEl.textContent = title;
  if (detailEl) detailEl.textContent = detail;
  if (statsEl) {
    statsEl.textContent = `Credits ${formatCredits(state.credits)} · Sites visited ${state.sitesVisited} · Scans ${state.scansMade} · Discoveries ${state.discoveries}`;
  }
  overlay.classList.add('visible');
}

export function hideEndScreen() {
  const overlay = document.getElementById('end-overlay');
  if (overlay) overlay.classList.remove('visible');
}
