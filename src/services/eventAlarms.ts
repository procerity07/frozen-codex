import { Platform } from 'react-native';
import type { GameEvent } from '@/types/game';
import { showMessage } from '@/components/ui/showMessage';
import { useAppStore } from '@/store/useAppStore';
import { cancelEventAlarm, ensurePermission, scheduleAllianceEventAlarm, scheduleEventAlarm } from '@/services/notifications';

/**
 * The one place that decides how an event's alarm is scheduled. Every screen goes through here, so an alarm
 * always uses your alliance's time when you set one, and the event's normal start time otherwise.
 */
export async function applyEventAlarm(event: GameEvent): Promise<void> {
  const s = useAppStore.getState();
  if (!s.alarms[event.id]) { await cancelEventAlarm(event.id); return; }
  const anchors = { aceLordAnchorWeek: s.aceLordAnchorWeek, rotationAnchorWeek: s.rotationAnchorWeek };
  const at = s.allianceTimes[event.id];
  if (at) await scheduleAllianceEventAlarm(event, at, s.alarmLeadMinutes, anchors);
  else await scheduleEventAlarm(event, s.alarmLeadMinutes, anchors);
}

export type AlarmResult =
  | { ok: true }
  | { ok: false; reason: 'permission' | 'schedule'; title: string; message: string };

/**
 * Turns an event's alarm on or off. If the phone refuses permission or the notifications can't be
 * scheduled, the previous setting is put back and a failure (with a message to show) is returned,
 * so the app never shows an alarm as on when nothing is scheduled.
 */
export async function setEventAlarm(event: GameEvent, on: boolean): Promise<AlarmResult> {
  if (on && Platform.OS === 'web') {
    return { ok: false, reason: 'permission', title: 'Alarm not set', message: 'Event alarms work in the Frozen Codex phone app. The website cannot send them.' };
  }
  if (on) {
    const allowed = await ensurePermission().catch(() => false);
    if (!allowed) {
      return { ok: false, reason: 'permission', title: 'Alarm not set', message: 'Notifications are turned off for Frozen Codex. Allow them in your phone settings, then try again.' };
    }
  }
  const prev = !!useAppStore.getState().alarms[event.id];
  useAppStore.getState().setAlarm(event.id, on);
  try {
    await applyEventAlarm(event);
    return { ok: true };
  } catch {
    // Put the previous setting back, and re-apply it so a half-scheduled alarm is not left behind.
    useAppStore.getState().setAlarm(event.id, prev);
    await applyEventAlarm(event).catch(() => undefined);
    return on
      ? { ok: false, reason: 'schedule', title: 'Alarm not set', message: `The alarm for ${event.name} couldn't be scheduled, so it is still off. Please try again.` }
      : { ok: false, reason: 'schedule', title: 'Alarm not cancelled', message: `The alarm for ${event.name} couldn't be cancelled, so it is still on. Please try again.` };
  }
}

/** Turns an alarm on or off and tells the player when it didn't work. */
export async function toggleEventAlarm(event: GameEvent, on: boolean): Promise<boolean> {
  const r = await setEventAlarm(event, on);
  if (!r.ok) showMessage(r.title, r.message);
  return r.ok;
}
