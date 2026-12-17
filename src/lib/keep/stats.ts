/** Progression series built only from recorded Chronicle entries (never filled in or interpolated). */
import type { ChronEvent } from './types';

export type Range = 7 | 30 | 90 | 0;
export interface Point { t: number; v: number }

export function series(list: ChronEvent[], kind: 'citadel' | 'power', range: Range, now: number): Point[] {
  const from = range ? now - range * 86_400_000 : 0;
  return list.filter((e) => e.kind === kind && e.to !== undefined && Date.parse(e.at) >= from)
    .map((e) => ({ t: Date.parse(e.at), v: e.to! })).sort((a, b) => a.t - b.t);
}

/** Heroes added over time: running count of "joined" entries since tracking began (not the full roster size). */
export function heroGrowth(list: ChronEvent[], range: Range, now: number): Point[] {
  const from = range ? now - range * 86_400_000 : 0;
  const joins = list.filter((e) => e.kind === 'hero').map((e) => Date.parse(e.at)).sort((a, b) => a - b);
  let n = 0; const out: Point[] = [];
  for (const t of joins) { n++; if (t >= from) out.push({ t, v: n }); }
  return out;
}

/** A chart needs at least two recorded points. */
export const chartable = (p: Point[]) => p.length >= 2;
