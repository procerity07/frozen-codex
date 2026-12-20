import type { BondGift, BondGroup, BondLevel, CurioStarCost } from '@/types/game';

/**
 * Hero Bond levels 1–95 (community wiki Hero Bond page): Lv. 1 needs 1,000 EXP and Lv. 95 needs 330,000.
 * In-game values for Lv. 7, 18, 21, 23, 27, 30, 39, 40, 42, 44, 45, 47, 55, 70 and 71 are in BOND_IN_GAME; other levels are ESTIMATED in a straight line between known points.
 * Each level also needs a minimum hero enhancement (e.g. Hero1 at Lv. 6, Hero6 at Lv. 56).
 * Titles: Stranger (Lv. 1) and Confidant (Lv. 80+) as supplied in the project brief; per-level bonuses are not verified.
 */
const BOND_MAX = 95;
const BOND_EXP_FIRST = 1000;
const BOND_EXP_LAST = 330000;
/**
 * EXP to the next level read from in-game Hero Favorability screens (player screenshots, Dec 2026): Edith, Boyd, Tania and Sodoma
 * for Lv. 45–71; Lylia, Tutanhet, Isabella, Rodriguez, Carvell and Sodoma for Lv. 7–40 (20 Dec 2026).
 * From Lv. 18 to 55 each level needs 1,000 more than the last ((level − 4) × 1,000); Lv. 7 needs 4,000.
 */
export const BOND_IN_GAME: Record<number, { exp: number; title: string }> = {
  7: { exp: 4_000, title: 'First Encounter' }, 18: { exp: 14_000, title: 'Chance Meeting' }, 21: { exp: 17_000, title: 'Familiar I' },
  23: { exp: 19_000, title: 'Familiar I' }, 27: { exp: 23_000, title: 'Familiar I' }, 30: { exp: 26_000, title: 'Familiar I' }, 39: { exp: 35_000, title: 'Familiar II' }, 40: { exp: 36_000, title: 'Familiar II' },
  42: { exp: 38_000, title: 'Friend' }, 44: { exp: 40_000, title: 'Friend' }, 45: { exp: 41_000, title: 'Friend' }, 47: { exp: 43_000, title: 'Friend' }, 55: { exp: 51_000, title: 'Friend' }, 70: { exp: 110_000, title: 'Intimate' }, 71: { exp: 115_000, title: 'Intimate' },
};
// Known points: the two wiki values and the in-game ones. Levels between them are estimated in a straight line.
const BOND_ANCHORS: [number, number][] = [[1, BOND_EXP_FIRST], ...Object.entries(BOND_IN_GAME).map(([l, v]) => [Number(l), v.exp] as [number, number]), [BOND_MAX, BOND_EXP_LAST]];
export const bondLevels: BondLevel[] = Array.from({ length: BOND_MAX }, (_, i) => {
  const level = i + 1;
  const hi = BOND_ANCHORS.findIndex(([l]) => l >= level);
  const [l1, e1] = BOND_ANCHORS[Math.max(0, hi - 1)]!; const [l2, e2] = BOND_ANCHORS[hi]!;
  const exp = l2 === level ? e2 : Math.round((e1 + ((e2 - e1) * (level - l1)) / (l2 - l1)) / 100) * 100;
  const title = BOND_IN_GAME[level]?.title ?? (level >= 80 ? 'Confidant' : level === 1 ? 'Stranger' : '');
  return { level, title, expToNext: exp, bonus: 'Not verified' };
});

/** Wiki Hero Bond page: EXP per gift level; same-element gifts give more. Gift names are not given. */
export const bondGifts: BondGift[] = [
  { tier: 1, name: 'Bond Gift I', exp: 100, sameElementExp: 200 },
  { tier: 2, name: 'Bond Gift II', exp: 500, sameElementExp: 1000 },
  { tier: 3, name: 'Bond Gift III', exp: 1000, sameElementExp: 2000 },
  { tier: 4, name: 'Bond Gift IV', exp: 5000, sameElementExp: 25000 },
  { tier: 5, name: 'Bond Gift V', exp: 10000, sameElementExp: 50000 },
];

// Membership of the first three groups follows the community wiki Hero Bond page
// (https://puzzles-chaos.fandom.com/wiki/Hero_Bond). Members not in this app's hero list are kept in otherMembers.
export const bondGroups: BondGroup[] = [
  {
    id: 'sanguine-serenade', name: 'Sanguine Serenade', members: ['norris', 'eris', 'carvell', 'edith', 'setemos'],
    verified: true, bonusesVerified: true,
    bonuses: [{ level: 40, effect: '3 heroes at favorability Lv. 40: Archer ATK +20%, Cavalry DEF +20%, Infantry HP +20%' }, { level: 70, effect: '4 heroes at Lv. 70: Archer ATK +30%, Cavalry DEF +30%, Infantry HP +30%' }, { level: 99, effect: '5 heroes at Lv. 99: Archer ATK +50%, Cavalry DEF +50%, Infantry HP +50%' }],
  },
  {
    id: 'octet-wanderers', name: 'Octet Wanderers', members: ['fiona', 'tania', 'apan', 'sodoma', 'sirona'],
    verified: true, bonusesVerified: true,
    bonuses: [{ level: 40, effect: '3 heroes at favorability Lv. 40: Cavalry ATK +20%, Infantry DEF +20%, Archer HP +20%' }, { level: 70, effect: '4 heroes at Lv. 70: Cavalry ATK +30%, Infantry DEF +30%, Archer HP +30%' }, { level: 99, effect: '5 heroes at Lv. 99: Cavalry ATK +50%, Infantry DEF +50%, Archer HP +50%' }],
  },
  {
    id: 'rhapsody-of-genesis', name: 'Rhapsody of Genesis', members: ['edmund', 'rodriguez', 'kujo-mamoru', 'freya', 'saya'],
    verified: true, bonusesVerified: true,
    bonuses: [{ level: 40, effect: '3 heroes at favorability Lv. 40: Infantry ATK +20%, Archer DEF +20%, Cavalry HP +20%' }, { level: 70, effect: '4 heroes at Lv. 70: Infantry ATK +30%, Archer DEF +30%, Cavalry HP +30%' }, { level: 99, effect: '5 heroes at Lv. 99: Infantry ATK +50%, Archer DEF +50%, Cavalry HP +50%' }],
  },
];

/** Curio ascension: Weapon Forge Lv. 20 unlocks curios. */
/**
 * Curio ascension (wiki Curio page): 500 Spinel; then 2,000 Spinel + 100 Crystal; 5,000 + 200; 10,000 + 500.
 * In-game Weapon Ascend screens (Dec 2026) confirm 4★→5★ 500 Spinel, 5★→6★ 2,000 + 100, 6★→7★ 5,000 + 200. Each step raises the
 * Legion (passive) Troop ATK/DEF/HP; the hero's own ATK/DEF/HP does not change. 7★→8★ confirmed in-game too (Dec 2026, Demon Servant +16):
 * 10,000 Spinel + 500 Crystal; Legion +48% → +68%; power 1,985,000 → 2,685,000; hero ATK/DEF/HP unchanged (+600/+600/+1,200).
 */
export const curioStarCosts: CurioStarCost[] = [
  { star: 5, spinel: 500, crystal: 0, unlocks: 'Higher Legion Troop ATK/DEF/HP (e.g. +1% → +6% at Enhance +1)' },
  { star: 6, spinel: 2000, crystal: 100, unlocks: 'Higher Legion Troop ATK/DEF/HP (e.g. +13% → +23% at Enhance +10)' },
  { star: 7, spinel: 5000, crystal: 200, unlocks: 'Higher Legion Troop ATK/DEF/HP (e.g. +26% → +41% at Enhance +12)' },
  { star: 8, spinel: 10000, crystal: 500, unlocks: 'Higher Legion Troop ATK/DEF/HP (e.g. +48% → +68% at Enhance +16)' },
];


export const elementWheel = {
  cycle: ['Fire', 'Nature', 'Ice'] as const,
  description: 'Fire beats Nature, Nature beats Ice, Ice beats Fire. Light and Dark deal bonus damage to each other.',
  advantage: 1.3,
};

export const troopTriangle = {
  cycle: ['Infantry', 'Archer', 'Cavalry'] as const,
  description: 'Infantry beats Archer, Archer beats Cavalry, Cavalry beats Infantry.',
  formations: [
    { name: 'Infantry Formation', unlock: 'Institute Lv. 28', effect: 'Infantry DEF/HP up while Infantry is at least 50% of the march.' },
    { name: 'Cavalry Formation', unlock: 'Institute Lv. 28', effect: 'Cavalry ATK up while Cavalry is at least 50% of the march.' },
    { name: 'Archer Formation', unlock: 'Institute Lv. 28', effect: 'Archer ATK/Lethality up while Archers are at least 50% of the march.' },
  ],
};
