/**
 * The Royal Keep: castle stages, the dependency-aware road plan (shared prerequisites, completed levels, missing data,
 * cycles, personal values), goals, achievements, Chronicle, statistics, share-card privacy and profile/backup storage.
 */
import assert from 'node:assert/strict';
import { CASTLE_STAGES, castleStage, nextCastleStage } from '../src/lib/keep/castleStages';
import { overrideKey, roadPlan, type RoadInput } from '../src/lib/keep/roadPlan';
import { goalProgress, moveGoal, sortGoals } from '../src/lib/keep/goals';
import { TROPHIES, evaluateTrophies, unlockedCosmetics, type KeepFacts } from '../src/lib/keep/achievements';
import { appendChronicle, diffSnapshots, mergeChronicle, notYetRecorded, takeSnapshot } from '../src/lib/keep/chronicle';
import { chartable, heroGrowth, series } from '../src/lib/keep/stats';
import { cardLines, cardText, type CardData } from '../src/lib/keep/shareCard';
import { DEFAULT_KEEP, type KeepGoal } from '../src/lib/keep/types';
import { citadelLevels, buildingCosts, buildings, CITADEL_MAX } from '../src/data/seed';
import type { CitadelLevel } from '../src/types/game';

const mem = new Map<string, string>();
(globalThis as { window?: unknown }).window ??= { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear(), key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size; } } };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DEVICE_KEYS, PROFILE_KEYS, defaultState, useAppStore } = require('../src/store/useAppStore') as typeof import('../src/store/useAppStore');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { validateBackup } = require('../src/lib/backupSchema') as typeof import('../src/lib/backupSchema');

let n = 0; const t = (_: string, f: () => void) => { f(); n++; };
const B0 = { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 };
const names = Object.fromEntries(buildings.map((b) => [b.id, b.name]));

t('stages cover every real Citadel level with no gaps, and boundaries resolve', () => {
  assert.equal(CASTLE_STAGES[0]!.from, 1); assert.equal(CASTLE_STAGES[CASTLE_STAGES.length - 1]!.to, CITADEL_MAX);
  for (let i = 1; i < CASTLE_STAGES.length; i++) assert.equal(CASTLE_STAGES[i]!.from, CASTLE_STAGES[i - 1]!.to + 1);
  assert.equal(castleStage(5).id, 'settlement'); assert.equal(castleStage(6).id, 'outpost'); assert.equal(castleStage(30).id, 'grand-capital');
  assert.equal(castleStage(31).id, 'ascendant-kingdom'); assert.equal(castleStage(CITADEL_MAX).id, 'ascendant-kingdom'); assert.equal(castleStage(1).id, 'settlement');
  assert.equal(castleStage(null).known, false); assert.equal(castleStage(0).known, false); assert.equal(castleStage(NaN).known, false);
  assert.equal(nextCastleStage(25)!.at, 26); assert.equal(nextCastleStage(40), null); assert.equal(nextCastleStage(null), null);
});

const all = Object.fromEntries(buildings.filter((b) => b.id !== 'citadel').map((b) => [b.id, 24]));
const base: RoadInput = { levels: citadelLevels, costs: buildingCosts, names, citadel: 24, buildingLevels: all, target: 26, bonuses: B0 };
t('road plan: ordered with prerequisites first, each level once, done levels skipped', () => {
  const p = roadPlan(base);
  const keys = p.steps.filter((s) => s.status !== 'complete').map((s) => s.key);
  assert.equal(new Set(keys).size, keys.length, 'no duplicates');
  assert.ok(keys.indexOf('citadel:25') < keys.indexOf('citadel:26'));
  for (const s of p.steps) for (const need of s.needs) { const i = keys.indexOf(`${need.building}:${need.level}`); if (i >= 0) assert.ok(i < keys.indexOf(s.key), `${need.building} ${need.level} before ${s.key}`); }
  assert.ok(!keys.some((k) => k.endsWith(':24') && k.startsWith('wall')), 'Wall 24 already done');
  assert.equal(p.partial, false);
});
t('road plan: totals are the sum of steps; nothing counted twice', () => {
  const p = roadPlan(base);
  const food = p.steps.reduce((s, x) => s + (x.cost.food ?? 0), 0);
  assert.equal(p.totals.food, food);
});
t('road plan: unknown building levels are "missing" and make totals partial, never zero-cost complete', () => {
  const p = roadPlan({ ...base, buildingLevels: {} });
  assert.ok(p.steps.some((s) => s.status === 'missing')); assert.equal(p.partial, true);
  const q = roadPlan({ ...base, citadel: null });
  assert.equal(q.partial, true);
});
t('road plan: circular requirement data is reported, not looped', () => {
  const levels: CitadelLevel[] = [{ level: 2, requires: [{ building: 'Wall', level: 2 }], cost: {} as never, baseSeconds: 10, unlocks: [], confidence: 'community' }];
  const costs = { wall: [{ level: 2, cost: { wood: 5 }, seconds: 5, requires: 'Embassy Lv.2' }], embassy: [{ level: 2, cost: { wood: 5 }, seconds: 5, requires: 'Wall Lv.2' }] };
  const p = roadPlan({ levels, costs, names, citadel: 1, buildingLevels: { wall: 1, embassy: 1 }, target: 2, bonuses: B0 });
  assert.ok(p.cycles.length > 0); assert.equal(p.partial, true);
});
t('road plan: personal in-game values replace only that upgrade and resource, with no bonus on top', () => {
  const cut = { ...B0, costReductionPct: 10 };
  const p0 = roadPlan({ ...base, bonuses: cut });
  const step = p0.steps.find((s) => s.key === 'citadel:25')!;
  const p1 = roadPlan({ ...base, bonuses: cut, overrides: { [overrideKey('citadel', 25, 'food')]: { v: 123, at: '2026-12-17' } } });
  const s1 = p1.steps.find((s) => s.key === 'citadel:25')!;
  assert.equal(s1.cost.food, 123); assert.equal(s1.costSource.food, 'actual');
  assert.equal(s1.cost.wood, step.cost.wood, 'other resources unchanged');
  assert.equal(p1.steps.find((s) => s.key === 'citadel:26')!.cost.food, p0.steps.find((s) => s.key === 'citadel:26')!.cost.food, 'other upgrades unchanged');
  assert.equal(step.costSource.food, 'adjusted'); assert.ok(p1.usesActual);
});

const goal = (p: Partial<KeepGoal>): KeepGoal => ({ id: 'g', kind: 'custom', name: 'x', target: 10, priority: 2, created: '2026-01-01', ...p });
t('goals: not entered is null (not zero), zero is zero, completion and ordering', () => {
  const f = { buildings: undefined, roster: {}, owned: 0, power: null };
  assert.equal(goalProgress(goal({ kind: 'building', ref: 'wall' }), f).current, null);
  assert.equal(goalProgress(goal({ kind: 'power' }), f).ratio, null);
  assert.equal(goalProgress(goal({ kind: 'collection' }), f).current, 0);
  assert.equal(goalProgress(goal({ kind: 'building', ref: 'wall', target: 20 }), { ...f, buildings: { wall: 20 } }).done, true);
  const gs = [goal({ id: 'a', priority: 2 }), goal({ id: 'b', priority: 1 }), goal({ id: 'c', priority: 2 }), goal({ id: 'd', archived: true })];
  assert.deepEqual(sortGoals(gs).map((g) => g.id), ['b', 'a', 'c']);
  assert.deepEqual(sortGoals(moveGoal(gs, 'c', -1)).map((g) => g.id), ['b', 'c', 'a']);
  assert.deepEqual(moveGoal(gs, 'a', -1), gs, 'cannot jump across priorities');
});

const facts: KeepFacts = { profileNamed: false, citadel: 16, ownedHeroes: 50, totalHeroes: 91, equipGoalsDone: 0, maxBond: 0, goalsDone: 0 };
t('achievements: first check marks existing progress as recognised, later ones are earned, never twice', () => {
  const first = evaluateTrophies(facts, {}, '2026-12-17');
  assert.ok(first['stone-and-steel']?.found && first['the-collector']?.found && first['new-beginning']);
  assert.equal(first['seat-of-power'], undefined);
  const again = evaluateTrophies(facts, first, '2026-12-18'); assert.deepEqual(again, {});
  const later = evaluateTrophies({ ...facts, citadel: 25 }, first, '2026-12-19');
  assert.ok(later['seat-of-power'] && !later['seat-of-power'].found);
});
t('achievements: adding heroes never revokes Hall of Legends; cosmetics only from earned ones', () => {
  const had = evaluateTrophies({ ...facts, ownedHeroes: 91 }, {}, 'x');
  assert.ok(had['hall-of-legends']);
  assert.deepEqual(evaluateTrophies({ ...facts, ownedHeroes: 91, totalHeroes: 95 }, had, 'y'), {}, 'nothing removed or re-added');
  assert.ok(unlockedCosmetics(had).titles.includes('collector')); assert.deepEqual(unlockedCosmetics({}).titles, []);
  assert.equal(new Set(TROPHIES.map((x) => x.id)).size, TROPHIES.length);
});

const ctx = { names, heroNames: { khaos: 'Khaos', ada: 'Ada' }, goalNames: { g1: 'Wall 30' }, now: '2026-12-17T10:00:00Z' };
const snap = (p: Partial<Parameters<typeof takeSnapshot>[0]>) => takeSnapshot({ citadel: 24, buildings: { wall: 24 }, roster: { khaos: { stars: 5, enhancement: 0 } }, power: 1_000_000, goalsDone: [], ...p });
t('chronicle: first snapshot records nothing; identical data records nothing', () => {
  assert.deepEqual(diffSnapshots(null, snap({}), ctx), []);
  assert.deepEqual(diffSnapshots(snap({}), snap({}), ctx), []);
});
t('chronicle: real progress, corrections, building milestones and goals', () => {
  const ev = diffSnapshots(snap({}), snap({ citadel: 25, buildings: { wall: 25 }, roster: { khaos: { stars: 6, enhancement: 0 }, ada: { stars: 4, enhancement: 0 } }, power: 2_100_000, goalsDone: ['g1'] }), ctx);
  const kinds = ev.map((e) => e.kind).sort();
  assert.deepEqual(kinds, ['building', 'citadel', 'goal', 'hero', 'hero-stars', 'power']);
  const corr = diffSnapshots(snap({ citadel: 25 }), snap({ citadel: 24 }), ctx);
  assert.equal(corr[0]!.correction, true);
  assert.equal(diffSnapshots(snap({ buildings: { wall: 21 } }), snap({ buildings: { wall: 22 } }), ctx).length, 0, 'not every level is recorded');
});
t('chronicle: appending the same entries twice adds them once; capped', () => {
  const ev = diffSnapshots(snap({}), snap({ citadel: 25 }), ctx);
  const once = appendChronicle([], ev); assert.equal(appendChronicle(once, ev).length, once.length);
  const many = Array.from({ length: 600 }, (_, i) => ({ id: `x${i}`, kind: 'goal' as const, at: ctx.now, text: '' }));
  assert.equal(appendChronicle([], many).length, 500);
  // A linked device already recorded it, then a real change after it.
  const twin = ev.map((e) => ({ ...e, id: `${e.id}b`, at: new Date(Date.parse(e.at) + 60_000).toISOString() }));
  assert.equal(notYetRecorded(once, twin).length, 0); assert.equal(mergeChronicle([...twin, ...once]).length, once.length);
  const down = diffSnapshots(snap({ citadel: 25 }), snap({ citadel: 24 }), ctx); assert.equal(notYetRecorded(once, down).length, 1);
  assert.equal(notYetRecorded(appendChronicle(once, down), ev).length, 1, 'reaching it again after a correction is recorded');
});
t('statistics: only recorded points, at least two to chart', () => {
  const now = Date.parse('2026-12-17T00:00:00Z');
  const list = [{ id: '1', kind: 'citadel' as const, at: '2026-12-01T00:00:00Z', to: 23, text: '' }, { id: '2', kind: 'citadel' as const, at: '2026-12-10T00:00:00Z', to: 24, text: '' }];
  assert.equal(chartable(series(list, 'citadel', 30, now)), true);
  assert.equal(chartable(series(list, 'citadel', 7, now)), false);
  assert.equal(heroGrowth([], 0, now).length, 0);
});
t('share card: hidden fields never appear, in the picture lines or the text', () => {
  const d: CardData = { name: 'Frost', title: 'Lord', realm: '412', alliance: '[ICE] Winter', citadel: 24, power: '48M', hero: 'Khaos', collection: '3 of 91', achievements: ['A', 'B', 'C', 'D'], stage: 'The Royal City' };
  const l = cardLines(d, ['realm', 'power', 'alliance']);
  assert.ok(!l.facts.some((f) => /412|48M|Winter/.test(f))); assert.equal(l.achievements.length, 3);
  const txt = cardText(d, ['realm', 'power', 'alliance', 'name']);
  assert.ok(!/412|48M|Winter|Frost/.test(txt)); assert.ok(/Frozen Codex/.test(txt));
});
t('storage: Royal Keep data is per profile, survives backups, and bad values are dropped', () => {
  for (const k of ['keep', 'keepGoals', 'keepOverrides', 'trophies', 'chronicle', 'keepSnap']) { assert.ok(PROFILE_KEYS.includes(k as never), k); assert.ok(!DEVICE_KEYS.includes(k as never)); }
  const hs = [{ id: 'khaos', rarity: 5 as const }];
  const b = { troopFocus: 'All', castles: [{ id: 'main', name: 'Main', kind: 'main' }], claimedCodes: [], roster: {}, realm: { number: '1', ageWeeks: 3, server: '', lordName: '' } };
  const r = validateBackup<typeof defaultState>({ app: 'frozen-codex', schema: 1, profile: { ...b,
    keep: { ...DEFAULT_KEEP, court: ['khaos', '../evil'], power: null }, keepGoals: [{ id: 'g', kind: 'power', name: 'P', target: 5, priority: 9, created: 'x' }, { id: 'bad', kind: 'nope' }],
    keepOverrides: { 'wall:25:food': { v: 10, at: 'x' }, __proto__: { v: 1, at: 'x' } }, trophies: { 'seat-of-power': { at: 'x' } },
    chronicle: [{ id: 'c', kind: 'citadel', at: 'x', text: 'hi' }], keepSnap: { citadel: 24, buildings: { wall: 'x' }, heroes: {}, power: null, goalsDone: [] } } }, hs).data;
  assert.deepEqual(r.keep!.court, ['khaos']); assert.equal(r.keep!.power, null);
  assert.equal(r.keepGoals!.length, 1); assert.equal(r.keepGoals![0]!.priority, 2);
  assert.deepEqual(Object.keys(r.keepOverrides!), ['wall:25:food']);
  assert.equal(r.chronicle!.length, 1); assert.deepEqual(r.keepSnap!.buildings, {});
  const old = validateBackup<typeof defaultState>({ app: 'frozen-codex', schema: 1, profile: b }, hs).data;
  assert.equal((old as Record<string, unknown>).keep, undefined, 'old backups keep the app defaults');
});
t('storage: switching profiles swaps the whole Keep', () => {
  const st = useAppStore.getState();
  st.setKeep({ allianceTag: 'AAA' }); st.setKeepGoals([goal({ id: 'p1goal' })]);
  const id = st.addProfile('Second');
  st.switchProfile(id);
  assert.equal(useAppStore.getState().keep.allianceTag, ''); assert.equal(useAppStore.getState().keepGoals.length, 0);
  useAppStore.getState().switchProfile('p1');
  assert.equal(useAppStore.getState().keep.allianceTag, 'AAA'); assert.equal(useAppStore.getState().keepGoals[0]!.id, 'p1goal');
});
console.log(`test-keep: ${n} passed`);
