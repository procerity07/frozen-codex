import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { GameEvent } from '@/types/game';
import { dailyResetTimes, utcReminderTimes, weeklyTriggers, type Reminder } from '@/lib/reminders';
import { upcomingStarts, type AllianceTime } from '@/lib/allianceTimes';
import { todayThemes, upcomingEventStarts, type Anchors } from '@/lib/schedule';
import { utcDayOfWeek } from '@/lib/time';
import { cycleDays } from '@/data/seed';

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

const tag = (eventId: string, day: string) => `evt:${eventId}:${day}`;

/**
 * Alarms `leadMinutes` before each real start in the next 4 weeks. One-off dated alarms (not weekly repeats), so
 * events that only run in Ace Lord or Realm Expedition weeks, or in one week of the 4-week rotation, never ring in
 * the wrong week. They are topped up each time the app opens (refreshAlarms).
 */
export async function scheduleEventAlarm(event: GameEvent, leadMinutes: number, anchors: Anchors): Promise<number> {
  await cancelEventAlarm(event.id);
  const now = new Date();
  const starts = upcomingEventStarts(event, now, anchors, 28).filter((d) => d.getTime() - leadMinutes * 60_000 > now.getTime() + 30_000).slice(0, 12);
  for (const start of starts) {
    await Notifications.scheduleNotificationAsync({
      identifier: `evt:${event.id}:d${start.getTime()}`,
      content: { title: event.name, body: `Starts in ${leadMinutes} min (${event.startUtc} UTC). ${event.summary}`, data: { eventId: event.id } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(start.getTime() - leadMinutes * 60_000), channelId: CHANNEL },
    });
  }
  return starts.length;
}

/**
 * Re-schedules every one-off alarm for the coming weeks: event alarms (at the alliance's time when one is set),
 * reminders, the daily reset alarm, theme tips and ending-soon alerts. Called when the app starts, when it
 * comes back to the front (at most once a day), and when the lead time changes.
 */
export async function refreshAlarms(events: GameEvent[], st: { alarms: Record<string, boolean>; alarmLeadMinutes: number; allianceTimes: Record<string, AllianceTime>; reminders: Reminder[] } & Anchors): Promise<void> {
  const a: Anchors = { aceLordAnchorWeek: st.aceLordAnchorWeek, rotationAnchorWeek: st.rotationAnchorWeek };
  const cur = await Notifications.getPermissionsAsync();
  if (!cur.granted) return;
  for (const r of st.reminders) if (r.enabled) await scheduleReminder(r).catch(() => undefined);
  for (const e of events) {
    if (!st.alarms[e.id]) continue;
    const at = st.allianceTimes[e.id];
    await (at ? scheduleAllianceEventAlarm(e, at, st.alarmLeadMinutes, a) : scheduleEventAlarm(e, st.alarmLeadMinutes, a)).catch(() => undefined);
  }
  if (st.alarms['daily-reset']) await scheduleDailyReset(true, st.alarmLeadMinutes).catch(() => undefined);
  if (st.alarms['theme-tips']) await scheduleThemeTips(true, a, events).catch(() => undefined);
  if (st.alarms['ending-soon']) await scheduleEndingSoon(true, events).catch(() => undefined);
}

export async function cancelEventAlarm(eventId: string): Promise<void> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((r) => r.identifier.startsWith(`evt:${eventId}:`)).map((r) => Notifications.cancelScheduledNotificationAsync(r.identifier)));
}

/** One-shot cooldown alarm (Instant Output etc). */
export async function scheduleCooldown(id: string, title: string, seconds: number): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(`cd:${id}`).catch(() => undefined);
  await Notifications.scheduleNotificationAsync({
    identifier: `cd:${id}`,
    content: { title, body: 'Cooldown finished — ready to claim.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: Math.max(60, Math.round(seconds)), channelId: CHANNEL },
  });
}

/**
 * Daily reset alarms as one-off dated notifications at an exact UTC moment (00:00 UTC minus the lead time)
 * for the next 14 days. A repeating local-time alarm would drift by an hour when the phone's clocks change.
 * Topped up by refreshAlarms when the app opens and when it comes back to the front.
 */
export async function scheduleDailyReset(on: boolean, leadMinutes: number): Promise<number> {
  await Notifications.cancelScheduledNotificationAsync('daily-reset').catch(() => undefined); // older repeating alarm
  await cancelPrefix('reset:');
  if (!on) return 0;
  const times = dailyResetTimes(new Date(), leadMinutes, 14);
  for (const at of times) {
    await Notifications.scheduleNotificationAsync({
      identifier: `reset:${at.toISOString().slice(0, 16)}`,
      content: { title: 'Daily reset soon', body: `00:00 UTC reset in ${leadMinutes} min. Finish your dailies on every castle.` },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
  }
  return times.length;
}

const remTag = (id: string) => `rem:${id}:`;

/** Cancels every scheduled notification of one user reminder. */
export async function cancelReminder(id: string): Promise<void> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((r) => r.identifier.startsWith(remTag(id))).map((r) => Notifications.cancelScheduledNotificationAsync(r.identifier)));
}

/**
 * (Re)schedules a user reminder. Local-time reminders repeat weekly in the phone's time. Game-time (UTC)
 * reminders are one-off dated notifications for the next 14 days, so they stay on the UTC time when the
 * phone's clocks change; refreshAlarms tops them up. Returns how many were set.
 */
export async function scheduleReminder(r: Reminder): Promise<number> {
  await cancelReminder(r.id);
  if (!r.enabled) return 0;
  if (r.zone === 'utc') {
    const times = utcReminderTimes(r, new Date(), 14);
    for (const at of times) {
      await Notifications.scheduleNotificationAsync({
        identifier: `${remTag(r.id)}d${at.getTime()}`,
        content: { title: r.title || 'Frozen Codex reminder', body: `Your reminder (${r.time} UTC).` },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
      });
    }
    return times.length;
  }
  const triggers = weeklyTriggers(r);
  for (const t of triggers) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${remTag(r.id)}${t.weekday}-${t.hour}-${t.minute}`,
      content: { title: r.title || 'Frozen Codex reminder', body: `Your reminder (${r.time} local).` },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: t.weekday, hour: t.hour, minute: t.minute, channelId: CHANNEL },
    });
  }
  return triggers.length;
}

/**
 * Alarms for an event at your alliance's chosen time. Uses one-off alarms for the next few weeks
 * (so alternating weekly times work); they are refreshed each time the app opens.
 */
export async function scheduleAllianceEventAlarm(event: GameEvent, at: AllianceTime, leadMinutes: number, anchors: Anchors): Promise<number> {
  await cancelEventAlarm(event.id);
  const now = new Date();
  const starts = upcomingStarts(event, at, now, anchors, 28).filter((d) => d.getTime() - leadMinutes * 60_000 > now.getTime() + 30_000).slice(0, 12);
  for (const start of starts) {
    const local = `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`;
    await Notifications.scheduleNotificationAsync({
      identifier: `evt:${event.id}:a${start.getTime()}`,
      content: { title: event.name, body: `Starts in ${leadMinutes} min (your alliance's time, ${local} your time).`, data: { eventId: event.id } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(start.getTime() - leadMinutes * 60_000), channelId: CHANNEL },
    });
  }
  return starts.length;
}

/** Cancels every scheduled notification whose id starts with the prefix. */
async function cancelPrefix(prefix: string): Promise<void> {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((r) => r.identifier.startsWith(prefix)).map((r) => Notifications.cancelScheduledNotificationAsync(r.identifier)));
}

/**
 * "Tomorrow's theme" heads-up, 2 hours before each daily reset, for the next 10 days.
 * One-off alarms, topped up each time the app opens.
 */
export async function scheduleThemeTips(on: boolean, anchors: Anchors, events: GameEvent[]): Promise<number> {
  await cancelPrefix('tip:');
  if (!on) return 0;
  const now = Date.now();
  let n = 0;
  for (let i = 1; i <= 10; i++) {
    const t = new Date(now); const day = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + i));
    const at = new Date(day.getTime() - 2 * 3_600_000);
    if (at.getTime() < now + 60_000) continue;
    const themes = todayThemes(day, anchors, events);
    const main = themes.find((x) => x.eventId === 'ace-lord' || x.eventId === 'arms-race');
    if (!main) continue;
    const dn = utcDayOfWeek(day);
    const scoring = cycleDays.find((c) => c.eventId === main.eventId)?.days.find((x) => x.day === dn)?.scoring[0];
    const extra = themes.filter((x) => x !== main).map((x) => x.theme);
    await Notifications.scheduleNotificationAsync({
      identifier: `tip:${day.toISOString().slice(0, 10)}`,
      content: { title: `After reset: ${main.label}, ${main.theme}`, body: [scoring ? `Scores: ${scoring}` : '', extra.length ? `Also on: ${extra.join(', ')}.` : ''].filter(Boolean).join(' ') || 'Plan what to save for it.', data: { eventId: main.eventId } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
    n++;
  }
  return n;
}

/** "Ends in 6 hours" for limited-time events (those with dates). One-off alarms, topped up on app open. */
export async function scheduleEndingSoon(on: boolean, events: GameEvent[]): Promise<number> {
  await cancelPrefix('end:');
  if (!on) return 0;
  const now = Date.now();
  let n = 0;
  for (const e of events) {
    if (!e.window) continue;
    const end = Date.parse(`${e.window.until}T00:00:00Z`);
    const at = end - 6 * 3_600_000;
    if (at < now + 60_000 || at > now + 30 * 86_400_000) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: `end:${e.id}`,
      content: { title: `${e.name} ends in 6 hours`, body: 'Claim any rewards and use up its event items before it closes.', data: { eventId: e.id } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: CHANNEL },
    });
    n++;
  }
  return n;
}
