/**
 * Soulfice (Soul Weapon): one stone per hero, active once equipped (the hero does not need to march).
 * From in-game screenshots (Dec 2026) and a community guide. Values are only given where seen in-game.
 */
export type SoulficeQuality = 'Common' | 'Uncommon' | 'Superb' | 'Epic' | 'Legendary';
export const SOULFICE_QUALITIES: SoulficeQuality[] = ['Common', 'Uncommon', 'Superb', 'Epic', 'Legendary'];
/** Highest enhancement per quality (Legendary comes from ascending an Epic +25). */
export const SOULFICE_MAX: Record<SoulficeQuality, number> = { Common: 10, Uncommon: 15, Superb: 20, Epic: 25, Legendary: 30 };
/** Heroic Soul Sand to enhance from +0 to max (community guide); Legendary +25 to +30 not recorded. */
export const SOULFICE_SAND_TO_MAX: Partial<Record<SoulficeQuality, number>> = { Common: 550, Uncommon: 1200, Superb: 3150, Epic: 10000 };

export type SoulficeKind = 'Troop Type I' | 'Troop Type II' | 'Infantry Type I' | 'Infantry Type II' | 'Cavalry Type I' | 'Cavalry Type II' | 'Archer Type I' | 'Archer Type II' | 'Upgrade' | 'Research';
export const SOULFICE_KINDS: SoulficeKind[] = ['Troop Type I', 'Troop Type II', 'Infantry Type I', 'Infantry Type II', 'Cavalry Type I', 'Cavalry Type II', 'Archer Type I', 'Archer Type II', 'Upgrade', 'Research'];

export interface SoulficeStats { legion: { stat: string; pct: number }[]; heroAtkDef: number; bonusLines: number; source: string }

/** Known values (quality, enhancement, stone family) from in-game screens. */
const KNOWN: { quality: SoulficeQuality; enh: number; family: 'troop' | 'type'; legionPct: number; heroAtkDef: number; bonusLines: number }[] = [
  { quality: 'Superb', enh: 20, family: 'type', legionPct: 30, heroAtkDef: 300, bonusLines: 4 },
  { quality: 'Epic', enh: 25, family: 'type', legionPct: 60, heroAtkDef: 600, bonusLines: 5 },
  { quality: 'Epic', enh: 25, family: 'troop', legionPct: 30, heroAtkDef: 600, bonusLines: 5 },
  { quality: 'Legendary', enh: 25, family: 'troop', legionPct: 40, heroAtkDef: 800, bonusLines: 5 },
  { quality: 'Legendary', enh: 30, family: 'troop', legionPct: 45, heroAtkDef: 1000, bonusLines: 6 },
];

/** Stat names a stone gives: Type I = ATK + DEF, Type II = ATK + HP; troop stones apply to all troops. */
export function soulficeStatNames(kind: SoulficeKind): string[] {
  if (kind === 'Upgrade' || kind === 'Research') return [];
  const who = kind.startsWith('Troop') ? 'Troop' : kind.split(' ')[0]!;
  return kind.endsWith('II') ? [`${who} ATK`, `${who} HP`] : [`${who} ATK`, `${who} DEF`];
}

export function soulficeStats(quality: SoulficeQuality, enh: number, kind: SoulficeKind): SoulficeStats | null {
  if (kind === 'Upgrade' || kind === 'Research') return null;
  const family = kind.startsWith('Troop') ? 'troop' : 'type';
  const k = KNOWN.find((x) => x.quality === quality && x.enh === enh && x.family === family);
  if (!k) return null;
  return { legion: soulficeStatNames(kind).map((stat) => ({ stat, pct: k.legionPct })), heroAtkDef: k.heroAtkDef, bonusLines: k.bonusLines, source: 'in-game' };
}

/** Enhancement levels with known values, for the hint under the picker. */
export function soulficeKnownLevels(quality: SoulficeQuality, kind: SoulficeKind): number[] {
  const family = kind.startsWith('Troop') ? 'troop' : 'type';
  return KNOWN.filter((x) => x.quality === quality && x.family === family).map((x) => x.enh);
}
