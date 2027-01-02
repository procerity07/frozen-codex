/**
 * Values confirmed from in-game screenshots, as data, so Build the Codex can work out what is still missing.
 * Each entry is copied from an in-game note in progression.ts (gearInGame, runeInGame, totemInGame,
 * totemEnergyTiers, holystoneNotes); add a level here whenever a new note is added there.
 *
 * Enhance: key = the level reached (+N−1 → +N), value = 1★ Essence. The in-game Enhance bar shows points,
 * 10 per 1★ Essence, so a bar of 82,000 is 8,200 Essence here.
 */
export const ENHANCE_CONFIRMED: Record<'gear' | 'rune' | 'totem' | 'holystone', Record<number, number>> = {
  gear: {
    2: 100, 3: 150, 4: 250, 5: 400, 6: 600, 7: 850, 8: 1_200, 9: 1_600, 10: 2_100, 11: 2_700, 12: 3_400, 13: 4_500,
    14: 6_000, 15: 8_200, 17: 15_000, 18: 20_000, 19: 26_000, 22: 53_000,
  },
  rune: { 22: 17_000, 27: 33_000, 28: 36_000 },
  totem: { 17: 6_000, 18: 8_050, 20: 15_250, 27: 34_000, 28: 35_000, 29: 36_000, 33: 60_000 },
  holystone: {
    2: 100, 3: 100, 4: 200, 5: 200, 6: 300, 7: 500, 8: 600, 9: 800, 10: 1_100, 11: 1_400, 12: 1_700, 13: 2_300, 14: 3_000, 15: 4_100,
    16: 5_600, 20: 19_100, 23: 30_000, 24: 35_000, 36: 130_000, 39: 190_000,
  },
};

/**
 * Enhance levels (the level reached) whose 1★ Essence cost is on the community wiki (Gear, Rune, Totem and Holystone pages,
 * read 28 Dec 2026). The wiki agrees with every in-game value above. Not seen in-game; levels in neither list are estimates.
 */
const upTo = (max: number, ...more: number[]) => [...Array.from({ length: max - 1 }, (_, i) => i + 2), ...more];
export const ENHANCE_WIKI: Record<keyof typeof ENHANCE_CONFIRMED, number[]> = {
  gear: upTo(35), rune: upTo(35, 40), totem: upTo(28), holystone: upTo(20),
};
/** Wiki Holystone costs for the levels not seen in-game. */
export const HOLYSTONE_WIKI: Record<number, number> = { 17: 7_500, 18: 10_100, 19: 13_100 };

/** The highest Enhance level each kind can reach in the app's tables. */
export const ENHANCE_MAX = 40;

/** Dragon levels whose EXP has been seen in-game (the rest of dragonExpToLevel is from the wiki). */
export const DRAGON_CONFIRMED = [42, 45];
