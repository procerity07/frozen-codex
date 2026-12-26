import { TIER_POWER } from './training';
import { applyCost } from '@/lib/modifiers';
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

/** Power per troop by tier (T1..T13), from the community wiki's troop pages: the same table as Troop Training. */
export const troopPowerByTier = TIER_POWER;
/** Realm Expedition foreign kill points by tier (T1..T12), from the community wiki Realm Expedition page. */
export const reKillPointsByTier = [0, 1, 2, 4, 6, 12, 18, 25, 30, 45, 80, 100] as const;

export const COL_POINTS_PER_M_LOST = 400;
export const COL_POINTS_PER_M_KILLED = 100;
export const COL_PERSONAL_TARGET = 12000;

export interface ColExchange { powerNeeded: number; troopsNeeded: number; pointsPerTroop: number }

/** How many troops of `tier` must be lost (or killed) to earn `targetPoints` in Conquest of Lords. */
export function colExchange(targetPoints: number, tier: number, mode: 'lost' | 'killed'): ColExchange {
  const perM = mode === 'lost' ? COL_POINTS_PER_M_LOST : COL_POINTS_PER_M_KILLED;
  const power = troopPowerByTier[Math.min(troopPowerByTier.length - 1, Math.max(0, tier - 1))]!;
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
  /** Cost cut per resource (Lord Details lists food, wood, stone and iron separately). Overrides costReductionPct for that resource. */
  costPctBy?: Partial<Record<'food' | 'wood' | 'stone' | 'iron', number>>;
  /** Boosts switched off are ignored without losing their value. */
  off?: Partial<Record<'civilSpeedPct' | 'builderGearPct' | 'vipPct' | 'institutePct' | 'costReductionPct' | 'flatCut', boolean>>;
}

/** Total construction speed % from the boosts that are switched on (they add together). */
export function buildSpeedPct(b: BuildBonuses): number {
  const on = (k: keyof NonNullable<BuildBonuses['off']>) => !b.off?.[k];
  return (['civilSpeedPct', 'builderGearPct', 'vipPct', 'institutePct'] as const).reduce((t, k) => t + (on(k) ? Math.max(0, Number.isFinite(b[k]) ? b[k] : 0) : 0), 0);
}
/** One resource's construction cost after the cuts that are switched on (verified formula, see modifiers.ts). */
export function buildCostOf(base: number, k: string, b: BuildBonuses): number {
  if (!base) return 0;
  const cutOn = !b.off?.costReductionPct;
  const byRes = (b.costPctBy as Record<string, number> | undefined)?.[k];
  const pct = cutOn ? Math.max(0, (byRes ?? b.costReductionPct) || 0) : 0;
  const flat = !b.off?.flatCut ? Math.max(0, (b.flatCut as Record<string, number> | undefined)?.[k] ?? 0) : 0;
  return applyCost(base, pct, flat);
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
  /** Levels in the range with no cost data at all. When any are listed, totals are a known minimum, not the full cost. */
  missingLevels: number[];
}

export function planCitadel(all: CitadelLevel[], from: number, to: number, owned: Partial<Record<ResourceKey, number>>, b: BuildBonuses): CitadelPlan {
  const levels = all.filter((l) => l.level > from && l.level <= to);
  const totals = Object.fromEntries(RESOURCE_KEYS.map((k) => [k, 0])) as Record<ResourceKey, number>;
  for (const l of levels) for (const k of RESOURCE_KEYS) totals[k] += buildCostOf(l.cost[k] ?? 0, k, b);
  const deficit = Object.fromEntries(RESOURCE_KEYS.map((k) => [k, Math.max(0, totals[k] - (owned[k] ?? 0))])) as Record<ResourceKey, number>;
  const baseSeconds = levels.reduce((s, l) => s + (l.baseSeconds ?? 0), 0);
  const unknownTimeLevels = levels.filter((l) => l.baseSeconds === null).map((l) => l.level);
  const speed = 1 + buildSpeedPct(b) / 100;
  const have = new Set(levels.map((l) => l.level));
  const missingLevels: number[] = [];
  for (let n = Math.floor(from) + 1; n <= to; n++) if (!have.has(n)) missingLevels.push(n);
  return { levels, totals, deficit, baseSeconds, netSeconds: baseSeconds / speed, unknownTimeLevels, speed, missingLevels };
}

/** Citadel requirement names (old and new spellings) → building id used in buildingCosts. */
export const BUILDING_ID: Record<string, string> = {
  'Wall': 'wall', 'War Hall': 'war-hall', 'Institute': 'institute', 'Research Center': 'institute', 'Embassy': 'embassy', 'Lookout': 'lookout',
  'Warehouse': 'warehouse', 'Medical Tent': 'medical-tent', 'Posthouse': 'posthouse', 'Weapon Forge': 'weapon-forge', 'Residence': 'residence',
  'Dragon Lair': 'dragon-lair', "Dragon's Lair": 'dragon-lair', 'Farm': 'farm', 'Lumberyard': 'lumberyard', 'Quarry': 'quarry', 'Furnace': 'furnace',
  'Infantry Camp': 'infantry-camp', 'Archer Camp': 'archer-camp', 'Archery Camp': 'archer-camp', 'Shooter Camp': 'archer-camp',
  'Cavalry Camp': 'cavalry-camp', 'Vehicle Workshop': 'vehicle-workshop', 'Vehicle Depot': 'vehicle-workshop', 'Wishing Pool': 'wishing-pool',
  'Gold Rush Guild': 'gold-rush-guild', 'Soul Forge Temple': 'soul-forge-temple', 'Well of Life': 'well-of-life',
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
  const speed = 1 + buildSpeedPct(b) / 100;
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
        cost[k] = buildCostOf(base, k, b); totals[k] += cost[k];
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

export interface UpgradeTip {
  id: string; name: string; /** level before this step */ from: number; level: number; reason: string;
  cost: Record<string, number>; seconds: number | null;
  /** true when the building's current level was not set and had to be estimated */
  assumed: boolean; affordable: boolean;
}

/** "Citadel Lv.31, Embassy Lv. 40" → [{ name, level }] */
export function parseRequires(s: string | undefined | null): { name: string; level: number }[] {
  if (!s) return [];
  return [...s.matchAll(/([A-Z][A-Za-z' ]*?)\s*Lv\.?\s*(\d+)/g)].map((m) => ({ name: m[1]!.trim(), level: +m[2]! }));
}

/**
 * Next building upgrades, in order: everything the next Citadel level needs (prerequisites of
 * prerequisites first), then the Citadel itself. Uses the in-game requirement lists only.
 */
export function recommendUpgrades(
  all: CitadelLevel[], citadel: number, current: Record<string, number> | undefined,
  costs: Record<string, { level: number; cost: Record<string, number>; seconds: number | null; requires?: string | null }[]>,
  owned: Partial<Record<ResourceKey, number>>, b: BuildBonuses, names: Record<string, string>, max = 8,
): UpgradeTip[] {
  const target = all.find((l) => l.level === citadel + 1);
  if (!target) return [];
  const had = new Map<string, number>();
  // Only recent Citadel requirements say much about a building's level; older ones are just a floor.
  for (const l of all) if (l.level <= citadel && l.level >= citadel - 3) for (const r of l.requires) { const id = BUILDING_ID[r.building]; if (id) had.set(id, Math.max(had.get(id) ?? 0, r.level)); }
  const level = new Map<string, number>(); const assumed = new Set<string>();
  const lv = (id: string) => {
    if (id === 'citadel') return citadel;
    if (!level.has(id)) { const c = current?.[id]; if (c === undefined) assumed.add(id); level.set(id, c ?? had.get(id) ?? citadel); }
    return level.get(id)!;
  };
  // Same switches, per-resource cuts and flat cuts as the Citadel Planner.
  const speed = 1 + buildSpeedPct(b) / 100;
  const left: Record<string, number> = { ...owned } as Record<string, number>;
  const out: UpgradeTip[] = []; const seen = new Set<string>();
  const raise = (id: string, to: number, reason: string, depth = 0) => {
    if (depth > 12) return;
    while (lv(id) < to) {
      const next = lv(id) + 1; const key = `${id}:${next}`; if (seen.has(key)) return; seen.add(key);
      const row = (costs[id] ?? []).find((r) => r.level === next);
      for (const q of parseRequires(row?.requires)) {
        const qid = q.name === 'Citadel' ? 'citadel' : BUILDING_ID[q.name];
        if (qid && qid !== 'citadel' && lv(qid) < q.level) raise(qid, q.level, `Needed for ${names[id] ?? id} Lv. ${next}${/not checked/.test(row?.requires ?? '') ? ' (likely; not checked in-game)' : ''}`, depth + 1);
      }
      const cost: Record<string, number> = {};
      for (const [k, v] of Object.entries(row?.cost ?? {})) cost[k] = buildCostOf(v, k, b);
      const affordable = Object.entries(cost).every(([k, v]) => (left[k] ?? 0) >= v);
      if (affordable) for (const [k, v] of Object.entries(cost)) left[k] = (left[k] ?? 0) - v;
      out.push({ id, name: names[id] ?? id, from: next - 1, level: next, reason, cost, seconds: row?.seconds == null ? null : row.seconds / speed, assumed: assumed.has(id), affordable });
      level.set(id, next);
    }
  };
  for (const r of target.requires) { const id = BUILDING_ID[r.building]; if (id) raise(id, r.level, `Needed for Citadel Lv. ${target.level}`); }
  const cc: Record<string, number> = {};
  for (const [k, v] of Object.entries(target.cost as unknown as Record<string, number>)) if (v) cc[k] = buildCostOf(v, k, b);
  out.push({ id: 'citadel', name: 'Citadel', from: citadel, level: target.level, reason: 'Your next Citadel level', cost: cc, seconds: target.baseSeconds == null ? null : target.baseSeconds / speed, assumed: false, affordable: Object.entries(cc).every(([k, v]) => (left[k] ?? 0) >= v) });
  // Consecutive levels of one building become one step.
  const merged: UpgradeTip[] = [];
  for (const t of out) {
    const p = merged[merged.length - 1];
    if (p && p.id === t.id && p.level + 1 === t.level && p.reason === t.reason) {
      for (const [k, v] of Object.entries(t.cost)) p.cost[k] = (p.cost[k] ?? 0) + v;
      p.seconds = p.seconds == null || t.seconds == null ? null : p.seconds + t.seconds;
      p.level = t.level; p.affordable = p.affordable && t.affordable;
    } else merged.push({ ...t, cost: { ...t.cost } });
  }
  return merged.slice(0, max);
}
