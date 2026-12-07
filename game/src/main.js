// Starlight Salvage: the game loop, the rules (scan, dock, win, lose) and the
// ?shot= staging that sets up the screenshots. Play: WASD/arrows thrust, E scans
// the nearest site in range, Space docks and collects it, click a planet to set
// a waypoint. Win at 100 salvage; lose at 0 fuel.
import { FIELD, RULES, SHIP, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN, SCREEN_LOSE } from './config.js';
import { buildSector, nearestSite } from './map.js';
import { freshShip, stepShip } from './ship.js';
import { freshLog, logEntry, tickLog } from './log.js';
import { bindInput, freshInput, thrustVector, wasPressed, takeClick } from './input.js';
import { fitCanvas, windowToField, render, buttonAt } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || RULES.seed;
const shot = params.get('shot');

const game = {
  sector: buildSector(seed),
  ship: freshShip(),
  log: freshLog(),
  screen: SCREEN_TITLE,
  waypoint: null,
  input: freshInput(),
  time: 0,
};

/** Back to a fresh run in the same sector. */
game.reset = function reset() {
  game.sector = buildSector(seed);
  game.ship = freshShip();
  game.log = freshLog();
  game.screen = SCREEN_PLAY;
  game.waypoint = null;
  game.time = 0;
};

/** Scan the nearest site in range: reveal its resource, at a fuel cost. */
game.scan = function scan() {
  const ship = game.ship;
  if (ship.fuel < SHIP.scanCost) {
    logEntry(game.log, 'Scanner dead — not enough fuel to scan.');
    return;
  }
  const site = nearestSite(game.sector.sites, ship.x, ship.y, RULES.scanRange);
  if (!site) {
    logEntry(game.log, 'Scan: nothing but static in range.');
    return;
  }
  ship.fuel = Math.max(0, ship.fuel - SHIP.scanCost);
  if (site.scanned) {
    logEntry(game.log, `${site.name}: already scanned — ${site.resource}, ${site.value} salvage.`);
    return;
  }
  site.scanned = true;
  logEntry(game.log, `Scanned ${site.name}: ${site.resource}, ${site.value} salvage aboard.`);
};

/** Dock with the nearest scanned site in reach and take its salvage. */
game.dock = function dock() {
  const ship = game.ship;
  const site = nearestSite(game.sector.sites, ship.x, ship.y, Infinity);
  const reach = site ? Math.hypot(site.x - ship.x, site.y - ship.y) - site.radius : Infinity;
  if (!site || reach > RULES.dockRange) {
    logEntry(game.log, 'Dock: no site in reach. Fly closer.');
    return;
  }
  if (!site.scanned) {
    logEntry(game.log, `${site.name} is unscanned — scan it first (E).`);
    return;
  }
  site.collected = true;
  ship.salvage += site.value;
  ship.credits += site.value * RULES.creditsPerSalvage;
  ship.fuel = Math.min(100, ship.fuel + SHIP.dockFuelBonus);
  logEntry(game.log, `Docked ${site.name}: +${site.value} salvage, +${SHIP.dockFuelBonus} fuel.`);
  if (game.waypoint === site) game.waypoint = null;
  if (ship.salvage >= RULES.cargoCapacity) {
    game.screen = SCREEN_WIN;
    logEntry(game.log, `Cargo hold full — contract complete!`);
  }
};

/** One fixed step of the live game: thrust, fuel, clicks, win/lose. */
game.step = function step(dt, thrust) {
  const ship = game.ship;
  stepShip(ship, thrust, dt);
  tickLog(game.log, dt);
  game.time += dt;
  if (ship.fuel <= 0 && game.screen === SCREEN_PLAY) {
    game.screen = SCREEN_LOSE;
    logEntry(game.log, 'Fuel exhausted — the ship drifts dark.');
  }
};

/** Handle one frame's keys and clicks. */
function handleInput() {
  const input = game.input;
  if (wasPressed(input, 'enter') && game.screen === SCREEN_TITLE) {
    game.screen = SCREEN_PLAY;
    logEntry(game.log, 'Launch! Salvage run started in Sector 7.');
  }
  if (wasPressed(input, 'r') && (game.screen === SCREEN_WIN || game.screen === SCREEN_LOSE)) {
    game.reset();
    logEntry(game.log, 'Launch! Salvage run started in Sector 7.');
  }
  if (game.screen !== SCREEN_PLAY) return;
  if (wasPressed(input, 'e')) game.scan();
  if (wasPressed(input, ' ')) game.dock();
  const click = takeClick(input);
  if (click) {
    const button = buttonAt(click.x, click.y);
    if (button === 'scanBtn') game.scan();
    else if (button === 'dockBtn') game.dock();
    else {
      const site = nearestSite(game.sector.sites, click.x, click.y, 60);
      if (site) {
        game.waypoint = site;
        logEntry(game.log, `Waypoint set: ${site.name}.`);
      }
    }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  handleInput();
  if (game.screen === SCREEN_PLAY) game.step(dt, thrustVector(game.input));
  render(game.ctx, game, game.time);
  status.textContent = `Fuel ${Math.ceil(game.ship.fuel)}, salvage ${game.ship.salvage} of ${RULES.cargoCapacity}, ${game.log.entries.length} discoveries logged.`;
  requestAnimationFrame(frame);
}
frame.last = 0;

bindInput(game.input, canvas, (x, y) => windowToField(canvas, x, y));
window.addEventListener('resize', () => { game.ctx = fitCanvas(canvas).ctx; });
game.ctx = fitCanvas(canvas).ctx;

// A staged screenshot (?shot=start|play|end) plays the real rules forward and holds
// the frame; without it the game opens on the title screen.
if (shot) stageShot(shot, game);
render(game.ctx, game, game.time);
requestAnimationFrame(frame);
