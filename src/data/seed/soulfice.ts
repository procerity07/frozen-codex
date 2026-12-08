/**
 * Soulfice (Soul Weapon): one stone per hero, active once equipped (the hero does not need to march).
 * From in-game screenshots (Dec 2026) and a community guide. Values are only given where seen in-game.
 */
export type SoulficeQuality = 'Common' | 'Uncommon' | 'Superb' | 'Epic' | 'Legendary' | 'Mythic';
export const SOULFICE_QUALITIES: SoulficeQuality[] = ['Common', 'Uncommon', 'Superb', 'Epic', 'Legendary', 'Mythic'];
/** Highest enhancement per quality (Legendary comes from ascending an Epic +25). */
export const SOULFICE_MAX: Record<SoulficeQuality, number> = { Common: 10, Uncommon: 15, Superb: 20, Epic: 25, Legendary: 30, Mythic: 35 };
/** Heroic Soul Sand to enhance from +0 to max (community guide); Legendary +25 to +30 not recorded. */
export const SOULFICE_SAND_TO_MAX: Partial<Record<SoulficeQuality, number>> = { Common: 550, Uncommon: 1200, Superb: 3150, Epic: 10000 };

export type SoulficeKind = 'Troop Type I' | 'Troop Type II' | 'Infantry Type I' | 'Infantry Type II' | 'Cavalry Type I' | 'Cavalry Type II' | 'Archer Type I' | 'Archer Type II' | 'Building' | 'Research' | 'Training' | 'Gathering';
export const SOULFICE_KINDS: SoulficeKind[] = ['Troop Type I', 'Troop Type II', 'Infantry Type I', 'Infantry Type II', 'Cavalry Type I', 'Cavalry Type II', 'Archer Type I', 'Archer Type II', 'Building', 'Research', 'Training', 'Gathering'];
export const isUtilitySoulfice = (k: SoulficeKind) => k === 'Building' || k === 'Research' || k === 'Training' || k === 'Gathering';
/** Equip needs: 5★+, enhanced +3 or more, Lv. 300+ (community guide part 3). */
export const SOULFICE_EQUIP = { stars: 5, enhancement: 3, level: 300 } as const;
/** Utility stones only come in Superb, Epic and Legendary. */
export const SOULFICE_UTILITY_QUALITIES: SoulficeQuality[] = ['Superb', 'Epic', 'Legendary', 'Mythic'];
/** Each stat's % at max enhancement, per quality (community guide part 3; matches in-game screens). */
export const SOULFICE_MAX_PCT: Record<'troop' | 'type' | 'speed' | 'gather', Partial<Record<SoulficeQuality, number>>> = {
  troop: { Common: 1, Uncommon: 7.5, Superb: 15, Epic: 30, Legendary: 45, Mythic: 65 },
  type: { Common: 2, Uncommon: 15, Superb: 30, Epic: 60, Legendary: 90, Mythic: 130 },
  // Mythic speed seen on the Building stone (12.5%, in-game Gallery Dec 2026).
  speed: { Superb: 3, Epic: 6, Legendary: 10, Mythic: 12.5 },
  gather: { Superb: 1.5, Epic: 3, Legendary: 5, Mythic: 6.25 },
};
export const soulficeFamily = (k: SoulficeKind): keyof typeof SOULFICE_MAX_PCT => (k.startsWith('Troop') ? 'troop' : k === 'Gathering' ? 'gather' : isUtilitySoulfice(k) ? 'speed' : 'type');

export interface SoulficeStats { legion: { stat: string; pct: number }[]; heroAtkDef: number; bonusLines: number | null; source: string }

/** Known values (quality, enhancement, stone family) from in-game screens. */
const KNOWN: { quality: SoulficeQuality; enh: number; family: 'troop' | 'type'; legionPct: number; heroAtkDef: number; bonusLines: number | null }[] = [
  { quality: 'Superb', enh: 20, family: 'type', legionPct: 30, heroAtkDef: 300, bonusLines: 4 },
  { quality: 'Epic', enh: 25, family: 'type', legionPct: 60, heroAtkDef: 600, bonusLines: 5 },
  { quality: 'Epic', enh: 25, family: 'troop', legionPct: 30, heroAtkDef: 600, bonusLines: 5 },
  { quality: 'Legendary', enh: 25, family: 'troop', legionPct: 40, heroAtkDef: 800, bonusLines: 5 },
  { quality: 'Legendary', enh: 30, family: 'troop', legionPct: 45, heroAtkDef: 1000, bonusLines: 6 },
  // Mythic +35 (in-game Gallery, Dec 2026): bonus lines unlock at +5, +10, +15, +20 …; the full count was cut off.
  { quality: 'Mythic', enh: 35, family: 'troop', legionPct: 65, heroAtkDef: 1225, bonusLines: null },
  { quality: 'Mythic', enh: 35, family: 'type', legionPct: 130, heroAtkDef: 1225, bonusLines: null },
];

/** Stat names a stone gives: Type I = ATK + DEF, Type II = ATK + HP; troop stones apply to all troops. */
export function soulficeStatNames(kind: SoulficeKind): string[] {
  if (kind === 'Gathering') return ['Resource Gathering Speed'];
  if (isUtilitySoulfice(kind)) return [`${kind} Speed`];
  const who = kind.startsWith('Troop') ? 'Troop' : kind.split(' ')[0]!;
  return kind.endsWith('II') ? [`${who} ATK`, `${who} HP`] : [`${who} ATK`, `${who} DEF`];
}

export function soulficeStats(quality: SoulficeQuality, enh: number, kind: SoulficeKind): SoulficeStats | null {
  if (isUtilitySoulfice(kind)) return null;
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

/** How Soulfice drop: Soul Forge prayers (community guide part 2). */
export const SOULFICE_PRAYER = {
  levels: [
    { level: 1, totalExp: 0, qualities: 'Common only' },
    { level: 2, totalExp: 100, qualities: 'Common, Uncommon' },
    { level: 3, totalExp: 700, qualities: 'Up to Superb' },
    { level: 4, totalExp: 2200, qualities: 'Up to Epic' },
    { level: 5, totalExp: 5200, qualities: 'All qualities, Red Ascension Crystals unlocked' },
    { level: 6, totalExp: 10200, qualities: 'All qualities' },
  ],
  odds: 'Grand Commercial Sale, free Soulfice, max twice daily 6% · PvE battle, win for a Soulfice box 6% · Arcane Puzzle, Soulfice box if cleared, once daily 5% · Epic reward 9.5% · Advanced reward 23.75%',
  notes: [
    'Soulforge unlocks at Citadel Level 31.',
    'Upgrading the Soulforge raises Prayer Soul capacity (16 at Lv. 1, 40 at Lv. 40) and Prayer Soul recovery speed (about 70% at Lv. 40), so you wait less and waste less at the cap.',
    'Prayer Souls are the blue orbs that refill over time; Heroic Sand is the purple sand each prayer gives, used to enhance Soulfice.',
    'Each prayer uses 1 Prayer Soul and gives +1 Prayer EXP plus Heroic Souls.',
    'Pity: every 20 prayers the next one is a Divine Reward with a guaranteed Soulfice (quality not guaranteed); the counter then resets.',
    'PvE battles restrict you to heroes of one random element. With Auto Prayer you get only about 3 seconds before the game picks your 5 highest-power heroes, so pray manually if you do not want to lose free Soulfice boxes.',
    'Higher Prayer Level means better qualities: early levels drop mostly Common and Uncommon, so do not invest sand heavily before Level 3–5.',
  ],
};
