/**
 * The items Personal Strategy can protect, reserve and recommend, built only from existing game data:
 * the Ace Lord / Arms Race bag items (with their per-day points), Diamonds, and the event items the event
 * currency list marks as expiring. Nothing here adds a point value or a schedule.
 */
import type { BagDayKey, BagItem, Confidence, EventCurrency } from '@/types/game';
import { bagItems, eventCurrencies } from '@/data/seed';
import type { ReserveUnit } from './types';

export type CategoryId = 'speedups' | 'shards' | 'scrolls' | 'bond' | 'stamina-ap' | 'draconic' | 'dragon' | 'gear' | 'rune' | 'totem' | 'holystone' | 'arcane' | 'diamonds' | 'event-items';

export const CATEGORY_LABEL: Record<CategoryId, string> = {
  speedups: 'Speedups', shards: 'Hero shards', scrolls: 'Recruitment scrolls & tickets', bond: 'Bond Gifts', 'stamina-ap': 'Stamina & AP',
  draconic: 'Draconic Stone materials', dragon: 'Dragon EXP', gear: 'Gear materials', rune: 'Rune materials', totem: 'Totem materials',
  holystone: 'Holystone materials', arcane: 'Arcane Cores', diamonds: 'Diamonds', 'event-items': 'Expiring event items',
};
export const CATEGORIES = Object.keys(CATEGORY_LABEL) as CategoryId[];

const BAG_CATEGORY: Record<string, CategoryId> = {
  omni5: 'shards', omni4: 'shards', omni3: 'shards', omni2: 'shards', timeless: 'scrolls', deluxe: 'scrolls',
  bond1: 'bond', bond2: 'bond', bond3: 'bond', bond4: 'bond', bond5: 'bond', stamina: 'stamina-ap', ap: 'stamina-ap',
  speedBuild: 'speedups', speedResearch: 'speedups', speedTrain: 'speedups', speedUniversal: 'speedups',
  draconicExp: 'draconic', refineCrest: 'draconic', dragonExp: 'dragon',
  gearEssence: 'gear', gearSpinel: 'gear', gearCrystal: 'gear', runeEssence: 'rune', runeSpinel: 'rune', runeCrystal: 'rune',
  totemEssence: 'totem', holyEssence: 'holystone', arcaneCore: 'arcane',
};

export interface StrategyItem {
  id: string;
  name: string;
  category: CategoryId;
  /** Unit one inventory number counts (minutes for speedups). */
  unit: string;
  /** Units a reserve can be typed in. */
  reserveUnits: ReserveUnit[];
  /** Points per unit on each cycle scoring day, from the bag item data. Empty when the app has no point values. */
  points: Partial<Record<BagDayKey, number>>;
  confidence: Confidence;
  verifiedDays: BagDayKey[];
  /** Points come when obtained, not when used: nothing to save or spend. */
  scoresOnObtain: boolean;
  /** For expiring event items: the event whose end loses them. */
  expiresWith?: string;
  bag?: BagItem;
  currency?: EventCurrency;
  /** What counts as this item, in plain words. */
  note?: string;
}

const fromBag = (b: BagItem): StrategyItem => ({
  id: b.id, name: b.label.replace(' (per point)', ''), category: BAG_CATEGORY[b.id] ?? 'arcane', unit: b.unit,
  reserveUnits: b.unit === 'minute' ? ['minutes', 'hours', 'days'] : ['count'], points: b.points, confidence: b.confidence,
  verifiedDays: b.verifiedDays ?? [], scoresOnObtain: !!b.scoresOnObtain, bag: b, ...(b.note ? { note: b.note } : {}),
});

/** Diamonds: listed so players can keep a reserve; the app has no per-diamond point table, so no spending advice. */
export const DIAMONDS: StrategyItem = { id: 'diamonds', name: 'Diamonds', category: 'diamonds', unit: 'diamond', reserveUnits: ['count'], points: {}, confidence: 'community', verifiedDays: [], scoresOnObtain: false };

export const currencyItemId = (c: EventCurrency) => `cur:${c.id}`;
const fromCurrency = (c: EventCurrency): StrategyItem => ({
  id: currencyItemId(c), name: c.name, category: 'event-items', unit: 'item', reserveUnits: ['count'], points: {}, confidence: 'community', verifiedDays: [],
  scoresOnObtain: false, expiresWith: c.eventId, currency: c,
});

export function strategyItems(bag: BagItem[] = bagItems, currencies: EventCurrency[] = eventCurrencies): StrategyItem[] {
  return [...bag.map(fromBag), DIAMONDS, ...currencies.filter((c) => c.expires).map(fromCurrency)];
}

/** Minutes per reserve unit for speedups, 1 for everything counted in items. */
export function reserveInUnits(item: StrategyItem, r: { qty: number; unit: ReserveUnit } | undefined): number {
  if (!r || !(r.qty > 0)) return 0;
  const per = r.unit === 'days' ? 1440 : r.unit === 'hours' ? 60 : 1;
  return item.unit === 'minute' ? Math.round(r.qty * per) : Math.round(r.qty);
}

/** "7 days" / "2,000" style text for a quantity of this item. */
export function formatQty(item: StrategyItem, n: number): string {
  if (item.unit !== 'minute') return `${Math.round(n).toLocaleString('en-US')} ${item.unit === 'diamond' || item.unit === 'item' ? (n === 1 ? item.unit : `${item.unit}s`) : item.unit}`;
  const m = Math.round(n);
  if (m >= 1440 && m % 1440 === 0) return `${m / 1440} day${m === 1440 ? '' : 's'}`;
  if (m >= 1440) return `${(m / 1440).toFixed(1)} days`;
  if (m >= 60) return `${(m / 60).toFixed(m % 60 ? 1 : 0)} h`;
  return `${m} min`;
}

/**
 * Scoring overlaps the event data itself states: the same action scores in the cycle day and in this event.
 * `rule` is the wording from the event entry it comes from.
 */
export interface KnownOverlap { eventId: string; day: BagDayKey; categories: CategoryId[]; rule: string }
export const KNOWN_OVERLAPS: KnownOverlap[] = [
  { eventId: 'forbidden-treasures-arms-race', day: 'AR3', categories: ['gear'], rule: 'Gear Essence spent scores; overlaps Arms Race Day 3.' },
  { eventId: 'festival-enhance-gear', day: 'AR3', categories: ['gear'], rule: 'Gear enhancement on Arms Race Day 3 counts for both.' },
  { eventId: 'diamond-redeem-shop', day: 'AR6', categories: ['diamonds'], rule: 'Diamonds spent here count towards Arms Race Days 6–7 (Diamond Consumption).' },
];
