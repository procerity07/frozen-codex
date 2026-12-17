/**
 * One status for an event page, worked out from the shared schedule (todayEvents.nextRun). It never keeps its own
 * clock or calendar: the header, status strip, stage selector and alarms all read the same run.
 * Every status has a text label; colour only repeats what the label says.
 */
import type { GameEvent } from '@/types/game';
import type { TodayRow } from '@/lib/todayEvents';
import { palette } from '@/theme/tokens';

export type StatusKind = 'live' | 'ending' | 'imminent' | 'starting' | 'upcoming' | 'finished' | 'recurring' | 'random' | 'unavailable';

export interface EventStatus { kind: StatusKind; label: string; color: string; dim: string; note?: string }

const H = 3_600_000;

export function resolveStatus(ev: GameEvent, run: TodayRow | null, now: Date, opts: { random: boolean }): EventStatus {
  const t = now.getTime();
  if (ev.window && t >= Date.parse(ev.window.until + 'T00:00:00Z')) return { kind: 'finished', label: 'Finished', color: palette.textMuted, dim: palette.surface };
  if (run && run.status === 'live') {
    const left = run.end.getTime() - t;
    // Red only for a deadline we trust; estimated end times stay amber.
    if (left <= 30 * 60_000 && ev.confidence === 'verified') return { kind: 'imminent', label: 'Ending now', color: palette.danger, dim: palette.dangerDim };
    if (left <= 6 * H) return { kind: 'ending', label: 'Ending soon', color: palette.warning, dim: palette.goldDim };
    return { kind: 'live', label: 'Live now', color: palette.success, dim: palette.successDim };
  }
  if (run && run.status === 'upcoming') {
    if (run.start.getTime() - t <= 6 * H) return { kind: 'starting', label: 'Starting soon', color: palette.cyan, dim: palette.cyanDim };
    return { kind: 'upcoming', label: 'Upcoming', color: palette.cyan, dim: palette.cyanDim };
  }
  if (opts.random) return { kind: 'random', label: 'Random schedule', color: palette.gold, dim: palette.surface, note: 'This event appears at random. Check the in-game Events list.' };
  if (ev.days?.length) return { kind: 'recurring', label: 'Recurring', color: palette.textSecondary, dim: palette.surface, note: ev.cadence };
  return { kind: 'unavailable', label: 'Schedule unavailable', color: palette.textMuted, dim: palette.surface, note: ev.cadence };
}

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const localStamp = (d: Date) => `${WD[d.getDay()]} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
export const utcStamp = (d: Date) => `${WD[d.getUTCDay()]} ${d.toISOString().slice(11, 16)} UTC`;
