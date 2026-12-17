/**
 * Personal bonuses that calculators actually use, keyed by the same ids the old Lord Details editor saved (myStats),
 * so values players already entered keep working. Only bonuses a calculator applies are listed here.
 */
import type { CostResource } from '@/lib/bonuses';

export type BonusContextId = 'build' | 'research' | 'train' | 'heal';
export interface BonusField { key: string; label: string; short: string; unit: '%' | ''; sign: '+' | '−'; context: BonusContextId; resource?: CostResource; advanced?: boolean }

const R: [CostResource, string][] = [['food', 'Food'], ['wood', 'Wood'], ['stone', 'Stone'], ['iron', 'Iron']];

export const BONUS_FIELDS: BonusField[] = [
  { key: 'buildSpeed', label: 'Construction speed', short: 'Construction speed', unit: '%', sign: '+', context: 'build' },
  ...R.map(([r, n]) => ({ key: r === 'food' ? 'buildCostPct' : `build${n}Pct`, label: `${n} cost reduction`, short: `${n}`, unit: '%' as const, sign: '−' as const, context: 'build' as const, resource: r })),
  ...R.map(([r, n]) => ({ key: `build${n}`, label: `${n} flat reduction`, short: `${n} flat`, unit: '' as const, sign: '−' as const, context: 'build' as const, resource: r, advanced: true })),
  { key: 'researchSpeed', label: 'Research speed', short: 'Research speed', unit: '%', sign: '+', context: 'research' },
  { key: 'trainSpeed', label: 'Training speed', short: 'Training speed', unit: '%', sign: '+', context: 'train' },
  { key: 'healSpeed', label: 'Healing speed', short: 'Healing speed', unit: '%', sign: '+', context: 'heal' },
];

/** The fields one calculator uses; cost fields only for the resources the current upgrade needs. */
export function fieldsFor(context: BonusContextId, resources?: CostResource[]): BonusField[] {
  return BONUS_FIELDS.filter((f) => f.context === context && (!f.resource || !resources || resources.includes(f.resource)));
}

export const staleDays = (at: number, now: number) => Math.max(0, Math.floor((now - at) / 86_400_000));
export function updatedText(at: number, now: number): string {
  const d = staleDays(at, now);
  return d === 0 ? 'Updated today' : d === 1 ? 'Updated yesterday' : `Updated ${d} days ago`;
}
