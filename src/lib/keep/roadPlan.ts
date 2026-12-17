/**
 * The Road to Your Next Castle: an ordered, dependency-aware list of upgrades to reach a target Citadel level, from the
 * game's requirement data (Citadel requirements + each building level's "requires" line). Pure and testable.
 *
 * - Prerequisites are expanded recursively, prerequisites first; each building level appears once (shared
 *   prerequisites are not double-counted) and levels already reached are skipped.
 * - Cycles in the data are detected and reported instead of looping.
 * - A building whose level the player hasn't entered is "missing": its costs are not counted (we can't know which
 *   levels are left), and totals say they are partial.
 * - Cost of each resource: the player's in-game value when entered (used as-is), otherwise the base cost with the
 *   player's cost cuts applied once (same formula as the Citadel planner), otherwise unknown.
 */
import type { CitadelLevel } from '@/types/game';
import { BUILDING_ID, RESOURCE_KEYS, buildCostOf, buildSpeedPct, parseRequires, type BuildBonuses, type ResourceKey } from '@/lib/calculators';
import type { CostOverride } from './types';

export type StepStatus = 'complete' | 'ready' | 'blocked' | 'missing';
export type CostSource = 'base' | 'adjusted' | 'actual';
export interface RoadStep {
  key: string; building: string; name: string; level: number;
  status: StepStatus;
  /** Why this step is here: "Citadel 26" or "Institute Lv. 25". */
  forWhat: string;
  needs: { building: string; level: number }[];
  cost: Partial<Record<ResourceKey, number>>; costSource: Partial<Record<ResourceKey, CostSource>>;
  seconds: number | null; secondsSource: CostSource | null;
  /** No cost row for this level in the data. */
  noData: boolean;
}
export interface RoadPlan {
  target: number; from: number | null;
  steps: RoadStep[];
  totals: Record<ResourceKey, number>;
  /** Totals leave something out (missing levels, unknown building levels or unknown times): show them as "at least". */
  partial: boolean; partialReasons: string[];
  seconds: number; unknownTimes: number;
  cycles: string[];
  usesActual: boolean; usesAdjusted: boolean;
}

type Costs = Record<string, { level: number; cost: Record<string, number>; seconds: number | null; requires?: string | null }[]>;
export interface RoadInput {
  levels: CitadelLevel[]; costs: Costs; names: Record<string, string>;
  citadel: number | null; buildingLevels: Record<string, number> | undefined;
  target: number; bonuses: BuildBonuses; overrides?: Record<string, CostOverride>;
}

export const overrideKey = (building: string, level: number, res: ResourceKey | 'seconds') => `${building}:${level}:${res}`;

export function roadPlan(inp: RoadInput): RoadPlan {
  const { levels, costs, names, bonuses: b, overrides = {} } = inp;
  const bl = inp.buildingLevels ?? {};
  const known = Object.keys(bl).length > 0;
  const cur = (id: string): number | undefined => (id === 'citadel' ? inp.citadel ?? undefined : known ? bl[id] : undefined);
  const steps: RoadStep[] = []; const done = new Set<string>(); const active = new Set<string>(); const cycles: string[] = [];
  const speed = 1 + buildSpeedPct(b) / 100;
  const nm = (id: string) => (id === 'citadel' ? 'Citadel' : names[id] ?? id);
  const reqsOf = (id: string, lv: number): { building: string; level: number }[] => {
    if (id === 'citadel') {
      const row = levels.find((l) => l.level === lv);
      const r = (row?.requires ?? []).map((x) => ({ building: BUILDING_ID[x.building] ?? '', level: x.level })).filter((x) => x.building);
      return lv > 1 ? [{ building: 'citadel', level: lv - 1 }, ...r] : r;
    }
    const row = (costs[id] ?? []).find((r) => r.level === lv);
    const r = parseRequires(row?.requires).map((q) => ({ building: q.name === 'Citadel' ? 'citadel' : BUILDING_ID[q.name] ?? '', level: q.level })).filter((x) => x.building);
    return lv > 1 ? [{ building: id, level: lv - 1 }, ...r] : r;
  };
  const costRow = (id: string, lv: number) => (id === 'citadel'
    ? (() => { const l = levels.find((x) => x.level === lv); return l ? { cost: l.cost as unknown as Record<string, number>, seconds: l.baseSeconds } : undefined; })()
    : (() => { const r = (costs[id] ?? []).find((x) => x.level === lv); return r ? { cost: r.cost, seconds: r.seconds } : undefined; })());

  const ensure = (id: string, lv: number, forWhat: string, depth: number) => {
    const have = cur(id);
    if (have !== undefined && have >= lv) return;
    const key = `${id}:${lv}`;
    if (done.has(key)) return;
    if (active.has(key) || depth > 200) { cycles.push(key); return; }
    if (have === undefined && id !== 'citadel') {
      // Unknown level: one honest "missing information" step for the highest level needed (no costs counted).
      const ex = steps.find((s) => s.building === id && s.status === 'missing');
      if (ex) { if (lv > ex.level) { ex.level = lv; ex.key = key; ex.forWhat = forWhat; } done.add(key); return; }
      steps.push({ key, building: id, name: nm(id), level: lv, status: 'missing', forWhat, needs: [], cost: {}, costSource: {}, seconds: null, secondsSource: null, noData: false });
      done.add(key); return;
    }
    active.add(key);
    const needs = reqsOf(id, lv);
    for (const n of needs) ensure(n.building, n.level, `${nm(id)} Lv. ${lv}`, depth + 1);
    active.delete(key); done.add(key);
    const row = costRow(id, lv);
    const cost: RoadStep['cost'] = {}; const costSource: RoadStep['costSource'] = {};
    for (const k of RESOURCE_KEYS) {
      const o = overrides[overrideKey(id, lv, k)];
      if (o && Number.isFinite(o.v)) { cost[k] = o.v; costSource[k] = 'actual'; continue; }
      const base = row?.cost?.[k] ?? 0;
      if (!base) continue;
      const adj = buildCostOf(base, k, b);
      cost[k] = adj; costSource[k] = adj !== base ? 'adjusted' : 'base';
    }
    const so = overrides[overrideKey(id, lv, 'seconds')];
    const seconds = so ? so.v : row?.seconds != null ? row.seconds / speed : null;
    const secondsSource: CostSource | null = so ? 'actual' : row?.seconds != null ? (speed > 1 ? 'adjusted' : 'base') : null;
    const met = needs.every((n) => { const h = cur(n.building); return h !== undefined && h >= n.level; });
    steps.push({ key, building: id, name: nm(id), level: lv, status: met ? 'ready' : 'blocked', forWhat, needs, cost, costSource, seconds, secondsSource, noData: !row || !Object.keys(row.cost ?? {}).length });
  };

  const from = inp.citadel;
  const start = from ?? 0;
  for (let lv = Math.max(2, start + 1); lv <= inp.target; lv++) ensure('citadel', lv, `Citadel ${inp.target}`, 0);

  // Requirements of the next Citadel level that are already met, shown as complete.
  const next = levels.find((l) => l.level === start + 1);
  const complete: RoadStep[] = (next?.requires ?? []).map((r) => ({ id: BUILDING_ID[r.building] ?? '', level: r.level }))
    .filter((r) => r.id && (cur(r.id) ?? -1) >= r.level)
    .map((r) => ({ key: `done:${r.id}:${r.level}`, building: r.id, name: nm(r.id), level: r.level, status: 'complete' as const, forWhat: `Citadel ${start + 1}`, needs: [], cost: {}, costSource: {}, seconds: null, secondsSource: null, noData: false }));

  const totals = Object.fromEntries(RESOURCE_KEYS.map((k) => [k, 0])) as Record<ResourceKey, number>;
  let seconds = 0; let unknownTimes = 0; let usesActual = false; let usesAdjusted = false;
  for (const s of steps) {
    if (s.status === 'missing') continue;
    for (const [k, v] of Object.entries(s.cost) as [ResourceKey, number][]) totals[k] += v;
    if (Object.values(s.costSource).includes('actual') || s.secondsSource === 'actual') usesActual = true;
    if (Object.values(s.costSource).includes('adjusted') || s.secondsSource === 'adjusted') usesAdjusted = true;
    if (s.seconds === null) unknownTimes++; else seconds += s.seconds;
  }
  const reasons: string[] = [];
  const missing = steps.filter((s) => s.status === 'missing');
  if (from === null) reasons.push('Your Citadel level is not entered.');
  if (missing.length) reasons.push(`${missing.length} building level${missing.length > 1 ? 's are' : ' is'} not entered, so their costs are not counted.`);
  const noData = steps.filter((s) => s.noData && s.status !== 'missing');
  if (noData.length) reasons.push(`${noData.length} upgrade${noData.length > 1 ? 's have' : ' has'} no cost data yet.`);
  if (unknownTimes) reasons.push(`${unknownTimes} upgrade time${unknownTimes > 1 ? 's are' : ' is'} unknown.`);
  if (cycles.length) reasons.push('Some requirement data loops back on itself and was skipped.');
  return { target: inp.target, from, steps: [...complete, ...steps], totals, partial: reasons.length > 0, partialReasons: reasons, seconds, unknownTimes, cycles, usesActual, usesAdjusted };
}
