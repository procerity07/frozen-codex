/**
 * Shared bonus management for calculators. Combines three kinds of personal bonus for an activity:
 *  - recorded: totals copied from the game's Lord Details screen (myStats), which already include heroes, VIP,
 *    research, gear and active buffs at the time they were copied;
 *  - planner: parts typed into a calculator (e.g. the Citadel Planner's civil/gear/VIP/institute fields);
 *  - custom and temporary bonuses the player adds here (temporary ones can expire).
 * A recorded total replaces the planner parts for the same bonus (they are part of it), so nothing counts twice.
 * Everything here is personal: none of it is game data and none of it can be published (see GAME_DATA_AUDIT.md).
 */
import { applySpeed, FORMULAS, type ActivityKind, type FormulaStatus } from '@/lib/modifiers';

export type BonusCategory = 'buildSpeed' | 'researchSpeed' | 'trainSpeed' | 'healSpeed' | 'gatherSpeed' | 'buildCost' | 'researchCost' | 'trainCost';
export type CostResource = 'food' | 'wood' | 'stone' | 'iron';
export const COST_RESOURCES: CostResource[] = ['food', 'wood', 'stone', 'iron'];

export const CATEGORY: Record<BonusCategory, { label: string; activity: ActivityKind; kind: 'speed' | 'cost'; recorded?: string; recordedBy?: Partial<Record<CostResource, string>>; stacking: FormulaStatus; note: string }> = {
  buildSpeed: { label: 'Construction speed', activity: 'building', kind: 'speed', recorded: 'buildSpeed', stacking: 'verified', note: 'Speed bonuses add together and divide the time: +100% halves it (matched an in-game Citadel screen).' },
  researchSpeed: { label: 'Research speed', activity: 'research', kind: 'speed', recorded: 'researchSpeed', stacking: 'assumed', note: 'Assumed to work like construction speed; not checked in-game.' },
  trainSpeed: { label: 'Training speed', activity: 'training', kind: 'speed', recorded: 'trainSpeed', stacking: 'assumed', note: 'Assumed to add together and divide the time; not checked in-game.' },
  healSpeed: { label: 'Healing speed', activity: 'healing', kind: 'speed', recorded: 'healSpeed', stacking: 'assumed', note: 'Assumed to work like construction speed; not checked in-game.' },
  gatherSpeed: { label: 'Gathering speed', activity: 'other', kind: 'speed', recorded: 'gatherSpeed', stacking: 'unknown', note: 'Recorded for reference. No calculator uses it: how gathering time is worked out is not known.' },
  buildCost: { label: 'Construction cost cut', activity: 'building', kind: 'cost', recordedBy: { food: 'buildCostPct', wood: 'buildWoodPct', stone: 'buildStonePct', iron: 'buildIronPct' }, stacking: 'assumed', note: 'One cut matched an in-game Citadel screen; how several cuts combine is assumed (added together).' },
  researchCost: { label: 'Research cost cut', activity: 'research', kind: 'cost', recordedBy: { food: 'researchCostPct', wood: 'researchWoodPct', stone: 'researchStonePct', iron: 'researchIronPct' }, stacking: 'unknown', note: 'No research cost calculator yet.' },
  trainCost: { label: 'Training cost cut', activity: 'training', kind: 'cost', stacking: 'assumed', note: 'Added together in the Training calculator; not checked in-game.' },
};
export const BONUS_CATEGORIES = Object.keys(CATEGORY) as BonusCategory[];

/** A bonus the player added. Temporary ones carry an end time. */
export interface CustomBonus { id: string; label: string; category: BonusCategory; value: number; resource?: CostResource; enabled: boolean; expiresAt?: number }
export interface BonusPreset { id: string; name: string; includeRecorded: boolean; bonuses: (Omit<CustomBonus, 'expiresAt' | 'id'> & { hours?: number })[] }
/** Device-only bonus settings (never synced, never part of the game profile). */
export interface BonusSettings { includeRecorded: boolean; custom: CustomBonus[]; presets: BonusPreset[] }
export const EMPTY_BONUS_SETTINGS: BonusSettings = { includeRecorded: false, custom: [], presets: [] };

export type Origin = 'recorded' | 'planner' | 'custom' | 'temporary';
export const ORIGIN_LABEL: Record<Origin, string> = { recorded: 'Recorded (Lord Details)', planner: 'Entered in calculator', custom: 'My custom bonus', temporary: 'Temporary' };
export interface Line { label: string; value: number; origin: Origin; resource?: CostResource; expiresAt?: number }
export interface Skipped { label: string; reason: 'expired' | 'off' | 'duplicate' | 'invalid' | 'not-recorded' }
export interface Resolved { category: BonusCategory; total: number; byResource?: Partial<Record<CostResource, number>>; applied: Line[]; skipped: Skipped[]; unknown: boolean; stacking: FormulaStatus; note: string }

const MAX: Record<'speed' | 'cost', number> = { speed: 2000, cost: 100 };
export function validValue(category: BonusCategory, v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= MAX[CATEGORY[category].kind];
}

/**
 * The bonuses that apply to one category right now.
 * `planner` are the parts typed into the calculator; `recorded` is myStats (Lord Details totals).
 */
export function resolve(category: BonusCategory, opts: { recorded?: Record<string, number>; planner?: Line[]; settings: BonusSettings; now: number }): Resolved {
  const c = CATEGORY[category];
  const applied: Line[] = []; const skipped: Skipped[] = [];
  const keys = c.recordedBy ? Object.entries(c.recordedBy) as [CostResource, string][] : c.recorded ? [[undefined, c.recorded] as [CostResource | undefined, string]] : [];
  let unknown = false;
  const recordedLines: Line[] = [];
  if (opts.settings.includeRecorded && keys.length) {
    for (const [res, k] of keys) {
      const v = opts.recorded?.[k];
      if (v === undefined) { skipped.push({ label: `${c.label}${res ? ` (${res})` : ''}`, reason: 'not-recorded' }); unknown = true; continue; }
      if (!validValue(category, v)) { skipped.push({ label: `Recorded ${c.label}`, reason: 'invalid' }); continue; }
      recordedLines.push({ label: `Lord Details${res ? ` ${res}` : ''}`, value: v, origin: 'recorded', resource: res });
    }
  }
  // Recorded totals already contain the parts typed into the calculator: use one or the other, per resource.
  const covered = new Set(recordedLines.map((l) => l.resource ?? '*'));
  for (const p of opts.planner ?? []) {
    if (!validValue(category, p.value)) { skipped.push({ label: p.label, reason: 'invalid' }); continue; }
    if (covered.has('*') || (p.resource && covered.has(p.resource))) { if (p.value) skipped.push({ label: p.label, reason: 'duplicate' }); continue; }
    if (!p.resource && covered.size && c.kind === 'cost') {
      // Recorded for some resources only: the typed cut still covers the others.
      const rest = COST_RESOURCES.filter((r) => !covered.has(r));
      if (p.value) { for (const r of rest) applied.push({ ...p, label: `${p.label} (${r})`, resource: r, origin: 'planner' }); skipped.push({ label: `${p.label} (${COST_RESOURCES.filter((r) => covered.has(r)).join(', ')})`, reason: 'duplicate' }); }
      continue;
    }
    if (p.value) applied.push({ ...p, origin: 'planner' });
  }
  applied.unshift(...recordedLines);
  for (const b of opts.settings.custom.filter((x) => x.category === category)) {
    if (!b.enabled) { skipped.push({ label: b.label, reason: 'off' }); continue; }
    if (b.expiresAt !== undefined && b.expiresAt <= opts.now) { skipped.push({ label: b.label, reason: 'expired' }); continue; }
    if (!validValue(category, b.value)) { skipped.push({ label: b.label, reason: 'invalid' }); continue; }
    applied.push({ label: b.label, value: b.value, origin: b.expiresAt !== undefined ? 'temporary' : 'custom', resource: b.resource, expiresAt: b.expiresAt });
  }
  const cap = (n: number) => Math.min(MAX[c.kind], Math.round(n * 1000) / 1000);
  if (c.kind === 'cost') {
    const byResource: Partial<Record<CostResource, number>> = {};
    for (const r of COST_RESOURCES) byResource[r] = cap(applied.filter((l) => !l.resource || l.resource === r).reduce((t, l) => t + l.value, 0));
    return { category, total: byResource.food ?? 0, byResource, applied, skipped, unknown, stacking: c.stacking, note: c.note };
  }
  return { category, total: cap(applied.reduce((t, l) => t + l.value, 0)), applied, skipped, unknown, stacking: c.stacking, note: c.note };
}

/** Base duration with a speed bonus: speed divides time, it doesn't take a percentage off. */
export function adjustDuration(baseSeconds: number, speedPct: number): { base: number; adjusted: number; saved: number } | null {
  if (!Number.isFinite(baseSeconds) || baseSeconds < 0 || !Number.isFinite(speedPct) || speedPct < 0) return null;
  const adjusted = Math.round(applySpeed(baseSeconds, speedPct));
  return { base: Math.round(baseSeconds), adjusted, saved: Math.round(baseSeconds) - adjusted };
}

export const removeExpired = (s: BonusSettings, now: number): BonusSettings => ({ ...s, custom: s.custom.filter((b) => b.expiresAt === undefined || b.expiresAt > now) });

/** Saves the current custom bonuses as a preset. Temporary ones keep how long they last, not when they end. */
export function makePreset(s: BonusSettings, id: string, name: string, now: number): BonusPreset {
  return {
    id, name: name.trim().slice(0, 40) || 'My preset', includeRecorded: s.includeRecorded,
    bonuses: s.custom.filter((b) => b.expiresAt === undefined || b.expiresAt > now).map(({ id: _id, expiresAt, ...b }) => ({ ...b, ...(expiresAt !== undefined ? { hours: Math.max(1, Math.round((expiresAt - now) / 3_600_000)) } : {}) })),
  };
}
/** Replaces the custom bonuses with a preset's. Temporary ones start again from now. */
export function applyPreset(s: BonusSettings, p: BonusPreset, now: number, newId: (i: number) => string): BonusSettings {
  return { ...s, includeRecorded: p.includeRecorded, custom: p.bonuses.map(({ hours, ...b }, i) => ({ ...b, id: newId(i), ...(hours ? { expiresAt: now + hours * 3_600_000 } : {}) })) };
}
export const resetBonuses = (s: BonusSettings): BonusSettings => ({ ...EMPTY_BONUS_SETTINGS, presets: s.presets });

/** Formula status for the activity's time, from the shared formula table. */
export const timeFormula = (category: BonusCategory) => FORMULAS[CATEGORY[category].activity].time;

const fmt = (s: number) => {
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return [d ? `${d}d` : '', h ? `${h}h` : '', m ? `${m}m` : '', !d && !h && sec ? `${sec}s` : ''].filter(Boolean).join(' ') || '0s';
};
export const formatSeconds = fmt;

/**
 * Text for sharing a duration calculation in Discord (copied, then pasted by the player).
 * Holds the activity, times and bonus lines only: no names, realm, castle or profile data.
 */
export function discordDuration(r: Resolved, baseSeconds: number, now: number): string {
  const d = adjustDuration(baseSeconds, r.total);
  if (!d) return '';
  const pct = (v: number) => `+${Math.round(v * 10) / 10}%`;
  const lines = [
    `**Activity:** ${CATEGORY[r.category].label}`,
    `**Base duration:** ${fmt(d.base)}`,
    `**Bonuses:** ${r.applied.length ? r.applied.map((l) => `${l.label} ${pct(l.value)}${l.origin === 'temporary' && l.expiresAt ? ` (temporary, ${fmt(Math.max(0, Math.round((l.expiresAt - now) / 1000)))} left)` : l.origin === 'recorded' ? ' (Lord Details)' : ''}`).join(', ') : 'none'} = ${pct(r.total)}`,
    `**Adjusted duration:** ${fmt(d.adjusted)}`,
    `**Time saved:** ${fmt(d.saved)}`,
  ];
  const notes: string[] = [];
  if (r.stacking !== 'verified') notes.push('stacking rule not verified in-game');
  if (r.unknown) notes.push('some recorded bonuses missing');
  if (r.applied.some((l) => l.origin === 'custom' || l.origin === 'temporary' || l.origin === 'planner')) notes.push('includes values entered by hand');
  if (notes.length) lines.push(`**Assumptions:** ${notes.join('; ')}`);
  lines.push('_Frozen Codex estimate. Speed bonuses divide time: +100% halves it._');
  return lines.join('\n');
}

/** Flat construction cost cuts per resource: recorded Lord Details amounts replace the planner's, never both. */
export function resolveFlat(planner: Partial<Record<CostResource, number>> | undefined, recorded: Record<string, number> | undefined, includeRecorded: boolean): Partial<Record<CostResource, number>> {
  const keys: Record<CostResource, string> = { food: 'buildFood', wood: 'buildWood', stone: 'buildStone', iron: 'buildIron' };
  const out: Partial<Record<CostResource, number>> = {};
  for (const r of COST_RESOURCES) {
    const rec = includeRecorded ? recorded?.[keys[r]] : undefined;
    const v = rec !== undefined ? rec : planner?.[r];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) out[r] = v;
  }
  return out;
}

/**
 * Construction bonuses as calculators should use them: the planner's parts, recorded Lord Details totals (if chosen,
 * replacing the parts they include) and custom/temporary bonuses, folded into one BuildBonuses.
 */
export function effectiveBuild(b: import('@/lib/calculators').BuildBonuses, recorded: Record<string, number> | undefined, settings: BonusSettings, now: number) {
  const on = (k: string) => !(b.off as Record<string, boolean> | undefined)?.[k];
  const speedParts: Line[] = ([['civilSpeedPct', 'Civil heroes'], ['builderGearPct', 'Builder gear'], ['vipPct', 'VIP'], ['institutePct', 'Institute research']] as const)
    .filter(([k]) => on(k)).map(([k, label]) => ({ label, value: Number(b[k]) || 0, origin: 'planner' as const }));
  const costParts: Line[] = !on('costReductionPct') ? [] : b.costPctBy
    ? COST_RESOURCES.map((r) => ({ label: 'Cost cut', value: Number(b.costPctBy?.[r]) || 0, origin: 'planner' as const, resource: r }))
    : [{ label: 'Cost cut', value: Number(b.costReductionPct) || 0, origin: 'planner' as const }];
  const speed = resolve('buildSpeed', { recorded, planner: speedParts, settings, now });
  const cost = resolve('buildCost', { recorded, planner: costParts, settings, now });
  const flat = resolveFlat(on('flatCut') ? b.flatCut : undefined, recorded, settings.includeRecorded);
  const bonuses: import('@/lib/calculators').BuildBonuses = {
    civilSpeedPct: speed.total, builderGearPct: 0, vipPct: 0, institutePct: 0,
    costReductionPct: 0, costPctBy: cost.byResource, flatCut: flat, off: {},
  };
  return { bonuses, speed, cost, flat };
}
