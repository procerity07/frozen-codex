/** Showdown Helper: the quest list matches the event table, the sums are right, and saved progress survives odd input. */
import assert from 'node:assert/strict';
import { EVENT_REWARD_TABLES } from '../src/data/seed/eventRewardTables';
import { cycleDays } from '../src/data/seed';
import * as S from '../src/lib/showdown';
let n = 0; const t = (_: string, f: () => void) => { f(); n++; };
const NOW = Date.UTC(2027, 0, 12, 10); const H = 3_600_000;
const q = (id: string) => S.questById(id)!;
const lines = EVENT_REWARD_TABLES['alliance-showdown']!.find((g) => g.title === 'Quest list')!.lines;

t('every quest and size in the event table is read', () => {
  const { quests, unknown } = S.readQuests(lines);
  assert.deepEqual(unknown, []); assert.equal(quests.length, S.QUEST_INFO.length); assert.equal(quests.length, 31);
  assert.equal(quests.reduce((k, x) => k + x.sizes.length, 0), (lines.join('\n').match(/ pts/g) ?? []).length + 7 + S.GUIDE_240.length + S.SISTER_SIZES.length);
});
t('codes and ids are unique and never change', () => {
  assert.equal(new Set(S.QUEST_INFO.map((x) => x.code)).size, 31); assert.equal(new Set(S.QUEST_INFO.map((x) => x.id)).size, 31);
  assert.equal(S.QUEST_INFO.map((x) => `${x.code}:${x.id}`).join(' '), '1:arena 2:dens 3:help 4:market 5:heal 6:gear 7:rune 8:totem 9:holystone 10:shards 11:troops 12:research-power 13:building-power 14:research 15:speedup 16:stamina 17:ap 18:coins 19:diamonds 20:gather-food 21:gather-wood 22:gather-stone 23:gather-iron 24:transport-food 25:transport-wood 26:transport-stone 27:transport-iron 28:transport-any 29:packs 30:pack-diamonds 31:mystery');
});
t('sizes keep points, personal quests and time limits', () => {
  assert.deepEqual(q('gear').sizes.map((x) => [x.need, x.pts, x.hours]), [[200000, 80, 18], [200000, 120, 12], [400000, 113, 24], [800000, 176, 30], [800000, 240, undefined]]);
  assert.deepEqual(q('speedup').sizes.at(-1), { need: 480, pts: 240, personal: true, hours: 96 });
  assert.equal(q('transport-food').sizes[0]!.need, 3000000);
  const used = S.QUESTS.flatMap((x) => x.sizes.map((s) => `${x.id}:${s.need}:${s.pts}`));
  for (const k of [...Object.keys(S.QUEST_HOURS), ...Object.keys(S.SISTER_HOURS)]) assert.ok(used.includes(k), k);
});
t('hero shards add up to the amounts in the Part 1 guide', () => {
  for (const [k, n] of [['h5', 50], ['h4', 125]] as const) assert.equal(S.valueProgress(q('shards'), 1000000, (x) => (x === k ? n : 0)).left, 0);
});
t('time limits from the other game never replace one seen in-game', () => {
  for (const [k, h] of Object.entries(S.QUEST_HOURS)) if (S.SISTER_HOURS[k]) assert.equal(S.SISTER_HOURS[k], h, k);
  const gear = q('gear').sizes; assert.equal(gear[1]!.sister, undefined); assert.equal(gear[2]!.sister, true);
  assert.deepEqual(q('help').sizes.find((x) => x.pts === 210), { need: 75, pts: 210, personal: false, sisterQuest: true, hours: 72, sister: true });
});
t('phase needs match the table', () => {
  assert.equal(S.PHASE_PERSONAL.length, 30); assert.equal(S.PHASE_PERSONAL[14], 290); assert.equal(S.PHASE_PERSONAL[18], 400);
  assert.ok(S.PHASE_PERSONAL.every((p, i, a) => !i || p >= a[i - 1]!));
  assert.deepEqual(S.phaseFor(396, 2), { phase: 18, next: { phase: 19, need: 400, left: 4 } });
  assert.deepEqual(S.phaseFor(396, 0), { phase: 15 }); assert.equal(S.phaseFor(0, 0).next!.left, 50);
});
t('average for the top phase matches the player guide', () => {
  assert.deepEqual([0, 1, 2, 3].map((l) => S.averageNeeded(0, 0, l)!.average), [37, 50, 70, 91]);
  assert.equal(S.averageNeeded(396, 3, 2)!.average, 44); assert.equal(S.averageNeeded(700, 3, 2), undefined); assert.equal(S.averageNeeded(10, 10, 2), undefined);
});
t('material values agree with the Arms Race gear day', () => {
  const day = cycleDays.find((c) => c.eventId === 'arms-race')!.days[2]!.scoring.join(' ');
  for (const w of ['Gear Essence 100', 'Energy Spinel 1,000', 'Energy Crystal 5,000', 'Arcane Core 50,000']) assert.ok(day.includes(w), w);
  assert.deepEqual(q('gear').items!.slice(0, 3).map((i) => i.value), [100, 1000, 5000]);
});
t('sums', () => {
  const have: Record<string, number> = { e1: 2500, spinel: 180, crystal: 40 };
  const r = S.valueProgress(q('gear'), 800000, (k) => have[k]);
  assert.equal(r.total, 630000); assert.equal(r.left, 170000); assert.deepEqual(r.finish.slice(0, 3).map((x) => x.count), [1700, 170, 34]);
  assert.equal(S.valueProgress(q('troops'), 2400000, () => 0).finish.find((x) => x.key === 't10')!.count, 40000);
  assert.equal(S.valueProgress(q('troops'), 2400000, () => 0).finish.find((x) => x.key === 't9')!.count, 53334);
  const sp = S.valueProgress(q('speedup'), 480, (k) => ({ m1440: 4, m60: 310, m5: 480 } as Record<string, number>)[k]);
  assert.equal(sp.total, 446 * 60); assert.equal(sp.left, 34 * 60); assert.equal(sp.finish.find((x) => x.key === 'm60')!.count, 34);
  assert.deepEqual(S.valueProgress(q('gear'), 200000, () => 9999).finish, []);
  assert.equal(S.valueProgress(q('gear'), 200000, () => NaN).left, 200000); assert.equal(S.valueProgress(q('gear'), 200000, () => -5).total, 0);
  assert.equal(S.tripsLeft(1000001, 500000), 3); assert.equal(S.tripsLeft(5, 0), undefined); assert.equal(S.tripsLeft(0, 5), 0);
});
t('taking, finishing and failing quests', () => {
  let s: Record<string, number> | undefined;
  s = S.setLeague(s, 2, NOW); const gear = q('gear');
  s = S.takeQuest(s, gear, gear.sizes[3]!, NOW);
  assert.equal(S.readProgress(s, NOW).active!.ends, NOW + 30 * H);
  s = S.endQuest(s, true, NOW + H); assert.equal(S.readProgress(s, NOW).points, 176); assert.equal(S.readProgress(s, NOW).active, undefined);
  s = S.takeQuest(s, q('arena'), q('arena').sizes[0]!, NOW); s = S.endQuest(s, false, NOW);
  let p = S.readProgress(s, NOW); assert.equal(p.points, 176); assert.deepEqual(p.done.map((d) => [d.quest!.id, d.ok]), [['gear', true], ['arena', false]]);
  s = S.removeDone(s, 0, NOW); s = S.takeQuest(s, q('dens'), q('dens').sizes[3]!, NOW); s = S.endQuest(s, true, NOW);
  p = S.readProgress(s, NOW); assert.equal(p.points, 184); assert.equal(p.done.length, 2);
  s = S.takeQuest(s, gear, gear.sizes[0]!, NOW); assert.equal(S.readProgress(S.dropActive(s, NOW), NOW).done.length, 2);
  assert.deepEqual(S.endQuest(S.dropActive(s, NOW), true, NOW), S.dropActive(s, NOW)); assert.deepEqual(S.startOver(s), { league: 2 });
});
t('an earlier Showdown is cleared, the league stays', () => {
  const s = S.endQuest(S.takeQuest({ league: 3 }, q('help'), q('help').sizes[0]!, NOW), true, NOW);
  assert.equal(S.readProgress(s, NOW + 6 * 24 * H).points, 85); const later = S.readProgress(s, NOW + 28 * 24 * H);
  assert.equal(later.points, 0); assert.equal(later.league, 3);
});
t('a quest typed in from the card works like a listed one', () => {
  const gear = q('gear'); const own = S.ownSize(gear, 600000, 210)!;
  assert.deepEqual(own, { need: 600000, pts: 210, personal: false, own: true }); assert.equal(S.ownSize(gear, 800000, 176), gear.sizes[3]);
  for (const [a, b] of [[0, 210], [5, 0], [undefined, 210], [5, undefined], [NaN, 210], [5, 501], [2e9, 210]] as const) assert.equal(S.ownSize(gear, a, b), undefined);
  assert.equal(S.ownSize(q('mystery'), 5, 210), undefined);
  let s = S.takeQuest(undefined, gear, own, NOW); assert.equal(S.readProgress(s, NOW).active!.size.pts, 210); assert.equal(S.readProgress(s, NOW).active!.ends, undefined);
  s = S.endQuest(s, true, NOW); assert.equal(S.readProgress(s, NOW).points, 210);
});
t('damaged saves never crash', () => {
  for (const s of [undefined, {}, { league: 99 }, { league: 1.5 }, { q: 999, need: 1, pts: 1, at: 1 }, { q: 6, need: 5, pts: 5, at: NOW }, { r0: -6176, r1: 999999, r2: NaN }]) { const p = S.readProgress(s as never, NOW); assert.ok(S.LEAGUES[p.league]); S.phaseFor(p.points || 0, p.league); }
  assert.deepEqual(S.clearHave({ 'gear.e1': 1, 'gather-food.done': 2 }, 'gear'), { 'gather-food.done': 2 });
});
console.log(`showdown: ${n} tests passed`);
