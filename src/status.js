export const day = 86400000;
export const ok = (r) => r.code >= 200 && r.code < 300;
export function incidents(rows, now = Date.now()) {
  const events = [];
  let active;
  for (const r of rows) {
    if (active && r.time - active.last > 35 * 60000) active = null;
    if (ok(r)) {
      if (active) active.end = r.time;
      active = null;
    } else {
      if (!active) {
        active = { start: r.time, code: r.code };
        events.push(active);
      }
      active.last = r.time;
    }
  }
  if (active && now - active.last <= 35 * 60000) active.current = true;
  return events.reverse();
}
