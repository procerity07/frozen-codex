/**
 * My Kingdom: the next Citadel level's requirements from the same data and cost formula as the Citadel planner
 * (planCitadel → buildCostOf, which applies the cuts the player entered once, following modifiers.ts). Readiness
 * is only "ready" when every building requirement is met AND every resource amount is entered and enough AND
 * cost data exists. Anything unknown makes it "unknown", never "ready".
 */
import type { CitadelLevel } from '@/types/game';
import { BUILDING_ID, RESOURCE_KEYS, planCitadel, type BuildBonuses, type ResourceKey } from './calculators';

export type CostBasis = 'adjusted' | 'base';
export interface Readiness {
  next: number;
  buildings: { name: string; need: number; have: number | undefined; met: boolean }[];
  resources: { key: ResourceKey; need: number; have: number | undefined; short: number | undefined }[];
  basis: CostBasis;
  missingCost: boolean;
  status: 'ready' | 'not-ready' | 'unknown';
  reasons: string[];
}

export function hasCostCuts(b: BuildBonuses | undefined): boolean {
  if (!b) return false;
  const on = (k: 'costReductionPct' | 'flatCut') => !b.off?.[k];
  return (on('costReductionPct') && ((b.costReductionPct ?? 0) > 0 || Object.values(b.costPctBy ?? {}).some((v) => (v ?? 0) > 0)))
    || (on('flatCut') && Object.values(b.flatCut ?? {}).some((v) => (v ?? 0) > 0));
}

export function citadelReadiness(levels: CitadelLevel[], c: { from: number; owned: Partial<Record<ResourceKey, number>>; bonuses: BuildBonuses; buildingLevels?: Record<string, number> }): Readiness | null {
  const nextLevel = levels.find((l) => l.level === c.from + 1);
  if (!nextLevel) return null;
  const plan = planCitadel(levels, c.from, c.from + 1, c.owned ?? {}, c.bonuses);
  const bl = c.buildingLevels ?? {};
  const known = Object.keys(bl).length > 0;
  const buildings = nextLevel.requires.map((r) => {
    const id = BUILDING_ID[r.building];
    const have = id && known ? bl[id] : undefined;
    return { name: r.building, need: r.level, have, met: have !== undefined && have >= r.level };
  });
  const resources = RESOURCE_KEYS.filter((k) => plan.totals[k] > 0).map((k) => {
    const have = c.owned?.[k];
    return { key: k, need: plan.totals[k], have, short: have === undefined ? undefined : Math.max(0, plan.totals[k] - have) };
  });
  // No level record, or a record with no cost figures, both mean the cost is unknown.
  const missingCost = plan.missingLevels.length > 0 || resources.length === 0;
  const reasons: string[] = [];
  if (missingCost) reasons.push(`No cost data yet for Citadel ${c.from + 1}.`);
  if (!known && buildings.length) reasons.push('Building levels not entered.');
  if (resources.some((r) => r.have === undefined)) reasons.push('Some resource amounts not entered.');
  const blocked = buildings.some((b) => b.have !== undefined && !b.met) || resources.some((r) => (r.short ?? 0) > 0);
  const unknown = missingCost || buildings.some((b) => b.have === undefined) || resources.some((r) => r.have === undefined);
  return { next: c.from + 1, buildings, resources, basis: hasCostCuts(c.bonuses) ? 'adjusted' : 'base', missingCost, status: blocked ? 'not-ready' : unknown ? 'unknown' : 'ready', reasons };
}

export const BASIS_TEXT: Record<CostBasis, string> = {
  adjusted: 'Costs include the cost cuts you entered, applied once with the Citadel planner\'s formula.',
  base: 'Base costs: no cost cuts entered. Heroes, research or buffs may make your in-game cost lower.',
};
