/** Event pages: capabilities (no empty tabs, calculators only where they exist), stages, status and milestones. */
import assert from 'node:assert/strict';
import { events, cycleDays, aceLordPhases } from '@/data/seed';
import { currentStage, eventCapabilities, milestoneProgress, occurrenceKey, progressKey } from '@/lib/eventCapabilities';
import { resolveStatus } from '@/lib/eventStatus';
import { nextRun } from '@/lib/todayEvents';
import type { GameEvent } from '@/types/game';

let n = 0;
const t = (name: string, fn: () => void) => { try { fn(); n++; } catch (e) { console.error(`✗ ${name}`); throw e; } };
const ev = (id: string) => events.find((e) => e.id === id)!;
const anchors = { aceLordAnchorWeek: 0, rotationAnchorWeek: 0 };

t('every event opens with Overview and only tabs that have content', () => {
  for (const e of events) {
    const c = eventCapabilities(e);
    assert.equal(c.tabs[0], 'overview', e.id);
    if (c.tabs.includes('scoring')) assert.ok(c.earn.length || c.stages.some((s) => s.scoring.length), `${e.id} scoring`);
    if (c.tabs.includes('rewards')) assert.ok(c.hasRewards, `${e.id} rewards`);
    if (c.tabs.includes('planner')) assert.ok(c.calculator, `${e.id} planner`);
    assert.equal(new Set(c.tabs).size, c.tabs.length, `${e.id} duplicate tab`);
  }
});
t('calculators only on the four events that have one', () => {
  const withCalc = events.filter((e) => eventCapabilities(e).calculator).map((e) => e.id).sort();
  assert.deepEqual(withCalc, ['ace-lord', 'arms-race', 'conquest-of-lords', 'realm-expedition']);
});
t('stages come from the data, never invented', () => {
  for (const e of events) {
    const c = eventCapabilities(e);
    const days = cycleDays.find((d) => d.eventId === e.id)?.days;
    if (days) assert.equal(c.stages.length, days.length);
    else if (e.id === 'royal-arms-race') assert.equal(c.stages.length, 3);
    else assert.equal(c.stages.length, 0, e.id);
  }
});
t('Arms Race Sat and Sun share one score; Ace Lord rank tables go to Rewards', () => {
  const ar = eventCapabilities(ev('arms-race'));
  assert.equal(ar.stages[5]!.scoreKey, ar.stages[6]!.scoreKey);
  const al = eventCapabilities(ev('ace-lord'));
  assert.ok(al.stages[3]!.rewardLines.some((l) => /^Daily rank/.test(l)));
  assert.ok(!al.stages[3]!.scoring.some((l) => /^Daily rank|^Total rank/.test(l)));
});
t('Arms Race rank rewards stay (Ace Hero cards); top-% tables hidden elsewhere', () => {
  for (const e of events) {
    const c = eventCapabilities(e);
    if (e.id !== 'arms-race') assert.ok(![...c.earn, ...c.rewardRules, ...c.plain].some((r) => /top \d+(\.\d+)?%/i.test(r)), e.id);
  }
});
t('current stage only when live; Royal Arms Race slot by UTC hour', () => {
  const al = eventCapabilities(ev('ace-lord'));
  const thu = new Date(Date.UTC(2026, 11, 17, 10)); // Thursday
  assert.equal(currentStage(al, thu, false), null);
  assert.equal(currentStage(al, thu, true)!.n, 4);
  const rar = eventCapabilities(ev('royal-arms-race'));
  assert.equal(currentStage(rar, new Date(Date.UTC(2026, 11, 17, 7, 59)), true)!.n, 1);
  assert.equal(currentStage(rar, new Date(Date.UTC(2026, 11, 17, 8, 0)), true)!.n, 2);
  assert.equal(currentStage(rar, new Date(Date.UTC(2026, 11, 17, 23, 59)), true)!.n, 3);
});
t('saved scores are per week (and per day for slots), so last week never shows as this week', () => {
  const al = eventCapabilities(ev('ace-lord'));
  const a = progressKey(al, new Date(Date.UTC(2026, 11, 14, 1)), al.stages[0]!);
  const b = progressKey(al, new Date(Date.UTC(2026, 11, 21, 1)), al.stages[0]!);
  assert.notEqual(a, b);
  assert.equal(occurrenceKey(al, new Date(Date.UTC(2026, 11, 20, 23))), occurrenceKey(al, new Date(Date.UTC(2026, 11, 14, 0))));
});
t('milestones: reached, next, remaining; zero, empty, invalid and huge input', () => {
  const ph = aceLordPhases;
  const p0 = milestoneProgress(0, ph); assert.equal(p0.reached.length, 0); assert.equal(p0.remaining, p0.next!.points);
  const pNaN = milestoneProgress(Number.NaN, ph); assert.equal(pNaN.score, 0);
  const pNeg = milestoneProgress(-5, ph); assert.equal(pNeg.score, 0);
  const first = ph.filter((p) => p.points > 0).sort((a, b) => a.points - b.points)[0]!;
  const pa = milestoneProgress(first.points, ph); assert.equal(pa.reached.length, 1);
  const pb = milestoneProgress(first.points - 1, ph); assert.equal(pb.remaining, 1);
  const pf = milestoneProgress(1.9, ph); assert.equal(pf.score, 1); // whole points only
  const big = milestoneProgress(1e14, ph); assert.equal(big.next, null); assert.equal(big.ratio, 1);
  const unknown = milestoneProgress(10, [{ phase: 1, points: 0, reward: '' }]); assert.equal(unknown.unknown, 1); assert.equal(unknown.next, null);
});
t('status: live, ending, upcoming, random, finished, unavailable all have text', () => {
  const e = ev('lich-attack');
  const sun = new Date(Date.UTC(2026, 11, 20, 12));
  const run = nextRun(e, sun, anchors, {});
  assert.equal(resolveStatus(e, run, sun, { random: false }).kind, 'live');
  const late = new Date(Date.UTC(2026, 11, 20, 21));
  assert.equal(resolveStatus(e, nextRun(e, late, anchors, {}), late, { random: false }).kind, 'ending');
  const mon = new Date(Date.UTC(2026, 11, 14, 12));
  assert.equal(resolveStatus(e, nextRun(e, mon, anchors, {}), mon, { random: false }).kind, 'upcoming');
  const r = ev('pyramid-event');
  assert.equal(resolveStatus(r, null, mon, { random: true }).kind, 'random');
  const fake: GameEvent = { ...e, id: 'x', window: { from: '2020-01-01', until: '2020-01-08' } };
  assert.equal(resolveStatus(fake, null, mon, { random: false }).kind, 'finished');
  const none: GameEvent = { ...e, id: 'y', days: [] };
  assert.equal(resolveStatus(none, null, mon, { random: false }).kind, 'unavailable');
  for (const s of [resolveStatus(e, run, sun, { random: false })]) assert.ok(s.label.length > 0);
});
t('a new event from a data update renders with no special code', () => {
  const add: GameEvent = { id: 'brand-new-event', name: 'Brand New', category: 'Weekly', cadence: 'Every Monday', cycleWeek: 'Both', days: ['Mon'], startUtc: '00:00', durationHours: 24, summary: 's', rules: [], rewards: [], tips: [], featuredHeroes: [], currencies: [], confidence: 'estimate' };
  const c = eventCapabilities(add);
  assert.deepEqual(c.tabs, ['overview']);
  assert.equal(c.calculator, null);
  assert.equal(c.stages.length, 0);
});
t('cycle-dependent events are flagged for confirmation', () => {
  assert.ok(eventCapabilities(ev('ace-lord')).cycleDependent);
  assert.ok(eventCapabilities(ev('conquest-of-lords')).cycleDependent);
  assert.ok(!eventCapabilities(ev('lich-attack')).cycleDependent);
});

console.log(`Event pages: ${n} tests passed (${events.length} events)`);
