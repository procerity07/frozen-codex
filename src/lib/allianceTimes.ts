/** Event start times chosen by your alliance (pure logic, testable in Node). */
import type { GameEvent, Weekday } from '@/types/game';
import { isEventOn, type Anchors } from '@/lib/schedule';
import { utcWeekStart, weekIndex } from '@/lib/time';
import { normalizeTime, parseTime } from '@/lib/reminders';

export interface AllianceTime {
  /** "HH:MM". */
  time: string;
  /** Optional second time used on alternate weeks. */
  altTime?: string;
  /** Week index (Monday-based UTC weeks) that uses `time`; the weeks either side use `altTime`. */
  anchorWeek: number;
  zone: 'utc' | 'local';
  /** Days your alliance runs it on (game/UTC days). Omitted = the event's normal days. */
  days?: Weekday[];
  /** One planned run on a chosen date ("YYYY-MM-DD", in `zone`) at `dateTime` (or the usual time). */
  date?: string;
  dateTime?: string;
}

/** Events whose start time each alliance decides. */
export const ALLIANCE_TIMED_EVENTS = ['infernal-gate', 'undead-scourge', 'alliance-trial', 'alliance-party', 'shadow-expedition', 'fort-contest', 'alliance-defense', 'oblivion-war'] as const;
export const isAllianceTimed = (eventId: string) => (ALLIANCE_TIMED_EVENTS as readonly string[]).includes(eventId);

const DAY_MS = 86_400_000;

/** How many weeks lie between two runs: events of one cycle week run every second week, so swapping by calendar week would always give the same time. */
export function runEvery(ev: Pick<GameEvent, 'cycleWeek' | 'rotationWeek' | 'fortnight'>): number {
  return ev.rotationWeek ? 4 : ev.cycleWeek === 'Ace Lord' || ev.cycleWeek === 'Arms Race' || ev.fortnight ? 2 : 1;
}

/** The time that applies in the week containing `d`. `every` = weeks between runs (see runEvery). */
export function timeForWeek(at: AllianceTime, d: Date, every = 1): string {
  if (!at.altTime) return at.time;
  return (Math.floor((weekIndex(d) - at.anchorWeek) / every) % 2 + 2) % 2 === 0 ? at.time : at.altTime;
}

/** Which of the two times this week uses: 'A' (time) or 'B' (altTime). */
export const currentSlot = (at: AllianceTime, now: Date, every = 1): 'A' | 'B' => (at.altTime && timeForWeek(at, now, every) === at.altTime && at.altTime !== at.time ? 'B' : 'A');

/** Makes `slot` the time used in the week of `now`. */
export const anchorFor = (now: Date, slot: 'A' | 'B', every = 1) => weekIndex(now) + (slot === 'A' ? 0 : every);

const WD: Weekday[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function startAt(day: Date, hhmm: string, zone: AllianceTime['zone']): Date | null {
  const t = parseTime(hhmm);
  if (!t) return null;
  return zone === 'utc'
    ? new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), t[0], t[1]))
    : new Date(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), t[0], t[1]);
}

/** Start on a game (UTC) day. A local time falls on the local date whose moment lies in that game day: 19:00 in Los Angeles on game Tuesday is Monday evening there. */
function startOnGameDay(day: Date, hhmm: string, zone: AllianceTime['zone']): Date | null {
  if (zone === 'utc') return startAt(day, hhmm, zone);
  const iso = day.toISOString().slice(0, 10);
  for (const i of [0, -1, 1]) {
    const s = startAt(new Date(day.getTime() + i * DAY_MS), hhmm, zone);
    if (s && s.toISOString().slice(0, 10) === iso) return s;
  }
  return startAt(day, hhmm, zone);
}
/** The calendar date of a moment in the chosen zone ("YYYY-MM-DD"). */
export const isoIn = (d: Date, zone: AllianceTime['zone']) => (zone === 'utc' ? d.toISOString().slice(0, 10) : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);

/** Whether the event runs at all in the game week of `day`. An alliance picks its days, not the weeks. */
function runsInWeekOf(ev: GameEvent, day: Date, anchors: Anchors): boolean {
  if (!ev.days.length && !ev.window) return true;
  const monday = utcWeekStart(day).getTime() + DAY_MS / 2;
  return [0, 1, 2, 3, 4, 5, 6].some((i) => isEventOn(ev, new Date(monday + i * DAY_MS), anchors));
}

/** The planned one-off run, if one is set. */
export function plannedStart(at: AllianceTime): Date | null {
  const m = at.date && /^(\d{4})-(\d{2})-(\d{2})$/.exec(at.date);
  if (!m) return null;
  return startAt(new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12)), at.dateTime ?? at.time, at.zone);
}

/**
 * Upcoming start times of an event at the alliance's chosen time, within `days` days. Uses the alliance's own
 * days when set; a planned date replaces the regular run on that day.
 */
export function upcomingStarts(ev: GameEvent, at: AllianceTime, now: Date, anchors: Anchors, days = 42): Date[] {
  const out: Date[] = [];
  const every = runEvery(ev);
  const planned = plannedStart(at);
  const plannedDay = planned ? at.date : null;
  for (let i = -1; i <= days; i++) {
    const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i, 12));
    const on = at.days?.length ? at.days.includes(WD[day.getUTCDay()]!) && runsInWeekOf(ev, day, anchors) : isEventOn(ev, day, anchors);
    if (!on) continue;
    const start = startOnGameDay(day, timeForWeek(at, day, every), at.zone);
    if (start && plannedDay && isoIn(start, at.zone) === plannedDay) continue;
    if (start && start.getTime() >= now.getTime()) out.push(start);
  }
  if (planned && planned.getTime() >= now.getTime()) out.push(planned);
  // On a clock-change day two game days can point at the same local time.
  return out.sort((a, b) => a.getTime() - b.getTime()).filter((d, i, l) => d.getTime() !== l[i - 1]?.getTime());
}

/** The day whose time counts now: today for events that run every week, else the next regular run at that time. */
export function swapDay(ev: GameEvent, at: Pick<AllianceTime, 'time' | 'altTime' | 'zone' | 'days' | 'anchorWeek'>, now: Date, anchors: Anchors): Date {
  return runEvery(ev) === 1 ? now : upcomingStarts(ev, { time: at.time, altTime: at.altTime, zone: at.zone, days: at.days, anchorWeek: at.anchorWeek }, now, anchors)[0] ?? now;
}
/** The start time to show for an event now (see swapDay). */
export const timeNow = (ev: GameEvent, at: AllianceTime, now: Date, anchors: Anchors) => timeForWeek(at, swapDay(ev, at, now, anchors), runEvery(ev));

/** Validates user input; null when the main time is invalid. A blank or invalid second time turns alternation off. */
export function cleanAllianceTime(raw: { time: string; altTime?: string; zone: AllianceTime['zone']; anchorWeek: number; days?: Weekday[]; date?: string; dateTime?: string }): AllianceTime | null {
  const time = normalizeTime(raw.time);
  if (!time) return null;
  const alt = raw.altTime ? normalizeTime(raw.altTime) : null;
  const days = (raw.days ?? []).filter((d) => WD.includes(d));
  const date = raw.date && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : undefined;
  const dateTime = date && raw.dateTime ? normalizeTime(raw.dateTime) : null;
  return {
    time, ...(alt && alt !== time ? { altTime: alt } : {}), zone: raw.zone, anchorWeek: raw.anchorWeek,
    ...(days.length ? { days: WD.filter((d) => days.includes(d)) } : {}),
    ...(date ? { date } : {}), ...(dateTime ? { dateTime } : {}),
  };
}
