import { ENHANCE_CONFIRMED, HOLYSTONE_WIKI } from './codexConfirmed';
import type {
  BuildingInfo, CitadelLevel, DraconicStone, DragonLairRow, GearSlot, GearStage, GloryBuilding, HolystoneSet, RuneSet, TotemSet, UpgradeCostRow,
} from '@/types/game';

export const buildings: BuildingInfo[] = [
  { id: 'citadel', name: 'Citadel', purpose: 'Core building; caps every other building level.', maxLevel: 45, unlockCitadel: 1 },
  { id: 'wall', name: 'Wall', purpose: 'City defence; required for every Citadel level.', maxLevel: 45, unlockCitadel: 1, gloryStat: 'Cavalry DEF' },
  { id: 'lookout', name: 'Lookout', purpose: 'Scouting and incoming-march intel.', maxLevel: 45, unlockCitadel: 3 },
  { id: 'warehouse', name: 'Warehouse', purpose: 'Protects resources from plunder.', maxLevel: 45, unlockCitadel: 2, gloryStat: 'Archer DEF' },
  { id: 'mesdi-portal', name: 'Mesdi Portal', purpose: 'Portal chapters (24) and Monthly Recruit Trial.', maxLevel: 40, unlockCitadel: 5 },
  { id: 'archer-camp', name: 'Archer Camp', purpose: 'Trains Archers.', maxLevel: 45, unlockCitadel: 1, gloryStat: 'Archer ATK' },
  { id: 'infantry-camp', name: 'Infantry Camp', purpose: 'Trains Infantry.', maxLevel: 45, unlockCitadel: 1, gloryStat: 'Infantry ATK' },
  { id: 'cavalry-camp', name: 'Cavalry Camp', purpose: 'Trains Cavalry.', maxLevel: 45, unlockCitadel: 1, gloryStat: 'Cavalry ATK' },
  { id: 'vehicle-workshop', name: 'Vehicle Workshop', purpose: 'Siege vehicles.', maxLevel: 45, unlockCitadel: 8 },
  { id: 'medical-tent', name: 'Medical Tent', purpose: 'Holds wounded troops (T1 buffer).', maxLevel: 45, unlockCitadel: 2 },
  { id: 'weapon-forge', name: 'Weapon Forge', purpose: 'Gear, Runes (Lv. 8; Troop Runes Lv. 15), Totems (Lv. 16), Curios (Lv. 20), Holystones (Lv. 25).', maxLevel: 45, unlockCitadel: 6, gloryStat: 'Cavalry HP' },
  { id: 'posthouse', name: 'Posthouse', purpose: 'Resource transfer to allies.', maxLevel: 45, unlockCitadel: 7, gloryStat: 'Infantry HP' },
  { id: 'furnace', name: 'Furnace', purpose: 'Iron production.', maxLevel: 45, unlockCitadel: 4 },
  { id: 'quarry', name: 'Quarry', purpose: 'Stone production.', maxLevel: 45, unlockCitadel: 3 },
  { id: 'embassy', name: 'Embassy', purpose: 'Alliance reinforcement capacity.', maxLevel: 45, unlockCitadel: 4, gloryStat: 'Archer HP' },
  { id: 'farm', name: 'Farm', purpose: 'Food production.', maxLevel: 45, unlockCitadel: 1 },
  { id: 'residence', name: 'Residence', purpose: 'Training capacity and training speed.', maxLevel: 45, unlockCitadel: 1 },
  { id: 'dragon-lair', name: "Dragon's Lair", purpose: 'Dragon upgrades and Draconic Stones.', maxLevel: 45, unlockCitadel: 1 },
  { id: 'lumberyard', name: 'Lumberyard', purpose: 'Wood production.', maxLevel: 45, unlockCitadel: 1 },
  { id: 'war-hall', name: 'War Hall', purpose: 'Rally capacity.', maxLevel: 45, unlockCitadel: 10 },
  { id: 'institute', name: 'Institute', purpose: 'Research; Formations at Lv. 28.', maxLevel: 45, unlockCitadel: 3, gloryStat: 'Infantry DEF' },
  { id: 'sanctuary', name: 'Sanctuary', purpose: 'Holy Light free revival of dead troops.', maxLevel: 40, unlockCitadel: 12 },
  { id: 'wishing-pool', name: 'Wishing Pool', purpose: 'Daily free resource claims.', maxLevel: 45, unlockCitadel: 11 },
  { id: 'gold-rush-guild', name: 'Gold Rush Guild', purpose: 'Carriage transports; more carriages and shorter trips.', maxLevel: 45, unlockCitadel: 5 },
  { id: 'soul-forge-temple', name: 'Soul Forge Temple', purpose: 'Soulfice for heroes; unlocks at Citadel 31.', maxLevel: 45, unlockCitadel: 31 },
  { id: 'well-of-life', name: 'Well of Life', purpose: 'EXP Potion output and storage.', maxLevel: 45, unlockCitadel: 1 },
];

const unlockNotes: Record<number, string[]> = {
  6: ['Lich Attack', 'Weapon Forge'], 10: ['Fort Contest', 'War Hall'], 12: ['Sanctuary'], 15: ['Glory Levels', 'Alliance Showdown'],
  16: ['Totem Set I'], 20: ['Curios', 'Rune Set V'], 25: ['Holystone Set I', 'Ancient Tomes'], 28: ['Institute Formations'], 30: ['Astronomy Tomes', 'T11 troops'],
  31: ['Totem Set V', 'Holystone Set IV'], 33: ['Glory Codex'], 35: ['T12 troops'], 37: ['Gold Statues'],
};

/**
 * CITADEL (HQ) LEVELS — edit any value here.
 * Source: player-supplied community table (Citadel 1–40).
 *  - requires: buildings needed before upgrading, as ['Building', level]
 *  - time: build time as dhms(days, hours, minutes, seconds); null = unknown
 *  - food / wood / stone / iron: resource cost (_ is just a thousands separator)
 *  - ancientTome / astronomyTome / gloryCodex / goldStatue: optional, add e.g. ancientTome: 20 to a row
 * Level 9 wood was printed as "163.00" in the source and is entered as 163_000.
 */
interface CitadelRow {
  requires: [string, number][];
  time: number | null;
  food: number; wood: number; stone: number; iron: number;
  ancientTome?: number; astronomyTome?: number; gloryCodex?: number; goldStatue?: number; silverStatue?: number; apocalypseCodex?: number;
}

/**
 * All costs and base build times: community wiki Citadel page (checked 2026-11-25), confirmed against an in-game
 * Citadel 26→27 screen (cost after −5% and flat cuts, and time at +40% speed, both match exactly).
 * Citadel 42→43 also confirmed in-game (Dec 2026): with −30% and flat Builders Set cuts (−14.4M food, −7.2M wood, −3.0M stone,
 * −1.44M iron) the screen shows 374M / 150M / 43.6M / 21.8M and 7,279 Gold Statues (10,400 −30%), matching this table within rounding;
 * Ancient Tome 75.0K, Glory Codex and Apocalypse Codex 1,500 each, and Wall, War Hall, Institute and Infantry Camp Lv. 42 also match.
 * Building requirements come from the player's table.
 */
/** Levels 31–40: Ancient Tome, Astronomy Tome, Glory Codex and Gold Statue from the community wiki Citadel page (checked 2026-11-25); levels 36–40 food/wood/stone/iron also from the wiki (they replace 5%-per-level estimates). */
const dhms = (d: number, h: number, m: number, s: number) => ((d * 24 + h) * 60 + m) * 60 + s;

const citadelTable: Record<number, CitadelRow> = {
  1: { requires: [], time: 3, food: 0, wood: 0, stone: 0, iron: 0 },
  2: { requires: [], time: 60, food: 2_750, wood: 2_750, stone: 0, iron: 0 },
  3: { requires: [], time: 60, food: 3_000, wood: 4_400, stone: 0, iron: 0 },
  4: { requires: [['Wall', 3], ['Embassy', 1]], time: 65, food: 7_000, wood: 7_000, stone: 0, iron: 0 },
  5: { requires: [['Wall', 4], ['Farm', 4], ['Residence', 4]], time: 370, food: 11_900, wood: 11_900, stone: 0, iron: 0 },
  6: { requires: [['Wall', 5], ['Warehouse', 5], ['Infantry Camp', 5]], time: 2_148, food: 21_300, wood: 21_400, stone: 0, iron: 0 },
  7: { requires: [['Wall', 6], ['Cavalry Camp', 6], ['Archery Camp', 6]], time: 4_599, food: 40_600, wood: 40_600, stone: 0, iron: 0 },
  8: { requires: [['Wall', 7], ['Institute', 7]], time: 9_495, food: 81_500, wood: 81_300, stone: 0, iron: 0 },
  9: { requires: [['Wall', 8], ['Weapon Forge', 8]], time: 21_750, food: 162_400, wood: 162_500, stone: 0, iron: 0 },
  10: { requires: [['Wall', 9], ['Warehouse', 9]], time: 34_958, food: 324_800, wood: 325_000, stone: 0, iron: 0 },
  11: { requires: [['Wall', 10], ['Medical Tent', 10]], time: 57_447, food: 626_200, wood: 629_300, stone: 6_600, iron: 0 },
  12: { requires: [['Wall', 11], ['Vehicle Workshop', 11]], time: 89_459, food: 1_136_000, wood: 1_135_200, stone: 25_300, iron: 0 },
  13: { requires: [['Wall', 12], ['Lookout', 12]], time: 132_490, food: 1_917_600, wood: 1_917_300, stone: 68_000, iron: 0 },
  14: { requires: [['Wall', 13], ['Archer Camp', 13]], time: 176_809, food: 3_008_700, wood: 3_012_100, stone: 151_300, iron: 0 },
  15: { requires: [['Wall', 14], ['Posthouse', 14]], time: 226_528, food: 4_371_600, wood: 4_394_600, stone: 292_000, iron: 0 },
  16: { requires: [['Wall', 15], ['Furnace', 15]], time: 257_647, food: 6_037_200, wood: 5_858_100, stone: 501_300, iron: 0 },
  17: { requires: [['Wall', 16], ['Quarry', 16]], time: 285_955, food: 7_812_100, wood: 6_754_300, stone: 793_000, iron: 28_200 },
  18: { requires: [['Wall', 17], ['Infantry Camp', 17]], time: 321_447, food: 10_030_800, wood: 7_618_900, stone: 1_219_700, iron: 75_800 },
  19: { requires: [['Wall', 18], ['Embassy', 18]], time: 416_498, food: 12_909_600, wood: 8_220_800, stone: 1_852_700, iron: 153_400 },
  20: { requires: [['Wall', 19], ['Cavalry Camp', 19]], time: 515_454, food: 16_627_600, wood: 8_319_400, stone: 2_779_100, iron: 276_900 },
  21: { requires: [['Wall', 20], ['Lumberyard', 20]], time: 612_156, food: 21_333_200, wood: 7_487_500, stone: 4_118_600, iron: 466_100 },
  22: { requires: [['Wall', 21], ['War Hall', 21]], time: 726_255, food: 27_263_800, wood: 5_061_500, stone: 6_062_500, iron: 754_600 },
  23: { requires: [['Wall', 22], ['Infantry Camp', 22]], time: 873_672, food: 36_124_500, wood: 6_828_000, stone: 7_529_700, iron: 1_189_200 },
  24: { requires: [['Wall', 23], ['Cavalry Camp', 23]], time: 1_050_998, food: 47_828_900, wood: 9_224_700, stone: 9_261_500, iron: 1_840_900 },
  25: { requires: [['Wall', 24], ['Institute', 24]], time: 1_263_328, food: 63_755_900, wood: 12_453_300, stone: 11_197_200, iron: 2_787_100 },
  26: { requires: [['Wall', 25], ['Embassy', 25]], time: 1_518_553, food: 84_285_300, wood: 16_787_100, stone: 13_459_000, iron: 4_180_600 },
  27: { requires: [['Wall', 26], ['Warehouse', 26]], time: 1_840_950, food: 113_700_900, wood: 22_679_300, stone: 15_922_000, iron: 6_220_800 },
  28: { requires: [['Wall', 27], ['Infantry Camp', 27]], time: 2_228_190, food: 153_041_400, wood: 30_594_400, stone: 18_389_900, iron: 9_138_300 },
  29: { requires: [['Wall', 28], ['Vehicle Depot', 28]], time: 2_669_952, food: 206_299_800, wood: 41_271_800, stone: 24_789_600, iron: 12_336_700 },
  30: { requires: [['Wall', 29], ['Shooter Camp', 29]], time: 3_202_220, food: 278_298_500, wood: 55_923_300, stone: 33_441_100, iron: 16_753_300 },
  31: { requires: [['Wall', 30], ['Infantry Camp', 30], ['Research Center', 30]], time: 4_036_048, food: 375_981_200, wood: 75_216_900, stone: 45_179_000, iron: 22_566_700, ancientTome: 2_000, astronomyTome: 400 },
  32: { requires: [['Wall', 31], ['Cavalry Camp', 31]], time: 4_934_041, food: 375_981_200, wood: 94_547_600, stone: 45_179_000, iron: 22_566_700, ancientTome: 4_000, astronomyTome: 600 },
  33: { requires: [['Wall', 32], ['Archery Camp', 32]], time: 5_896_196, food: 375_981_200, wood: 113_835_300, stone: 45_179_000, iron: 22_566_700, ancientTome: 6_000, astronomyTome: 800 },
  34: { requires: [['Wall', 33], ['Vehicle Workshop', 33]], time: 6_922_514, food: 375_981_200, wood: 133_187_300, stone: 45_179_000, iron: 22_566_700, ancientTome: 8_000, astronomyTome: 1_000 },
  35: { requires: [['Wall', 34], ['Wishing Pool', 34], ['Dragon Lair', 34]], time: 8_012_997, food: 375_981_200, wood: 152_499_500, stone: 45_179_000, iron: 22_566_700, ancientTome: 10_000, astronomyTome: 1_200 },
  36: { requires: [['Wall', 35], ['War Hall', 35], ['Institute', 35]], time: 16_026_000, food: 394_780_000, wood: 160_124_000, stone: 47_437_000, iron: 23_694_000, ancientTome: 22_000, astronomyTome: 1_200, gloryCodex: 500, goldStatue: 1_000 },
  37: { requires: [['Wall', 36], ['War Hall', 36], ['Institute', 36], ['Vehicle Workshop', 36]], time: 24_039_000, food: 414_519_000, wood: 168_130_000, stone: 49_809_000, iron: 24_879_000, ancientTome: 35_000, astronomyTome: 1_200, gloryCodex: 750, goldStatue: 2_500 },
  38: { requires: [['Wall', 37], ['War Hall', 37], ['Institute', 37], ['Infantry Camp', 37]], time: 33_654_600, food: 435_245_000, wood: 176_537_000, stone: 52_300_000, iron: 26_123_000, ancientTome: 40_000, astronomyTome: 1_200, gloryCodex: 1_000, goldStatue: 3_800 },
  39: { requires: [['Wall', 38], ['War Hall', 38], ['Institute', 38], ['Archery Camp', 38]], time: 42_068_250, food: 457_007_000, wood: 185_364_000, stone: 54_915_000, iron: 27_429_000, ancientTome: 50_000, astronomyTome: 1_200, gloryCodex: 1_250, goldStatue: 5_400 },
  40: { requires: [['Wall', 39], ['War Hall', 39], ['Institute', 39], ['Cavalry Camp', 39]], time: 105_170_630, food: 479_857_000, wood: 194_632_000, stone: 57_661_000, iron: 28_801_000, ancientTome: 75_000, astronomyTome: 1_200, gloryCodex: 1_500, goldStatue: 10_400 },
  // Lv. 41–45 from a player cost calculator (Dec 2026); requirements from the in-game Citadel screen. 
  41: { requires: [['Wall', 40], ['War Hall', 40], ['Institute', 40]], time: 110_429_160, food: 503_850_830, wood: 204_363_871, stone: 60_544_156, iron: 30_241_477, ancientTome: 75_000, gloryCodex: 1_500, goldStatue: 10_400, apocalypseCodex: 500 },
  42: { requires: [['Wall', 41], ['War Hall', 41], ['Institute', 41], ['Vehicle Workshop', 41]], time: 115_950_600, food: 529_043_372, wood: 214_582_065, stone: 63_571_364, iron: 31_753_551, ancientTome: 75_000, gloryCodex: 1_500, goldStatue: 10_400, apocalypseCodex: 1_000 },
  43: { requires: [['Wall', 42], ['War Hall', 42], ['Institute', 42], ['Infantry Camp', 42]], time: 121_748_100, food: 555_495_541, wood: 225_311_168, stone: 66_749_932, iron: 33_341_229, ancientTome: 75_000, gloryCodex: 1_500, goldStatue: 10_400, apocalypseCodex: 1_500 },
  44: { requires: [['Wall', 43], ['War Hall', 43], ['Institute', 43], ['Archer Camp', 43]], time: 127835520, food: 583_270_318, wood: 236_576_726, stone: 70_087_429, iron: 35_008_290, ancientTome: 75_000, gloryCodex: 1_500, goldStatue: 10_400, apocalypseCodex: 2_000 },
  45: { requires: [['Wall', 44], ['War Hall', 44], ['Institute', 44], ['Cavalry Camp', 44]], time: 134227320, food: 612_433_834, wood: 248_405_562, stone: 73_591_800, iron: 36_758_705, ancientTome: 75_000, gloryCodex: 1_500, goldStatue: 10_400, apocalypseCodex: 3_000 },
};

import buildingCostsJson from './buildingCosts.json';

/** Per-building upgrade rows from the wiki (base cost and time, before boosts). */
export const buildingCosts = buildingCostsJson as unknown as Record<string, { level: number; cost: Record<string, number>; seconds: number | null; requires?: string }[]>;

import researchJson from './research.json';
/** Institute research: every item and level with cost, time (before speed bonuses), power and the Institute level needed.
 *  Verified (owner confirmed). */
export type ResearchLevel = { level: number; cost: Record<string, number>; seconds: number; power: number; institute: number; requires?: [string, number][] };
export type ResearchItem = { id: string; name: string; category: string; levels: ResearchLevel[] };
export const research = researchJson as unknown as { categories: { id: string; name: string }[]; items: ResearchItem[] };

/** Citadel max level (raised from 40 to 45, in-game Dec 2026). */
export const CITADEL_MAX = 45;

/** Citadel Upgrade Effect screen (in-game, Dec 2026): Troop Cap, Medical Tent Capacity and Power at each level. */
export const citadelEffects: Record<number, { troopCap: number; tentCap: number; power: number }> = {
  32: { troopCap: 106_500, tentCap: 110_000, power: 4_412_168 },
  33: { troopCap: 111_000, tentCap: 115_000, power: 4_819_028 },
  34: { troopCap: 115_500, tentCap: 120_000, power: 5_249_093 },
  35: { troopCap: 120_000, tentCap: 125_000, power: 5_702_363 },
  36: { troopCap: 130_000, tentCap: 130_000, power: 6_417_076 },
  37: { troopCap: 140_000, tentCap: 135_000, power: 7_416_436 },
  38: { troopCap: 150_000, tentCap: 140_000, power: 8_723_649 },
  39: { troopCap: 160_000, tentCap: 145_000, power: 10_361_919 },
  40: { troopCap: 170_000, tentCap: 150_000, power: 12_923_747 },
  41: { troopCap: 180_000, tentCap: 155_000, power: 15_508_496 },
  42: { troopCap: 190_000, tentCap: 160_000, power: 18_610_195 },
  43: { troopCap: 200_000, tentCap: 165_000, power: 22_332_234 },
  44: { troopCap: 210_000, tentCap: 170_000, power: 26_798_681 },
  45: { troopCap: 220_000, tentCap: 175_000, power: 32_158_417 },
};

export const citadelLevels: CitadelLevel[] = [...Object.entries(citadelTable).map(([lv, r]) => ({
  level: Number(lv),
  requires: r.requires.map(([building, level]) => ({ building, level })),
  cost: {
    food: r.food, wood: r.wood, stone: r.stone, iron: r.iron,
    ancientTome: r.ancientTome, astronomyTome: r.astronomyTome, gloryCodex: r.gloryCodex, goldStatue: r.goldStatue, silverStatue: r.silverStatue, apocalypseCodex: r.apocalypseCodex,
  },
  baseSeconds: r.time,
  unlocks: unlockNotes[Number(lv)] ?? [],
  confidence: 'community' as const,
})),
];

export const gearSlots: GearSlot[] = [
  { slot: 'Weapon', attack: 'Cavalry', defense: 'Infantry' },
  { slot: 'Shield', attack: 'Archer', defense: 'Cavalry' },
  { slot: 'Chestplate', attack: 'Infantry', defense: 'Archer' },
  { slot: 'Helmet', attack: 'Infantry', defense: 'Cavalry' },
  { slot: 'Ring', attack: 'Cavalry', defense: 'Archer' },
  { slot: 'Shoes', attack: 'Archer', defense: 'Infantry' },
];

export const gearStages: GearStage[] = [
  { name: 'Enhancement', material: 'Gear Essence', description: 'Raises base stats every level. Use 1 essence for the daily quest, save bulk for Ace Lord Day 6 / Arms Race Day 3.' },
  { name: 'Ascension', material: 'Gear Energy Spinel & Crystal', description: 'Raises the level cap and quality tier.' },
  { name: 'Modification', material: 'Modification Stones', description: 'Rerolls secondary stats — lock the troop type you main.' },
  { name: 'Refinement', material: 'Refinement Crests', description: 'Flat Lethality/HP bonuses. Crests score on Ace Lord Day 5.' },
  { name: 'Builders Set', material: 'Set pieces', description: 'Cuts the resource cost of building upgrades. In-game example (Dec 2026): −30% food, wood, stone and iron plus flat −14.4M food, −7.2M wood, −3.0M stone, −1.44M iron, and −30% Gold Statue cost. The Citadel upgrade screen says 7★ Builder gear raises the four resource cuts to −40%.' },
  { name: 'Tech Set', material: 'Set pieces', description: 'Cuts the resource cost of research by a flat amount and a percentage; at 6★ it also cuts Inscription costs (player guides). In-game example (Dec 2026, gear attributes window): research −18% food, wood, stone and iron plus flat −6M food, −12M wood, −1.2M stone, −300K iron, and −30% Inscription cost. Its six 6★ pieces (100,000 power each) are Arcane Scroll, Wisdom Sparkle, Phoenix’s Rebirth, Tower of Knowledge, Eye of the Void and Ether Walker. From the community wiki, not yet checked in-game: the 7★ pieces are Scroll of Spells, Flame of Reason, Immortal Cloak, Tower of Wisdom, Eye of Omniscience and Master’s Boots, 200,000 power each. All six give research −30% food, wood, stone and iron with the same flat cuts and −30% Inscription cost as 6★, plus a set bonus of +120% Research Speed.' },
  { name: 'Training Gear', material: 'Gear pieces', description: "Raises Training Speed. In-game (Dec 2026), each 3★ piece gives +2.5% Training Speed and 3,330 power: Recruitment Order, Recruit's Pocket Watch, Recruit's Coat, Apprentice Helmet, Inferior Ash Ring and Training Boots. From the community wiki, not yet checked in-game: each piece gives +5% at 4★, +15% at 5★, +25% at 6★ and +30% at 7★. Six pieces also raise Barracks Training Capacity by 300 at 5★, 1,000 at 6★ and 2,000 at 7★, and six 7★ pieces add +30% Training Speed." },
  { name: 'Enhancement Master', material: 'Gear Essence', description: 'An extra bonus that unlocks once enough gear pieces reach a set enhancement level (player guide).' },
];

/**
 * Rune upgrade requirements.
 * All zeroes are placeholders — replace with verified costs.
 * Levels 2–35 and 40: wiki Rune page. Levels 36–39 are estimates.
 * Keep the meaning of "level" consistent across every row.
 */
const runeUpgradeCosts: UpgradeCostRow[] = [
  { level: 1, essence: 0, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 2, essence: 50, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 3, essence: 50, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 4, essence: 100, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 5, essence: 150, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 6, essence: 200, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 7, essence: 300, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 8, essence: 400, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 9, essence: 550, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 10, essence: 700, spinel: 0, crystal: 0, arcaneCore: 0 },

  { level: 11, essence: 900, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 12, essence: 1150, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 13, essence: 1500, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 14, essence: 2000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 15, essence: 2750, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 16, essence: 3700, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 17, essence: 5000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 18, essence: 6700, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 19, essence: 8700, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 20, essence: 12700, spinel: 0, crystal: 0, arcaneCore: 0 },

  { level: 21, essence: 14000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 22, essence: 17000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 23, essence: 20000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 24, essence: 24000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 25, essence: 27000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 26, essence: 30000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 27, essence: 33000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 28, essence: 36000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 29, essence: 39000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 30, essence: 42000, spinel: 0, crystal: 0, arcaneCore: 0 },

  { level: 31, essence: 45000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 32, essence: 48000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 33, essence: 51000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 34, essence: 54000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 35, essence: 57000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 36, essence: 60000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 37, essence: 63000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 38, essence: 66000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 39, essence: 69000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 40, essence: 100_000, spinel: 0, crystal: 0, arcaneCore: 0 },
];

/**
 * Totem enhancement requirements.
 * Each row represents the cost to reach that level.
 *
 * Level 1: zero placeholder; no cost supplied.
 * Level 13: 1,800 essence.
 * Level 21: 16,000 essence.
 * Levels 2–28: wiki Totem page. Levels 29 and 33: in-game (Jan 2027). Levels 30–32 and 34–40: an old extrapolation, not in-game values.
 * In-game check (8★ Eagle Totem, Dec 2026): +26 → +27 needs 340,000 bar points (34,000 1★ Essence), power 2,520,000 → 2,720,000,
 * each stat +189.2% → +201.2%; +27 → +28 needs 350,000 (35,000), power 2,720,000 → 2,920,000, each stat +201.2% → +213.2%.
 * Levels 27 and 28 match the wiki. The extrapolation was too high at 29 (48,000) and 33 (64,000), so the remaining estimates are probably too high as well.
 *
 * Separate ascension requirements are not included.
 */
const totemUpgradeCosts: UpgradeCostRow[] = [
  { level: 1, essence: 0, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 2, essence: 100, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 3, essence: 100, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 4, essence: 400, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 5, essence: 200, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 6, essence: 250, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 7, essence: 400, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 8, essence: 500, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 9, essence: 700, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 10, essence: 850, spinel: 0, crystal: 0, arcaneCore: 0 },

  { level: 11, essence: 1_100, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 12, essence: 1_400, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 13, essence: 1_800, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 14, essence: 2_400, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 15, essence: 3_300, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 16, essence: 4_450, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 17, essence: 6_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 18, essence: 8_050, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 19, essence: 10_450, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 20, essence: 15_250, spinel: 0, crystal: 0, arcaneCore: 0 },

  { level: 21, essence: 16_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 22, essence: 20_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 23, essence: 24_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 24, essence: 28_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 25, essence: 32_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 26, essence: 33_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 27, essence: 34_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 28, essence: 35_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 29, essence: 36_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 30, essence: 52_000, spinel: 0, crystal: 0, arcaneCore: 0 },

  { level: 31, essence: 56_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 32, essence: 60_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 33, essence: 60_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 34, essence: 68_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 35, essence: 72_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 36, essence: 76_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 37, essence: 80_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 38, essence: 84_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 39, essence: 88_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 40, essence: 92_000, spinel: 0, crystal: 0, arcaneCore: 0 },
];
/**
 * Gear enhancement requirements.
 * Each row represents the essence cost to reach that level.
 * Costs are measured in 1-star Gear Essence.
 *
 * Level 1: zero placeholder; no cost supplied.
 * Levels 2–35: wiki Gear page. Levels 36–40: +10,000 essence per level, as supplied (not verified).
 * Separate ascension requirements are not included.
 */
const gearUpgradeCosts: UpgradeCostRow[] = [
  { level: 1, essence: 0, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 2, essence: 100, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 3, essence: 150, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 4, essence: 250, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 5, essence: 400, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 6, essence: 600, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 7, essence: 850, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 8, essence: 1_200, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 9, essence: 1_600, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 10, essence: 2_100, spinel: 0, crystal: 0, arcaneCore: 0 },

  { level: 11, essence: 2_700, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 12, essence: 3_400, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 13, essence: 4_500, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 14, essence: 6_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 15, essence: 8_200, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 16, essence: 11_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 17, essence: 15_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 18, essence: 20_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 19, essence: 26_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 20, essence: 38_000, spinel: 0, crystal: 0, arcaneCore: 0 },

  { level: 21, essence: 43_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 22, essence: 53_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 23, essence: 63_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 24, essence: 73_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 25, essence: 83_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 26, essence: 90_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 27, essence: 95_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 28, essence: 100_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 29, essence: 105_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 30, essence: 110_000, spinel: 0, crystal: 0, arcaneCore: 0 },

  { level: 31, essence: 120_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 32, essence: 130_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 33, essence: 140_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 34, essence: 150_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 35, essence: 160_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 36, essence: 170_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 37, essence: 180_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 38, essence: 190_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 39, essence: 200_000, spinel: 0, crystal: 0, arcaneCore: 0 },
  { level: 40, essence: 210_000, spinel: 0, crystal: 0, arcaneCore: 0 },
];

/**
 * Holystone 1★ Essence for reaching `level`: the in-game or wiki amount where known; between two known levels a
 * geometric estimate (rounded to 100); past the last known level the last known growth rate continues.
 */
export function holystoneEssence(level: number): number {
  const known: Record<number, number> = { ...HOLYSTONE_WIKI, ...ENHANCE_CONFIRMED.holystone };
  if (known[level] !== undefined) return known[level]!;
  const lv = Object.keys(known).map(Number).sort((a, b) => a - b);
  const lo = [...lv].reverse().find((l) => l < level); const hi = lv.find((l) => l > level);
  const r100 = (x: number) => Math.max(100, Math.round(x / 100) * 100);
  if (lo !== undefined && hi !== undefined) return r100(known[lo]! * Math.pow(known[hi]! / known[lo]!, (level - lo) / (hi - lo)));
  if (lo !== undefined) { const p = lv[lv.length - 2]!; return r100(known[lo]! * Math.pow(Math.pow(known[lo]! / known[p]!, 1 / (lo - p)), level - lo)); }
  return 100;
}

/** Shared essence/spinel/crystal curve for Gear, Runes, Totems and Holystones (Lv. 1–40). */
export function upgradeTable(kind: 'gear' | 'rune' | 'totem' | 'holystone'): UpgradeCostRow[] {
  if (kind === 'gear') return gearUpgradeCosts;
  if (kind === 'rune') return runeUpgradeCosts;
  if (kind === 'totem') return totemUpgradeCosts;
  // Holystone: every level confirmed in-game (codexConfirmed) is used as is; the rest is still this estimate curve. In-game check (6★ Strength Holystone, Dec 2026): +19 → +20 needs 191,000 bar points
  // (19,100 1★ Essence if the 10-points rule holds), far above this curve; more levels are needed before the curve can be replaced.
  const mult = { gear: 1, rune: 1.2, totem: 1.5, holystone: 2 }[kind];
  return Array.from({ length: 40 }, (_, i) => {
    const level = i + 1;
    return {
      level,
      essence: kind === 'holystone' ? holystoneEssence(level) : Math.round(mult * (10 + level * level * 2.5)),
      spinel: level % 5 === 0 ? Math.round(mult * level * 1.5) : undefined,
      crystal: level % 10 === 0 ? Math.round(mult * level * 0.4) : undefined,
      // Gear returns its own table above, so this curve only serves runes, totems and holystones.
      arcaneCore: level >= 30 && level % 5 === 0 ? Math.round((level - 25) / 5) : undefined,
    };
  });
}

// Runes, Totems and Holystones: community wiki Runes, Totems, Holystone and Weapon Forge pages (checked 2026-11-23).
// Wiki: 4 rune types; you can have 6 sets and every set contains 4 runes.
export const runeSets: RuneSet[] = [
  { name: 'Strength', focus: 'Infantry', stats: ['Infantry stat bonus (scales with enhancing level and ascension stars)'] },
  { name: 'Accuracy', focus: 'Archer', stats: ['Archer stat bonus (scales with enhancing level and ascension stars)'] },
  { name: 'Charge', focus: 'Cavalry', stats: ['Cavalry stat bonus (scales with enhancing level and ascension stars)'] },
  { name: 'Troop', focus: 'All', stats: ['Troop ATK', 'Troop DEF', 'Troop HP', 'About one third of the single-type value at the same tier'] },
];

/** Essence tables count 1★ Essence items; the in-game Enhance bar counts points, 10 per 1★ Essence (item counts checked on rune and totem screens; gear, rune and totem bars all show 10× the table, Dec 2026). */
export const ESSENCE_POINTS_NOTE = 'Amounts are 1★ Essence. The in-game Enhance bar counts points, and each 1★ Essence adds 10, so the bar shows 10× these numbers.';
export const runeInGame = [
  'In-game (2★ Strength Rune): +1 → +2 takes 0.4% → 0.8% (power 1,000 → 6,000); +2 → +3 takes 0.8% → 1.1% (power 6,000 → 11,000).',
  'In-game (5★ Accuracy Rune): +14 → +15 takes 27.7% → 31.6% (power 315,000 → 375,000).',
  'In-game (7★ Strength Rune): +15 → +16 takes 57.1% → 61.7% (power 494,000 → 564,000); +16 → +17 takes 61.7% → 66.2% (power 566,000 → 646,000).',
  'In-game (7★ Charge Rune): +17 → +18 takes 66.2% → 71.4% (power 645,000 → 755,000).',
  'In-game (8★ Strength Rune): +21 → +22 needs 170,000 bar points (17,000 1★ Rune Essence, matching the table); power 1,291,000 → 1,451,000; each stat +119.6% → +127.1%.',
  'In-game (8★ Accuracy Rune): +26 → +27 needs 330,000 bar points (33,000 1★ Rune Essence, matching the table); power 2,156,000 → 2,326,000; each stat +162.8% → +172.1%.',
  'In-game (8★ Accuracy Rune): +27 → +28 needs 360,000 bar points (36,000 1★ Rune Essence, matching the table); power 2,326,000 → 2,496,000; each stat +172.1% → +181.4%.',
  'In-game Magic Infusion 8★ → 9★ (Accuracy Rune +27, Archer stats): 3,500 of a 4★ green crystal, 1,500 of a 1★ green crystal, 200 of a 4★ green ornate crystal and 1 matching 4★ rune scroll; each stat +172.1% → +222.1%. Enhance level is kept. Item names not confirmed.',
  'In-game Magic Infusion 9★ → 10★ (rune +35, Infantry stats): 5,000 of the 4★ green crystal, 3,000 of the 1★ green crystal, 600 of the 4★ green ornate crystal and 3 matching 4★ rune scrolls; each stat +300% → +400%. Enhance level is kept. Item names not confirmed.',
  'In-game 6★ → 7★ ascension (Charge Rune +17): 1,000 Spinel and 100 Crystal; power 604,000 → 644,000; each stat +52.2% → +66.2%; unlocks Modification. Enhance level is kept.',
  'In-game 7★ → 8★ ascension (Charge Rune +17): 2,200 Spinel and 600 Crystal; power 645,000 → 727,000; each stat +66.2% → +96.2%. Enhance level is kept.',
  'In-game 3★ → 4★ ascension (Accuracy Rune +1): 50 Spinel; power 7,000 → 21,000; each stat +0.5% → +3%. Enhance level is kept.',
  'In-game 6★ → 7★ ascension (Strength Rune +15): 1,000 Spinel and 100 Crystal; power 454,000 → 494,000; each stat +43.1% → +57.1%; unlocks Modification. Enhance level is kept.',
  'In-game 7★ → 8★ ascension (Strength Rune +16): 2,200 Spinel and 600 Crystal; power 566,000 → 648,000; each stat +61.7% → +91.7%. Enhance level is kept.',
];
export const totemInGame = [
  'In-game (8★ Eagle Totem): +26 → +27 needs 340,000 bar points (34,000 1★ Totem Essence); power 2,520,000 → 2,720,000; each stat +189.2% → +201.2%.',
  'In-game (8★ Eagle Totem): +27 → +28 needs 350,000 bar points (35,000 1★ Totem Essence); power 2,720,000 → 2,920,000; each stat +201.2% → +213.2%.',
  'In-game (8★ Wolf Totem): +28 → +29 needs 360,000 bar points (36,000 1★ Totem Essence); power 2,910,000 → 3,110,000; each stat +213.2% → +225.2%.',
  'In-game (9★ Wolf Totem): +32 → +33 needs 600,000 bar points (60,000 1★ Totem Essence); power 3,930,000 → 4,120,000; each stat +311% → +323%. Costs for +29 → +32 and +33 → +40 are still estimates and probably too high.',
  'In-game (7★ Bear Totem): +19 → +20 needs 152,500 bar points (15,250 1★ Totem Essence, matching the table); power 1,085,000 → 1,285,000; each stat +90.7% → +97.7%.',
  'In-game (6★ Wolf Totem): +16 → +17 needs 60,000 bar points (6,000 1★ Totem Essence, matching the table); power 649,000 → 759,000; each stat +57% → +62.4%.',
  'In-game Magic Infusion 8★ → 9★ (Eagle Totem +30, Archer stats): 4,000 of a 4★ blue crystal, 1,600 of a 1★ blue crystal, 225 of a 4★ blue ornate crystal and 1 matching 4★ totem scroll; each stat +237.2% → +287%. Enhance level is kept. Item names not confirmed.',
  'In-game Magic Infusion 9★ → 10★ (Bear Totem +35, Infantry stats): 6,000 of the 4★ blue crystal, 3,200 of the 1★ blue crystal, 675 of the 4★ blue ornate crystal and 3 matching 4★ totem scrolls; each stat +347% → +447%. Enhance level is kept. Item names not confirmed.',
];
export const gearInGame = [
  'In-game (2★ Light Boots +1 → +3, then 3★ Frost Greaves +3 → +7): bars 1,000 · 1,500 · 2,500 · 4,000 · 6,000 · 8,500, i.e. 100, 150, 250, 400, 600 and 850 1★ Gear Essence for +2 to +7, matching the table.',
  'In-game (4★ Demon Hunter Greaves +7 → +10, then 5★ Purgatory Brand +10 → +13): bars 12,000 · 16,000 · 21,000 · 27,000 · 34,000 · 45,000, i.e. 1,200, 1,600, 2,100, 2,700, 3,400 and 4,500 1★ Gear Essence for +8 to +13, matching the table.',
  'In-game (5★ Purgatory Brand +13 → +15): bars 60,000 · 82,000, i.e. 6,000 and 8,200 1★ Gear Essence for +14 and +15, matching the table; power 877,000 → 1,017,000 → 1,187,000; each stat +80% → +91% → +102%.',
  'In-game 2★ → 3★ ascension (Light Boots +1 → Frost Greaves +1): 30 of a 3★ red gem; power 3,000 → 20,000; each stat +1% → +4%. Enhance level is kept.',
  'In-game (7★ Edel\'s Death Gaze +17 → +18, then 7★ Edel\'s Butcher +18 → +19): bars 200,000 · 260,000, i.e. 20,000 and 26,000 1★ Gear Essence for +18 and +19, matching the table; power 2,078,000 → 2,398,000 → 2,758,000; each stat +192% → +207% → +224%.',
  'In-game (7★ Edel\'s Butcher): +21 → +22 needs 530,000 bar points (53,000 1★ Gear Essence, matching the table); power 3,678,000 → 4,168,000; each stat +265% → +290%.',
  'In-game 2★ → 3★ ascension (Broadsword +3 → Champion Lance +3): 30 of a 3★ red gem, a different item from the 4★ Gear Energy Spinel used for 6★ → 7★; power 23,000 → 40,000; each of its three stats +3% → +6%. Enhance level is kept.',
  'In-game 6★ → 7★ ascension (Godslayer +16 → Edel\'s Butcher +16): 3,000 Gear Energy Spinel and 250 Crystal; power 1,596,000 → 1,788,000; each stat +144% → +177%; unlocks Modification. Enhance level is kept.',
  'In-game (2★ Leather Helmet): +1 → +2 takes 1% → 2% (power 3,000 → 13,000).',
  'In-game (4★ Compound Plate Armor): +7 → +8 takes 22.5% → 25.5% (power 235,000 → 285,000).',
  'In-game (5★ Purgatory Brand): +12 → +13 takes 71% → 80% (power 767,000 → 877,000).',
  'In-game (6★ Godslayer): +16 → +17 takes 144% → 159% (power 1,596,000 → 1,856,000); bar 150,000, i.e. 15,000 1★ Gear Essence, matching the table.',
];
export const runeExtras = [
  { name: 'Unlock', detail: 'Runes unlock at Weapon Forge Lv. 8; Troop Runes at Lv. 15.' },
  { name: 'Scaling example', detail: 'Single-type stat: 0.4% at enhancing Lv. 1 (2 stars) up to 455% at Lv. 40 (max ascension); Troop runes reach 151.7%.' },
  { name: 'Magic Infusion', detail: 'The star step after 8★ (8★ → 9★ and 9★ → 10★). Raises each of the rune\'s three stats; the enhance level is kept. Costs and stat changes are in the in-game notes below. Item names are read from the icons and not confirmed.' },
  { name: 'Modification', detail: 'Rerolls a sub-stat. Probabilities not verified.' },
];

export const totemSets: TotemSet[] = [
  { set: 'I', forgeLevel: 16, bear: 'Infantry ATK / DEF / HP', eagle: 'Archer ATK / DEF / HP', wolf: 'Cavalry ATK / DEF / HP' },
  { set: 'II', forgeLevel: 20, bear: 'Infantry ATK / DEF / HP', eagle: 'Archer ATK / DEF / HP', wolf: 'Cavalry ATK / DEF / HP' },
  { set: 'III', forgeLevel: 22, bear: 'Infantry ATK / DEF / HP', eagle: 'Archer ATK / DEF / HP', wolf: 'Cavalry ATK / DEF / HP' },
  { set: 'IV', forgeLevel: 30, bear: 'Infantry ATK / DEF / HP', eagle: 'Archer ATK / DEF / HP', wolf: 'Cavalry ATK / DEF / HP' },
  { set: 'V', forgeLevel: 31, bear: 'Infantry ATK / DEF / HP', eagle: 'Archer ATK / DEF / HP', wolf: 'Cavalry ATK / DEF / HP' },
];

export const totemEnergyTiers = [
  'In-game (6★ Eagle Totem): +14 → +15 takes 46.8% → 51.5% (power 499,000 → 569,000); +15 → +16 takes 51.5% → 57% (power 569,000 → 649,000).',
  'In-game (6★ Wolf Totem): +16 → +17 takes 57% → 62.4% (power 649,000 → 759,000).',
  'In-game (7★ Bear Totem): +16 → +17 takes 72% → 77.4% (power 702,000 → 812,000); +17 → +18 needs 80,500 on the bar and takes 77.4% → 83.7% (power 815,000 → 935,000).',
  'In-game 6★ → 7★ ascension (Wolf Totem +16): 1,000 Spinel and 200 Crystal; power 649,000 → 702,000; each stat +57% → +72%; unlocks Modification. Enhance level is kept.',
  'In-game 3★ → 4★ ascension (Eagle Totem +1): 60 Spinel; power 10,000 → 25,000; each stat +1.5% → +3.7%. Enhance level is kept.',
  'In-game 4★ → 5★ ascension (Eagle Totem +4): 300 Spinel; power 55,000 → 112,000; each stat +4.7% → +13%. Enhance level is kept.',
  'In-game 7★ → 8★ ascension (Bear Totem +17): 2,000 Spinel and 800 Crystal; power 815,000 → 883,000; each stat +77.4% → +107.4%. Enhance level is kept.',
  'Per-level bonus: +1% at level 1 rising to +100% at level 10 (power requirement 1,000 to 200,000).',
  'Enhancement example: Lv. 16 at max stars = 57%; Lv. 35 at max stars = 347%.',
  'Energy Stone modification tiers: not verified.',
];

export const holystoneSets: HolystoneSet[] = [
  { set: 'I', forgeLevel: 25, unitStat: 'Unit bonus up to +50%', troopStat: 'Troop bonus up to +150%' },
  { set: 'II', forgeLevel: 27, unitStat: 'Unit bonus up to +50%', troopStat: 'Troop bonus up to +150%' },
  { set: 'III', forgeLevel: 29, unitStat: 'Unit bonus up to +50%', troopStat: 'Troop bonus up to +150%' },
  { set: 'IV', forgeLevel: 31, unitStat: 'Unit bonus up to +50%', troopStat: 'Troop bonus up to +150%' },
];

/** Wiki Holystone page: Strength, Eternal and Life types; modification levels 1–10. */
export const holystoneNotes = [
  'Holystone Essence: levels seen in-game use the in-game amount; the other levels are still a rough estimate. Send in-game Enhance screens to replace them.',
  'In-game (10★ Strength Holystone): +35 → +36 needs 1,300,000 bar points (130,000 1★ Essence), power 6,000,000 → 6,200,000, Troop DEF/HP +170% → +176% and each troop ATK +340% → +352%; +38 → +39 needs 1,900,000 (190,000), power 6,600,000 → 6,800,000, +188% → +194% and +376% → +388%. Both are far above the estimate in the table.',
  'In-game Enhance bar: +1 → +2 needs 1,000; +2 → +3 1,000; +3 → +4 2,000; +4 → +5 2,000; +5 → +6 3,000; +6 → +7 5,000; +7 → +8 6,000; +8 → +9 8,000; +9 → +10 11,000; +10 → +11 14,000; +11 → +12 17,000; +12 → +13 23,000; +13 → +14 30,000; +14 → +15 41,000. Each 1★ Holystone Essence adds 10 (100 Essence filled +2 → +3), so that is 100, 100, 200, 200, 300, 500, 600, 800, 1,100, 1,400, 1,700, 2,300, 3,000 and 4,100 Essence.',
  'In-game (7★ Strength Holystone): +15 → +16 needs 56,000 bar points (5,600 1★ Holystone Essence, matching the estimate); power 772,000 → 882,000; Troop DEF/HP +32% → +34.5% and each troop ATK +64% → +69%.',
  'In-game (8★ Life Holystone): +22 → +23 needs 300,000 bar points (30,000 1★ Holystone Essence); power 2,180,000 → 2,440,000; Troop ATK/HP +61% → +64% and each troop HP +122% → +128%.',
  'In-game (7★ Eternal Holystone): +23 → +24 needs 350,000 bar points (35,000 1★ Holystone Essence); power 2,325,000 → 2,575,000; Troop ATK/DEF +54.5% → +57.5% and each troop DEF +109% → +115%.',
  'In-game (3★ Life Holystone): +1 → +2 takes Troop ATK and HP 1.5% → 2% and each troop HP 3% → 4% (power 13,000 → 23,000).',
  'In-game (3★ Life Holystone): +2 → +3 takes Troop ATK and HP 2% → 2.5% and each troop HP 4% → 5% (power 23,000 → 33,000); +3 → +4 to 3% and 6% (power 43,000); +4 → +5 to 3.5% and 7% (power 63,000); +5 → +6 to 4% and 8% (power 73,000).',
  'In-game (4★ Strength Holystone): +6 → +7 takes Troop DEF and HP 6% → 6.5% and each troop ATK 12% → 13% (power 92,000 → 122,000).',
  'In-game (4★ Eternal Holystone): +7 → +8 takes Troop ATK and DEF 6.5% → 7.5% and each troop DEF 13% → 15% (power 122,000 → 142,000); +8 → +9 to 8.5% and 17% (power 172,000).',
  'In-game (5★ Eternal Holystone): +9 → +10 takes Troop ATK and DEF 12.5% → 13.5% and each troop DEF 25% → 27% (power 250,000 → 290,000).',
  'In-game (5★ Life Holystone): +10 → +11 takes Troop ATK and HP 13.5% → 14.5% and each troop HP 27% → 29% (power 290,000 → 340,000).',
  'In-game (4★ Strength Holystone): +10 → +11 takes Troop DEF and HP 9.5% → 10.5% and each troop ATK 19% → 21% (power 212,000 → 262,000).',
  'In-game (5★ Eternal Holystone): +11 → +12 takes Troop ATK and DEF 14.5% → 16% and each troop DEF 29% → 32% (power 340,000 → 380,000).',
  'In-game (6★ Eternal Holystone): +12 → +13 takes Troop ATK and DEF 21% → 22.5% and each troop DEF 42% → 45% (power 484,000 → 544,000).',
  'In-game (7★ Life Holystone): +14 → +15 takes Troop ATK and HP 30% → 32% and each troop HP 60% → 64% (power 692,000 → 772,000).',
  'In-game (7★ Eternal Holystone): +13 → +14 takes Troop ATK and DEF 28% → 30% and each troop DEF 56% → 60% (power 620,000 → 690,000).',
  'In-game (7★ Strength Holystone): +14 → +15 takes Troop DEF and HP 30% → 32% and each troop ATK 60% → 64% (power 692,000 → 772,000).',
  'In-game (5★ Strength Holystone): +12 → +13 takes Troop DEF and HP 16% → 17.5% and each troop ATK 32% → 35% (power 380,000 → 440,000).',
  'In-game 5★ → 6★ ascension (Strength Holystone +12): 500 Spinel and 100 Crystal; power 380,000 → 484,000; Troop DEF and HP +16% → +21%, Infantry, Archer and Cavalry ATK +32% → +42%. Enhance level is kept.',
  'In-game 4★ → 5★ ascension (Strength Holystone +10): 400 Spinel; power 212,000 → 290,000; Troop DEF and HP +9.5% → +13.5%, Infantry, Archer and Cavalry ATK +19% → +27%. Enhance level is kept.',
  'In-game 5★ → 6★ ascension (Eternal Holystone +11): 500 Spinel and 100 Crystal; power 340,000 → 444,000; Troop ATK and DEF +14.5% → +19.5%, Infantry, Archer and Cavalry DEF +29% → +39%. Enhance level is kept.',
  'In-game 6★ → 7★ ascension (Eternal Holystone +12): 1,000 Spinel and 300 Crystal; power 484,000 → 560,000; Troop ATK and DEF +21% → +26.5%, Infantry, Archer and Cavalry DEF +42% → +53%; unlocks Modification. Enhance level is kept.',
  'In-game 7★ → 8★ ascension (Life Holystone +14): 5,000 Spinel and 1,500 Crystal; power 692,000 → 802,000; Troop ATK and HP +30% → +39.5%, Infantry, Archer and Cavalry HP +60% → +79%. Enhance level is kept.',
  'Types: Strength, Eternal and Life, each boosting different troop and unit stats.',
  'Troop bonus: +1.5% at modification level 1 up to +150% at level 10.',
  'Unit bonus starts at level 3 and reaches +50% at levels 9–10.',
  'Free supply: the Daily Quest gives a Holystone Random Chest at 120 points and another at 150 points, so 2 a day once Weapon Forge is Lv. 25 (player guide).',
  'Holystone levelling materials are also sold in the Oblivion War Shop (player guide).',
];

// Wiki Draconic Stone page (Stats table): six types at Dragon Lv. 30, Nature at 40, Wild at 50. In-game: 8 slots, Wild still locked at Dragon Lv. 41.
export const draconicStones: DraconicStone[] = [
  { name: 'Fiery', dragonLevel: 30, effect: 'Cavalry ATK · Archer DEF · Troop HP', focus: 'Cavalry' },
  { name: 'Frost', dragonLevel: 30, effect: 'Infantry ATK · Cavalry DEF · Troop HP', focus: 'Infantry' },
  { name: 'Hurricane', dragonLevel: 30, effect: 'Infantry ATK · Archer HP · Troop DEF', focus: 'Infantry' },
  { name: 'Lightning', dragonLevel: 30, effect: 'Archer ATK · Infantry DEF · Troop HP', focus: 'Archer' },
  { name: 'Meteor', dragonLevel: 30, effect: 'Cavalry ATK · Infantry HP · Troop DEF', focus: 'Cavalry' },
  { name: 'Hydro', dragonLevel: 30, effect: 'Archer ATK · Cavalry HP · Troop DEF', focus: 'Archer' },
  { name: 'Nature', dragonLevel: 40, effect: 'Troop ATK · Troop DEF · Troop HP', focus: 'All' },
  { name: 'Wild', dragonLevel: 50, effect: 'Troop ATK · Troop DEF · Troop HP', focus: 'All' },
];

/** Dragon EXP needed to reach each level (wiki Dragon Lair page, Lv. 55, 70 and 71 added 28 Dec 2026; Lv. 42 = 6,350,000 and Lv. 45 = 9,540,000 confirmed in-game). */
export const dragonExpToLevel: Record<number, number> = {
  2: 1_000, 3: 1_500, 4: 1_500, 5: 2_000, 6: 3_000, 7: 3_500, 8: 4_500, 9: 6_000, 10: 8_500,
  11: 10_000, 12: 14_500, 13: 18_000, 14: 23_300, 15: 30_000, 16: 38_600, 17: 49_400, 18: 62_900, 19: 79_900, 20: 102_000,
  21: 128_000, 22: 160_000, 23: 200_000, 24: 249_000, 25: 309_000, 26: 381_000, 27: 469_000, 28: 574_000, 29: 700_000, 30: 851_000,
  31: 1_030_000, 32: 1_250_000, 33: 1_490_000, 34: 1_780_000, 35: 2_120_000, 36: 2_510_000, 37: 2_960_000, 38: 3_480_000, 39: 4_070_000, 40: 4_740_000,
  41: 5_500_000, 42: 6_350_000, 43: 7_310_000, 44: 8_370_000, 45: 9_540_000, 46: 10_900_000, 47: 12_300_000, 48: 13_800_000, 50: 17_200_000,
  51: 19_100_000, 52: 21_100_000, 53: 23_200_000, 54: 25_400_000, 55: 27_700_000, 60: 39_700_000, 61: 42_100_000, 62: 50_000_000, 63: 60_000_000, 64: 70_000_000,
  65: 80_000_000, 66: 90_000_000, 67: 100_000_000, 68: 110_000_000, 69: 120_000_000, 70: 130_000_000, 71: 140_000_000,
};

export const dragonLair: DragonLairRow[] = Array.from({ length: 40 }, (_, i) => {
  const level = i + 1;
  const pct = Math.round(0.5 * level * 10) / 10;
  return { level, militaryReduction: pct, civilReduction: pct };
});

export const dragonExpItems = [
  { name: 'Holy Water (small)', exp: 100 },
  { name: 'Holy Water (medium)', exp: 1000 },
  { name: 'Holy Water (large)', exp: 10000 },
  { name: 'Dragon Shard', exp: 500 },
];

// Wiki Glory Level + Infantry/Cavalry/Archer pages: unlocks at building Lv. 15, raised with Marks of Glory, max Glory Lv. 60.
// In-game Glory Level list (Dec 2026): these 14 buildings, Citadel first and Wishing Pool last; Medical Tent has no Glory Level.
export const gloryBuildings: GloryBuilding[] = [
  { building: 'Infantry Camp', stat: 'Infantry ATK', focus: 'Infantry', verified: true },
  { building: 'Institute', stat: 'Infantry DEF', focus: 'Infantry', verified: true },
  { building: 'Posthouse', stat: 'Infantry HP', focus: 'Infantry', verified: true },
  { building: 'Cavalry Camp', stat: 'Cavalry ATK', focus: 'Cavalry', verified: true },
  { building: 'Wall', stat: 'Cavalry DEF', focus: 'Cavalry', verified: true },
  { building: 'Weapon Forge', stat: 'Cavalry HP', focus: 'Cavalry', verified: true },
  { building: 'Archer Camp', stat: 'Archer ATK', focus: 'Archer', verified: true },
  { building: 'Warehouse', stat: 'Archer DEF', focus: 'Archer', verified: true },
  { building: 'Embassy', stat: 'Archer HP', focus: 'Archer', verified: true },
  // Citadel confirmed in-game (Dec 2026): Glory Lv. 13 gives +6.6% Troop ATK, DEF and HP; Lv. 14 gives +7.3% for 356 Marks of Glory.
  { building: 'Citadel', stat: 'Troop ATK, DEF and HP', focus: 'All', verified: true },
  { building: 'Vehicle Workshop', stat: 'Troop ATK, DEF and HP', focus: 'All', verified: true },
  // War Hall confirmed in-game (Dec 2026): Glory Lv. 15 gives +8% Troop ATK; Lv. 16 gives +8.9% for 310 Marks of Glory.
  { building: 'War Hall', stat: 'Troop ATK', focus: 'All', verified: true },
  { building: 'Lookout', stat: 'Troop DEF', focus: 'All', verified: true },
  { building: 'Wishing Pool', stat: 'Troop HP', focus: 'All', verified: true },
];

/** Star promotion (Ascend) costs read from in-game Ascend screens. Key = star you promote FROM. Missing steps are not known yet. */
// `item` names a step's material when it is not the type's Spinel (the amount is in `spinel`).
export const ascendCosts: Record<string, { start: number; steps: Record<number, { spinel: number; crystal?: number; item?: string }> }> = {
  gear: { start: 2, steps: { 2: { spinel: 30, item: '3★ red gem' }, 3: { spinel: 200 }, 4: { spinel: 1000 }, 5: { spinel: 1250, crystal: 250 }, 6: { spinel: 3000, crystal: 250 }, 7: { spinel: 5000, crystal: 1500 } } },
  rune: { start: 2, steps: { 2: { spinel: 5 }, 3: { spinel: 50 }, 4: { spinel: 200 }, 5: { spinel: 400, crystal: 80 }, 6: { spinel: 1000, crystal: 100 }, 7: { spinel: 2200, crystal: 600 } } },
  totem: { start: 3, steps: { 3: { spinel: 60 }, 4: { spinel: 300 }, 5: { spinel: 500, crystal: 100 }, 6: { spinel: 1000, crystal: 200 }, 7: { spinel: 2000, crystal: 800 } } },
  holystone: { start: 3, steps: { 3: { spinel: 100 }, 4: { spinel: 400 }, 5: { spinel: 500, crystal: 100 }, 6: { spinel: 1000, crystal: 300 }, 7: { spinel: 5000, crystal: 1500 } } },
};
