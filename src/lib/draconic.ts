/** Draconic Stones: what the player recorded for each slot, plus lookups into the wiki tables (src/data/seed/draconicStones.ts). */
import { DRACONIC_SLOTS, DRACONIC_STATS, type DraconicQuality, type DraconicStatRow } from '@/data/seed/draconicStones';

export interface DraconicEntry { q?: DraconicQuality; lv?: number; st?: number }
/** Slot id -> what the player entered. A missing field means "not entered". */
export type DraconicStones = Record<string, DraconicEntry>;
export const DRACONIC_LIMITS = { level: 100 };
export const EMPTY_DRACONIC: DraconicStones = {};

/** Gold stars 1 to 5, then red stars: 6★ is the first red star. */
export const starLabel = (st: number) => (st <= 5 ? `${st}★` : `${st}★ (${st - 5} red)`);

export function statRow(q: DraconicQuality | undefined, lv: number | undefined, st: number | undefined): DraconicStatRow | undefined {
  if (!q || lv === undefined || st === undefined) return undefined;
  return DRACONIC_STATS[q]?.find((r) => r.level === lv && r.stars === st);
}

export const entered = (d: DraconicStones | undefined) => DRACONIC_SLOTS.filter((s) => d?.[s.id] && (d[s.id]!.q || d[s.id]!.lv !== undefined || d[s.id]!.st !== undefined)).length;

/** Applies a change to one slot; an entry with nothing left in it is removed. */
export function setSlot(d: DraconicStones | undefined, id: string, patch: Partial<Record<keyof DraconicEntry, DraconicEntry[keyof DraconicEntry] | undefined>>): DraconicStones {
  const next = { ...(d ?? {}) };
  const e = { ...(next[id] ?? {}), ...patch } as DraconicEntry;
  for (const k of ['q', 'lv', 'st'] as const) if (e[k] === undefined) delete e[k];
  if (Object.keys(e).length) next[id] = e; else delete next[id];
  return next;
}

/** Stone colour by quality, as in the game: Common green, Uncommon blue, Superb purple, Epic yellow, Legendary red. */
export const DRACONIC_QUALITY_COLOR: Record<DraconicQuality, string> = { Common: '#3DDC5B', Uncommon: '#3FA9FF', Superb: '#B26BFF', Epic: '#FFC21F', Legendary: '#EF4444' };
