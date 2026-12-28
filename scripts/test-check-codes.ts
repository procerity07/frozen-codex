import assert from 'node:assert/strict';
import { isPast, markExpired, parseCodes, type AutoCode } from './check-codes';

const on = (d: string) => new Date(`${d}T12:00:00Z`);
// [today, month, day, has it passed?]
const cases: [string, string, number, boolean][] = [
  ['2026-12-28', 'January', 5, false], ['2026-12-28', 'March', 1, false], ['2026-12-28', 'December', 31, false],
  ['2026-12-28', 'December', 28, false], ['2026-12-28', 'December', 27, true], ['2026-12-28', 'November', 27, true],
  ['2027-01-02', 'December', 31, true], ['2027-01-02', 'January', 1, true], ['2027-01-02', 'January', 5, false],
  ['2026-08-15', 'October', 31, false], ['2026-08-15', 'July', 30, true], ['2026-08-15', 'nonsense', 1, false],
];
for (const [day, m, d, want] of cases) assert.equal(isPast(m, d, on(day)), want, `${m} ${d} seen on ${day}`);

const page = parseCodes('<h2>Active codes</h2><ul><li>FRESH27 - 100 diamonds</li></ul><h2>Expired codes</h2><ul><li>GONE26 - 50 diamonds</li></ul>');
assert.deepEqual([[...page.active.keys()], [...page.expired]], [['FRESH27'], ['GONE26']]);

const code = (c: string, status: AutoCode['status']): AutoCode => ({ code: c, rewards: '', addedOn: '2026-12-01', status, source: 'x' });
const run = (allRead: boolean) => { const l = [code('BACK', 'expired'), code('ENDED', 'unknown'), code('BOTH', 'unknown'), code('UNSEEN', 'expired')]; markExpired(l, new Set(['BACK', 'BOTH']), new Set(['ENDED', 'BOTH']), allRead); return l.map((c) => c.status); };
assert.deepEqual(run(true), ['unknown', 'expired', 'expired', 'expired']);
assert.deepEqual(run(false), ['expired', 'expired', 'expired', 'expired'], 'an unread page never clears a mark');
console.log(`gift code checker: ${cases.length + 3} checks passed`);
