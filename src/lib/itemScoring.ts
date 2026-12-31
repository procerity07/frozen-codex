import { cycleDays, royalArmsRace, eventCurrencies } from '@/data/seed';
import type { GameEvent, Weekday } from '@/types/game';
import { REWARD_LINE } from '@/lib/planner';
import { cycleForDate, utcWeekday } from '@/lib/time';
import { royalArmsRaceDays, type Anchors } from '@/lib/schedule';

/** Items a player might hold, with the words used for them in the app's scoring data. */
export interface ScoreItem { id: string; name: string; match: RegExp; royal?: RegExp; currency?: string }
export const SCORE_ITEMS: ScoreItem[] = [
  { id: 'hero-shards', name: 'Hero shards', match: /hero shard|omni/i, royal: /hero upgrade/i },
  { id: 'bond-gifts', name: 'Bond Gifts', match: /bond gift/i, royal: /hero upgrade/i },
  { id: 'recruit', name: 'Timeless Scrolls & recruit tickets', match: /timeless scroll|recruit ticket/i, currency: 'timeless-scrolls' },
  { id: 'speedups', name: 'Speedups', match: /speedup/i, royal: /speedup/i },
  { id: 'stamina', name: 'Stamina', match: /stamina/i, royal: /stamina/i },
  { id: 'ap', name: 'AP', match: /\bAP\b/, royal: /\bAP\b/ },
  { id: 'lucky-star', name: 'Lucky Star Coins', match: /lucky star coin/i, currency: 'lucky-star-coins' },
  { id: 'draconic', name: 'Draconic Stone & shards', match: /draconic stone|holy water|dragon language/i, royal: /draconic stone/i },
  { id: 'gear', name: 'Gear Essence', match: /\bgear\b/i, royal: /gear/i },
  { id: 'rune', name: 'Rune & Holystone materials', match: /rune|holystone|holy stone/i, royal: /rune|holystone/i },
  { id: 'totem', name: 'Totem materials', match: /totem/i, royal: /totem/i },
  { id: 'dragon', name: 'Dragon Civil & Military Pts', match: /dragon (civil|military) pts/i, royal: /dragon pts/i },
  { id: 'diamonds', name: 'Diamonds', match: /diamond spent|per diamond/i, royal: /diamond consumption/i },
  { id: 'glory', name: 'Marks of Glory', match: /marks of glory/i },
];

export interface ScoreDay { eventId: 'ace-lord' | 'arms-race'; event: string; weekday: Weekday; theme: string; lines: string[]; next?: Date }
export interface ItemScoring { days: ScoreDay[]; royal: { utc: string; theme: string }[]; royalNext?: Date; keeps?: boolean }

const DAY = 86_400_000;
const nextDate = (now: Date, ok: (d: Date) => boolean, span = 28): Date | undefined => {
  const day0 = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  for (let i = 0; i <= span; i++) { const d = new Date(day0 + i * DAY); if (ok(d)) return d; }
  return undefined;
};

/** Where the app's own data says this item earns points. Reward and rank lines are left out. */
export function itemScoring(item: ScoreItem, events: GameEvent[], now: Date, a: Anchors): ItemScoring {
  const days: ScoreDay[] = [];
  for (const c of cycleDays) {
    const id = c.eventId as ScoreDay['eventId'];
    const label = id === 'ace-lord' ? 'Ace Lord' : 'Arms Race';
    for (const d of c.days) {
      const lines = d.scoring.filter((l) => !REWARD_LINE.test(l.trim()) && item.match.test(l));
      if (!lines.length && !item.match.test(d.theme)) continue;
      const next = nextDate(now, (x) => utcWeekday(x) === d.weekday && cycleForDate(x, a.aceLordAnchorWeek) === label);
      days.push({ eventId: id, event: label, weekday: d.weekday, theme: d.theme, lines, next });
    }
  }
  days.sort((x, y) => (x.next?.getTime() ?? Infinity) - (y.next?.getTime() ?? Infinity));
  const royal = item.royal ? royalArmsRace.flatMap((s) => s.themes.filter((t) => item.royal!.test(t)).map((theme) => ({ utc: s.utc, theme }))) : [];
  const rDays = royalArmsRaceDays(events);
  const royalNext = royal.length ? nextDate(now, (x) => rDays.includes(utcWeekday(x))) : undefined;
  const cur = item.currency ? eventCurrencies.find((c) => c.id === item.currency) : undefined;
  return { days, royal, royalNext, keeps: cur ? !cur.expires : undefined };
}
