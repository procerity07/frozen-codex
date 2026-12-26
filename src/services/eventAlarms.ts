import { Platform } from 'react-native';
import type { GameEvent } from '@/types/game';
import { showMessage } from '@/components/ui/showMessage';
import { useAppStore } from '@/store/useAppStore';
import { cancelEventAlarm, ensurePermission, scheduleAllianceEventAlarm, scheduleEventAlarm } from '@/services/notifications';

/**
 * The one place that decides how an event's alarm is scheduled. Every screen goes through here, so an alarm
 * always uses your alliance's time when you set one, and the event's normal start time otherwise.
 */
/** Returns how many notifications were scheduled (0 when the alarm is off or no start falls in the next 4 weeks). */
export async function applyEventAlarm(event: GameEvent): Promise<number> {
  if (Platform.OS === 'web') return 0; // the website has no alarms to move
  const s = useAppStore.getState();
  if (!s.alarms[event.id]) { await cancelEventAlarm(event.id); return 0; }
  const anchors = { aceLordAnchorWeek: s.aceLordAnchorWeek, rotationAnchorWeek: s.rotationAnchorWeek };
  const at = s.allianceTimes[event.id];
  return at ? scheduleAllianceEventAlarm(event, at, s.alarmLeadMinutes, anchors) : scheduleEventAlarm(event, s.alarmLeadMinutes, anchors);
}

export type AlarmResult =
  /** scheduled: notifications set now. waiting: the alarm is on, but no start falls in the next 4 weeks yet. */
  | { ok: true; outcome: 'scheduled' | 'waiting' | 'off'; count: number }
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
    const count = await applyEventAlarm(event);
    return { ok: true, outcome: !on ? 'off' : count > 0 ? 'scheduled' : 'waiting', count };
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
  else if (r.outcome === 'waiting') {
    showMessage('Alarm on', `${event.name} doesn't start in the next 4 weeks${useAppStore.getState().allianceTimes[event.id] ? " at your alliance's time" : ''}. The alarm stays on and is set automatically once a start comes up.`);
  }
  return r.ok;
}
