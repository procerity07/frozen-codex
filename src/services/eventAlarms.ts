import type { GameEvent } from '@/types/game';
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

/** Turns an event's alarm on or off. Returns false when notification permission was refused (nothing changes). */
export async function setEventAlarm(event: GameEvent, on: boolean): Promise<boolean> {
  if (on && !(await ensurePermission())) return false;
  useAppStore.getState().setAlarm(event.id, on);
  await applyEventAlarm(event).catch(() => undefined);
  return true;
}
