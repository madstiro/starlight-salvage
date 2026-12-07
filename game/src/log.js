// The discovery log: every scan and every dock is written down with the mission clock,
// so the run tells its own story in the panel on the right of the screen.
export function freshLog() {
  return { entries: [], clock: 0 };
}

/** Append one entry, keeping only the newest eight. */
export function logEntry(log, text) {
  const mm = String(Math.floor(log.clock / 60)).padStart(2, '0');
  const ss = String(Math.floor(log.clock % 60)).padStart(2, '0');
  log.entries.push({ time: `${mm}:${ss}`, text });
  if (log.entries.length > 8) log.entries.shift();
}

/** Advance the mission clock; called once per frame while playing. */
export function tickLog(log, dt) {
  log.clock += dt;
}
