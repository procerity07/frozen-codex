import type { BagDayKey, BagItem, CitadelLevel, CurioStarCost, PhaseReward, ResourceCost, BondLevel, BondGift } from '@/types/game';

/* ------------------------------ Bag Hoard ------------------------------ */

export interface BagLine { item: BagItem; qty: number; points: number }

export function bagPoints(items: BagItem[], inventory: Record<string, number>, day: BagDayKey): { total: number; lines: BagLine[] } {
  const lines = items
    .map((item) => {
      const qty = Math.max(0, inventory[item.id] ?? 0);
      return { item, qty, points: qty * (item.points[day] ?? 0) };
    })
    .filter((l) => l.points > 0)
    .sort((a, b) => b.points - a.points);
  return { total: lines.reduce((s, l) => s + l.points, 0), lines };
}

export interface PhaseProgress { reached: PhaseReward[]; next: PhaseReward | null; remaining: number; ratio: number }

export function phaseProgress(points: number, phases: PhaseReward[]): PhaseProgress {
  const reached = phases.filter((p) => points >= p.points);
  const next = phases.find((p) => points < p.points) ?? null;
  const last = phases[phases.length - 1]!;
  return { reached, next, remaining: next ? next.points - points : 0, ratio: Math.min(1, points / last.points) };
}

/* -------------------------- CoL point exchange -------------------------- */

/** Power per troop by tier (T1..T12). Community estimates. */
export const troopPowerByTier = [2, 3, 5, 8, 12, 17, 23, 30, 38, 47, 57, 68] as const;
/** Realm Expedition foreign kill points by tier (T1..T12), from the community wiki Realm Expedition page. */
export const reKillPointsByTier = [0, 1, 2, 4, 6, 12, 18, 25, 30, 45, 80, 100] as const;

export const COL_POINTS_PER_M_LOST = 400;
export const COL_POINTS_PER_M_KILLED = 100;
export const COL_PERSONAL_TARGET = 12000;

export interface ColExchange { powerNeeded: number; troopsNeeded: number; pointsPerTroop: number }

/** How many troops of `tier` must be lost (or killed) to earn `targetPoints` in Conquest of Lords. */
export function colExchange(targetPoints: number, tier: number, mode: 'lost' | 'killed'): ColExchange {
  const perM = mode === 'lost' ? COL_POINTS_PER_M_LOST : COL_POINTS_PER_M_KILLED;
  const power = troopPowerByTier[Math.min(11, Math.max(0, tier - 1))]!;
  const powerNeeded = Math.ceil((targetPoints / perM) * 1_000_000);
  return { powerNeeded, troopsNeeded: Math.ceil(powerNeeded / power), pointsPerTroop: (power / 1_000_000) * perM };
}

export function reKillPoints(kills: number[]): number {
  return kills.reduce((s, k, i) => s + Math.max(0, k) * (reKillPointsByTier[i] ?? 0), 0);
}


export type ResourceKey = keyof ResourceCost;
export const RESOURCE_KEYS: ResourceKey[] = ['food', 'wood', 'stone', 'iron', 'ancientTome', 'astronomyTome', 'gloryCodex', 'goldStatue', 'silverStatue', 'apocalypseCodex'];

export interface BuildBonuses {
  civilSpeedPct: number; builderGearPct: number; vipPct: number; institutePct: number; costReductionPct: number;
  /** Flat amount taken off each upgrade's cost (e.g. William, Chloe), per resource. */
  flatCut?: Partial<Record<'food' | 'wood' | 'stone' | 'iron', number>>;
  /** Boosts switched off are ignored without losing their value. */
  off?: Partial<Record<'civilSpeedPct' | 'builderGearPct' | 'vipPct' | 'institutePct' | 'costReductionPct' | 'flatCut', boolean>>;
}

export interface CitadelPlan {
  levels: CitadelLevel[];
  totals: Record<ResourceKey, number>;
  deficit: Record<ResourceKey, number>;
  baseSeconds: number;
  netSeconds: number;
  /** Levels in the range whose build time is unknown (excluded from the time totals). */
  unknownTimeLevels: number[];
  /** Combined speed multiplier (1 = no bonus). */
  speed: number;
}

export function planCitadel(all: CitadelLevel[], from: number, to: number, owned: Partial<Record<ResourceKey, number>>, b: BuildBonuses): CitadelPlan {
  const levels = all.filter((l) => l.level > from && l.level <= to);
  const on = (k: keyof NonNullable<BuildBonuses['off']>) => !b.off?.[k];
  const pct = (k: 'civilSpeedPct' | 'builderGearPct' | 'vipPct' | 'institutePct' | 'costReductionPct') => (on(k) ? Math.max(0, b[k] || 0) : 0);
  const costMult = Math.max(0, 1 - Math.min(100, pct('costReductionPct')) / 100);
  const totals = Object.fromEntries(RESOURCE_KEYS.map((k) => [k, 0])) as Record<ResourceKey, number>;
  for (const l of levels) for (const k of RESOURCE_KEYS) {
    const base = l.cost[k] ?? 0;
    if (!base) continue;
    const flat = on('flatCut') ? Math.max(0, (b.flatCut as Record<string, number> | undefined)?.[k] ?? 0) : 0;
    totals[k] += Math.max(0, Math.round(base * costMult) - flat);
  }
  const deficit = Object.fromEntries(RESOURCE_KEYS.map((k) => [k, Math.max(0, totals[k] - (owned[k] ?? 0))])) as Record<ResourceKey, number>;
  const baseSeconds = levels.reduce((s, l) => s + (l.baseSeconds ?? 0), 0);
  const unknownTimeLevels = levels.filter((l) => l.baseSeconds === null).map((l) => l.level);
  const speed = 1 + (pct('civilSpeedPct') + pct('builderGearPct') + pct('vipPct') + pct('institutePct')) / 100;
  return { levels, totals, deficit, baseSeconds, netSeconds: baseSeconds / speed, unknownTimeLevels, speed };
}

/** Citadel requirement names (old and new spellings) → building id used in buildingCosts. */
export const BUILDING_ID: Record<string, string> = {
  'Wall': 'wall', 'War Hall': 'war-hall', 'Institute': 'institute', 'Research Center': 'institute', 'Embassy': 'embassy', 'Lookout': 'lookout',
  'Warehouse': 'warehouse', 'Medical Tent': 'medical-tent', 'Posthouse': 'posthouse', 'Weapon Forge': 'weapon-forge', 'Residence': 'residence',
  'Dragon Lair': 'dragon-lair', "Dragon's Lair": 'dragon-lair', 'Farm': 'farm', 'Lumberyard': 'lumberyard', 'Quarry': 'quarry', 'Furnace': 'furnace',
  'Infantry Camp': 'infantry-camp', 'Archer Camp': 'archer-camp', 'Archery Camp': 'archer-camp', 'Shooter Camp': 'archer-camp',
  'Cavalry Camp': 'cavalry-camp', 'Vehicle Workshop': 'vehicle-workshop', 'Vehicle Depot': 'vehicle-workshop', 'Wishing Pool': 'wishing-pool',
};

export interface BuildingStep { id: string; name: string; from: number; to: number; totals: Record<ResourceKey, number>; baseSeconds: number; netSeconds: number; levels: { level: number; cost: Record<string, number>; seconds: number | null }[]; missing: number[] }

/** Buildings the Citadel levels in (from, to] require, each taken from its current level up to the highest level needed. */
export function planBuildings(
  all: CitadelLevel[], from: number, to: number, current: Record<string, number> | undefined,
  costs: Record<string, { level: number; cost: Record<string, number>; seconds: number | null }[]>, b: BuildBonuses,
): BuildingStep[] {
  const need = new Map<string, { name: string; level: number }>();
  const had = new Map<string, number>();
  for (const l of all) for (const r of l.requires) {
    const id = BUILDING_ID[r.building]; if (!id) continue;
    if (l.level <= from) had.set(id, Math.max(had.get(id) ?? 0, r.level));
    else if (l.level <= to && r.level > (need.get(id)?.level ?? 0)) need.set(id, { name: r.building, level: r.level });
  }
  const on = (k: keyof NonNullable<BuildBonuses['off']>) => !b.off?.[k];
  const pct = (k: 'civilSpeedPct' | 'builderGearPct' | 'vipPct' | 'institutePct' | 'costReductionPct') => (on(k) ? Math.max(0, b[k] || 0) : 0);
  const costMult = Math.max(0, 1 - Math.min(100, pct('costReductionPct')) / 100);
  const speed = 1 + (pct('civilSpeedPct') + pct('builderGearPct') + pct('vipPct') + pct('institutePct')) / 100;
  const out: BuildingStep[] = [];
  for (const [id, n] of need) {
    const start = current?.[id] ?? Math.max(had.get(id) ?? 0, from - 1);
    if (start >= n.level) continue;
    const rows = costs[id] ?? [];
    const totals = Object.fromEntries(RESOURCE_KEYS.map((k) => [k, 0])) as Record<ResourceKey, number>;
    const levels: BuildingStep['levels'] = []; const missing: number[] = []; let baseSeconds = 0;
    for (let lv = start + 1; lv <= n.level; lv++) {
      const r = rows.find((x) => x.level === lv);
      if (!r || !Object.keys(r.cost).length) { missing.push(lv); continue; }
      const cost: Record<string, number> = {};
      for (const k of RESOURCE_KEYS) {
        const base = r.cost[k] ?? 0; if (!base) continue;
        const flat = on('flatCut') ? Math.max(0, (b.flatCut as Record<string, number> | undefined)?.[k] ?? 0) : 0;
        cost[k] = Math.max(0, Math.round(base * costMult) - flat); totals[k] += cost[k];
      }
      baseSeconds += r.seconds ?? 0;
      levels.push({ level: lv, cost, seconds: r.seconds === null ? null : r.seconds / speed });
    }
    out.push({ id, name: n.name, from: start, to: n.level, totals, baseSeconds, netSeconds: baseSeconds / speed, levels, missing });
  }
  return out.sort((x, y) => y.netSeconds - x.netSeconds);
}

/** Recursively expands the prerequisite tree for a Citadel level (one hop per building, using Citadel rows). */
export function prerequisiteTree(all: CitadelLevel[], level: number): { building: string; level: number }[] {
  const row = all.find((l) => l.level === level);
  return row ? row.requires : [];
}

/* ------------------------------ Bond & Curio ------------------------------ */

export function bondExpBetween(levels: BondLevel[], from: number, to: number): number {
  return levels.filter((l) => l.level >= from && l.level < to).reduce((s, l) => s + l.expToNext, 0);
}

/** Greedy gift plan: uses the largest owned gifts first, returns EXP covered and leftover need. */
export function bondGiftPlan(gifts: BondGift[], owned: Record<number, number>, expNeeded: number) {
  let need = expNeeded;
  const used: { tier: number; count: number }[] = [];
  for (const g of [...gifts].sort((a, b) => b.exp - a.exp)) {
    const have = owned[g.tier] ?? 0;
    const n = Math.min(have, Math.floor(need / g.exp));
    if (n > 0) { used.push({ tier: g.tier, count: n }); need -= n * g.exp; }
  }
  // top up with the smallest gift that covers the remainder
  for (const g of [...gifts].sort((a, b) => a.exp - b.exp)) {
    if (need <= 0) break;
    const left = (owned[g.tier] ?? 0) - (used.find((u) => u.tier === g.tier)?.count ?? 0);
    if (left > 0) {
      const n = Math.min(left, Math.ceil(need / g.exp));
      const u = used.find((x) => x.tier === g.tier);
      if (u) u.count += n; else used.push({ tier: g.tier, count: n });
      need -= n * g.exp;
    }
  }
  return { used: used.sort((a, b) => a.tier - b.tier), shortfall: Math.max(0, need) };
}

export function curioCost(costs: CurioStarCost[], from: number, to: number) {
  const rows = costs.filter((c) => c.star > from && c.star <= to);
  return { spinel: rows.reduce((s, r) => s + r.spinel, 0), crystal: rows.reduce((s, r) => s + r.crystal, 0), unlocks: rows.map((r) => `${r.star}★ ${r.unlocks}`) };
}

/* ----------------------------- Formatting ----------------------------- */

export function fmt(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (abs >= 1e4) return `${(n / 1e3).toFixed(1)}K`;
  return Math.round(n).toLocaleString('en-US');
}

export const fmtFull = (n: number) => Math.round(n).toLocaleString('en-US');
