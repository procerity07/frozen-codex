/** The New Year greeting stays up until the end of 1 January 2027 on the player's own clock (23:59 local). */
export const NEW_YEAR_UNTIL = new Date(2027, 0, 2, 0, 0, 0).getTime();
export const newYearShowing = (now: number = Date.now()) => now < NEW_YEAR_UNTIL;
export const NEW_YEAR_GREETING = 'Happy New Year!';
export const NEW_YEAR_WISH = 'Wishing you a happy and healthy 2027!';

export const FIREWORK_GOLD = '#ffbd48';
export const FIREWORK_ICE = '#51dfff';
export const FIREWORK_ROSE = '#ff518d';
export const FIREWORK_VIOLET = '#bb80ff';
export const FIREWORK_WHITE = '#fff2cd';

/**
 * The firework show, laid out on the 988 × 318 banner (how it looks on a wide screen): when each burst opens in the
 * 10-second loop (seconds), where (x, y), how far it reaches and its colour.
 */
export const FIREWORK_LOOP = 10;
export const FIREWORK_EVENTS: readonly { start: number; x: number; y: number; reach: number; color: string }[] = [
  { start: 0.85, x: 524, y: 84, reach: 80, color: FIREWORK_GOLD },
  { start: 1.58, x: 718, y: 74, reach: 69, color: FIREWORK_ICE },
  { start: 2.55, x: 433, y: 103, reach: 54, color: FIREWORK_VIOLET },
  { start: 2.74, x: 614, y: 88, reach: 89, color: FIREWORK_ROSE },
  { start: 4, x: 838, y: 79, reach: 64, color: FIREWORK_GOLD },
  { start: 4.54, x: 537, y: 89, reach: 91, color: FIREWORK_ICE },
  { start: 5.68, x: 671, y: 85, reach: 79, color: FIREWORK_VIOLET },
  { start: 6.5, x: 417, y: 83, reach: 55, color: FIREWORK_ROSE },
  { start: 6.65, x: 749, y: 85, reach: 76, color: FIREWORK_ICE },
  { start: 6.95, x: 563, y: 88, reach: 101, color: FIREWORK_GOLD },
];

/** The banner art is 1080 × 356 and fills its box (cover), pinned to the right. The show was drawn on a 988 × 318 box. */
const ART_W = 1080, ART_H = 356, DRAWN_W = 988, DRAWN_H = 318;
const DRAWN_SCALE = Math.max(DRAWN_W / ART_W, DRAWN_H / ART_H);
const DRAWN_OFFSET_Y = (DRAWN_H - ART_H * DRAWN_SCALE) / 2;

/** Where the show's 988 × 318 space lands in a banner box of this size: a scale and an offset, so the fireworks stay on the castle. */
export function fireworkFit(w: number, h: number) {
  const s = Math.max(w / ART_W, h / ART_H);
  const k = s / DRAWN_SCALE;
  return { k, tx: w - ART_W * s, ty: (h - ART_H * s) / 2 - DRAWN_OFFSET_Y * k };
}
