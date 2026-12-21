/**
 * Build the Codex: finds the levels a table still lacks and groups them into requests a player can answer.
 * Pure functions, no React, so they can be tested.
 */

/** Levels from `from` to `to` (inclusive) that are not in `known`. */
export function missingLevels(from: number, to: number, known: Iterable<number>): number[] {
  const have = new Set(known);
  const out: number[] = [];
  for (let l = from; l <= to; l++) if (!have.has(l)) out.push(l);
  return out;
}

/** Splits sorted levels into runs of consecutive levels, each at most `max` long. [2,3,4,7,8] → [[2,4],[7,8]]. */
export function groupRuns(levels: number[], max: number): [number, number][] {
  const sorted = [...new Set(levels)].sort((a, b) => a - b);
  const out: [number, number][] = [];
  for (const l of sorted) {
    const last = out[out.length - 1];
    if (last && l === last[1] + 1 && l - last[0] < max) last[1] = l;
    else out.push([l, l]);
  }
  return out;
}

/** "Lv. 16" or "Lv. 16–20". */
export const levelSpan = (a: number, b: number, prefix = 'Lv. ') => (a === b ? `${prefix}${a}` : `${prefix}${a}–${b}`);

/** The Enhance steps that reach levels a..b: "+15 → +16", "+15 → +16 and +16 → +17" or "+22 → +23 to +26 → +27". */
export const enhanceSteps = (a: number, b: number) =>
  a === b ? `+${a - 1} → +${a}` : `+${a - 1} → +${a} ${b === a + 1 ? 'and' : 'to'} +${b - 1} → +${b}`;

/** "a", "a and b", "a, b and c". */
export const andList = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
