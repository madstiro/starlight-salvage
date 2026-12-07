// All drawing: the starfield, the planets, the ship, and the HUD with its fuel and
// cargo bars, credits, waypoint line and discovery log. Everything is canvas 2D;
// there are no images, so the game loads nothing over the network.
import { FIELD, RULES, SHIP, SCREEN_TITLE, SCREEN_WIN, SCREEN_LOSE } from './config.js';

const HUD_H = 64;
const LOG_W = 300;

/** Fit the 1280x800 field into the window, letterboxed, and return the transform. */
export function fitCanvas(canvas) {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.round(FIELD.width * scale);
  canvas.height = Math.round(FIELD.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  return { ctx, scale };
}

/** Convert a window mouse position to field coordinates. */
export function windowToField(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * FIELD.width,
    y: ((clientY - rect.top) / rect.height) * FIELD.height,
  };
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
}

function drawStars(ctx, sector, time) {
  for (const s of sector.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * s.speed + s.phase));
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, sector) {
  for (const n of sector.nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, `rgba(${n.color},0.20)`);
    g.addColorStop(1, `rgba(${n.color},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSite(ctx, site, time, isWaypoint) {
  // halo for the waypoint target
  if (isWaypoint) {
    ctx.strokeStyle = `rgba(255, 220, 90, ${0.5 + 0.4 * Math.sin(time * 4)})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (site.collected) {
    ctx.globalAlpha = 0.35;
  }
  if (site.ring) {
    ctx.strokeStyle = site.glow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(site.x, site.y, site.radius * 1.55, site.radius * 0.42, -0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(
    site.x - site.radius * 0.35, site.y - site.radius * 0.35, site.radius * 0.1,
    site.x, site.y, site.radius,
  );
  g.addColorStop(0, site.glow);
  g.addColorStop(0.45, site.body);
  g.addColorStop(1, '#0a0a18');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (const c of site.craters) {
    ctx.beginPath();
    ctx.arc(site.x + c.dx, site.y + c.dy, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // label: name always, resource once scanned, a salvage mark once collected
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = '#fff';
  ctx.fillText(site.name.toUpperCase(), site.x, site.y + site.radius + 8);
  ctx.font = '12px monospace';
  if (site.collected) {
    ctx.fillStyle = '#8aff9a';
    ctx.fillText('✓ SALVAGED', site.x, site.y + site.radius + 26);
  } else if (site.scanned) {
    ctx.fillStyle = site.glow;
    ctx.fillText(`${site.resource} · ${site.value} salvage`, site.x, site.y + site.radius + 26);
  } else {
    ctx.fillStyle = '#9aa4c0';
    ctx.fillText('? unknown signal — press E to scan', site.x, site.y + site.radius + 26);
  }
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 16 + Math.sin(time * 40) * 5;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8ecff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#39c2ff';
  ctx.beginPath();
  ctx.arc(5, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // scan ring while in range of a site
  ctx.strokeStyle = 'rgba(57, 194, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, RULES.scanRange, 0, Math.PI * 2);
  ctx.stroke();
}

function drawWaypointLine(ctx, ship, site, time) {
  if (!site) return;
  ctx.strokeStyle = `rgba(255, 220, 90, ${0.55 + 0.3 * Math.sin(time * 3)})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(site.x, site.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const d = Math.round(Math.hypot(site.x - ship.x, site.y - ship.y));
  ctx.fillStyle = '#ffe27a';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${d} km → ${site.name.toUpperCase()}`, (ship.x + site.x) / 2, (ship.y + site.y) / 2 - 12);
}

function drawHud(ctx, ship, screen, time) {
  ctx.fillStyle = 'rgba(5, 8, 20, 0.82)';
  ctx.fillRect(0, 0, FIELD.width, HUD_H);
  ctx.fillStyle = '#39c2ff';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ STARLIGHT SALVAGE', 16, 22);
  ctx.fillStyle = '#9aa4c0';
  ctx.font = '11px monospace';
  ctx.fillText('SECTOR 7 · SALVAGE CONTRACT 100', 16, 44);
  bar(ctx, 300, 14, 220, 20, ship.fuel / 100, ship.fuel < 25 ? '#ff5a4d' : '#39c2ff', `FUEL ${Math.ceil(ship.fuel)}`);
  bar(ctx, 300, 40, 220, 20, ship.salvage / RULES.cargoCapacity, '#ffc93c', `SALVAGE ${ship.salvage}/${RULES.cargoCapacity}`);
  ctx.fillStyle = '#8aff9a';
  ctx.font = 'bold 15px monospace';
  ctx.fillText(`◈ ${ship.credits} CR`, 540, 24);
  const mm = String(Math.floor(time / 60)).padStart(2, '0');
  const ss = String(Math.floor(time % 60)).padStart(2, '0');
  ctx.fillStyle = '#9aa4c0';
  ctx.font = '12px monospace';
  ctx.fillText(`T+${mm}:${ss}`, 540, 48);
  // clickable SCAN / DOCK buttons
  drawButton(ctx, 'scanBtn', 660, 12, 96, 40, 'SCAN [E]', '#173a5e', '#39c2ff');
  drawButton(ctx, 'dockBtn', 766, 12, 96, 40, 'DOCK [SPC]', '#3a2f10', '#ffc93c');
  if (screen === SCREEN_TITLE) return;
  ctx.fillStyle = '#c8d0ea';
  ctx.font = '12px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('WASD / arrows: thrust · E: scan · Space: dock · click a planet: waypoint', FIELD.width - LOG_W - 16, FIELD.height - 14);
}

function drawButton(ctx, id, x, y, w, h, label, bg, border) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
}

export const BUTTONS = {
  scanBtn: { x: 660, y: 12, w: 96, h: 40 },
  dockBtn: { x: 766, y: 12, w: 96, h: 40 },
  launchBtn: { x: FIELD.width / 2 - 110, y: 520, w: 220, h: 52 },
};

/** Which HUD button, if any, holds the point. */
export function buttonAt(x, y) {
  for (const [id, b] of Object.entries(BUTTONS)) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return id;
  }
  return null;
}

function drawLog(ctx, log) {
  const x = FIELD.width - LOG_W;
  const y = HUD_H + 12;
  const h = 250;
  ctx.fillStyle = 'rgba(5, 8, 20, 0.78)';
  ctx.fillRect(x, y, LOG_W - 12, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, LOG_W - 12, h);
  ctx.fillStyle = '#ffc93c';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('▤ DISCOVERY LOG', x + 12, y + 10);
  ctx.font = '12px monospace';
  if (log.entries.length === 0) {
    ctx.fillStyle = '#9aa4c0';
    ctx.fillText('No discoveries yet.', x + 12, y + 38);
    ctx.fillText('Fly to a planet and', x + 12, y + 56);
    ctx.fillText('press E to scan it.', x + 12, y + 74);
  } else {
    log.entries.forEach((entry, i) => {
      const ey = y + 36 + i * 26;
      ctx.fillStyle = '#39c2ff';
      ctx.fillText(entry.time, x + 12, ey);
      ctx.fillStyle = '#e8ecff';
      const wrapped = wrapText(entry.text, 30);
      ctx.fillText(wrapped[0], x + 56, ey);
      if (wrapped[1]) ctx.fillText(wrapped[1], x + 56, ey + 12);
    });
  }
}

function wrapText(text, width) {
  if (text.length <= width) return [text];
  const cut = text.lastIndexOf(' ', width);
  return [text.slice(0, cut > 0 ? cut : width), text.slice(cut > 0 ? cut + 1 : width)];
}

function overlay(ctx, title, titleColor, lines, buttonLabel) {
  ctx.fillStyle = 'rgba(3, 5, 14, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = titleColor;
  ctx.font = 'bold 44px monospace';
  ctx.fillText(title, FIELD.width / 2, 250);
  ctx.fillStyle = '#e8ecff';
  ctx.font = '16px monospace';
  lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 320 + i * 28));
  if (buttonLabel) {
    drawButton(ctx, 'launchBtn', BUTTONS.launchBtn.x, BUTTONS.launchBtn.y, BUTTONS.launchBtn.w, BUTTONS.launchBtn.h, buttonLabel, '#173a5e', '#39c2ff');
  }
}

/** Draw one frame of the whole game. */
export function render(ctx, game, time) {
  const { sector, ship, log, screen, waypoint } = game;
  const bg = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  bg.addColorStop(0, '#070a1c');
  bg.addColorStop(0.6, '#0a0d26');
  bg.addColorStop(1, '#05060f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawNebulae(ctx, sector);
  drawStars(ctx, sector, time);
  drawWaypointLine(ctx, ship, waypoint, time);
  for (const site of sector.sites) drawSite(ctx, site, time, waypoint === site);
  drawShip(ctx, ship, time);
  drawLog(ctx, log);
  drawHud(ctx, ship, screen, log.clock);
  if (screen === SCREEN_TITLE) {
    overlay(ctx, '★ STARLIGHT SALVAGE ★', '#ffc93c', [
      'You are a salvage pilot in Sector 7. Eight sites drift in the dark.',
      'Thrust with WASD or arrows — every burn spends fuel.',
      'Press E near a planet to scan it, Space to dock and collect its salvage.',
      'Fill the hold with 100 salvage to complete the contract.',
      'Run out of fuel and the dark keeps the ship.',
    ], '▶  LAUNCH  [ENTER]');
  } else if (screen === SCREEN_WIN) {
    overlay(ctx, 'CONTRACT COMPLETE', '#8aff9a', [
      `Cargo hold full: ${ship.salvage} salvage · ${ship.credits} credits earned.`,
      `${log.entries.length} discoveries logged on this run.`,
      'The salvage guild pays in full. Sector 7 is yours.',
      'Press R to fly again.',
    ], null);
  } else if (screen === SCREEN_LOSE) {
    overlay(ctx, 'OUT OF FUEL', '#ff5a4d', [
      `The ship drifts dark with ${ship.salvage} salvage in the hold.`,
      'The contract needed 100. The dark keeps the rest.',
      'Press R to fly again.',
    ], null);
  }
}
