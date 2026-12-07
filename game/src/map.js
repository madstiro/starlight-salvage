// The star map: eight salvage sites scattered across the sector by a seeded stream,
// each with its own name, look, resource and salvage value. Nothing here is random at
// run time: seed 7 always deals the same eight sites in the same places.
import { makeRng } from './rng.js';
import { FIELD } from './config.js';

const SITE_KINDS = [
  { name: "Vesta's Rest", resource: 'Titanium Ore', value: 18, body: '#c98a4b', glow: '#ffb36b', ring: false },
  { name: 'Ember Deep', resource: 'Helium-3', value: 22, body: '#d84a2f', glow: '#ff7a4d', ring: false },
  { name: 'The Gilded Wreck', resource: 'Ancient Relic', value: 30, body: '#d8b13c', glow: '#ffe27a', ring: true },
  { name: 'Frostfall', resource: 'Water Ice', value: 12, body: '#7fb8d8', glow: '#bfe6ff', ring: false },
  { name: 'Cinder Maw', resource: 'Rare Metals', value: 25, body: '#8a4fd8', glow: '#c09aff', ring: true },
  { name: 'Hollow Star', resource: 'Dark Matter Shard', value: 35, body: '#3c5a8a', glow: '#7aa8ff', ring: false },
  { name: 'Driftwood Station', resource: 'Scrap Alloy', value: 15, body: '#7a8a6a', glow: '#b8d89a', ring: false },
  { name: 'Pale Beacon', resource: 'Xenocrystals', value: 20, body: '#4fd8c2', glow: '#8afff0', ring: true },
];

/** Build the sector's sites and its background stars from the seed. */
export function buildSector(seed) {
  const rng = makeRng(seed);
  const sites = [];
  const placed = [{ x: 130, y: 400, r: 90 }]; // keep the spawn lane clear
  for (const kind of SITE_KINDS) {
    let x = 0;
    let y = 0;
    let ok = false;
    for (let tries = 0; tries < 60 && !ok; tries += 1) {
      x = rng.range(330, FIELD.width - 130);
      y = rng.range(110, FIELD.height - 110);
      ok = placed.every((p) => Math.hypot(p.x - x, p.y - y) > p.r + 110);
    }
    const radius = rng.range(26, 44);
    placed.push({ x, y, r: radius });
    sites.push({
      ...kind,
      x, y, radius,
      scanned: false,
      collected: false,
      craters: Array.from({ length: 5 }, () => ({
        dx: rng.range(-0.55, 0.55) * radius,
        dy: rng.range(-0.55, 0.55) * radius,
        r: rng.range(3, 7),
      })),
    });
  }
  const stars = Array.from({ length: 240 }, () => ({
    x: rng.range(0, FIELD.width),
    y: rng.range(0, FIELD.height),
    r: rng.range(0.6, 2.1),
    phase: rng.range(0, Math.PI * 2),
    speed: rng.range(0.6, 2.2),
  }));
  const nebulae = [
    { x: 950, y: 180, r: 260, color: '88, 60, 180' },
    { x: 300, y: 640, r: 230, color: '20, 120, 130' },
    { x: 700, y: 420, r: 200, color: '180, 70, 40' },
  ];
  return { sites, stars, nebulae };
}

/** The nearest site to (x, y) inside `range`, or null. */
export function nearestSite(sites, x, y, range) {
  let best = null;
  let bestDist = range;
  for (const site of sites) {
    if (site.collected) continue;
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < bestDist) { bestDist = d; best = site; }
  }
  return best;
}
