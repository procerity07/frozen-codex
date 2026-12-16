/**
 * Player-specific modifiers: telling base game values from values changed by a player's bonuses.
 *
 * Only formulas backed by in-game evidence are marked verified. Today that is building construction:
 * cost = round(base × (1 − cost cut %)) − flat cut, and time = base ÷ (1 + sum of speed %), both matched exactly
 * against an in-game Citadel 26→27 screen (see src/data/seed/progression.ts). Everything else is assumed or unknown,
 * and base values are never reconstructed from it.
 */
export type ActivityKind = 'building' | 'research' | 'training' | 'healing' | 'equipment' | 'hero' | 'event' | 'other';
export type FormulaStatus = 'verified' | 'assumed' | 'unknown';

/** How bonuses change cost and time, per activity. */
export const FORMULAS: Record<ActivityKind, { cost: FormulaStatus; time: FormulaStatus; note: string }> = {
  building: { cost: 'verified', time: 'verified', note: 'Cost: percentage cut, rounded, then flat cut. Time: base ÷ (1 + total speed %). Matched an in-game Citadel 26→27 screen.' },
  research: { cost: 'unknown', time: 'assumed', note: 'Assumed to work like construction; not checked in-game.' },
  training: { cost: 'assumed', time: 'assumed', note: 'Cost cuts are added together in the Training calculator; the in-game rule is not verified.' },
  healing: { cost: 'unknown', time: 'unknown', note: 'No in-game evidence recorded.' },
  equipment: { cost: 'unknown', time: 'unknown', note: 'No known bonuses recorded for equipment costs.' },
  hero: { cost: 'unknown', time: 'unknown', note: 'No known bonuses recorded for hero progression costs.' },
  event: { cost: 'unknown', time: 'unknown', note: 'Event point values are not known to change with bonuses.' },
  other: { cost: 'unknown', time: 'unknown', note: 'No formula recorded.' },
};

/** What bonuses could change for each activity, for screenshot instructions. Empty = not known to be affected. */
export const BONUS_HINT: Record<ActivityKind, string> = {
  building: 'If you can, also add a screenshot of your construction cost reduction and construction speed (Lord Details).',
  research: 'If you can, also add a screenshot of your research cost and speed bonuses (Lord Details).',
  training: 'If you can, also add a screenshot of your training cost reduction and training speed (Lord Details).',
  healing: 'If you can, also add a screenshot of your healing cost and speed bonuses (Lord Details).',
  equipment: '', hero: '', event: '', other: '',
};
export const mayHaveBonuses = (k?: ActivityKind) => !!k && !!BONUS_HINT[k];

/** How a submitted or stored number should be treated. */
export type ValueClass = 'base' | 'modified' | 'observed' | 'derived' | 'conflicting' | 'unverified';
export const VALUE_CLASS_LABEL: Record<ValueClass, string> = {
  base: 'Confirmed base value', modified: 'Confirmed modified value', observed: 'Observed value', derived: 'Derived base value', conflicting: 'Conflicting value', unverified: 'Unverified value',
};

/** Review outcome for one submission (manual). */
export type ReviewStatus = 'base' | 'modified' | 'observed' | 'supporting' | 'needs-modifiers' | 'needs-verification' | 'outdated' | 'rejected' | 'pending';
export const REVIEW_LABEL: Record<ReviewStatus, string> = {
  base: 'Accepted as confirmed base data', modified: 'Accepted as confirmed modified data', observed: 'Accepted as observed evidence', supporting: 'Accepted as supporting evidence',
  'needs-modifiers': 'Requires further modifier information', 'needs-verification': 'Requires additional verification', outdated: 'Potentially outdated', rejected: 'Rejected as unusable', pending: 'Not reviewed yet',
};

export interface Modifier { source: string; kind: 'costPct' | 'costFlat' | 'speedPct' | 'timeCutPct'; value: number; confirmed: boolean; resource?: string }
/** The player's answer to "Could bonuses affect this value?" */
export type ModifierContext = 'none' | 'active' | 'unsure';

/** One piece of evidence. The observed value is kept as submitted; derived values sit beside it, never in its place. */
export interface Evidence {
  id: string; request: string; activity: ActivityKind; record: string;
  observed: { value: number; unit: 'resource' | 'seconds' | 'points' | 'other'; resource?: string };
  fromLevel?: number; toLevel?: number; quantity?: number;
  context: ModifierContext; modifiers: Modifier[];
  screenshots: string[]; gameVersion?: string; review: ReviewStatus; notes?: string;
}

export interface Range { min: number; max: number }

/** Cost after cuts, as the game shows it (verified for buildings). Used by the calculators too. */
export function applyCost(base: number, cutPct: number, flat = 0): number {
  return Math.max(0, Math.round(base * Math.max(0, 1 - Math.min(100, cutPct) / 100)) - Math.max(0, flat));
}
/** Time after speed bonuses: speed increases divide the time, they don't subtract a percentage of it. */
export const applySpeed = (baseSeconds: number, speedPct: number) => baseSeconds / (1 + Math.max(0, speedPct) / 100);

const sum = (ms: Modifier[], k: Modifier['kind'], resource?: string) => ms.filter((m) => m.kind === k && (!m.resource || !resource || m.resource === resource)).reduce((t, m) => t + m.value, 0);

/**
 * The base values that could produce an observed one, or null with the reason it can't be worked out.
 * Rounding is respected: the answer is a range of whole numbers, which may hold more than one value.
 */
export function deriveBase(e: Pick<Evidence, 'activity' | 'observed' | 'context' | 'modifiers'>): { range: Range } | { reason: string } {
  if (e.context === 'unsure') return { reason: 'Bonuses unknown: kept as observed evidence.' };
  if (e.modifiers.some((m) => !m.confirmed)) return { reason: 'Some bonuses are not confirmed.' };
  const f = FORMULAS[e.activity];
  const v = e.observed.value;
  if (e.observed.unit === 'resource') {
    if (e.context === 'none' || !e.modifiers.length) return e.context === 'none' ? { range: { min: v, max: v } } : { reason: 'Bonuses active but not listed.' };
    if (f.cost !== 'verified') return { reason: `The ${e.activity} cost formula is not verified.` };
    if (e.modifiers.some((m) => m.kind === 'speedPct' || m.kind === 'timeCutPct')) return { reason: 'Speed bonuses do not change costs; remove them from a cost value.' };
    const pct = sum(e.modifiers, 'costPct', e.observed.resource); const flat = sum(e.modifiers, 'costFlat', e.observed.resource);
    if (pct >= 100) return { reason: 'A 100% cut leaves nothing to work back from.' };
    const m = 1 - pct / 100; const shown = v + flat;
    // A shown cost of 0 with a flat cut only says the cut covered it: any base up to this one fits.
    if (v === 0 && flat > 0) return { reason: `Shown as 0 after a flat cut of ${flat}: any base from 0 to ${Math.ceil((flat + 0.5) / m - 1e-9) - 1} fits, so it is kept as observed evidence.` };
    // round(base × m) = shown  ⇔  shown − 0.5 ≤ base × m < shown + 0.5
    const min = Math.ceil((shown - 0.5) / m - 1e-9); const max = Math.ceil((shown + 0.5) / m - 1e-9) - 1;
    return min <= max ? { range: { min, max } } : { reason: 'No whole base value fits; the bonuses may be wrong.' };
  }
  if (e.observed.unit === 'seconds') {
    if (e.context === 'none' || !e.modifiers.length) return e.context === 'none' ? { range: { min: v, max: v } } : { reason: 'Bonuses active but not listed.' };
    if (f.time !== 'verified') return { reason: `The ${e.activity} time formula is not verified.` };
    if (e.modifiers.some((m) => m.kind === 'timeCutPct')) return { reason: 'Direct time cuts have no verified formula (speed bonuses are not time cuts).' };
    if (e.modifiers.some((m) => m.kind !== 'speedPct')) return { reason: 'Cost bonuses do not change time.' };
    const k = 1 + sum(e.modifiers, 'speedPct') / 100;
    // The game shows whole seconds: base ÷ k rounds (either way) to v.
    return { range: { min: Math.ceil((v - 1) * k), max: Math.floor((v + 1) * k) } };
  }
  return { reason: 'No formula for this kind of value.' };
}

/**
 * Compares submissions for one record. Different observed values are expected (different bonuses); they are only
 * conflicting when their possible base values can't overlap. Nothing is averaged and no value wins by being highest.
 */
export function compareEvidence(list: Evidence[]): { base: Range | null; supporting: string[]; observedOnly: string[]; conflicting: boolean } {
  const usable = list.filter((e) => e.review !== 'rejected' && e.review !== 'outdated');
  let base: Range | null = null; const supporting: string[] = []; const observedOnly: string[] = []; let conflicting = false;
  for (const e of usable) {
    const d = deriveBase(e);
    if (!('range' in d)) { observedOnly.push(e.id); continue; }
    if (!base) base = { ...d.range };
    else {
      const next: Range = { min: Math.max(base.min, d.range.min), max: Math.min(base.max, d.range.max) };
      if (next.min > next.max) { conflicting = true; continue; }
      base = next;
    }
    supporting.push(e.id);
  }
  return { base, supporting, observedOnly, conflicting };
}

/**
 * May this be published into the shared game data? Only values a person accepted as base data,
 * or derived through a verified formula and then accepted. OCR or unreviewed derivations never qualify.
 */
export function publishable(e: Evidence, opts: { derived?: boolean; ocr?: boolean } = {}): boolean {
  if (opts.ocr) return false;
  if (e.review !== 'base') return false;
  if (opts.derived) return !('reason' in deriveBase(e));
  return e.context === 'none';
}

/**
 * A personalised figure from a BASE value. Refuses values that already include bonuses, so a cut is never applied twice.
 */
export function personalise(value: { amount: number; class: ValueClass }, cutPct: number, flat = 0): { base: number; estimate: number; note: string } | null {
  if (value.class !== 'base' && value.class !== 'derived') return null;
  return { base: value.amount, estimate: applyCost(value.amount, cutPct, flat), note: 'Uses your recorded bonuses. Bonuses you haven\'t recorded (temporary buffs, alliance, titles) may change the in-game amount.' };
}

/** Where a number came from. Only the first two may ever be published as game data. */
export type Provenance = 'verified' | 'derived-accepted' | 'ocr-player' | 'manual-player' | 'temporary-assumption' | 'unverified';
export const PROVENANCE_LABEL: Record<Provenance, string> = {
  verified: 'Verified game data', 'derived-accepted': 'Worked out with a verified formula and accepted', 'ocr-player': 'Read from your screenshot',
  'manual-player': 'Entered by you', 'temporary-assumption': 'Temporary calculator value', unverified: 'Unverified',
};
export const canPublish = (p: Provenance) => p === 'verified' || p === 'derived-accepted';
