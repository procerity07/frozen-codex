/**
 * Today's Focus: a deterministic, explainable list of what to do today, built only from the app's existing
 * schedule, event-currency, planner and gift-code data. Nothing here is invented: an item exists only when the
 * underlying record exists. Ids are stable for the same underlying action and instance (event start, UTC day,
 * slot), so completing or dismissing one hides it until that instance ends, and countdown ticks never reorder.
 *
 * Priority: P1 confirmed expiring opportunities · P2 time-sensitive event actions · P3 matches your goals ·
 * P4 upcoming preparation · P5 general daily advice. Within a priority: earliest deadline, then confidence, then id.
 */
import type { Confidence, EventCurrency } from '@/types/game';
import type { TodayRow } from './todayEvents';

export type Priority = 1 | 2 | 3 | 4 | 5;
export interface FocusItem {
  id: string;
  title: string;
  why: string;
  priority: Priority;
  /** When it needs doing by (ms), if known. */
  deadline?: number;
  /** When a completion or dismissal of this item should expire (reset or event boundary, ms). */
  boundary: number;
  ref: { kind: 'event' | 'goal' | 'codes' | 'currency'; id: string; name: string };
  action: { label: string; href: string };
  /** Where the facts come from, shown under "Why this?". */
  source: string;
  confidence: Confidence | 'player';
}

export interface FocusInput {
  now: Date;
  rows: TodayRow[];
  currencies: EventCurrency[];
  themes: { label: string; theme: string; eventId: string }[];
  royal: { slot: number; themes: string[] } | null;
  steps: { key: string; title: string; detail: string; href: string }[];
  openCodes: number;
  eventConfidence: (id: string) => Confidence | undefined;
  /** False while the player has not confirmed their Ace Lord / Arms Race week: themes are then predictions, not advice. */
  cycleConfirmed?: boolean;
  /** Ids of events whose schedule depends on the cycle week or an unconfirmed rotation. */
  predicted?: (id: string) => boolean;
}

const HOUR = 3_600_000;
const EXPIRY_WINDOW = 24 * HOUR;
const SOON_WINDOW = 6 * HOUR;
const CONF_RANK: Record<FocusItem['confidence'], number> = { verified: 0, player: 1, community: 2, estimate: 3 };

export const nextUtcReset = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
const dayKey = (d: Date) => d.toISOString().slice(0, 10);

export function buildFocus(i: FocusInput): FocusItem[] {
  const t = i.now.getTime();
  const reset = nextUtcReset(i.now);
  const out: FocusItem[] = [];

  // P1: a live event whose currency is lost when it ends, in its final 24 hours.
  for (const r of i.rows) {
    const end = r.end.getTime();
    if (r.status !== 'live' || end <= t || end - t > EXPIRY_WINDOW) continue;
    for (const c of i.currencies.filter((x) => x.expires && x.eventId === r.ev.id)) {
      out.push({ id: `expire:${c.id}:${r.start.getTime()}`, priority: 1, title: `Spend your ${c.name}`, why: `Any left when ${r.ev.name} ends is lost.${c.salvage ? ` ${c.salvage}` : ''}`,
        deadline: end, boundary: end, ref: { kind: 'currency', id: c.id, name: r.ev.name }, action: { label: 'Open event', href: `/event/${r.ev.id}` },
        source: `Event currency list: ${c.name} expires with ${r.ev.name}.`, confidence: i.eventConfidence(r.ev.id) ?? 'community' });
    }
  }

  // P2: today's scoring theme in the weekly cycle, and the live Royal Arms Race slot.
  const unsure = i.cycleConfirmed === false;
  for (const th of i.themes) {
    const label = th.label.replace(' · ', ' ');
    out.push({ id: `theme:${th.eventId}:${dayKey(i.now)}`, priority: 2,
      title: unsure ? `Expected — ${label}: ${th.theme}` : `${th.label}: ${th.theme}`,
      why: unsure
        ? `${th.theme} is expected to score today. Confirm your current event week in-game before using items on it.`
        : 'Today\'s scoring theme. Actions that match it score points until the daily reset.',
      deadline: reset, boundary: reset, ref: { kind: 'event', id: th.eventId, name: th.label.split(' · ')[0] ?? th.label }, action: { label: 'See what scores', href: `/event/${th.eventId}` },
      source: unsure ? 'Predicted from the weekly cycle. Your event week is not confirmed yet.' : 'Weekly cycle day themes for the current cycle week.',
      confidence: unsure ? 'estimate' : i.eventConfidence(th.eventId) ?? 'community' });
  }
  if (i.royal) {
    out.push({ id: `royal:${dayKey(i.now)}:${i.royal.slot}`, priority: 2, title: `Royal Arms Race slot ${i.royal.slot} is on`, why: "Today's theme is drawn at random. Check the game for the draw.",
      boundary: reset, ref: { kind: 'event', id: 'royal-arms-race', name: 'Royal Arms Race' }, action: { label: 'Open event', href: '/event/royal-arms-race' },
      source: `Royal Arms Race slot times. Possible themes: ${i.royal.themes.join(', ')}.`, confidence: i.eventConfidence('royal-arms-race') ?? 'community' });
  }

  // P3: the next steps worked out from the player's own entered levels and focus.
  for (const s of i.steps) {
    out.push({ id: `goal:${s.key}`, priority: 3, title: s.title, why: s.detail, boundary: reset, ref: { kind: 'goal', id: s.key, name: 'Your progression' },
      action: { label: 'Plan it', href: s.href }, source: 'Worked out from the levels you entered in the app (not read from the game).', confidence: 'player' });
  }

  // P4: events starting in the next few hours.
  for (const r of i.rows) {
    const start = r.start.getTime();
    if (r.status !== 'upcoming' || start - t > SOON_WINDOW || start <= t) continue;
    const guess = !r.allianceTime && !!i.predicted?.(r.ev.id);
    out.push({ id: `soon:${r.ev.id}:${start}`, priority: 4, title: `${guess ? 'Expected' : 'Get ready'}: ${r.ev.name}`, why: r.allianceTime ? "Starts soon at your alliance's time." : guess ? 'Expected to start within the next few hours. Check the in-game schedule.' : 'Starts within the next few hours.',
      deadline: start, boundary: start, ref: { kind: 'event', id: r.ev.id, name: r.ev.name }, action: { label: 'Open event', href: `/event/${r.ev.id}` },
      source: r.allianceTime ? 'Event schedule using the alliance time you set.' : guess ? 'Predicted event schedule (week not confirmed).' : 'Event schedule.', confidence: guess ? 'estimate' : i.eventConfidence(r.ev.id) ?? 'community' });
  }

  // P5: gift codes listed as active that this profile has not marked as redeemed.
  if (i.openCodes > 0) {
    out.push({ id: `codes:${dayKey(i.now)}`, priority: 5, title: `Redeem ${i.openCodes} gift code${i.openCodes === 1 ? '' : 's'}`, why: 'Listed as active and not yet marked redeemed on this profile.',
      boundary: reset, ref: { kind: 'codes', id: 'gift-codes', name: 'Gift codes' }, action: { label: 'Open codes', href: '/tools/gift-codes' },
      source: 'Gift code list and the codes you marked as redeemed.', confidence: 'community' });
  }

  return sortFocus(dedupe(out));
}

/** One item per underlying action: the first (highest-priority) entry for the same id or same event wins. */
export function dedupe(items: FocusItem[]): FocusItem[] {
  const seen = new Set<string>(); const seenEvent = new Set<string>();
  return [...items].sort(cmp).filter((x) => {
    if (seen.has(x.id)) return false;
    // Two P2+ items about the same event say the same thing; keep the more urgent one. P1 currency items always stay.
    const evKey = x.ref.kind === 'event' ? x.ref.id : '';
    if (evKey && seenEvent.has(evKey)) return false;
    seen.add(x.id); if (evKey) seenEvent.add(evKey);
    return true;
  });
}

function cmp(a: FocusItem, b: FocusItem): number {
  return a.priority - b.priority || (a.deadline ?? Infinity) - (b.deadline ?? Infinity) || CONF_RANK[a.confidence] - CONF_RANK[b.confidence] || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
export const sortFocus = (items: FocusItem[]) => [...items].sort(cmp);

export type FocusState = Record<string, { s: 'done' | 'dismissed'; exp: number }>;
/** Splits items into what to show, and what the player completed or dismissed (until each item's boundary). */
export function applyFocusState(items: FocusItem[], state: FocusState, now: number) {
  const live = (id: string) => { const v = state[id]; return v && v.exp > now ? v.s : undefined; };
  return { open: items.filter((x) => !live(x.id)), done: items.filter((x) => live(x.id) === 'done'), dismissed: items.filter((x) => live(x.id) === 'dismissed') };
}

export const PRIORITY_LABEL: Record<Priority, string> = { 1: 'Expiring', 2: 'Today', 3: 'Your goals', 4: 'Coming up', 5: 'Daily' };
