import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { GameEvent } from '@/types/game';
import type { Reminder } from '@/lib/reminders';
import type { AllianceTime } from '@/lib/allianceTimes';
import type { Anchors } from '@/lib/schedule';
import {
  diffPlan, isManaged, planAll, planDailyReset, planEndingSoon, planEventAlarm, planReminder, planThemeTips, signature,
  type PlannedNotification, type PlanState,
} from '@/lib/notificationPlan';

const CHANNEL = 'events';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
});

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Event alarms', importance: Notifications.AndroidImportance.HIGH, lightColor: '#38BDF8', vibrationPattern: [0, 200, 120, 200],
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

/* ----------------------------------------------------------------------------------------------
 * Notification manager. Every alarm the app owns (event alarms, daily reset, reminders, theme tips,
 * ending-soon alerts) goes through reconcile(): it compares the plan from lib/notificationPlan with what
 * is scheduled on the phone, cancels anything obsolete or changed, and schedules what is missing.
 * Cooldown alarms (cd:) are separate and untouched.
 * ---------------------------------------------------------------------------------------------- */

async function scheduledInfo() {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all.map((r) => ({ id: r.identifier, sig: typeof r.content.data?.sig === 'string' ? (r.content.data.sig as string) : undefined }));
}

async function schedule(n: PlannedNotification) {
  const trigger = n.trigger.kind === 'date'
    ? { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(n.trigger.at), channelId: CHANNEL } as const
    : { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: n.trigger.weekday, hour: n.trigger.hour, minute: n.trigger.minute, channelId: CHANNEL } as const;
  await Notifications.scheduleNotificationAsync({ identifier: n.id, content: { title: n.title, body: n.body, data: { ...n.data, sig: signature(n) } }, trigger });
}

/** Makes the phone match `plan` within `scope`. Throws if scheduling fails. Returns how many planned notifications exist. */
// One sync at a time: two running together could both read the old list and schedule the same alarm twice.
let queue: Promise<unknown> = Promise.resolve();
function reconcile(plan: PlannedNotification[], scope: (id: string) => boolean): Promise<number> {
  const run = queue.then(async () => {
    const { cancel, add } = diffPlan(plan, await scheduledInfo(), scope);
    await Promise.all(cancel.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
    for (const n of add) await schedule(n);
    return plan.length;
  });
  queue = run.catch(() => undefined);
  return run;
}

const prefix = (p: string) => (id: string) => id.startsWith(p);
type FullState = PlanState;
const stateFor = (a: Anchors, part: Partial<PlanState>): PlanState => ({ alarms: {}, alarmLeadMinutes: 10, allianceTimes: {}, reminders: [], ...a, ...part });

/**
 * Reconciles every managed alarm with the current settings and live events: removes obsolete ones (turned off,
 * changed lead time, old repeating alarms) and tops up the dated ones. Called when the app starts, when it comes
 * back to the front (at most once a day), when the lead time changes and after a data update.
 */
export async function refreshAlarms(events: GameEvent[], st: FullState): Promise<number> {
  const cur = await Notifications.getPermissionsAsync();
  if (!cur.granted) return 0;
  return reconcile(planAll(events, st, new Date()), isManaged);
}

/** Alarms for one event at its normal start time. Returns how many were scheduled (0 = no start in the next 4 weeks). */
export async function scheduleEventAlarm(event: GameEvent, leadMinutes: number, anchors: Anchors): Promise<number> {
  return reconcile(planEventAlarm(event, stateFor(anchors, { alarms: { [event.id]: true }, alarmLeadMinutes: leadMinutes }), new Date()), prefix(`evt:${event.id}:`));
}

/** Alarms for one event at the alliance's chosen time (one-off alarms, so alternating weekly times work). */
export async function scheduleAllianceEventAlarm(event: GameEvent, at: AllianceTime, leadMinutes: number, anchors: Anchors): Promise<number> {
  return reconcile(planEventAlarm(event, stateFor(anchors, { alarms: { [event.id]: true }, alarmLeadMinutes: leadMinutes, allianceTimes: { [event.id]: at } }), new Date()), prefix(`evt:${event.id}:`));
}

export async function cancelEventAlarm(eventId: string): Promise<void> {
  await reconcile([], prefix(`evt:${eventId}:`));
}

/** Daily reset alarms at an exact UTC moment (00:00 UTC minus the lead time) for the next 14 days. */
export async function scheduleDailyReset(on: boolean, leadMinutes: number): Promise<number> {
  const plan = planDailyReset(stateFor({ aceLordAnchorWeek: 0, rotationAnchorWeek: 0 }, { alarms: { 'daily-reset': on }, alarmLeadMinutes: leadMinutes }), new Date());
  return reconcile(plan, (id) => id.startsWith('reset:') || id === 'daily-reset');
}

/** A user reminder: dated UTC alarms for game-time reminders, weekly repeats for local-time ones. */
export async function scheduleReminder(r: Reminder): Promise<number> {
  return reconcile(planReminder(r, new Date()), prefix(`rem:${r.id}:`));
}

export async function cancelReminder(id: string): Promise<void> {
  await reconcile([], prefix(`rem:${id}:`));
}

export async function scheduleThemeTips(on: boolean, anchors: Anchors, events: GameEvent[]): Promise<number> {
  return reconcile(planThemeTips(stateFor(anchors, { alarms: { 'theme-tips': on } }), events, new Date()), prefix('tip:'));
}

export async function scheduleEndingSoon(on: boolean, events: GameEvent[]): Promise<number> {
  return reconcile(planEndingSoon(stateFor({ aceLordAnchorWeek: 0, rotationAnchorWeek: 0 }, { alarms: { 'ending-soon': on } }), events, new Date()), prefix('end:'));
}

/** One-shot cooldown alarm (Instant Output etc). Not managed by the plan. */
export async function scheduleCooldown(id: string, title: string, seconds: number): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(`cd:${id}`).catch(() => undefined);
  await Notifications.scheduleNotificationAsync({
    identifier: `cd:${id}`,
    content: { title, body: 'Cooldown finished — ready to claim.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(60, Math.round(seconds)), channelId: CHANNEL },
  });
}
