/**
 * Event readiness: how far the player's saved items go towards each scoring day of the next Ace Lord (or Arms
 * Race) week. Built from the bag item point data, the player's own quantities, reserves and rules.
 *
 * - Each item is counted on one day only: the day of that cycle where it scores the most per unit (earliest on a
 *   tie), or the day the player's own rule names. Nothing is counted twice.
 * - A day shows a percentage only when it has a target and every quantity it needs is known. Otherwise it says
 *   what is missing instead of guessing.
 * - Point values marked as estimates are shown as estimates. Days that score actions rather than saved items say so.
 */
import type { BagDayKey, PhaseReward } from '@/types/game';
import { aceLordDayPhases, aceLordPhases, armsRaceDayPhases, bagDayLabels } from '@/data/seed';
import { formatQty, reserveInUnits, strategyItems, type StrategyItem } from './catalog';
import { normaliseStrategy, type StrategySettings } from './types';
import { ruleFor } from './engine';

export interface ReadyLine { item: StrategyItem; qty: number | null; perUnit: number; points: number | null; estimate: boolean }
export interface ReadyDay {
  key: BagDayKey;
  day: number;
  label: string;
  lines: ReadyLine[];
  /** Points from saved items, or null when a quantity is unknown. */
  points: number | null;
  /** Points from the lines whose quantity is known (a floor while some are unknown). */
  knownPoints: number;
  unknownItems: StrategyItem[];
  estimate: boolean;
  target: number | null;
  targetSource: 'player' | null;
  ratio: number | null;
  missing: number | null;
  /** The best item to cover the missing points, and how many more of it that takes. */
  cover?: { item: StrategyItem; more: number };
  /** Day scores actions (power gained, stamina used) rather than items the app tracks. */
  actionsOnly: boolean;
  phases: PhaseReward[];
}
export interface Readiness { prefix: 'AL' | 'AR'; days: ReadyDay[]; overall: number | null; trackedItems: number; unknownItems: number }

const DAYS: Record<'AL' | 'AR', BagDayKey[]> = { AL: ['AL1', 'AL2', 'AL3', 'AL4', 'AL5', 'AL6', 'AL7'], AR: ['AR1', 'AR2', 'AR3', 'AR4', 'AR5', 'AR6'] };

/** Recorded phase rewards for a day. Arms Race Days 2 to 6 have none recorded yet, so they return an empty list (never a placeholder). */
export function phasesFor(key: BagDayKey): PhaseReward[] {
  const n = Number(key.slice(2));
  return key.startsWith('AL') ? aceLordDayPhases[n] ?? aceLordPhases : armsRaceDayPhases[n] ?? [];
}

/** Which day of the cycle each item is counted on, or null when the player's rules keep it out. */
export function allocate(items: StrategyItem[], s: StrategySettings, prefix: 'AL' | 'AR'): Map<string, BagDayKey | null> {
  const out = new Map<string, BagDayKey | null>();
  for (const it of items) {
    if (it.scoresOnObtain || it.expiresWith) { out.set(it.id, null); continue; }
    const { rule } = ruleFor(s, it);
    const days = DAYS[prefix].filter((k) => (it.points[k] ?? 0) > 0);
    if (!days.length || rule.kind === 'never' || rule.kind === 'protected' || (rule.kind === (prefix === 'AL' ? 'arms-race' : 'ace-lord'))) { out.set(it.id, null); continue; }
    if (rule.kind === 'day') { out.set(it.id, rule.day && days.includes(rule.day) ? rule.day : null); continue; }
    out.set(it.id, [...days].sort((a, b) => (it.points[b] ?? 0) - (it.points[a] ?? 0) || DAYS[prefix].indexOf(a) - DAYS[prefix].indexOf(b))[0]!);
  }
  return out;
}

export function readiness(settings: Partial<StrategySettings> | StrategySettings | null | undefined, inventory: Record<string, number>, prefix: 'AL' | 'AR' = 'AL', items: StrategyItem[] = strategyItems()): Readiness {
  const s = normaliseStrategy(settings);
  const alloc = allocate(items, s, prefix);
  const days: ReadyDay[] = DAYS[prefix].map((key) => {
    const mine = items.filter((it) => alloc.get(it.id) === key);
    const lines: ReadyLine[] = mine.map((it) => {
      const raw = inventory[it.id];
      const owned = typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, raw) : null;
      const qty = owned === null ? null : Math.max(0, owned - reserveInUnits(it, s.reserves[it.id]));
      const perUnit = it.points[key] ?? 0;
      return { item: it, qty, perUnit, points: qty === null ? null : qty * perUnit, estimate: it.confidence === 'estimate' && !it.verifiedDays.includes(key) };
    }).sort((a, b) => (b.points ?? -1) - (a.points ?? -1));
    const unknownItems = lines.filter((l) => l.qty === null).map((l) => l.item);
    const knownPoints = lines.reduce((n, l) => n + (l.points ?? 0), 0);
    const points = unknownItems.length ? null : knownPoints;
    const target = s.targets[key] && s.targets[key]! > 0 ? s.targets[key]! : null;
    const ratio = target && points !== null ? Math.min(1, points / target) : null;
    const missing = target && points !== null ? Math.max(0, target - points) : null;
    const best = lines.filter((l) => !l.estimate && l.perUnit > 0).sort((a, b) => b.perUnit - a.perUnit)[0];
    const cover = missing && best ? { item: best.item, more: Math.ceil(missing / best.perUnit) } : undefined;
    return {
      key, day: Number(key.slice(2)), label: (bagDayLabels[key] ?? key).split(' · ')[1] ?? key, lines, points, knownPoints, unknownItems,
      estimate: lines.some((l) => l.estimate && (l.qty ?? 1) > 0), target, targetSource: target ? 'player' : null, ratio, missing, cover,
      actionsOnly: !items.some((it) => (it.points[key] ?? 0) > 0 && !it.scoresOnObtain), phases: phasesFor(key),
    };
  });
  const rated = days.filter((d) => d.ratio !== null);
  // An overall figure only when every day with a target can be worked out; otherwise it would mislead.
  const withTarget = days.filter((d) => d.target);
  const overall = withTarget.length && rated.length === withTarget.length ? rated.reduce((n, d) => n + d.ratio!, 0) / rated.length : null;
  const tracked = items.filter((it) => alloc.get(it.id));
  return { prefix, days, overall, trackedItems: tracked.length, unknownItems: tracked.filter((it) => typeof inventory[it.id] !== 'number').length };
}

/** One line per missing material, e.g. "12 more T5 Bond Gift (scores 18,750 each)". */
export const coverText = (d: ReadyDay) => (d.cover ? `${formatQty(d.cover.item, d.cover.more)} more ${d.cover.item.name}` : '');
