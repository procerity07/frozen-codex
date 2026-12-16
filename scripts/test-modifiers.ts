/** Player bonuses vs base game values: derivation, comparison, double counting and publishing rules. */
import assert from 'node:assert/strict';
import { applyCost, applySpeed, compareEvidence, deriveBase, personalise, publishable, type Evidence } from '../src/lib/modifiers';
import { planCitadel } from '../src/lib/calculators';
import { citadelLevels } from '../src/data/seed/progression';
import { submissionMeta, type CodexRequest } from '../src/lib/codex';

let n = 0; const t = (name: string, f: () => void) => { f(); n++; console.log(`ok ${name}`); };
const ev = (id: string, value: number, x: Partial<Evidence> = {}): Evidence => ({ id, request: 'r', activity: 'building', record: 'citadel:27', observed: { value, unit: 'resource', resource: 'food' }, context: 'active', modifiers: [], screenshots: [`${id}.png`], review: 'pending', ...x });
const pct = (v: number, source = 'hero', confirmed = true) => ({ source, kind: 'costPct' as const, value: v, confirmed });

t('same upgrade, different bonuses, one base', () => {
  const a = ev('a', 1_000_000, { context: 'none' });
  const b = ev('b', 900_000, { modifiers: [pct(10)] });
  const c = ev('c', 850_000, { modifiers: [pct(15)] });
  const r = compareEvidence([a, b, c]);
  assert.deepEqual(r.base, { min: 1_000_000, max: 1_000_000 }); assert.deepEqual(r.supporting, ['a', 'b', 'c']); assert.equal(r.conflicting, false);
});
t('no modifier information: kept as observed, never treated as base', () => {
  const r = compareEvidence([ev('u', 900_000, { context: 'unsure' })]);
  assert.equal(r.base, null); assert.deepEqual(r.observedOnly, ['u']);
  assert.equal(publishable(ev('u', 900_000, { context: 'unsure', review: 'base' })), false);
});
t('incomplete or unconfirmed modifiers: no base', () => {
  assert.ok('reason' in deriveBase(ev('x', 900_000, { modifiers: [] })));
  assert.ok('reason' in deriveBase(ev('y', 900_000, { modifiers: [pct(10, 'hero', false)] })));
});
t('a cost shown as 0 after a flat cut gives no exact base', () => {
  assert.equal(applyCost(60, 0, 100), 0);
  const flat = { source: 'event', kind: 'costFlat' as const, value: 100, confirmed: true };
  const r = deriveBase(ev('z', 0, { modifiers: [flat] }));
  assert.ok('reason' in r && /0 to 100/.test(r.reason));
});
t('several bonuses add up (verified for buildings), flat after percentage', () => {
  // 1,000,000 × (1 − 0.05 − 0.10) = 850,000, then −20,000 flat = 830,000
  assert.equal(applyCost(1_000_000, 15, 20_000), 830_000);
  const d = deriveBase(ev('m', 830_000, { modifiers: [pct(5), pct(10, 'gear'), { source: 'William', kind: 'costFlat', value: 20_000, confirmed: true }] }));
  assert.deepEqual('range' in d && d.range, { min: 1_000_000, max: 1_000_000 });
});
t('resource-specific cuts only apply to their resource', () => {
  const d = deriveBase(ev('w', 990_000, { observed: { value: 990_000, unit: 'resource', resource: 'food' }, modifiers: [{ source: 'x', kind: 'costFlat', value: 10_000, confirmed: true, resource: 'food' }, { source: 'y', kind: 'costFlat', value: 50_000, confirmed: true, resource: 'wood' }] }));
  assert.deepEqual('range' in d && d.range, { min: 1_000_000, max: 1_000_000 });
});
t('unverified formulas never give a base (multiplicative or other stacking unknown)', () => {
  assert.match((deriveBase(ev('t', 900, { activity: 'training', modifiers: [pct(10)] })) as { reason: string }).reason, /not verified/);
  assert.match((deriveBase(ev('h', 900, { activity: 'healing', modifiers: [pct(10)] })) as { reason: string }).reason, /not verified/);
});
t('speed increases are not time cuts', () => {
  assert.equal(applySpeed(14_000, 40), 10_000); // +40% speed: 14,000 s → 10,000 s, not 8,400 s
  const d = deriveBase(ev('s', 10_000, { observed: { value: 10_000, unit: 'seconds' }, modifiers: [{ source: 'civil', kind: 'speedPct', value: 40, confirmed: true }] }));
  assert.ok('range' in d && d.range.min <= 14_000 && d.range.max >= 14_000 && d.range.max - d.range.min <= 3);
  assert.ok('reason' in deriveBase(ev('c', 10_000, { observed: { value: 10_000, unit: 'seconds' }, modifiers: [{ source: 'x', kind: 'timeCutPct', value: 20, confirmed: true }] })));
  assert.ok('reason' in deriveBase(ev('d', 900_000, { modifiers: [{ source: 'x', kind: 'speedPct', value: 20, confirmed: true }] })));
});
t('rounding gives a range, not a made-up exact value', () => {
  // 7% off: 333 and 334 both show as 310 (309.69 and 310.62 round to 310, 311)
  assert.equal(applyCost(333, 7), 310);
  const d = deriveBase(ev('r', 310, { modifiers: [pct(7)] }));
  assert.ok('range' in d); if ('range' in d) { assert.equal(d.range.min, 333); assert.ok(d.range.max >= 333); for (let v = d.range.min; v <= d.range.max; v++) assert.equal(applyCost(v, 7), 310); assert.notEqual(applyCost(d.range.min - 1, 7), 310); assert.notEqual(applyCost(d.range.max + 1, 7), 310); }
});
t('conflicting contributions are flagged, not averaged', () => {
  const r = compareEvidence([ev('a', 1_000_000, { context: 'none' }), ev('b', 900_000, { modifiers: [pct(5)] })]);
  assert.equal(r.conflicting, true); assert.deepEqual(r.base, { min: 1_000_000, max: 1_000_000 }); assert.deepEqual(r.supporting, ['a']);
});
t('no double counting: only base values are personalised', () => {
  assert.equal(personalise({ amount: 850_000, class: 'observed' }, 15), null);
  assert.equal(personalise({ amount: 850_000, class: 'modified' }, 15), null);
  assert.equal(personalise({ amount: 1_000_000, class: 'base' }, 15)!.estimate, 850_000);
});
t('personalised calculator: Citadel planner applies recorded cuts to base data exactly once', () => {
  const lv = citadelLevels.find((l) => l.level === 27)!;
  const p = planCitadel(citadelLevels, 26, 27, {}, { civilSpeedPct: 40, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 5 });
  assert.equal(p.totals.food, applyCost(lv.cost.food ?? 0, 5));
  const none = planCitadel(citadelLevels, 26, 27, {}, { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 });
  assert.equal(none.totals.food, lv.cost.food);
});
t('original evidence is kept beside any derived value', () => {
  const e = ev('k', 850_000, { modifiers: [pct(15)] }); const before = JSON.stringify(e);
  deriveBase(e); compareEvidence([e]);
  assert.equal(JSON.stringify(e), before);
});
t('nothing unreviewed, OCR-read or derived through an unverified formula is publishable', () => {
  assert.equal(publishable(ev('p', 1_000_000, { context: 'none', review: 'pending' })), false);
  assert.equal(publishable(ev('o', 1_000_000, { context: 'none', review: 'base' }), { ocr: true }), false);
  assert.equal(publishable(ev('t', 900, { activity: 'training', modifiers: [pct(10)], review: 'base' }), { derived: true }), false);
  assert.equal(publishable(ev('ok', 850_000, { modifiers: [pct(15)], review: 'base' }), { derived: true }), true);
  assert.equal(publishable(ev('ok2', 1_000_000, { context: 'none', review: 'base' })), true);
});
t('privacy: recorded bonuses are only sent when the player chose to', () => {
  const r = { id: 'c', category: 'Citadel', title: 't', detail: 'd', status: 'verify', priority: 1, where: 'w', capture: [], records: ['citadel'], added: '2026-12-14', activity: 'building' } as CodexRequest;
  const plain = submissionMeta(r, 1, '2', 'web', 0, { context: 'active' });
  assert.equal('recordedBonuses' in plain, false); assert.equal(plain.bonuses, 'active');
  const shared = submissionMeta(r, 1, '2', 'web', 0, { context: 'active', recorded: 'cost −5%' });
  assert.equal(shared.recordedBonuses, 'cost −5%');
  assert.ok(!/roster|hero|lordName/i.test(JSON.stringify(shared)));
});
console.log(`Modifiers: ${n} tests passed`);
