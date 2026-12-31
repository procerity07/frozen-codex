/**
 * When the phone top bar folds its troop row (pure logic, testable in Node). Folding makes the page about 40 px taller,
 * and on Android a finger that is still dragging then moves the scroll position back by the same amount. That must never
 * read as scrolling the other way, or the row flips in and out on every frame.
 */
/** Travel in one direction before the row changes. Must stay above the row's height with its margin (40). */
export const FOLD_TRAVEL = 60;
/** At or above this position the row always shows. */
export const SHOW_ABOVE = 40;
/** The row only folds below this. The gap to SHOW_ABOVE must also stay above the row's height. */
export const FOLD_BELOW = 140;
/** After a change, movement is ignored for this long while the layout settles. */
export const SETTLE_MS = 300;

export interface FoldTrack { /** Furthest point reached in the current direction. */ anchor: number; /** When the row last changed. */ at: number }

/** Returns whether the row should be folded, and updates `t`. */
export function foldStep(t: FoldTrack, folded: boolean, y: number, now: number): boolean {
  if (y <= SHOW_ABOVE) { t.anchor = y; if (folded) t.at = now; return false; }
  if (now - t.at < SETTLE_MS) { t.anchor = y; return folded; }
  t.anchor = folded ? Math.max(t.anchor, y) : Math.min(t.anchor, y);
  const change = Math.abs(y - t.anchor) >= FOLD_TRAVEL && (folded || y > FOLD_BELOW);
  if (change) { t.anchor = y; t.at = now; }
  return change ? !folded : folded;
}
