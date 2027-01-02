/** Countdowns keep one translation for every second (no English flash, nothing new to save each second). */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fillTimes, keepsTimes, maskTimes } from '../src/i18n/clock';
import { formatDuration, formatDurationShort } from '../src/lib/time';

const H = 3600_000, D = 24 * H;
for (const ms of [0, 1000, 59_000, 13 * H + 933_000, D, 6 * D + 5 * H + 9_000]) {
  for (const time of [formatDuration(ms), formatDurationShort(ms / 1000)]) {
    const a = maskTimes(`Daily reset in ${time}`);
    assert.equal(a.key, 'Daily reset in 10:10:10', time);
    assert.equal(fillTimes('Täglicher Reset in 10:10:10', a.times), `Täglicher Reset in ${time}`);
  }
}
const two = maskTimes('Ends in 01:02:03, next in 2d 05h 09m 01s');
assert.equal(fillTimes('Nächstes in 10:10:11, endet in 10:10:10', two.times), 'Nächstes in 2d 05h 09m 01s, endet in 01:02:03');
// Ordinary sentences and clock times are left alone.
for (const s of ['Starts at 17:00 UTC', 'Level 30 needs 5 heroes', '2d left']) assert.deepEqual(maskTimes(s), { key: s, times: [] });
// A translation that lost or changed the time is not used.
assert.equal(keepsTimes('Reset um 10:10:10', 1), true);
assert.equal(keepsTimes('Reset bald', 1), false);
// A fixed sentence is its own key, so saved translations stay, and old per-second ones are dropped.
assert.equal(maskTimes('Daily reset in 10:10:10').key, 'Daily reset in 10:10:10');
assert.notEqual(maskTimes('Daily reset in 13:15:33').key, 'Daily reset in 13:15:33');

// The picture viewer is a pop-up window: no second gesture or animation system inside it.
for (const f of ['ArtViewer.tsx', 'ArtStage.tsx']) assert.ok(!/from 'react-native-(gesture-handler|reanimated)'/.test(readFileSync(join(__dirname, '../src/components/heroes', f), 'utf8')), f);
console.log('Translated countdowns and picture viewer: passed');
