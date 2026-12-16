import { useEffect, useState } from 'react';

/**
 * Shared clocks: every component asking for the same interval subscribes to one timer, so a screen with many
 * countdowns runs one interval per rate instead of one per countdown. Each subscriber re-renders on its own;
 * parents do not re-render.
 */
const clocks = new Map<number, { id: ReturnType<typeof setInterval>; subs: Set<(d: Date) => void> }>();

function subscribe(ms: number, fn: (d: Date) => void): () => void {
  let c = clocks.get(ms);
  if (!c) {
    const subs = new Set<(d: Date) => void>();
    c = { subs, id: setInterval(() => { const d = new Date(); subs.forEach((f) => f(d)); }, ms) };
    clocks.set(ms, c);
  }
  c.subs.add(fn);
  return () => {
    const cur = clocks.get(ms); if (!cur) return;
    cur.subs.delete(fn);
    if (!cur.subs.size) { clearInterval(cur.id); clocks.delete(ms); }
  };
}

/** Number of shared timers running (for tests). */
export const activeClockCount = () => clocks.size;

/** Re-renders every `intervalMs` with the current Date. */
export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => subscribe(intervalMs, setNow), [intervalMs]);
  return now;
}
