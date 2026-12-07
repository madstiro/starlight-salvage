// Keyboard and mouse: WASD / arrows thrust, E scans, Space docks, Enter launches,
// and a click on a planet sets it as the waypoint (or on a HUD button presses it).
import { FIELD } from './config.js';

export function freshInput() {
  return {
    keys: new Set(),
    click: null,       // {x, y} in field coordinates, consumed once
    pressed: new Set(), // keys pressed since the last frame, consumed once
  };
}

/** Wire the listeners onto the canvas; `toField` converts a mouse event to field coords. */
export function bindInput(input, canvas, toField) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (!event.repeat) input.pressed.add(event.key.toLowerCase());
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('pointerdown', (event) => {
    input.click = toField(event.clientX, event.clientY);
  });
  window.addEventListener('blur', () => input.keys.clear());
}

/** The thrust vector from the keys held now: -1..1 on each axis. */
export function thrustVector(input) {
  const k = input.keys;
  return {
    x: (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0),
    y: (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0),
  };
}

/** True if the key was pressed since the last frame; consumes it. */
export function wasPressed(input, key) {
  if (!input.pressed.has(key)) return false;
  input.pressed.delete(key);
  return true;
}

/** Take the pending click, if any, and clear it. */
export function takeClick(input) {
  const click = input.click;
  input.click = null;
  return click;
}
