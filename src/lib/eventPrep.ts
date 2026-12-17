/** What to use today and what to hold back for later days of this week's Ace Lord or Arms Race. */
import type { BagDayKey, BagItem } from '@/types/game';
import { bagDayLabels, bagItems } from '@/data/seed';
import { cycleForDate, utcDayOfWeek } from './time';

export interface PrepDay { key: BagDayKey; day: number; label: string; items: BagItem[]; isToday: boolean }
export interface EventPrep { event: 'Ace Lord' | 'Arms Race'; eventId: string; today: PrepDay | null; later: PrepDay[]; holdBack: BagItem[] }

export const keyFor = (prefix: 'AL' | 'AR', day: number): BagDayKey | null => {
  const k = (prefix === 'AR' && day >= 6 ? 'AR6' : `${prefix}${day}`) as BagDayKey;
  return k in bagDayLabels ? k : null;
};

export function eventPrep(now: Date, aceLordAnchorWeek: number, items: BagItem[] = bagItems): EventPrep {
  // Items that score when obtained can't be saved or used for points, so they never appear as use/save advice.
  items = items.filter((i) => !i.scoresOnObtain);
  const cycle = cycleForDate(now, aceLordAnchorWeek) === 'Ace Lord' ? 'Ace Lord' : 'Arms Race';
  const prefix = cycle === 'Ace Lord' ? 'AL' : 'AR';
  const today = utcDayOfWeek(now);
  const days: PrepDay[] = [];
  const seen = new Set<string>();
  for (let d = today; d <= 7; d++) {
    const key = keyFor(prefix, d);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    days.push({ key, day: d, label: bagDayLabels[key]!.split(' · ')[1] ?? bagDayLabels[key]!, items: items.filter((i) => i.points[key]), isToday: d === today || (key === 'AR6' && today >= 6) });
  }
  const todayDay = days.find((x) => x.isToday) ?? null;
  const later = days.filter((x) => !x.isToday);
  const todayIds = new Set(todayDay?.items.map((i) => i.id));
  const holdBack = [...new Map(later.flatMap((d) => d.items).filter((i) => !todayIds.has(i.id)).map((i) => [i.id, i])).values()];
  return { event: cycle, eventId: cycle === 'Ace Lord' ? 'ace-lord' : 'arms-race', today: todayDay, later, holdBack };
}
