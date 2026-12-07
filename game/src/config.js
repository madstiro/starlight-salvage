// The sector: its size, its rules, and the tuning numbers the game plays by.
export const FIELD = { width: 1280, height: 800 };
export const SHIP = {
  startX: 130,
  startY: 400,
  radius: 14,
  thrust: 300,        // px/s^2 while a thrust key is held
  drag: 0.55,         // velocity damping per second
  maxSpeed: 250,
  fuelDrain: 2.2,     // fuel per second while thrusting
  scanCost: 2,        // fuel per scan
  dockFuelBonus: 6,   // fuel cells recovered on every dock
};
export const RULES = {
  seed: 7,
  cargoCapacity: 100, // salvage that fills the hold and wins the run
  startFuel: 100,
  scanRange: 280,     // a planet must be this close to scan
  dockRange: 30,      // extra distance past a planet's edge to dock
  creditsPerSalvage: 10,
};
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOSE = 'lose';
