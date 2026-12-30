/**
 * Strategy notifications, planned through the app's existing notification plan (ids start with "strat:").
 * Every one is optional and off until the player turns it on. Times use the device's own clock, so time zones and
 * daylight saving follow the phone. Quiet hours move a notification to the end of the quiet period, and the daily
 * limit keeps the most important ones.
 */
import type { GameEvent } from '@/types/game';
import type { Anchors } from '@/lib/schedule';
import type { PlannedNotification } from '@/lib/notificationPlan';
import { CYCLE_IDS, CYCLE_NAME, dayKeyFor, dayLabel, participation, automationOn } from './engine';
import { inQuiet } from './briefing';
import { normaliseStrategy, type StrategySettings } from './types';
import { cycleForDate } from '@/lib/time';

const DAY = 86_400_000;
const DAYS_AHEAD = 14;
const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return (h ?? 0) * 60 + (m ?? 0); };
const localAt = (dayStartLocal: Date, min: number) => new Date(dayStartLocal.getFullYear(), dayStartLocal.getMonth(), dayStartLocal.getDate(), Math.floor(min / 60), min % 60).getTime();
const localMin = (t: number) => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
const localDayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };

interface Cand extends PlannedNotification { pri: number }

export function planStrategy(settings: StrategySettings | Partial<StrategySettings> | null | undefined, anchors: Anchors & { cycleConfirmed?: boolean }, _events: GameEvent[], now: Date): PlannedNotification[] {
  const s = normaliseStrategy(settings);
  if (!s.configured) return [];
  // An unconfirmed event week is only a prediction: don't announce week changes or scoring days as if they were certain.
  const known = anchors.cycleConfirmed !== false;
  const n = s.briefing.notify;
  const t0 = now.getTime();
  const out: Cand[] = [];
  const sel = CYCLE_IDS.filter((c) => { const p = participation(s, c); return p === 'normal' || p === 'save-for'; });
  const cyc = (t: number) => (cycleForDate(new Date(t), anchors.aceLordAnchorWeek) === 'Ace Lord' ? 'ace-lord' : 'arms-race') as (typeof CYCLE_IDS)[number];
  const push = (c: Cand) => { if (c.trigger.kind === 'date' && c.trigger.at > t0 + 60_000) out.push(c); };
  const data = { url: '/' };

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 0; i <= DAYS_AHEAD; i++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    if (n.briefing) {
      const at = localAt(day, toMin(s.briefing.briefingAt));
      const c = cyc(at); const key = dayKeyFor(new Date(at), anchors);
      const spending = known && sel.includes(c) && s.preset !== 'save-all';
      push({ id: `strat:brief:${localDayKey(at)}`, title: spending ? `${CYCLE_NAME[c]}: ${dayLabel(key).split(' · ')[1] ?? ''}` : known ? 'Saving mode' : 'Your briefing', body: !known ? 'Your personal briefing is ready. Confirm your event week on the Ace Lord page for exact advice.' : spending ? 'Your personal briefing is ready: what to use today and what to keep.' : `Keep your items for ${sel.length ? sel.map((x) => CYCLE_NAME[x]).join(' / ') : 'later'}. Your briefing has today's tasks.`, data, trigger: { kind: 'date', at }, pri: 2 });
    }
    if (n.evening || n.tasks) {
      const at = localAt(day, (toMin(s.briefing.bedtime) - 60 + 1440) % 1440);
      push({ id: `strat:eve:${localDayKey(at)}`, title: 'Evening check', body: 'See what is left in your briefing and anything to prepare before reset.', data, trigger: { kind: 'date', at }, pri: 4 });
    }
  }
  // Event-week changes, from UTC resets.
  const r0 = Math.floor(t0 / DAY) * DAY;
  for (let i = 1; known && i <= DAYS_AHEAD; i++) {
    const at = r0 + i * DAY;
    const c = cyc(at), prev = cyc(at - DAY);
    const key = dayKeyFor(new Date(at + 60_000), anchors);
    const tomorrowKey = dayKeyFor(new Date(at + DAY + 60_000), anchors);
    if (c !== prev && n.mode) {
      const start = sel.includes(c);
      if (start && automationOn(s, 'spend-on-start')) push({ id: `strat:mode:${at}`, title: 'Spending mode', body: `${CYCLE_NAME[c]} has started. Your briefing shows what to use today.`, data, trigger: { kind: 'date', at }, pri: 1 });
      else if (sel.includes(prev) && automationOn(s, 'save-after-end')) push({ id: `strat:mode:${at}`, title: 'Saving mode', body: `${CYCLE_NAME[prev]} has ended. Your items are protected again.`, data, trigger: { kind: 'date', at }, pri: 1 });
    }
    if (c !== prev && sel.includes(c) && n.upcoming && automationOn(s, 'prep-day-before')) push({ id: `strat:soon:${at}`, title: `${CYCLE_NAME[c]} starts in 24 hours`, body: 'Check your readiness and keep your saved items for it.', data, trigger: { kind: 'date', at: at - DAY }, pri: 1 });
    if (sel.includes(c) && n.scoring && key) push({ id: `strat:day:${at}`, title: `Now: ${dayLabel(key)}`, body: 'A new scoring day in your event has started.', data, trigger: { kind: 'date', at }, pri: 3 });
    if (n.tomorrow && tomorrowKey && sel.includes(cyc(at + DAY))) {
      const evening = localAt(new Date(new Date(at).getFullYear(), new Date(at).getMonth(), new Date(at).getDate()), (toMin(s.briefing.bedtime) - 90 + 1440) % 1440);
      if (evening < at + DAY && evening > at) push({ id: `strat:tmr:${at}`, title: `Tomorrow: ${dayLabel(tomorrowKey)}`, body: 'Keep the items that score tomorrow; plan queues to finish after reset.', data, trigger: { kind: 'date', at: evening }, pri: 3 });
    }
  }

  // Quiet hours: move to the end of the quiet period. Then keep at most maxPerDay per local day, most important first.
  const moved = out.map((c) => {
    if (c.trigger.kind !== 'date' || !inQuiet(localMin(c.trigger.at), s.briefing)) return c;
    let at = c.trigger.at;
    for (let k = 0; k < 24 * 4 && inQuiet(localMin(at), s.briefing); k++) at += 15 * 60_000;
    return { ...c, trigger: { kind: 'date' as const, at } };
  });
  const byDay = new Map<string, Cand[]>();
  for (const c of moved) { const k = localDayKey((c.trigger as { at: number }).at); byDay.set(k, [...(byDay.get(k) ?? []), c]); }
  const keep: PlannedNotification[] = [];
  for (const list of byDay.values()) {
    list.sort((a, b) => a.pri - b.pri).slice(0, Math.max(0, s.briefing.maxPerDay)).forEach(({ pri: _p, ...rest }) => keep.push(rest));
  }
  return keep.sort((a, b) => (a.trigger as { at: number }).at - (b.trigger as { at: number }).at);
}
