/**
 * Royal Chronicle: entries come only from comparing the last confirmed snapshot with the current data, so rendering,
 * re-syncing the same data, or importing a backup the first time never floods the history. The very first snapshot of
 * a profile records nothing (no invented past). Lower values are recorded as corrections.
 */
import type { ChronEvent, KeepSnapshot } from './types';

export const CHRONICLE_MAX = 500;
export interface SnapInput { citadel: number | null; buildings: Record<string, number> | undefined; roster: Record<string, { stars: number; enhancement: number }>; power: number | null; goalsDone: string[] }

export function takeSnapshot(i: SnapInput): KeepSnapshot {
  const heroes: KeepSnapshot['heroes'] = {};
  for (const [id, e] of Object.entries(i.roster)) heroes[id] = { s: e.stars, e: e.enhancement };
  return { citadel: i.citadel, buildings: { ...(i.buildings ?? {}) }, heroes, power: i.power, goalsDone: [...i.goalsDone].sort() };
}

const MILESTONE_BUILDINGS = 5; // building levels are recorded every 5 levels and at the levels a goal targets
const POWER_STEP = 1_000_000;

export function diffSnapshots(prev: KeepSnapshot | null, next: KeepSnapshot, ctx: { names: Record<string, string>; heroNames: Record<string, string>; goalNames: Record<string, string>; now: string }): ChronEvent[] {
  if (!prev) return [];
  const out: ChronEvent[] = []; const t = ctx.now;
  const ev = (e: Omit<ChronEvent, 'id' | 'at'>) => out.push({ ...e, at: t, id: `${e.kind}:${e.ref ?? ''}:${e.from ?? ''}:${e.to ?? ''}:${t}` });
  if (next.citadel !== null && prev.citadel !== null && next.citadel !== prev.citadel) {
    const corr = next.citadel < prev.citadel;
    ev({ kind: 'citadel', from: prev.citadel, to: next.citadel, correction: corr, text: corr ? `Citadel corrected to ${next.citadel}` : `Citadel reached level ${next.citadel}`, href: '/tools/citadel' });
  }
  for (const [id, lv] of Object.entries(next.buildings)) {
    const was = prev.buildings[id];
    if (was === undefined || was === lv) continue;
    const name = ctx.names[id] ?? id;
    if (lv < was) { ev({ kind: 'building', ref: id, from: was, to: lv, correction: true, text: `${name} corrected to Lv. ${lv}`, href: '/tools/buildings' }); continue; }
    const crossed = Math.floor(lv / MILESTONE_BUILDINGS) > Math.floor(was / MILESTONE_BUILDINGS);
    if (crossed) ev({ kind: 'building', ref: id, from: was, to: lv, text: `${name} reached Lv. ${lv}`, href: '/tools/buildings' });
  }
  for (const [id, h] of Object.entries(next.heroes)) {
    const was = prev.heroes[id]; const name = ctx.heroNames[id] ?? id;
    if (!was) { ev({ kind: 'hero', ref: id, text: `${name} joined your heroes`, href: `/hero/${id}` }); continue; }
    if (h.s !== was.s) ev({ kind: 'hero-stars', ref: id, from: was.s, to: h.s, correction: h.s < was.s, text: h.s < was.s ? `${name} corrected to ${h.s}★` : `${name} reached ${h.s}★`, href: `/hero/${id}` });
    else if (h.e > was.e) ev({ kind: 'hero-enh', ref: id, from: was.e, to: h.e, text: `${name} enhanced to +${h.e}`, href: `/hero/${id}` });
  }
  if (next.power !== null && prev.power !== null && Math.floor(next.power / POWER_STEP) > Math.floor(prev.power / POWER_STEP)) {
    ev({ kind: 'power', from: prev.power, to: next.power, text: `Power passed ${Math.floor(next.power / POWER_STEP)}M` });
  }
  for (const g of next.goalsDone) if (!prev.goalsDone.includes(g)) ev({ kind: 'goal', ref: g, text: `Goal completed: ${ctx.goalNames[g] ?? g}` });
  return out;
}

/** The same step reached twice: two linked devices can each notice one change. */
export function sameStep(a: ChronEvent, b: ChronEvent): boolean {
  if (a.kind !== b.kind || a.ref !== b.ref || !!a.correction !== !!b.correction) return false;
  const step = a.kind === 'power' ? POWER_STEP : a.kind === 'building' && !a.correction ? MILESTONE_BUILDINGS : 1;
  return Math.floor((a.to ?? 0) / step) === Math.floor((b.to ?? 0) / step);
}
const about = (e: ChronEvent) => `${e.kind}:${e.ref ?? ''}`;

/** New entries that the latest entry about the same thing doesn't already cover (it may have come from a linked device). */
export function notYetRecorded(list: ChronEvent[], add: ChronEvent[]): ChronEvent[] {
  return add.filter((e) => { const last = list.find((x) => about(x) === about(e)); return !last || !sameStep(last, e); });
}

/** Entries from linked devices as one history: newest first, one entry where both noticed the same change within the hour. */
export function mergeChronicle(list: ChronEvent[]): ChronEvent[] {
  const out: ChronEvent[] = []; const last = new Map<string, ChronEvent>();
  for (const e of [...list].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : 1))) {
    const was = last.get(about(e));
    if (was && sameStep(was, e) && Date.parse(e.at) - Date.parse(was.at) < 3_600_000) continue;
    last.set(about(e), e); out.push(e);
  }
  return out.reverse().slice(0, CHRONICLE_MAX);
}

/** Adds entries newest first, skipping any id already present, capped at CHRONICLE_MAX. */
export function appendChronicle(list: ChronEvent[], add: ChronEvent[]): ChronEvent[] {
  if (!add.length) return list;
  const ids = new Set(list.map((e) => e.id));
  return [...add.filter((e) => !ids.has(e.id)).reverse(), ...list].slice(0, CHRONICLE_MAX);
}

/** Groups entries by UTC date (newest first) for the timeline. */
export function groupByDay(list: ChronEvent[]): { day: string; items: ChronEvent[] }[] {
  const m = new Map<string, ChronEvent[]>();
  for (const e of list) { const d = e.at.slice(0, 10); m.set(d, [...(m.get(d) ?? []), e]); }
  return [...m.entries()].map(([day, items]) => ({ day, items }));
}
