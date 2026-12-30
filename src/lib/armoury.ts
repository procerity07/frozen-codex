/**
 * The Royal Armoury: pure equipment calculations.
 *
 * Every number comes from the existing equipment data (src/data/seed/progression.ts) and the existing
 * piece definitions (src/lib/equipFocus.ts). Nothing here invents a cost, a maximum level or a star rule:
 * a row that is missing, or an Essence cost of 0 (the tables' "no cost supplied" placeholder), is reported
 * as unknown rather than counted as free.
 *
 * Player data stays in the existing stores: citadel.pieceLevels, citadel.pieceStars and citadel.equipGoals.
 * Plans and the material inventory are new, optional, per-profile keys (see ArmouryPlans / ArmouryInventory).
 */
import { ascendCosts, gearSlots, upgradeTable } from '@/data/seed/progression';
import { PIECES, RUNE_NAMES, SLOTS, TOTEM_TROOP, forTroop, pickFocus, pieceKey } from '@/lib/equipFocus';
import type { TroopFocus, UpgradeCostRow } from '@/types/game';

export type EquipKind = 'gear' | 'rune' | 'totem' | 'holystone';
export const KINDS: EquipKind[] = ['gear', 'rune', 'totem', 'holystone'];
export const KIND_LABEL: Record<EquipKind, string> = { gear: 'Gear', rune: 'Runes', totem: 'Totems', holystone: 'Holystones' };
export const KIND_ONE: Record<EquipKind, string> = { gear: 'Gear', rune: 'Rune', totem: 'Totem', holystone: 'Holystone' };
export const KIND_ROOM: Record<EquipKind, string> = { gear: 'The Gear Rack', rune: 'The Runic Chamber', totem: 'The Totem Sanctuary', holystone: 'The Sacred Vault' };

type Troop = Exclude<TroopFocus, 'All'>;

export interface Piece {
  key: string; kind: EquipKind; group: string; item: string;
  /** Position of the set (0-based); gear is a single group. */
  setIndex: number; itemIndex: number;
  name: string; short: string;
  /** Troop types the piece helps. Empty = every type (Troop runes, holystones). */
  troops: Troop[];
  /** Gear only: which troop type gets ATK, which gets DEF/HP. */
  attack?: Troop; defense?: Troop;
}

const runeName = (item: string) => RUNE_NAMES[Number(item) - 1] ?? item;

function makePiece(kind: EquipKind, group: string, item: string, setIndex: number, itemIndex: number): Piece {
  const key = pieceKey(kind, group, item);
  if (kind === 'gear') {
    const g = gearSlots[SLOTS.indexOf(item)];
    const troops: Troop[] = g ? [...new Set([g.attack, g.defense])] as Troop[] : [];
    return { key, kind, group, item, setIndex, itemIndex, name: item, short: item, troops, attack: g?.attack as Troop | undefined, defense: g?.defense as Troop | undefined };
  }
  if (kind === 'rune') {
    const n = runeName(item);
    return { key, kind, group, item, setIndex, itemIndex, name: `${n} rune · ${group}`, short: n, troops: n === 'Troop' ? [] : [n as Troop] };
  }
  if (kind === 'totem') return { key, kind, group, item, setIndex, itemIndex, name: `${item} totem · ${group}`, short: item, troops: TOTEM_TROOP[item] ? [TOTEM_TROOP[item] as Troop] : [] };
  return { key, kind, group, item, setIndex, itemIndex, name: `${item} holystone · ${group}`, short: item, troops: [] };
}

/** Every individually levelled piece, built from the existing PIECES definition (never hard-coded). */
export const ALL_PIECES: Piece[] = KINDS.flatMap((kind) => PIECES[kind]!.flatMap((g, si) => g.items.map((i, ii) => makePiece(kind, g.group, i, si, ii))));
export const PIECE_BY_KEY: Record<string, Piece> = Object.fromEntries(ALL_PIECES.map((p) => [p.key, p]));
export const piecesOf = (kind: EquipKind) => ALL_PIECES.filter((p) => p.kind === kind);
export const groupsOf = (kind: EquipKind) => PIECES[kind]!.map((g) => g.group);
export const itemsOf = (kind: EquipKind) => PIECES[kind]![0]!.items;

/** Relevant to a troop focus, using the existing forTroop rule. */
export const isRelevant = (p: Piece, focus: TroopFocus) => forTroop(p.kind, p.item, focus);

// ---------------------------------------------------------------- costs

export const tableFor = (kind: EquipKind): UpgradeCostRow[] => upgradeTable(kind);
/** Highest level the app has cost data for. This is NOT a confirmed in-game maximum. */
export const dataTop = (kind: EquipKind) => { const r = tableFor(kind); return r.length ? r[r.length - 1]!.level : 0; };
/** Holystone Essence is a rough estimate (see holystoneNotes); the other tables are community-supplied. */
export const COST_CONFIDENCE: Record<EquipKind, 'community' | 'estimate'> = { gear: 'community', rune: 'community', totem: 'community', holystone: 'estimate' };
export const STAR_START: Record<EquipKind, number> = { gear: ascendCosts.gear?.start ?? 2, rune: ascendCosts.rune?.start ?? 2, totem: ascendCosts.totem?.start ?? 3, holystone: ascendCosts.holystone?.start ?? 3 };
/** The star controls already used in the app go up to 8★. */
export const STAR_TOP = 8;

export type Mat = 'essence' | 'spinel' | 'crystal' | 'arcaneCore';
export const MATS: Mat[] = ['essence', 'spinel', 'crystal', 'arcaneCore'];

/**
 * Material ids. Each equipment system keeps its own materials; they are never pooled across systems.
 * Troop runes use their own Essence (the existing advice and the Ace Lord scoring list "Troop Rune Essence" separately).
 */
export function materialId(kind: EquipKind, mat: Mat, item?: string): string {
  if (kind === 'rune' && mat === 'essence' && item !== undefined && runeName(item) === 'Troop') return 'troopRune:essence';
  return `${kind}:${mat}`;
}
export const MATERIALS: { id: string; kind: EquipKind; mat: Mat; name: string }[] = [
  { id: 'gear:essence', kind: 'gear', mat: 'essence', name: 'Gear Essence' },
  { id: 'gear:spinel', kind: 'gear', mat: 'spinel', name: 'Gear Energy Spinel' },
  { id: 'gear:crystal', kind: 'gear', mat: 'crystal', name: 'Gear Energy Crystal' },
  { id: 'gear:arcaneCore', kind: 'gear', mat: 'arcaneCore', name: 'Gear Arcane Core' },
  { id: 'rune:essence', kind: 'rune', mat: 'essence', name: 'Rune Essence' },
  { id: 'troopRune:essence', kind: 'rune', mat: 'essence', name: 'Troop Rune Essence' },
  { id: 'rune:spinel', kind: 'rune', mat: 'spinel', name: 'Rune Spinel' },
  { id: 'rune:crystal', kind: 'rune', mat: 'crystal', name: 'Rune Crystal' },
  { id: 'rune:arcaneCore', kind: 'rune', mat: 'arcaneCore', name: 'Runic Arcane Core' },
  { id: 'totem:essence', kind: 'totem', mat: 'essence', name: 'Totem Essence' },
  { id: 'totem:spinel', kind: 'totem', mat: 'spinel', name: 'Totem Spinel' },
  { id: 'totem:crystal', kind: 'totem', mat: 'crystal', name: 'Totem Crystal' },
  { id: 'totem:arcaneCore', kind: 'totem', mat: 'arcaneCore', name: 'Totemic Arcane Core' },
  { id: 'holystone:essence', kind: 'holystone', mat: 'essence', name: 'Holystone Essence' },
  { id: 'holystone:spinel', kind: 'holystone', mat: 'spinel', name: 'Holystone Spinel' },
  { id: 'holystone:crystal', kind: 'holystone', mat: 'crystal', name: 'Holystone Crystal' },
  { id: 'holystone:arcaneCore', kind: 'holystone', mat: 'arcaneCore', name: 'Holystone Arcane Core' },
];
export const MATERIAL_BY_ID = Object.fromEntries(MATERIALS.map((m) => [m.id, m]));
export const materialName = (id: string) => MATERIAL_BY_ID[id]?.name ?? id;

/** Amounts per material id. */
export type Bill = Record<string, number>;
export const addBill = (a: Bill, b: Bill): Bill => { const o = { ...a }; for (const [k, v] of Object.entries(b)) if (v) o[k] = (o[k] ?? 0) + v; return o; };

export interface LevelStep { level: number; bill: Bill; known: boolean; estimate: boolean }

/** Cost to reach one enhance level. Unknown when the row is missing or its Essence is the 0 placeholder. */
export function levelStep(p: Piece, level: number): LevelStep {
  const row = tableFor(p.kind).find((r) => r.level === level);
  if (!row || !row.essence) return { level, bill: {}, known: false, estimate: false };
  const bill: Bill = {};
  for (const m of MATS) { const v = row[m] ?? 0; if (v) bill[materialId(p.kind, m, p.item)] = v; }
  return { level, bill, known: true, estimate: COST_CONFIDENCE[p.kind] === 'estimate' };
}

export interface StarStep { from: number; bill: Bill; known: boolean }
/** Star promotion from `from`★ to from+1★, from the in-game Ascend screens. Unknown steps stay unknown. */
export function starStep(p: Piece, from: number): StarStep {
  const s = ascendCosts[p.kind]?.steps[from];
  // A step paid in another item (e.g. gear 2★ → 3★ red gems) isn't tracked by the planner yet.
  if (!s || s.item) return { from, bill: {}, known: false };
  const bill: Bill = {};
  if (s.spinel) bill[materialId(p.kind, 'spinel')] = s.spinel;
  if (s.crystal) bill[materialId(p.kind, 'crystal')] = s.crystal;
  return { from, bill, known: true };
}

export interface PathCost {
  bill: Bill; levels: LevelStep[]; stars: StarStep[];
  unknownLevels: number[]; unknownStars: number[]; estimate: boolean;
}
/** Every step from the current level/stars to the target, with a running total. Stars are only counted when both ends are known. */
export function pathCost(p: Piece, fromLv: number, toLv: number, fromSt?: number, toSt?: number): PathCost {
  const levels: LevelStep[] = []; const stars: StarStep[] = [];
  let bill: Bill = {};
  for (let l = fromLv + 1; l <= toLv; l++) { const s = levelStep(p, l); levels.push(s); bill = addBill(bill, s.bill); }
  if (fromSt !== undefined && toSt !== undefined) for (let s = fromSt; s < toSt; s++) { const st = starStep(p, s); stars.push(st); bill = addBill(bill, st.bill); }
  return {
    bill, levels, stars,
    unknownLevels: levels.filter((l) => !l.known).map((l) => l.level),
    unknownStars: stars.filter((s) => !s.known).map((s) => s.from),
    estimate: levels.some((l) => l.estimate),
  };
}

/** The existing planner's sum (kept verbatim for the regression test): every tracked level up to the goal, 0-cost rows included. */
export function legacyGapCost(rows: UpgradeCostRow[], have: number[], goal: number) {
  const t = { essence: 0, spinel: 0, crystal: 0, arcaneCore: 0 };
  for (const lv of have) for (const r of rows) if (r.level > lv && r.level <= goal) { t.essence += r.essence; t.spinel += r.spinel ?? 0; t.crystal += r.crystal ?? 0; t.arcaneCore += r.arcaneCore ?? 0; }
  return t;
}

// ---------------------------------------------------------------- player state

export interface PlayerEquip { levels?: Record<string, number>; stars?: Record<string, number>; goals?: Record<string, number> }

export interface PlanTarget { lv?: number; st?: number }
export interface ArmouryPlan { id: string; name: string; created: number; updated: number; archived?: boolean; note?: string; targets: Record<string, PlanTarget> }
export interface ArmouryPlans { plans: ArmouryPlan[]; active?: string }
export const EMPTY_PLANS: ArmouryPlans = { plans: [] };
/** Material counts the player typed in. A missing id = unknown; 0 = a confirmed zero. */
export interface InvEntry { n: number; t: number }
export type ArmouryInventory = Record<string, InvEntry>;
export interface ArmouryPrefs { section: string; view: 'visual' | 'quick'; compact: boolean; relevantOnly: boolean; hideInventory: boolean }
export const DEFAULT_ARMOURY_PREFS: ArmouryPrefs = { section: 'overview', view: 'visual', compact: true, relevantOnly: false, hideInventory: false };
export const PLAN_LIMITS = { plans: 30, name: 60, note: 300 };
export const ARMOURY_SECTIONS = ['overview', 'gear', 'rune', 'totem', 'holystone', 'draconic', 'planner'] as const;
export type ArmourySection = (typeof ARMOURY_SECTIONS)[number];

/** Category goal as the existing planner reads it: equipGoals[kind], else the top of the data, never below the lowest tracked level. */
export function categoryGoal(kind: EquipKind, e: PlayerEquip): number {
  const top = dataTop(kind);
  const have = piecesOf(kind).map((p) => e.levels?.[p.key]).filter((v): v is number => v !== undefined);
  const mine = have.length ? Math.min(...have) : 0;
  return Math.max(mine, Math.min(top, e.goals?.[kind] ?? top));
}

/**
 * Target for one piece. Precedence: a target in the active plan wins for the pieces that plan includes;
 * every other piece uses its category goal. The stored category goals are never changed by a plan.
 */
export function targetFor(p: Piece, e: PlayerEquip, plan?: ArmouryPlan): { lv: number; st?: number; from: 'plan' | 'category' } {
  const t = plan?.targets[p.key];
  if (t && t.lv !== undefined) return { lv: Math.min(dataTop(p.kind), t.lv), st: t.st, from: 'plan' };
  if (t && t.st !== undefined) return { lv: categoryGoal(p.kind, e), st: t.st, from: 'plan' };
  return { lv: categoryGoal(p.kind, e), from: 'category' };
}

export type PieceState = 'unknown' | 'below' | 'reached';
export function pieceState(p: Piece, e: PlayerEquip, plan?: ArmouryPlan): PieceState {
  const lv = e.levels?.[p.key];
  if (lv === undefined) return 'unknown';
  const t = targetFor(p, e, plan);
  const st = e.stars?.[p.key];
  if (lv < t.lv) return 'below';
  if (t.st !== undefined && (st === undefined || st < t.st)) return 'below';
  return 'reached';
}

export interface CategorySummary {
  kind: EquipKind; total: number; entered: number; starsEntered: number;
  low?: number; high?: number; goal: number; meeting: number; below: number; levelsLeft: number;
  next?: { key: string; why: string }; rule: string;
}
/** Counts for one category. "meeting" only counts entered pieces; unknown pieces are never treated as level 0. */
export function categorySummary(kind: EquipKind, e: PlayerEquip, focus: TroopFocus, plan?: ArmouryPlan): CategorySummary {
  const ps = piecesOf(kind);
  const lv = ps.map((p) => e.levels?.[p.key]).filter((v): v is number => v !== undefined);
  let meeting = 0; let below = 0; let left = 0;
  for (const p of ps) { const s = pieceState(p, e, plan); if (s === 'reached') meeting++; if (s === 'below') { below++; left += Math.max(0, targetFor(p, e, plan).lv - (e.levels?.[p.key] ?? 0)); } }
  const f = pickFocus(kind, e.levels, e.stars, focus);
  return {
    kind, total: ps.length, entered: lv.length, starsEntered: ps.filter((p) => e.stars?.[p.key] !== undefined).length,
    low: lv.length ? Math.min(...lv) : undefined, high: lv.length ? Math.max(...lv) : undefined,
    goal: categoryGoal(kind, e), meeting, below, levelsLeft: left,
    next: f.pick ? { key: f.pick.key, why: f.why } : undefined, rule: f.rule,
  };
}

export interface Recommendation { key: string; kind: EquipKind; why: string; rule: string; lv: number; st?: number; next: LevelStep }
/** The existing pickFocus suggestion per category, plus the next level's cost. Pieces without a level are never suggested. */
export function recommendations(e: PlayerEquip, focus: TroopFocus): Recommendation[] {
  const out: Recommendation[] = [];
  for (const kind of KINDS) {
    const f = pickFocus(kind, e.levels, e.stars, focus);
    if (!f.pick) continue;
    const p = PIECE_BY_KEY[f.pick.key]!;
    if (f.pick.lv >= dataTop(kind)) continue;
    out.push({ key: p.key, kind, why: f.why, rule: f.rule, lv: f.pick.lv, st: e.stars?.[p.key], next: levelStep(p, f.pick.lv + 1) });
  }
  return out;
}

/** Further candidates in one category: the next few lowest relevant pieces below their target (same ordering as pickFocus). */
export function candidates(kind: EquipKind, e: PlayerEquip, focus: TroopFocus, plan?: ArmouryPlan, n = 3): Piece[] {
  return piecesOf(kind)
    .filter((p) => e.levels?.[p.key] !== undefined && isRelevant(p, focus) && pieceState(p, e, plan) === 'below')
    .sort((a, b) => e.levels![a.key]! - e.levels![b.key]! || (e.stars?.[a.key] ?? 0) - (e.stars?.[b.key] ?? 0))
    .slice(0, n);
}

// ---------------------------------------------------------------- requirements for a scope

export interface ScopeNeed {
  bill: Bill; pieces: { key: string; from: number; to: number; fromSt?: number; toSt?: number; cost: PathCost }[];
  untracked: string[]; unknownCosts: number; estimate: boolean;
}
/** Requirements for a set of pieces up to their targets. Each piece is counted once, however many filters include it. */
export function scopeNeed(keys: string[], e: PlayerEquip, plan?: ArmouryPlan): ScopeNeed {
  let bill: Bill = {}; const pieces: ScopeNeed['pieces'] = []; const untracked: string[] = [];
  let unknownCosts = 0; let estimate = false;
  for (const key of [...new Set(keys)]) {
    const p = PIECE_BY_KEY[key]; if (!p) continue;
    const lv = e.levels?.[key];
    if (lv === undefined) { untracked.push(key); continue; }
    const t = targetFor(p, e, plan);
    const st = e.stars?.[key];
    const toSt = t.st !== undefined && st !== undefined && t.st > st ? t.st : undefined;
    if (lv >= t.lv && toSt === undefined) continue;
    const cost = pathCost(p, lv, Math.max(lv, t.lv), toSt !== undefined ? st : undefined, toSt);
    bill = addBill(bill, cost.bill);
    unknownCosts += cost.unknownLevels.length + cost.unknownStars.length;
    if (t.st !== undefined && st === undefined) unknownCosts++;
    estimate ||= cost.estimate;
    pieces.push({ key, from: lv, to: Math.max(lv, t.lv), fromSt: st, toSt, cost });
  }
  return { bill, pieces, untracked, unknownCosts, estimate };
}

export interface MaterialRow { id: string; name: string; required: number; owned?: number; missing?: number; surplus?: number; ratio?: number }
/** Missing = max(0, required − owned); Surplus = max(0, owned − required). Unknown owned stays unknown. */
export function compareInventory(bill: Bill, inv: ArmouryInventory): MaterialRow[] {
  return Object.entries(bill).filter(([, v]) => v > 0).map(([id, required]) => {
    const o = inv[id]?.n;
    if (o === undefined) return { id, name: materialName(id), required };
    return { id, name: materialName(id), required, owned: o, missing: Math.max(0, required - o), surplus: Math.max(0, o - required), ratio: required ? Math.min(1, o / required) : 1 };
  }).sort((a, b) => MATERIALS.findIndex((m) => m.id === a.id) - MATERIALS.findIndex((m) => m.id === b.id));
}
export type Funding = 'funded' | 'short' | 'incomplete' | 'none';
/** "funded" only when every material is known, every cost is known and nothing is short. */
export function funding(rows: MaterialRow[], unknownCosts: number): Funding {
  if (!rows.length && !unknownCosts) return 'none';
  if (rows.some((r) => (r.missing ?? 0) > 0)) return 'short';
  if (unknownCosts || rows.some((r) => r.owned === undefined)) return 'incomplete';
  return 'funded';
}

export type NextStatus = 'target' | 'top' | 'unknown-level' | 'cost-unknown' | 'inventory-incomplete' | 'ready' | 'missing';
export interface Afford { status: NextStatus; next?: LevelStep; short: Bill; reach?: number }
/**
 * Can the next level be afforded with the entered inventory, and how high could this piece go on its own?
 * The simulation uses real per-level costs one level at a time and only spends inside the simulation.
 */
export function affordability(p: Piece, e: PlayerEquip, inv: ArmouryInventory, plan?: ArmouryPlan): Afford {
  const lv = e.levels?.[p.key];
  if (lv === undefined) return { status: 'unknown-level', short: {} };
  if (lv >= dataTop(p.kind)) return { status: 'top', short: {} };
  const t = targetFor(p, e, plan);
  const next = levelStep(p, lv + 1);
  const base: Omit<Afford, 'status'> = { next, short: {} };
  if (!next.known) return { ...base, status: lv >= t.lv ? 'target' : 'cost-unknown' };
  const ids = Object.keys(next.bill);
  if (ids.some((id) => inv[id] === undefined)) return { ...base, status: lv >= t.lv ? 'target' : 'inventory-incomplete' };
  const short: Bill = {};
  for (const id of ids) { const m = next.bill[id]! - inv[id]!.n; if (m > 0) short[id] = m; }
  // Highest level reachable with the entered materials, stopping at the first unknown cost or unknown material.
  const left: Record<string, number> = Object.fromEntries(Object.entries(inv).map(([k, v]) => [k, v.n]));
  let reach = lv;
  for (let l = lv + 1; l <= dataTop(p.kind); l++) {
    const s = levelStep(p, l);
    if (!s.known || Object.keys(s.bill).some((id) => left[id] === undefined || left[id]! < s.bill[id]!)) break;
    for (const [id, v] of Object.entries(s.bill)) left[id]! -= v;
    reach = l;
  }
  if (lv >= t.lv) return { status: 'target', next, short, reach };
  return { status: Object.keys(short).length ? 'missing' : 'ready', next, short, reach };
}

// ---------------------------------------------------------------- plans (pure ops)

export const newPlanId = (now = Date.now()) => `p${now.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
const cleanName = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, PLAN_LIMITS.name);
export type PlansOp = (s: ArmouryPlans) => ArmouryPlans;
export const createPlan = (name: string, targets: Record<string, PlanTarget>, id = newPlanId(), now = Date.now()): PlansOp => (s) =>
  s.plans.length >= PLAN_LIMITS.plans ? s : { ...s, plans: [...s.plans, { id, name: cleanName(name) || 'Untitled plan', created: now, updated: now, targets: cleanTargets(targets) }] };
export const updatePlan = (id: string, patch: Partial<Pick<ArmouryPlan, 'name' | 'targets' | 'archived' | 'note'>>, now = Date.now()): PlansOp => (s) => ({
  ...s, plans: s.plans.map((p) => p.id !== id ? p : { ...p, ...patch, name: patch.name !== undefined ? cleanName(patch.name) || p.name : p.name, targets: patch.targets ? cleanTargets(patch.targets) : p.targets, updated: now }),
  active: patch.archived && s.active === id ? undefined : s.active,
});
export const duplicatePlan = (id: string, newId = newPlanId(), now = Date.now()): PlansOp => (s) => {
  const p = s.plans.find((x) => x.id === id);
  if (!p || s.plans.length >= PLAN_LIMITS.plans) return s;
  return { ...s, plans: [...s.plans, { ...p, id: newId, name: cleanName(`${p.name} (copy)`), created: now, updated: now, archived: false, targets: { ...p.targets } }] };
};
export const deletePlan = (id: string): PlansOp => (s) => ({ plans: s.plans.filter((p) => p.id !== id), active: s.active === id ? undefined : s.active });
export const setActivePlan = (id?: string): PlansOp => (s) => ({ ...s, active: id && s.plans.some((p) => p.id === id && !p.archived) ? id : undefined });
/** Only known pieces, sane levels and stars. */
export function cleanTargets(t: Record<string, PlanTarget>): Record<string, PlanTarget> {
  const o: Record<string, PlanTarget> = {};
  for (const [k, v] of Object.entries(t)) {
    const p = PIECE_BY_KEY[k]; if (!p) continue;
    const lv = v.lv !== undefined && Number.isFinite(v.lv) ? Math.max(0, Math.min(dataTop(p.kind), Math.round(v.lv))) : undefined;
    const st = v.st !== undefined && Number.isFinite(v.st) ? Math.max(STAR_START[p.kind], Math.min(STAR_TOP, Math.round(v.st))) : undefined;
    if (lv !== undefined || st !== undefined) o[k] = { ...(lv !== undefined ? { lv } : {}), ...(st !== undefined ? { st } : {}) };
  }
  return o;
}
export function activePlan(s: ArmouryPlans | undefined): ArmouryPlan | undefined { return s?.plans.find((p) => p.id === s.active && !p.archived); }

/** Progress of a plan from current levels: pieces meeting their planned target / pieces in the plan (unknown pieces are counted separately). */
export function planProgress(plan: ArmouryPlan, e: PlayerEquip) {
  const keys = Object.keys(plan.targets);
  let met = 0; let unknown = 0;
  for (const k of keys) { const p = PIECE_BY_KEY[k]; if (!p) continue; const s = pieceState(p, e, plan); if (s === 'reached') met++; else if (s === 'unknown') unknown++; }
  return { total: keys.length, met, unknown, done: keys.length > 0 && met === keys.length };
}

// ---------------------------------------------------------------- inventory ops

export type InvOp = (s: ArmouryInventory) => ArmouryInventory;
export const setInv = (id: string, n: number | undefined, now = Date.now()): InvOp => (s) => {
  const o = { ...s };
  if (n === undefined || !Number.isFinite(n) || !MATERIAL_BY_ID[id]) delete o[id]; else o[id] = { n: Math.max(0, Math.min(1e12, Math.floor(n))), t: now };
  return o;
};
export const clearInv: InvOp = () => ({});

/** Undo-able bulk change of levels: returns the new map and how many pieces changed. */
export function bulkLevels(levels: Record<string, number> | undefined, keys: string[], f: (cur: number | undefined, p: Piece) => number | undefined) {
  const out = { ...(levels ?? {}) }; const changed: string[] = [];
  for (const k of keys) {
    const p = PIECE_BY_KEY[k]; if (!p) continue;
    const cur = out[k]; const raw = f(cur, p);
    const v = raw === undefined ? undefined : Math.max(0, Math.min(dataTop(p.kind), Math.round(raw)));
    if (v === cur) continue;
    if (v === undefined) delete out[k]; else out[k] = v;
    changed.push(k);
  }
  return { levels: out, changed };
}

// ---------------------------------------------------------------- overview numbers

export function overview(e: PlayerEquip) {
  const total = ALL_PIECES.length;
  const entered = ALL_PIECES.filter((p) => e.levels?.[p.key] !== undefined).length;
  return { total, entered, completeness: total ? entered / total : 0 };
}

/** Score-item id used by the existing "Where items score" data for each category's materials. */
export const SCORE_ITEM_FOR: Record<EquipKind, string> = { gear: 'gear', rune: 'rune', totem: 'totem', holystone: 'rune' };

/** Display order for gear on the armour stand (piece keys unchanged). */
export const GEAR_LAYOUT: { item: string; col: 0 | 1 | 2; row: 0 | 1 | 2 }[] = [
  { item: 'Helm', col: 1, row: 0 }, { item: 'Weapon', col: 0, row: 1 }, { item: 'Shield', col: 2, row: 1 },
  { item: 'Armour', col: 1, row: 1 }, { item: 'Ring', col: 0, row: 2 }, { item: 'Boots', col: 2, row: 2 },
];
