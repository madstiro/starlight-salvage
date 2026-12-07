// The staged screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh run for a fixed stretch, steered by a simple autopilot
// (burn toward the nearest unscanned site, scan in range, dock when close), so the
// frame is what a real game looks like and the same seed always gives the same frame.
import { RULES, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN } from './config.js';
import { nearestSite } from './map.js';

const DT = 1 / 60;
const PLAY_SECONDS = 55;
const END_SECONDS = 600;

/** Thrust toward `target`, braking as the ship closes in. */
function autopilotThrust(game, target) {
  const ship = game.ship;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  const toward = { x: dx / (dist || 1), y: dy / (dist || 1) };
  // brake when the stopping distance is about the distance left
  const stopDist = (speed * speed) / (2 * 300 * 0.8);
  if (dist < 60 && speed < 30) return { x: 0, y: 0 };
  if (stopDist > dist * 0.7 && speed > 40) return { x: -toward.x, y: -toward.y };
  return toward;
}

/** Run the game forward with the autopilot until `stop` says to stop. Returns the screen. */
function runAutopilot(game, seconds, stop) {
  const steps = Math.floor(seconds / DT);
  for (let i = 0; i < steps; i += 1) {
    if (game.screen !== 'play') break;
    const target = nearestSite(game.sector.sites, game.ship.x, game.ship.y, Infinity);
    if (!target) break;
    game.waypoint = target;
    game.step(DT, autopilotThrust(game, target));
    const reach = Math.hypot(target.x - game.ship.x, target.y - game.ship.y) - target.radius;
    if (!target.scanned && reach <= RULES.scanRange) game.scan();
    else if (target.scanned && reach <= RULES.dockRange) game.dock();
    if (stop(game)) break;
  }
  return game.screen;
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, game) {
  game.reset();
  if (name !== 'play' && name !== 'end') {
    game.screen = SCREEN_TITLE;
    return SCREEN_TITLE;
  }
  game.screen = SCREEN_PLAY;
  if (name === 'play') {
    runAutopilot(game, PLAY_SECONDS, (g) => g.ship.salvage >= 40);
    return SCREEN_PLAY;
  }
  runAutopilot(game, END_SECONDS, (g) => g.screen === SCREEN_WIN);
  return game.screen;
}
