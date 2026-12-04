// Starlight Charter — ship physics: thrust, drift, fuel burn and the Maw's pull.
// The Kestrel flies like a real ship: thrust adds velocity, nothing stops it
// except the brake, and every burn costs fuel. Coasting is free.

import { WORLD_WIDTH, WORLD_HEIGHT } from './world.js';

export const SHIP_THRUST = 340; // px/s^2 while a thruster burns
export const SHIP_MAX_SPEED = 420; // px/s
export const SHIP_BRAKE = 260; // px/s^2 while braking
export const SHIP_FUEL_BURN = 9; // fuel per second of thrust
export const SHIP_FUEL_MAX = 100;
export const SHIP_RADIUS = 14;

export function createShip() {
  return {
    x: 380, y: 900, // just clear of Meridian Anchorage
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose up
    fuel: SHIP_FUEL_MAX,
    thrusting: false,
    braking: false,
    autopilot: null, // {x, y} target set by clicking a site, or null
  };
}

// Steer toward a point (used by the mouse autopilot): returns thrust axes.
export function steerToward(ship, tx, ty) {
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 26) return { ax: 0, ay: 0, arrived: true };
  const want = Math.atan2(dy, dx);
  const speed = Math.hypot(ship.vx, ship.vy);
  // Thrust along the bearing, but ease off when already moving fast at it.
  const along = ship.vx * Math.cos(want) + ship.vy * Math.sin(want);
  const power = along > SHIP_MAX_SPEED * 0.72 ? 0.25 : 1;
  return { ax: Math.cos(want) * power, ay: Math.sin(want) * power, arrived: false };
}

export function updateShip(ship, input, dt, sites) {
  let ax = 0;
  let ay = 0;
  if (ship.autopilot) {
    const steer = steerToward(ship, ship.autopilot.x, ship.autopilot.y);
    if (steer.arrived) {
      ship.autopilot = null;
    } else {
      ax = steer.ax;
      ay = steer.ay;
    }
  } else {
    if (input.left) ax -= 1;
    if (input.right) ax += 1;
    if (input.up) ay -= 1;
    if (input.down) ay += 1;
    const len = Math.hypot(ax, ay);
    if (len > 0) {
      ax /= len;
      ay /= len;
    }
  }

  ship.thrusting = false;
  if ((ax !== 0 || ay !== 0) && ship.fuel > 0) {
    ship.vx += ax * SHIP_THRUST * dt;
    ship.vy += ay * SHIP_THRUST * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP_FUEL_BURN * dt);
    ship.thrusting = true;
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }

  // The Sable Maw drinks ships that wander too close: a pull plus a fuel leak.
  const maw = sites.find((s) => s.id === 'sablemaw');
  if (maw) {
    const dx = maw.x - ship.x;
    const dy = maw.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 320 && d > 10) {
      const pull = 150 * (1 - d / 320);
      ship.vx += (dx / d) * pull * dt;
      ship.vy += (dy / d) * pull * dt;
      if (d < 150) ship.fuel = Math.max(0, ship.fuel - 4 * dt);
    }
  }

  ship.braking = false;
  if (input.brake) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 4) {
      const bx = -ship.vx / speed;
      const by = -ship.vy / speed;
      ship.vx += bx * SHIP_BRAKE * dt;
      ship.vy += by * SHIP_BRAKE * dt;
      ship.braking = true;
      if (Math.hypot(ship.vx, ship.vy) < 6) {
        ship.vx = 0;
        ship.vy = 0;
      }
    }
  }

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(20, Math.min(WORLD_WIDTH - 20, ship.x));
  ship.y = Math.max(20, Math.min(WORLD_HEIGHT - 20, ship.y));
  if (ship.x <= 20 || ship.x >= WORLD_WIDTH - 20) ship.vx = 0;
  if (ship.y <= 20 || ship.y >= WORLD_HEIGHT - 20) ship.vy = 0;
}
