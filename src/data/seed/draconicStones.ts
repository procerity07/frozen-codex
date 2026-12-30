/**
 * Draconic Stones, as listed on the community wiki (Draconic Stone page).
 * Everything here is copied from the wiki tables. Rows the wiki page did not show are left out, never filled in,
 * and the app says "not listed yet" for them. In-game checks are kept in the dragon guide (src/data/seed/guides.ts).
 */
export const DRACONIC_QUALITIES = ['Common', 'Uncommon', 'Superb', 'Epic', 'Legendary'] as const;
export type DraconicQuality = (typeof DRACONIC_QUALITIES)[number];

export interface DraconicSlot { id: string; name: string; dragonLevel: 30 | 40 | 50; stats: [string, string, string] }

/** The eight slots, in wheel order of unlock. The wiki spells the Frigid stone "Frost"; the game says Frigid. */
export const DRACONIC_SLOTS: DraconicSlot[] = [
  { id: 'fiery', name: 'Fiery', dragonLevel: 30, stats: ['Cavalry ATK', 'Archer DEF', 'Troop HP'] },
  { id: 'frigid', name: 'Frigid', dragonLevel: 30, stats: ['Infantry ATK', 'Cavalry DEF', 'Troop HP'] },
  { id: 'hurricane', name: 'Hurricane', dragonLevel: 30, stats: ['Infantry ATK', 'Archer HP', 'Troop DEF'] },
  { id: 'lightning', name: 'Lightning', dragonLevel: 30, stats: ['Archer ATK', 'Infantry DEF', 'Troop HP'] },
  { id: 'meteor', name: 'Meteor', dragonLevel: 30, stats: ['Cavalry ATK', 'Infantry HP', 'Troop DEF'] },
  { id: 'hydro', name: 'Hydro', dragonLevel: 30, stats: ['Archer ATK', 'Cavalry HP', 'Troop DEF'] },
  { id: 'nature', name: 'Nature', dragonLevel: 40, stats: ['Troop ATK', 'Troop DEF', 'Troop HP'] },
  { id: 'wild', name: 'Wild', dragonLevel: 50, stats: ['Troop ATK', 'Troop DEF', 'Troop HP'] },
];

/**
 * Wiki "Cost" table: Enhance EXP to reach each level, by quality. The wiki page lists only some qualities per level
 * (levels 2 to 11 so far), so many cells are missing. In-game checks in the guide (Uncommon +3→+4 7,500, +4→+5 10,000)
 * are not in this table.
 */
export const DRACONIC_ENHANCE_EXP: { level: number; exp: Partial<Record<DraconicQuality, number>> }[] = [
  { level: 2, exp: { Common: 1_000, Uncommon: 2_500, Epic: 25_000, Legendary: 50_000 } },
  { level: 3, exp: { Common: 2_000, Uncommon: 5_000, Legendary: 100_000 } },
  { level: 4, exp: { Common: 3_000, Legendary: 150_000 } },
  { level: 5, exp: { Epic: 100_000, Legendary: 200_000 } },
  { level: 6, exp: { Superb: 50_000, Legendary: 250_000 } },
  { level: 7, exp: { Uncommon: 15_000, Superb: 60_000, Legendary: 300_000 } },
  { level: 8, exp: { Superb: 80_000, Epic: 200_000, Legendary: 400_000 } },
  { level: 9, exp: { Superb: 100_000, Epic: 250_000, Legendary: 500_000 } },
  { level: 10, exp: { Superb: 120_000, Legendary: 600_000 } },
  { level: 11, exp: { Superb: 140_000, Legendary: 700_000 } },
];

/** Wiki "Ascending" table: Draconic Shards of the same quality. Stars 6 to 9 are the red stars (1 to 4); the wiki lists no shard cost for the fourth red star. */
export const DRACONIC_ASCEND_SHARDS: { stars: number; shards: number }[] = [
  { stars: 5, shards: 100 }, { stars: 6, shards: 200 }, { stars: 7, shards: 400 }, { stars: 8, shards: 800 },
];
export const DRACONIC_STARS_TOP = 9;

/** Wiki "Shard Worth" table. The wiki calls the third quality "Rare"; the game's name for it is not confirmed here. */
export const DRACONIC_SHARD_WORTH: { shard: string; worth: number }[] = [
  { shard: 'Draconic Holy Water', worth: 10 }, { shard: 'Common', worth: 20 }, { shard: 'Uncommon', worth: 100 },
  { shard: 'Rare', worth: 400 }, { shard: 'Epic', worth: 1_000 }, { shard: 'Legendary', worth: 2_000 },
];

/** One wiki stat row. unit/troop are in %; a cell the wiki left blank or showed as "???" is left out. `check` = the row looks inconsistent with its neighbours on the wiki. */
export interface DraconicStatRow { level: number; stars: number; power?: number; unit?: number; troop?: number; check?: string }
const r = (level: number, stars: number, power: number | undefined, unit: number | undefined, troop: number | undefined, check?: string): DraconicStatRow => ({ level, stars, power, unit, troop, ...(check ? { check } : {}) });

/**
 * Wiki stat tables per quality: power and the Archer/Infantry/Cavalry stat ("unit") and Troop stat, in %.
 * Stars 4 and 5 are gold stars; 6 to 9 are the first to fourth red star. Every quality is listed, but
 * the Common table we were given stops at level 8 and the Superb, Epic and Uncommon tables have gaps. A missing row is not guessed.
 */
export const DRACONIC_STATS: Partial<Record<DraconicQuality, DraconicStatRow[]>> = {
  Common: [
    r(1, 4, 56_000, 5, 2.5), r(1, 5, 86_000, 7.5, 3.75), r(1, 6, 114_000, 10, 5),
    r(2, 4, 65_400, 5.7, 2.85), r(2, 5, 95_400, 8.2, 4.1), r(2, 6, 123_400, 10.7, 5.35),
    r(3, 4, 76_000, 6.4, 3.2), r(3, 5, 106_000, 8.9, 4.45), r(3, 6, 134_000, 11.4, 5.7),
    r(4, 4, 90_000, 7.3, 3.65), r(4, 5, 120_000, 9.8, 4.9), r(4, 6, 148_000, 12.3, 6.15),
    r(5, 4, 106_000, 8.4, 4.2), r(5, 5, 136_000, 10.9, 5.45), r(5, 6, 164_000, 13.4, 6.7),
    r(6, 4, 122_000, 9.6, 4.8),
    r(7, 4, 142_000, 10.9, 5.45), r(7, 5, 172_000, 13.4, 6.7),
    r(8, 4, 162_000, 12.3, 6.15), r(8, 5, 192_000, 14.8, 7.4),
  ],
  Uncommon: [
    r(1, 4, 152_000, 10, 5), r(1, 5, 220_000, 15, 7.5),
    r(2, 4, 171_000, 11.4, 5.7), r(2, 5, 239_000, 16.4, 8.2),
    r(3, 4, 194_000, 12.8, 6.4),
    r(6, 4, 284_000, 19.2, 9.6), r(6, 5, 720_000, 47.7, 23.85, 'Power and stats are far above the neighbouring rows (they match the Superb Lv. 6 5★ row).'), r(6, 6, 432_000, 29.2, 14.6), r(6, 7, 592_000, 39.2, 19.6),
    r(7, 4, 322_000, 21.8, 10.9), r(7, 5, 390_000, 26.8, 13.4), r(7, 6, 470_000, 31.8, 15.9),
  ],
  Superb: [
    r(1, 5, 420_000, 27, 13.5), r(1, 6, 560_000, 36, 18), r(1, 7, 860_000, 54, 27),
    r(2, 5, 462_000, 30.15, 15.075), r(2, 6, 602_000, 39.15, 19.575),
    r(3, 4, 374_000, 24.3, 12.15), r(3, 5, 514_000, 33.3, 16.65),
    r(4, 4, 434_000, 28.35, 14.175), r(4, 5, 574_000, 37.35, 18.675), r(4, 6, 714_000, 46.35, 23.175), r(4, 7, 1_014_000, 64.35, 32.175),
    r(5, 4, 500_000, 33.3, 16.65), r(5, 5, 640_000, 42.3, 21.15), r(5, 6, 780_000, 51.3, 25.65), r(5, 7, 1_080_000, 69.3, 34.65),
    r(6, 4, 580_000, 38.7, 19.35), r(6, 5, 720_000, 47.7, 23.85), r(6, 6, 860_000, 56.7, 28.35), r(6, 7, 1_160_000, 74.7, 37.35), r(6, 8, 1_580_000, 50.85, 101.7, 'The two stats look swapped or mistyped on the wiki (Archer/Infantry/Cavalry is lower than the 2★ row).'),
    r(7, 4, 660_000, 44.55, 22.275), r(7, 5, 800_000, 53.55, 26.775), r(7, 6, 940_000, 62.55, 31.275), r(7, 7, 1_240_000, 80.55, 40.275),
    r(8, 4, 760_000, 50.85, 24.425, 'Troop stat is not half of the Archer/Infantry/Cavalry stat like the other rows; may be a typo on the wiki.'), r(8, 5, 900_000, 59.85, 29.925), r(8, 6, 1_040_000, 68.85, 34.425), r(8, 7, 1_340_000, 86.85, 43.425),
    r(9, 5, 1_000_000, 66.6, 33.3), r(9, 6, 1_140_000, 75.6, 37.8), r(9, 7, 1_440_000, 93.6, 46.8),
    r(10, 5, 1_120_000, 74.25, 37.125), r(10, 6, 1_260_000, 83.25, 41.625), r(10, 7, 1_560_000, undefined, 50.625),
    r(11, 4, 1_540_000, 100.2, 50.1, 'A 4★ row with higher power and stats than the 5★ row; it is identical to the Epic Lv. 11 4★ row, so it may be a copy on the wiki.'), r(11, 5, 1_220_000, 82.8, 41.4), r(11, 6, 1_360_000, 91.8, 45.9), r(11, 7, 1_660_000, 109.8, 54.9),
    r(12, 5, 1_360_000, 91.35, 45.675), r(12, 6, 1_500_000, 100.35, 50.175), r(12, 7, 1_800_000, 118.35, 59.175), r(12, 8, 2_220_000, 145.35, 72.675),
    r(13, 7, 1_940_000, 127.8, 63.9), r(14, 7, 2_080_000, 137.7, 68.85), r(15, 8, 2_660_000, undefined, 87.525),
    r(16, 8, 2_820_000, 186.3, 93.15), r(18, 8, 3_160_000, 210.15, 105.075),
    r(20, 7, 3_060_000, 209.7, 104.85), r(20, 8, 3_480_000, 236.7, 118.35),
  ],
  Epic: [
    r(1, 4, 560_000, 32, 16), r(1, 5, 860_000, 48, 24),
    r(2, 4, 612_000, 35.85, 17.925), r(2, 5, 912_000, 51.85, 25.925), r(2, 7, 1_752_000, 99.85, 49.925),
    r(3, 4, 674_000, 39.7, 19.85), r(3, 5, 974_000, 55.7, 27.85),
    r(4, 4, 748_000, 44.65, 22.325), r(4, 5, 1_048_000, 60.65, 30.325), r(4, 6, 1_328_000, 76.65, 38.325),
    r(5, 4, 840_000, 50.7, 25.35), r(5, 5, 1_140_000, 66.7, 33.35), r(5, 6, 1_420_000, 82.7, 41.35),
    r(6, 4, 920_000, 57.3, 28.65), r(6, 5, 1_220_000, 73.3, 36.65),
    r(7, 4, 1_020_000, 64.45, 32.225), r(7, 5, 1_320_000, 80.45, 40.225), r(7, 6, 1_600_000, 96.45, 48.225),
    r(8, 4, 1_140_000, 72.15, 36.075), r(8, 5, 1_440_000, 88.15, 44.075), r(8, 6, 1_720_000, 104.15, 52.075),
    r(9, 4, 1_260_000, 80.4, 40.2), r(9, 5, 1_560_000, 96.4, 48.2),
    r(10, 4, 1_400_000, 89.75, 44.875), r(10, 5, 1_700_000, 105.75, 52.875), r(10, 6, 1_980_000, 121.75, 60.875),
    r(11, 4, 1_540_000, 100.2, 50.1), r(11, 5, 1_840_000, 116.2, 58.1), r(11, 6, 2_120_000, 132.2, 66.1), r(11, 7, 2_680_000, 164.2, 82.1), r(11, 8, 3_580_000, 212.2, 106.1),
    r(12, 5, 2_000_000, 126.65, 63.325), r(14, 5, 2_360_000, 150.3, 75.15),
    r(15, 5, 2_540_000, 162.95, 81.475), r(15, 6, 2_820_000, 178.95, 89.475),
    r(16, 6, 3_020_000, 192.7, 96.35), r(17, 5, 2_860_000, 191, 95.5),
  ],
  Legendary: [
    r(1, 4, undefined, 50, 25, 'Only the stats were visible in the wiki screenshot (the power cell was cut off).'), r(1, 5, 1_280_000, 75, 37.5), r(1, 6, 1_700_000, 100, 50),
    r(2, 4, 936_000, 55.6, 27.8), r(2, 5, 1_356_000, 80.6, 40.3), r(2, 7, 2_676_000, 155.6, 77.8),
    r(3, 4, 1_026_000, 61.2, 30.6), r(3, 5, 1_446_000, 86.2, 43.1),
    r(4, 4, 1_140_000, 68.4, 34.2), r(4, 5, 1_560_000, 93.4, 46.7), r(4, 6, 1_980_000, 118.4, 59.2),
    r(5, 4, 1_260_000, 77.2, 38.6), r(5, 5, 1_680_000, 102.2, 51.1), r(5, 6, 2_100_000, 127.2, 63.6), r(5, 7, 3_000_000, 177.2, 88.6),
    r(6, 4, 1_400_000, 86.8, 43.4), r(6, 5, 1_820_000, 111.8, 55.9), r(6, 6, 2_240_000, 136.8, 68.4),
    r(7, 4, 1_540_000, 97.2, 48.6), r(7, 5, 1_960_000, 122.2, 61.1), r(7, 6, 2_380_000, 147.2, 73.6),
    r(8, 4, 1_700_000, 108.4, 54.2), r(8, 5, 2_120_000, 133.4, 66.7), r(8, 7, 3_440_000, 208.4, 104.2),
    r(9, 4, 1_900_000, 120.4, 60.2), r(9, 5, 2_320_000, 145.4, 72.7), r(9, 6, 2_740_000, 170.4, 85.2),
    r(10, 4, 2_080_000, 134, 67), r(10, 5, 2_500_000, 159, 79.5), r(10, 6, 2_920_000, 184, 92), r(10, 7, 3_820_000, 234, 117),
    r(11, 4, 2_300_000, 149.2, 74.6), r(11, 5, 2_720_000, 174.2, 87.1), r(11, 6, 3_140_000, 199.2, 99.6), r(11, 7, 4_040_000, 249.2, 124.6), r(11, 8, 5_240_000, 324.2, 162.1),
    r(12, 4, 2_520_000, 164.4, 82.2), r(12, 5, 2_940_000, 189.4, 94.7), r(12, 6, 3_360_000, 214.4, 107.2), r(12, 7, 4_260_000, 264.4, 132.2),
    r(13, 5, 3_180_000, 206.2, 103.1), r(13, 6, 3_600_000, 231.2, 115.6), r(13, 7, 4_500_000, 281.2, 140.6), r(13, 9, 7_900_000, 481.2, 240.6),
    r(14, 6, 3_900_000, 248.8, 124.4), r(14, 7, 4_800_000, 298.8, 149.4), r(14, 8, 6_000_000, 373.8, 186.9),
    r(15, 7, 5_000_000, 317.2, 158.6), r(15, 8, 6_200_000, 392.2, 196.1),
    r(16, 6, 4_500_000, 287.2, 143.6), r(16, 8, 6_600_000, 412.2, 206.1),
    r(17, 6, 4_700_000, 308, 154), r(17, 8, 6_800_000, 433, 216.5), r(17, 9, 9_000_000, 558, 279),
    r(18, 8, 7_200_000, 454.6, 227.3), r(18, 9, 9_400_000, 579.6, 289.8),
    r(19, 8, 7_400_000, 477.8, 238.9), r(19, 9, 9_600_000, 602.8, 301.4),
    r(20, 8, 7_800_000, 501.8, 250.9), r(20, 9, 10_000_000, 626.8, 313.4),
  ],
};

export interface DraconicRefinementRow { level: number; bonus: number; stars: number; quality: DraconicQuality; stones: number; crests: number }
/** Wiki "Draconic Stone Refinement" table: each level gives Troop HP, DEF and ATK +bonus% and needs `stones` equipped stones of at least `stars` and `quality`. */
const f = (level: number, bonus: number, stars: number, quality: DraconicQuality, stones: number, crests: number): DraconicRefinementRow => ({ level, bonus, stars, quality, stones, crests });
export const DRACONIC_REFINEMENT: DraconicRefinementRow[] = [
  f(1, 2, 4, 'Uncommon', 6, 50), f(2, 4, 4, 'Uncommon', 6, 100), f(3, 6, 4, 'Uncommon', 6, 150),
  f(4, 8, 4, 'Superb', 7, 200), f(5, 10, 4, 'Superb', 7, 250), f(6, 12, 4, 'Superb', 7, 300), f(7, 15, 4, 'Superb', 7, 350), f(8, 18, 4, 'Superb', 7, 400),
  f(9, 21, 4, 'Epic', 8, 450), f(10, 24, 4, 'Epic', 8, 500), f(11, 27, 4, 'Epic', 8, 550), f(12, 31, 4, 'Epic', 8, 600),
  f(13, 35, 4, 'Legendary', 8, 650), f(14, 39, 4, 'Legendary', 8, 700), f(15, 43, 4, 'Legendary', 8, 750), f(16, 48, 4, 'Legendary', 8, 800),
  f(17, 53, 5, 'Legendary', 8, 850), f(18, 58, 5, 'Legendary', 8, 900), f(19, 64, 5, 'Legendary', 8, 950), f(20, 70, 5, 'Legendary', 8, 1_000),
  f(21, 76, 6, 'Legendary', 8, 1_200),
];
