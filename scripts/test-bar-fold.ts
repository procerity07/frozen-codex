/** Top bar troop row: folding it must not flip back and forth while a finger drags, as it did on Android phones. */
import assert from 'node:assert/strict';
import { FOLD_BELOW, FOLD_TRAVEL, SHOW_ABOVE, foldStep, type FoldTrack } from '../src/lib/barFold';

const ROW = 40;
type Step = (folded: boolean, y: number, now: number) => boolean;
const fresh = (): Step => { const t: FoldTrack = { anchor: 0, at: 0 }; return (f, y, now) => foldStep(t, f, y, now); };
/** The rule before the fix, to show the replay below catches the fault. */
const old = (): Step => { let last = 0; return (f, y) => { const d = y - last; if (Math.abs(d) < 12 && y > 40) return f; last = y; return y > 80 && d > 0; }; };
/** Replays a drag. `moves` is [px per frame, frames]; the page moves by the row's height `lag` frames after each change. */
function drag(step: Step, moves: [number, number][], lag: number): { flips: number; folded: boolean } {
  let y = 0, now = 10000, folded = false, flips = 0; const jumps: [number, number][] = [];
  let f = 0;
  for (const [v, n] of moves) for (let i = 0; i < n; i++, f++) {
    y += v; now += 16;
    while (jumps.length && jumps[0]![0] <= f) y += jumps.shift()![1];
    y = Math.max(0, y);
    const next = step(folded, y, now);
    if (next !== folded) { flips++; jumps.push([f + lag, next ? -ROW : ROW]); folded = next; }
  }
  return { flips, folded };
}
let n = 0; const t = (name: string, fn: () => void) => { try { fn(); n++; } catch (e) { console.error('FAIL', name); throw e; } };

t('the old rule flickers in this replay', () => assert.ok(drag(old(), [[4, 200]], 1).flips > 10));
t('one change when scrolling down, at any speed or delay', () => {
  for (const v of [0.5, 1, 2, 4, 8, 15, 30, 60]) for (const lag of [1, 2, 4, 8, 15]) assert.deepEqual(drag(fresh(), [[v, 1200]], lag), { flips: 1, folded: true }, `${v} ${lag}`);
});
t('scrolling back up shows the row again, once', () => {
  for (const v of [1, 2, 4, 8, 15, 30]) for (const lag of [1, 4, 8]) assert.deepEqual(drag(fresh(), [[v, 1200], [-v, 600]], lag), { flips: 2, folded: false }, `${v} ${lag}`);
});
t('always shown at the top, even after a quick flick', () => {
  for (const v of [20, 60, 120]) assert.equal(drag(fresh(), [[v, 12], [-v * 2, 12]], 1).folded, false, String(v));
});
t('a finger resting with small wobbles changes nothing', () => {
  const wobble = Array.from({ length: 300 }, (_, i): [number, number] => [i % 2 ? 18 : -18, 2]);
  assert.equal(drag(fresh(), [[4, 100], ...wobble], 1).flips, 1);
});
t('the limits stay clear of the row height', () => { assert.ok(FOLD_TRAVEL > ROW); assert.ok(FOLD_BELOW - SHOW_ABOVE > ROW); });
console.log(`bar fold: ${n} tests passed`);
