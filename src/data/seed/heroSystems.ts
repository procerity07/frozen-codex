import type { BondGift, BondGroup, BondLevel, CurioStarCost } from '@/types/game';

/**
 * Hero Bond levels 1–98 (community wiki Hero Bond page): EXP from each level to the next, up to Lv. 99.
 * In-game values for Lv. 7, 18, 21, 23, 27, 30, 39, 40, 42, 44, 45, 47, 55, 70 and 71 are in BOND_IN_GAME; other levels are from the wiki.
 * Each level also needs a minimum hero enhancement (e.g. Hero1 at Lv. 6, Hero6 at Lv. 56).
 * Titles: Stranger (Lv. 1) and Confidant (Lv. 80+) as supplied in the project brief; per-level bonuses are not verified.
 */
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
/**
 * EXP to the next level from the wiki Hero Bond page (read 28 Dec 2026), index 0 = Lv. 1 → 2, last = Lv. 98 → 99.
 * The wiki lists the EXP to reach each level, so its Lv. 8 row is Lv. 7 → 8 here. Read that way it agrees with all 15 in-game values.
 */
const BOND_WIKI = [
  1_400, 1_800, 2_200, 2_600, 3_000, 3_500, 4_000, 4_500, 5_000, 6_000, 7_000, 8_000, 9_000, 10_000,
  11_000, 12_000, 13_000, 14_000, 15_000, 16_000, 17_000, 18_000, 19_000, 20_000, 21_000, 22_000, 23_000, 24_000,
  25_000, 26_000, 27_000, 28_000, 29_000, 30_000, 31_000, 32_000, 33_000, 34_000, 35_000, 36_000, 37_000, 38_000,
  39_000, 40_000, 41_000, 42_000, 43_000, 44_000, 45_000, 46_000, 47_000, 48_000, 49_000, 50_000, 51_000, 52_000,
  53_000, 54_000, 55_000, 60_000, 65_000, 70_000, 75_000, 80_000, 85_000, 90_000, 95_000, 100_000, 105_000, 110_000,
  115_000, 120_000, 125_000, 130_000, 140_000, 150_000, 160_000, 170_000, 180_000, 190_000, 200_000, 210_000, 220_000, 230_000,
  240_000, 250_000, 260_000, 270_000, 280_000, 290_000, 300_000, 310_000, 320_000, 330_000, 340_000, 350_000, 360_000, 370_000,
];
export const bondLevels: BondLevel[] = BOND_WIKI.map((exp, i) => {
  const level = i + 1;
  const title = BOND_IN_GAME[level]?.title ?? (level >= 80 ? 'Confidant' : level === 1 ? 'Stranger' : '');
  return { level, title, expToNext: BOND_IN_GAME[level]?.exp ?? exp, bonus: 'Not verified' };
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
