import type { GameEvent, RoyalArmsRaceSlot, Weekday } from '@/types/game';
import { cycleDays, events as allEvents, royalArmsRace } from '@/data/seed';
import { cycleForDate, rotationWeek, royalSlot, utcDayOfWeek, utcWeekday } from './time';

export interface Anchors { aceLordAnchorWeek: number; rotationAnchorWeek: number }

/** True when a scheduled event is live on the given UTC date. */
export function isEventOn(e: GameEvent, d: Date, a: Anchors, weekday: Weekday = utcWeekday(d)): boolean {
  if (e.window) { const k = d.toISOString().slice(0, 10); return k >= e.window.from && k < e.window.until; }
  if (!e.days.includes(weekday)) return false;
  const cycle = cycleForDate(d, a.aceLordAnchorWeek);
  if (e.cycleWeek !== 'Both' && e.cycleWeek !== 'Random' && e.cycleWeek !== cycle) return false;
  if (e.rotationWeek && rotationWeek(d, a.rotationAnchorWeek) !== e.rotationWeek) return false;
  return true;
}

export function eventsOn(events: GameEvent[], d: Date, a: Anchors): GameEvent[] {
  return events.filter((e) => isEventOn(e, d, a));
}

export function todayThemes(d: Date, a: Anchors): { label: string; theme: string; eventId: string }[] {
  const cycle = cycleForDate(d, a.aceLordAnchorWeek);
  const day = utcDayOfWeek(d);
  const pick = (id: string) => cycleDays.find((c) => c.eventId === id)?.days.find((x) => x.day === day);
  const out: { label: string; theme: string; eventId: string }[] = [];
  if (cycle === 'Ace Lord') {
    const al = pick('ace-lord');
    if (al) out.push({ label: `Ace Lord · Day ${day}`, theme: al.theme, eventId: 'ace-lord' });
  } else {
    const ar = pick('arms-race');
    if (ar) out.push({ label: `Arms Race · Day ${day}`, theme: ar.theme, eventId: 'arms-race' });
  }
  // Daily mini-events that run inside the cycle (e.g. Curio on Tuesday of Ace Lord weeks).
  for (const e of allEvents) {
    if (e.category === 'Core Cycle' && e.id !== 'ace-lord' && e.id !== 'arms-race' && isEventOn(e, d, a)) {
      out.push({ label: 'Daily event', theme: e.name.replace(' (Event)', ''), eventId: e.id });
    }
  }
  return out;
}

/** A 14-day calendar starting at the Monday of the current week. */
export function twoWeekCalendar(start: Date, events: GameEvent[], a: Anchors) {
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date(start.getTime() + i * 86_400_000);
    return { date: d, cycle: cycleForDate(d, a.aceLordAnchorWeek), rotation: rotationWeek(d, a.rotationAnchorWeek), themes: todayThemes(d, a), events: eventsOn(events, d, a) };
  });
}

/**
 * The event's real start times (UTC date + startUtc) from `now` over the next `days` days, using isEventOn,
 * so Ace Lord / Realm Expedition weeks, the 4-week rotation and dated festival windows are respected.
 * A festival window gives its first day only (or its listed weekdays, when it has some).
 */
export function upcomingEventStarts(e: GameEvent, now: Date, a: Anchors, days = 28): Date[] {
  const m = /^(\d{1,2}):(\d{2})$/.exec(e.startUtc ?? '');
  if (!m) return [];
  const out: Date[] = [];
  const day0 = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  for (let i = 0; i <= days; i++) {
    const d = new Date(day0 + i * 86_400_000);
    if (!isEventOn(e, d, a)) continue;
    if (e.window && (e.days.length ? !e.days.includes(utcWeekday(d)) : d.toISOString().slice(0, 10) !== e.window.from)) continue;
    const start = new Date(d.getTime() + (Number(m[1]) * 60 + Number(m[2])) * 60_000);
    if (start.getTime() > now.getTime()) out.push(start);
  }
  return out;
}

/**
 * Royal Arms Race: the one place its days and slots are worked out. Days come from the event entry
 * (Thu–Sat, from the in-game Event Schedule; see GAME_DATA_AUDIT.md), slot times and themes from cycles.ts.
 */
export const ROYAL_ARMS_RACE_ID = 'royal-arms-race';
export const royalArmsRaceDays = (): Weekday[] => allEvents.find((e) => e.id === ROYAL_ARMS_RACE_ID)?.days ?? [];
export const isRoyalArmsRaceDay = (d: Date) => royalArmsRaceDays().includes(utcWeekday(d));
/** The slot running now (with its UTC start and possible themes), or null on days it does not run. */
export function royalArmsRaceNow(d: Date): (RoyalArmsRaceSlot & { slot: 1 | 2 | 3 }) | null {
  if (!isRoyalArmsRaceDay(d)) return null;
  const slot = royalSlot(d);
  const row = royalArmsRace.find((r) => r.slot === slot);
  return row ? { ...row, slot } : null;
}
