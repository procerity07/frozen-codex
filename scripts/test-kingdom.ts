/** Living Kingdom banner: phase selection at every boundary, boundary timing, welcome text and asset wiring. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KINGDOM_PHASES, displayName, kingdomPhase, msUntilNextPhase, welcome } from '../src/lib/kingdom';
import { msUntilUtcMidnight } from '../src/lib/time';

const root = join(__dirname, '..');
const at = (hh: number, mm: number, ss = 0) => new Date(Date.UTC(2026, 11, 16, hh, mm, ss));
let n = 0; const t = (_: string, f: () => void) => { f(); n++; };

t('minute before and at each boundary', () => {
  const cases: [number, number, string][] = [[4, 59, 'night'], [5, 0, 'morning'], [9, 59, 'morning'], [10, 0, 'afternoon'], [16, 59, 'afternoon'], [17, 0, 'evening'], [20, 59, 'evening'], [21, 0, 'night'], [23, 59, 'night'], [0, 0, 'night']];
  for (const [h, m, p] of cases) assert.equal(kingdomPhase(at(h, m)), p, `${h}:${m}`);
  assert.equal(kingdomPhase(at(4, 59, 59)), 'night'); assert.equal(kingdomPhase(at(9, 59, 59)), 'morning');
});
t('uses server (UTC) time, not the device zone', () => assert.equal(kingdomPhase(new Date('2026-12-16T05:00:00-08:00')), 'afternoon'));
t('next change', () => {
  assert.equal(msUntilNextPhase(at(4, 59)), 60_000); assert.equal(msUntilNextPhase(at(5, 0)), 5 * 3_600_000);
  assert.equal(msUntilNextPhase(at(21, 0)), 8 * 3_600_000); assert.equal(msUntilNextPhase(at(23, 59)), 5 * 3_600_000 + 60_000);
  assert.equal(msUntilNextPhase(at(0, 0)), 5 * 3_600_000);
});
t('daily reset rollover is independent of art', () => { assert.equal(msUntilUtcMidnight(at(23, 59)), 60_000); assert.equal(msUntilUtcMidnight(at(0, 0)), 86_400_000); });
t('display names', () => { assert.equal(displayName('Profile 1'), undefined); assert.equal(displayName('  '), undefined); assert.equal(displayName(undefined), undefined); assert.equal(displayName(' Ice Queen '), 'Ice Queen'); });
t('anonymous welcome has no invented details', () => {
  const w = welcome({ name: 'Profile 1', citadelLevel: 25, citadelSet: true, troopFocus: 'Cavalry', cycle: 'Ace Lord' });
  assert.deepEqual(w, { greeting: 'Welcome to Frozen Codex', meta: ['Ace Lord Week'] });
});
t('known profile', () => assert.deepEqual(welcome({ name: 'Ice Queen', citadelLevel: 31, citadelSet: true, troopFocus: 'Archer', cycle: 'Arms Race' }), { greeting: 'WELCOME BACK', heading: 'Ice Queen', meta: ['Citadel 31', 'Archer', 'Arms Race Week'] }));
t('unknown values are omitted', () => {
  assert.deepEqual(welcome({ name: 'X', citadelLevel: 15, citadelSet: false, troopFocus: 'All' }).meta, []);
  assert.deepEqual(welcome({ name: 'X', citadelLevel: 15, troopFocus: 'Infantry' }).meta, ['Infantry']);
});
t('assets shipped and required', () => {
  const src = readFileSync(join(root, 'src/components/home/kingdomAssets.ts'), 'utf8');
  for (const p of KINGDOM_PHASES) for (const ext of ['webp', 'mp4']) { assert.ok(existsSync(join(root, `assets/kingdom/${p}.${ext}`))); assert.ok(src.includes(`assets/kingdom/${p}.${ext}')`)); }
});
t('no hardcoded sample content', () => {
  const b = readFileSync(join(root, 'src/components/home/KingdomBanner.tsx'), 'utf8');
  for (const bad of ['NorthernStar', 'Citadel 32', '17h 00m']) assert.ok(!b.includes(bad), bad);
  assert.ok(!/accessibilityLiveRegion|aria-live/.test(b));
});
t('motion preference is device-level and backed up', () => {
  assert.ok(readFileSync(join(root, 'src/store/useAppStore.ts'), 'utf8').includes("'kingdomMotion'"));
  assert.ok(readFileSync(join(root, 'src/lib/backupSchema.ts'), 'utf8').includes('kingdomMotion'));
});
console.log(`Living Kingdom: ${n} tests passed`);
