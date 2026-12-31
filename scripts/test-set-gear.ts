import assert from 'node:assert/strict';
import { SET_GEAR, SET_GEAR_SLOTS, cutLines, gearCut, gearKey, pieceCut, researchCostWith, sameStars, setBonus, type SetGearId, type SetGearSlot } from '../src/lib/setGear';

const all = (set: SetGearId, n: number) => Object.fromEntries(SET_GEAR_SLOTS.map((s) => [gearKey(set, s), n]));
const zero = { goldStatue: 0, ancientTome: 0, inscription: 0, trainSpeed: 0 };
// The six 6★ Tech pieces, as shown in-game.
const food = { food: 2_000_000, stone: 400_000 }; const wood = { wood: 4_000_000, iron: 100_000 };
const six: [SetGearSlot, string, object, object][] = [
  ['hand', 'Arcane Scroll', food, { food: 18 }], ['head', 'Tower of Knowledge', food, { stone: 18 }], ['offhand', 'Wisdom Sparkle', wood, { wood: 9 }],
  ['ring', 'Eye of the Void', wood, { iron: 9 }], ['body', 'Phoenix’s Rebirth', wood, { wood: 9 }], ['boots', 'Ether Walker', food, { iron: 9 }],
];
for (const [slot, name, flat, pct] of six) { assert.equal(SET_GEAR.tech.slots[slot].names[3], name); assert.deepEqual(pieceCut('tech', slot, 6), { ...zero, flat, pct, inscription: 5 }); }
// Whole sets, 3★ to 7★. Millions of food, wood, stone and iron.
const sets: [SetGearId, number, number, number[]][] = [
  ['tech', 3, 3, [1.2, 2.4, 0.24, 0.06]], ['tech', 4, 6, [2.4, 4.8, 0.48, 0.12]], ['tech', 5, 12, [4.8, 9.6, 0.96, 0.24]], ['tech', 6, 18, [6, 12, 1.2, 0.3]], ['tech', 7, 30, [6, 12, 1.2, 0.3]],
  ['build', 3, 5, [3, 1.5, 0.6, 0.3]], ['build', 4, 10, [6, 3, 1.2, 0.6]], ['build', 5, 20, [12, 6, 2.4, 1.2]], ['build', 6, 30, [14.4, 7.2, 3, 1.44]], ['build', 7, 40, [14.4, 7.2, 3, 1.44]],
];
for (const [set, n, pct, f] of sets) {
  const c = gearCut(all(set, n), set);
  assert.deepEqual(c.pct, { food: pct, wood: pct, stone: pct, iron: pct }, `${set} ${n}★ %`);
  assert.deepEqual([c.flat.food, c.flat.wood, c.flat.stone, c.flat.iron], f.map((x) => Math.round(x * 1e6)), `${set} ${n}★ flat`);
  assert.deepEqual([c.inscription, c.goldStatue, c.ancientTome], [set === 'tech' && n >= 6 ? 30 : 0, set === 'build' && n >= 6 ? 30 : 0, set === 'build' && n === 7 ? 30 : 0]);
}
for (const [n, speed] of [[3, 15], [4, 30], [5, 90], [6, 150], [7, 180]] as const) assert.equal(gearCut(all('train', n), 'train').trainSpeed, speed);
// Sets don't mix, and mixed stars give no set bonus.
const mixed = { ...all('tech', 7), ...all('build', 6), [gearKey('tech', 'ring')]: 6 };
assert.equal(sameStars(mixed, 'tech'), undefined); assert.deepEqual(setBonus('tech', undefined), []); assert.equal(sameStars(mixed, 'build'), 6); assert.equal(sameStars(mixed, 'train'), 0);
assert.deepEqual(setBonus('tech', 7), [['Research Speed', '+120%']]); assert.equal(setBonus('train', 7).length, 2); assert.equal(setBonus('train', 4).length, 0);
// Research costs: percentage, then flat, never below zero; other materials are untouched.
const cut = gearCut(all('tech', 6), 'tech');
assert.equal(researchCostWith(100_000_000, 'food', cut), 76_000_000);
assert.equal(researchCostWith(1_000_000, 'food', cut), 0);
assert.equal(researchCostWith(1000, 'inscription', cut), 700);
assert.equal(researchCostWith(1000, 'ancientTome', cut), 1000);
assert.equal(researchCostWith(12_345, 'wood', gearCut(undefined, 'tech')), 12_345);
assert.deepEqual(cutLines(gearCut({ 'tech.hand': 99, nonsense: 6 }, 'tech')), []);
for (const g of Object.values(SET_GEAR)) assert.equal(new Set(Object.values(g.slots).flatMap((s) => s.names)).size, 30);
console.log('set gear ok');
