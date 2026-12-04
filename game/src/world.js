// Starlight Charter — world data: the star map, its sites, and the seeded sky.
// Every place in the Kestrel's charter is defined here, so the map can be read
// as a document on its own. Nothing here touches the canvas or the DOM.

export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1800;
export const MISSION_SECONDS = 480; // 8:00 on the mission clock
export const CHARTER_TARGET = 3000; // credits that complete the charter

// Small deterministic generator so the background starfield is identical
// every load. Gameplay values below are fixed by hand, not rolled.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildStarfield(count, seed) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: rand() * WORLD_WIDTH,
      y: rand() * WORLD_HEIGHT,
      r: 0.5 + rand() * 1.6,
      twinkle: rand() * Math.PI * 2,
      warm: rand() > 0.72,
    });
  }
  return stars;
}

// kind: station | planet | gas | derelict | anomaly | maw
// resource: the cargo a docked harvest brings in. value: base credits.
// hidden: what a scan reveals — the fact that changes the next decision.
// upgrade: a discovery found by scanning this site, once.
// outer: true until the Ancient Beacon is found; the far ring stays locked.
export function buildSites() {
  return [
    {
      id: 'meridian', name: 'Meridian Anchorage', kind: 'station',
      x: 320, y: 900, r: 34, color: '#8fd8ff', color2: '#2b6ea3',
      resource: 'Refuel Station', value: 0, scanned: true, harvested: false,
      hidden: 'Home port. Refuel here — 1 CR buys 2 fuel. No cargo.',
      upgrade: null, outer: false,
    },
    {
      id: 'vellmoor', name: 'Vellmoor', kind: 'planet',
      x: 700, y: 520, r: 46, color: '#bfe9ff', color2: '#4d7fa8',
      resource: 'Helium-3 Ice', value: 180, scanned: false, harvested: false,
      hidden: 'Deep ice veins — scanned value 270 CR. Calm approach.',
      upgrade: null, outer: false,
    },
    {
      id: 'kargath', name: 'Kargath Crags', kind: 'planet',
      x: 980, y: 1080, r: 52, color: '#e0a06a', color2: '#7a4a22',
      resource: 'Ferric Ore', value: 220, scanned: false, harvested: false,
      hidden: 'Rich ore seams — scanned value 330 CR. Watch the ridges.',
      upgrade: null, outer: false,
    },
    {
      id: 'thistledown', name: 'Thistledown Reef', kind: 'gas',
      x: 1250, y: 420, r: 64, color: '#c9a7ff', color2: '#5d3a9e',
      resource: 'Xenocrystals', value: 300, scanned: false, harvested: false,
      hidden: 'Crystal storm in the bands — scanned value 450 CR.',
      upgrade: null, outer: false,
    },
    {
      id: 'hollow', name: 'The Hollow', kind: 'derelict',
      x: 1560, y: 950, r: 40, color: '#9fb4c7', color2: '#3c4a58',
      resource: 'Salvage Alloys', value: 260, scanned: false, harvested: false,
      hidden: 'A dead ark-ship. Its Ion Scoop still works — take it, +50% harvest.',
      upgrade: 'ionScoop', outer: false,
    },
    {
      id: 'emberline', name: 'Emberline', kind: 'planet',
      x: 1830, y: 480, r: 48, color: '#ff9a5c', color2: '#a3330e',
      resource: 'Magma Glass', value: 340, scanned: false, harvested: false,
      hidden: 'Glass fields glow at dusk — scanned value 510 CR. Hot, fast pass.',
      upgrade: null, outer: false,
    },
    {
      id: 'palechoir', name: 'Pale Choir', kind: 'anomaly',
      x: 1980, y: 1250, r: 44, color: '#aef2d8', color2: '#1f7a5c',
      resource: 'Choir Signal', value: 200, scanned: false, harvested: false,
      hidden: 'The signal IS a map. It unlocks the far ring — beyond the veil.',
      upgrade: 'ancientBeacon', outer: false,
    },
    {
      id: 'driftmarket', name: 'Drift Market', kind: 'station',
      x: 1450, y: 1420, r: 32, color: '#ffd27a', color2: '#8a6a1d',
      resource: 'Refuel Station', value: 0, scanned: true, harvested: false,
      hidden: 'Free traders. Refuel here — 1 CR buys 2 fuel. No cargo.',
      upgrade: null, outer: false,
    },
    {
      id: 'sablemaw', name: 'Sable Maw', kind: 'maw',
      x: 2150, y: 830, r: 58, color: '#1a1226', color2: '#6a3df0',
      resource: 'Event-Horizon Ore', value: 420, scanned: false, harvested: false,
      hidden: 'It pulls. Harvest fast or it drinks your fuel — scanned 630 CR.',
      upgrade: null, outer: false,
    },
    {
      id: 'shimmer', name: 'The Shimmer', kind: 'anomaly',
      x: 2400, y: 380, r: 56, color: '#ffe9a8', color2: '#e08a2e',
      resource: 'First Light', value: 650, scanned: false, harvested: false,
      hidden: 'The charter’s prize. A newborn star singing — scanned 975 CR.',
      upgrade: 'firstLight', outer: true,
    },
    {
      id: 'ossuary', name: 'Ossuary Ring', kind: 'derelict',
      x: 2350, y: 1450, r: 46, color: '#c7b8a3', color2: '#5c4a33',
      resource: 'Bone Relics', value: 480, scanned: false, harvested: false,
      hidden: 'A ring of dead ships, picked clean except the core — 720 CR.',
      upgrade: null, outer: true,
    },
    {
      id: 'farlight', name: 'Farlight Beacon', kind: 'station',
      x: 2050, y: 1650, r: 30, color: '#8fd8ff', color2: '#2b6ea3',
      resource: 'Refuel Station', value: 0, scanned: false, harvested: false,
      hidden: 'The last light. Refuel here — the only fuel beyond the veil.',
      upgrade: null, outer: true,
    },
  ];
}

export function siteById(sites, id) {
  return sites.find((s) => s.id === id);
}

// Credits a dock brings in. Scanned sites pay their revealed value;
// a second visit pays a quarter — the easy pickings are gone.
export function harvestValue(site, hasIonScoop) {
  let base = site.scanned ? Math.round(site.value * 1.5) : site.value;
  if (site.harvested) base = Math.round(base * 0.25);
  if (hasIonScoop && site.kind !== 'station') base = Math.round(base * 1.5);
  return base;
}

export function scanValue(site) {
  return Math.round(site.value * 1.5);
}
