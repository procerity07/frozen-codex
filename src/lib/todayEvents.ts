/** Today's events for the Command page: when each starts (alliance time if set) and whether it is live. */
import type { GameEvent } from '@/types/game';
import { eventsOn, type Anchors } from '@/lib/schedule';
import { isAllianceTimed, upcomingStarts, type AllianceTime } from '@/lib/allianceTimes';
import { parseTime } from '@/lib/reminders';

export type TodayStatus = 'live' | 'upcoming' | 'ended';
export interface TodayRow { ev: GameEvent; start: Date; end: Date; status: TodayStatus; allianceTime: boolean }

const DAY = 86_400_000;

export function todayEventRows(events: GameEvent[], now: Date, anchors: Anchors, allianceTimes: Record<string, AllianceTime>): TodayRow[] {
  const dayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const yesterday = new Date(dayStart - DAY / 2);
  const rows: TodayRow[] = [];
  const seen = new Set<string>();
  const add = (ev: GameEvent, start: Date, allianceTime: boolean) => {
    let end = new Date(start.getTime() + Math.max(0.25, ev.durationHours || 1) * 3_600_000);
    // Limited-time events run from their first day to their end date (00:00 UTC).
    if (ev.window) {
      const s0 = Date.parse(ev.window.from + 'T00:00:00Z'); const e0 = Date.parse(ev.window.until + 'T00:00:00Z');
      const status: TodayStatus = now.getTime() < s0 ? 'upcoming' : now.getTime() < e0 ? 'live' : 'ended';
      rows.push({ ev, start: new Date(s0), end: new Date(e0), status, allianceTime });
      seen.add(ev.id);
      return;
    }
    // Multi-day events: the run ends at the end of the last consecutive day it is on, not "today + full length".
    // A 24-hour event (e.g. one Elemental Seal a day) ends tonight even when it runs on the next day too.
    if (!allianceTime && (ev.durationHours || 0) > 24) {
      let d = 0;
      // Week-long events stop at the weekly reset; shorter runs (e.g. Scorching Front Sat–Mon) may cross it.
      const weekLong = ev.durationHours >= 168;
      const toSunday = weekLong ? 6 - (new Date(dayStart).getUTCDay() + 6) % 7 : 6;
      while (d < toSunday && eventsOn([ev], new Date(dayStart + (d + 1) * DAY + DAY / 2), anchors).length) d++;
      let back = 0;
      // Runs don't cross the weekly reset (Monday 00:00 UTC).
      const weekday = (new Date(dayStart).getUTCDay() + 6) % 7; // Mon = 0
      while (back < (weekLong ? weekday : 6) && eventsOn([ev], new Date(dayStart - (back + 1) * DAY + DAY / 2), anchors).length) back++;
      const runEnd = dayStart - back * DAY + ev.durationHours * 3_600_000;
      end = new Date(Math.min(dayStart + (d + 1) * DAY, Math.max(runEnd, dayStart + DAY)));
    }
    const status: TodayStatus = now < start ? 'upcoming' : now < end ? 'live' : 'ended';
    rows.push({ ev, start, end, status, allianceTime });
    seen.add(ev.id);
  };
  for (const ev of events) {
    if (ev.category === 'Core Cycle' && events.length > 1) continue;
    const at = isAllianceTimed(ev.id) ? allianceTimes[ev.id] : undefined;
    const lenMs = Math.max(0.25, ev.durationHours || 1) * 3_600_000;
    // A run that began yesterday and crosses midnight is still live (e.g. 12:00 to 10:00 the next day).
    const carried = (s: Date | undefined) => !ev.window && (ev.durationHours || 0) <= 24 && s && s.getTime() < dayStart && s.getTime() + lenMs > now.getTime();
    if (at) {
      // Alliance's own time (and days / planned date) decides whether it is on today.
      const starts = upcomingStarts(ev, at, new Date(dayStart - DAY), anchors, 3).sort((a, b) => a.getTime() - b.getTime());
      const prev = starts.filter((d) => d.getTime() < dayStart).pop();
      if (carried(prev)) { add(ev, prev!, true); continue; }
      const s = starts.find((d) => d.getTime() >= dayStart && d.getTime() < dayStart + DAY);
      if (s) add(ev, s, true);
      continue;
    }
    const t = parseTime(ev.startUtc) ?? [0, 0];
    const offset = (t[0] * 60 + t[1]) * 60_000;
    const prev = new Date(dayStart - DAY + offset);
    if (eventsOn([ev], yesterday, anchors).length && carried(prev)) { add(ev, prev, false); continue; }
    if (!eventsOn([ev], now, anchors).length) continue;
    add(ev, new Date(dayStart + offset), false);
  }
  const rank: Record<TodayStatus, number> = { live: 0, upcoming: 1, ended: 2 };
  return rows.sort((a, b) => rank[a.status] - rank[b.status] || a.start.getTime() - b.start.getTime());
}

/** The event's current run, or its next one within two weeks (uses your alliance's time if set). */
export function nextRun(ev: GameEvent, now: Date, anchors: Anchors, allianceTimes: Record<string, AllianceTime>): TodayRow | null {
  const today = todayEventRows([ev], now, anchors, allianceTimes).find((r) => r.status !== 'ended');
  if (today) return today;
  const dayStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  for (let i = 1; i <= 14; i++) {
    const r = todayEventRows([ev], new Date(dayStart + i * DAY), anchors, allianceTimes)[0];
    if (r) return { ...r, status: 'upcoming' };
  }
  return null;
}

export interface TodayGroups { live: TodayRow[]; soon: TodayRow[]; completed: TodayRow[] }

/**
 * Splits today's rows into Live now / Starting soon / Completed, each event once.
 * Starting soon is chronological. Completed leaves out rows whose end time is only an estimate,
 * so nothing is reported as over when we are not sure it is.
 */
export function groupToday(rows: TodayRow[], now: Date): TodayGroups {
  const t = now.getTime();
  const seen = new Set<string>();
  const g: TodayGroups = { live: [], soon: [], completed: [] };
  const status = (r: TodayRow): TodayStatus => (t < r.start.getTime() ? 'upcoming' : t < r.end.getTime() ? 'live' : 'ended');
  const order: TodayStatus[] = ['live', 'upcoming', 'ended'];
  for (const want of order) {
    for (const r of rows) {
      if (seen.has(r.ev.id) || status(r) !== want) continue;
      if (want === 'ended' && r.ev.confidence === 'estimate') continue;
      seen.add(r.ev.id);
      (want === 'live' ? g.live : want === 'upcoming' ? g.soon : g.completed).push({ ...r, status: want });
    }
  }
  g.soon.sort((a, b) => a.start.getTime() - b.start.getTime());
  return g;
}
