/*
 * Notification plan: the single source of truth for which notifications should exist on the phone.
 * Pure functions (no React Native), so they are testable in Node. The notification service compares this
 * plan with what is actually scheduled, cancels what should not be there and adds what is missing.
 */
import type { GameEvent } from '@/types/game';
import { cycleDays } from '@/data/seed';
import { upcomingStarts, type AllianceTime } from '@/lib/allianceTimes';
import { dailyResetTimes, utcReminderTimes, weeklyTriggers, type Reminder } from '@/lib/reminders';
import { todayThemes, upcomingEventStarts, type Anchors } from '@/lib/schedule';
import { utcDayOfWeek } from '@/lib/time';
import { planStrategy } from '@/lib/strategy/notify';
import type { StrategySettings } from '@/lib/strategy/types';

export type PlannedTrigger = { kind: 'date'; at: number } | { kind: 'weekly'; weekday: number; hour: number; minute: number };
export interface PlannedNotification {
  id: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  trigger: PlannedTrigger;
}

/** Id prefixes the manager owns. Anything scheduled under these and not in the plan is removed. */
export const MANAGED_PREFIXES = ['evt:', 'reset:', 'rem:', 'tip:', 'end:', 'daily-reset', 'strat:'] as const;
export const isManaged = (id: string) => MANAGED_PREFIXES.some((p) => id.startsWith(p));

/** A fingerprint of what a notification says and when it rings; a scheduled one with a different fingerprint is replaced. */
export function signature(n: PlannedNotification): string {
  const t = n.trigger.kind === 'date' ? `d${n.trigger.at}` : `w${n.trigger.weekday}-${n.trigger.hour}-${n.trigger.minute}`;
  return `${t}|${n.title}|${n.body}`;
}

export interface PlanState extends Anchors {
  alarms: Record<string, boolean>;
  alarmLeadMinutes: number;
  allianceTimes: Record<string, AllianceTime>;
  reminders: Reminder[];
  /** Personal Strategy settings of the active profile (optional strategy notifications). */
  strategy?: Partial<StrategySettings> | null;
  /** Whether the player confirmed which event week it is. When explicitly false, week-based strategy notifications are not sent as facts. */
  cycleConfirmed?: boolean;
}

const EVENT_DAYS = 28;
const MAX_PER_EVENT = 12;
const RESET_DAYS = 14;
const REMINDER_DAYS = 14;

/** Alarms for one event: `lead` minutes before each real start in the next 4 weeks, at the alliance's time when set. */
export function planEventAlarm(e: GameEvent, st: PlanState, now: Date): PlannedNotification[] {
  if (!st.alarms[e.id]) return [];
  const lead = st.alarmLeadMinutes;
  const at = st.allianceTimes[e.id];
  const starts = (at ? upcomingStarts(e, at, now, st, EVENT_DAYS) : upcomingEventStarts(e, now, st, EVENT_DAYS))
    .filter((d) => d.getTime() - lead * 60_000 > now.getTime() + 30_000)
    .slice(0, MAX_PER_EVENT);
  return starts.map((start) => {
    const local = `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`;
    return {
      id: `evt:${e.id}:${at ? 'a' : 'd'}${start.getTime()}`,
      title: e.name,
      body: at ? `Starts in ${lead} min (your alliance's time, ${local} your time).` : `Starts in ${lead} min (${e.startUtc} UTC). ${e.summary}`,
      data: { eventId: e.id },
      trigger: { kind: 'date', at: start.getTime() - lead * 60_000 },
    };
  });
}

export function planDailyReset(st: PlanState, now: Date): PlannedNotification[] {
  if (!st.alarms['daily-reset']) return [];
  const lead = st.alarmLeadMinutes;
  return dailyResetTimes(now, lead, RESET_DAYS).map((at) => ({
    id: `reset:${at.toISOString().slice(0, 16)}`,
    title: 'Daily reset soon',
    body: `00:00 UTC reset in ${lead} min. Finish your dailies on every castle.`,
    trigger: { kind: 'date', at: at.getTime() },
  }));
}

/** Game-time (UTC) reminders: dated UTC notifications. Local-time reminders: weekly repeats in the phone's time. */
export function planReminder(r: Reminder, now: Date): PlannedNotification[] {
  if (!r.enabled) return [];
  const title = r.title || 'Frozen Codex reminder';
  if (r.zone === 'utc') {
    return utcReminderTimes(r, now, REMINDER_DAYS).map((at) => ({ id: `rem:${r.id}:d${at.getTime()}`, title, body: `Your reminder (${r.time} UTC).`, trigger: { kind: 'date', at: at.getTime() } }));
  }
  return weeklyTriggers(r, now).map((t) => ({ id: `rem:${r.id}:${t.weekday}-${t.hour}-${t.minute}`, title, body: `Your reminder (${r.time} local).`, trigger: { kind: 'weekly', ...t } }));
}

/** "Tomorrow's theme" heads-up, 2 hours before each daily reset, for the next 10 days. */
export function planThemeTips(st: PlanState, events: GameEvent[], now: Date): PlannedNotification[] {
  if (!st.alarms['theme-tips']) return [];
  const out: PlannedNotification[] = [];
  for (let i = 1; i <= 10; i++) {
    const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + i));
    const at = day.getTime() - 2 * 3_600_000;
    if (at < now.getTime() + 60_000) continue;
    const themes = todayThemes(day, st, events);
    const main = themes.find((x) => x.eventId === 'ace-lord' || x.eventId === 'arms-race');
    if (!main) continue;
    const scoring = cycleDays.find((c) => c.eventId === main.eventId)?.days.find((x) => x.day === utcDayOfWeek(day))?.scoring[0];
    const extra = themes.filter((x) => x !== main).map((x) => x.theme);
    out.push({
      id: `tip:${day.toISOString().slice(0, 10)}`,
      title: `After reset: ${main.label}, ${main.theme}`,
      body: [scoring ? `Scores: ${scoring}` : '', extra.length ? `Also on: ${extra.join(', ')}.` : ''].filter(Boolean).join(' ') || 'Plan what to save for it.',
      data: { eventId: main.eventId },
      trigger: { kind: 'date', at },
    });
  }
  return out;
}

/** "Ends in 6 hours" for limited-time events (those with dates) ending in the next 30 days. */
export function planEndingSoon(st: PlanState, events: GameEvent[], now: Date): PlannedNotification[] {
  if (!st.alarms['ending-soon']) return [];
  const out: PlannedNotification[] = [];
  for (const e of events) {
    if (!e.window) continue;
    const at = Date.parse(`${e.window.until}T00:00:00Z`) - 6 * 3_600_000;
    if (at < now.getTime() + 60_000 || at > now.getTime() + 30 * 86_400_000) continue;
    out.push({ id: `end:${e.id}`, title: `${e.name} ends in 6 hours`, body: 'Claim any rewards and use up its event items before it closes.', data: { eventId: e.id }, trigger: { kind: 'date', at } });
  }
  return out;
}

/** Every notification that should exist right now. */
export function planAll(events: GameEvent[], st: PlanState, now: Date): PlannedNotification[] {
  return [
    ...events.flatMap((e) => planEventAlarm(e, st, now)),
    ...planDailyReset(st, now),
    ...st.reminders.flatMap((r) => planReminder(r, now)),
    ...planThemeTips(st, events, now),
    ...planEndingSoon(st, events, now),
    ...planStrategy(st.strategy, st, events, now),
  ];
}

export interface ScheduledInfo { id: string; sig?: string }

/** What to change on the phone: cancel managed notifications not in the plan (or changed), add the missing ones. */
export function diffPlan(plan: PlannedNotification[], scheduled: ScheduledInfo[], scope: (id: string) => boolean = isManaged) {
  const want = new Map(plan.map((n) => [n.id, n]));
  const have = new Map(scheduled.filter((s) => scope(s.id)).map((s) => [s.id, s.sig]));
  const cancel = [...have.keys()].filter((id) => { const n = want.get(id); return !n || have.get(id) !== signature(n); });
  const add = plan.filter((n) => { const sig = have.get(n.id); return sig === undefined || sig !== signature(n) || cancel.includes(n.id); });
  return { cancel, add };
}
