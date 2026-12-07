// The salvage ship: position, velocity, fuel, cargo and the physics step that moves it.
// Thrust is the only thing that spends fuel; drifting on momentum is free, so a good
// pilot plans burns and coasts.
import { FIELD, SHIP } from './config.js';

/** A fresh ship at the sector's dock, tanks full and hold empty. */
export function freshShip() {
  return {
    x: SHIP.startX, y: SHIP.startY,
    vx: 0, vy: 0,
    angle: 0,              // nose direction, radians
    thrusting: false,
    fuel: 100,
    salvage: 0,
    credits: 0,
  };
}

/**
 * Move the ship one step. `thrust` is {x, y} in -1..1 from the keys; returns the fuel
 * spent this step. The ship bounces softly off the sector's edges.
 */
export function stepShip(ship, thrust, dt) {
  const mag = Math.hypot(thrust.x, thrust.y);
  ship.thrusting = mag > 0.01;
  let spent = 0;
  if (ship.thrusting && ship.fuel > 0) {
    const nx = thrust.x / (mag || 1);
    const ny = thrust.y / (mag || 1);
    ship.vx += nx * SHIP.thrust * dt;
    ship.vy += ny * SHIP.thrust * dt;
    ship.angle = Math.atan2(ny, nx);
    spent = SHIP.fuelDrain * dt;
  }
  const damp = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }
  if (Math.hypot(ship.vx, ship.vy) > 12) ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.fuel = Math.max(0, ship.fuel - spent);
  return spent;
}
