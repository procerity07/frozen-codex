/** Checks the Conquest of Lords planner rules (src/lib/conquest.ts). Run: npx tsx scripts/test-conquest.ts */
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS, autoSort, checkLive, checkPlan, cleanSettings, closingTime, holdStart, captainScore, cleanSignup, computeClosesAt, currentShift, findInPlan, fmtTroops, gaps, loadOf, mailText, bulletinText, mailParts, bulletinParts, cleanLook, gameLength, DEFAULT_LOOK,
  missingFields, movePerson, parseTroops, refreshPeople, roomFor, shiftTimes, spireTypes, spotOf, suggestStandIn, type Entry, type Settings,
} from '../src/lib/conquest';

let n = 0;
const test = (name: string, fn: () => void) => { fn(); n++; void name; };
// The older scenarios below were written for the opt-in mode where the captain's march uses up part of the rally size; the default is tested separately at the end.
const S: Settings = { ...DEFAULT_SETTINGS, capCounts: true, date: '2027-01-02', start: '12:00' };
const e = (id: string, troop: Entry['troop'], tier: number, march: number, rally = 0, shifts: [boolean, boolean] = [true, true], den = 40): Entry =>
  ({ id, name: id, tag: 'FRZ', troop, tier, march, den, captain: rally > 0, rally, shifts, ready: [true, true] });

test('troop numbers', () => {
  assert.equal(parseTroops('350k'), 350); assert.equal(parseTroops('1.9m'), 1900); assert.equal(parseTroops('1,900,000'), 1900);
  assert.equal(parseTroops('350'), 350); assert.equal(parseTroops('abc'), 0);
  assert.equal(parseTroops('1,9m'), 1900, 'decimal comma'); assert.equal(parseTroops('1.900.000'), 1900); assert.equal(parseTroops('350.000'), 350);
  assert.equal(fmtTroops(350), '350,000'); assert.equal(fmtTroops(1900), '1,900,000'); assert.equal(fmtTroops(1650), '1,650,000'); assert.equal(fmtTroops(0), '0');
});
test('a damaged event from the server still opens', () => {
  const c = cleanSettings({ title: { a: 1 }, date: 5, closesAt: 1e300, layout: 'x', closeDays: 'y' });
  assert.equal(c.title, 'Conquest of Lords'); assert.equal(c.date, ''); assert.equal(c.closesAt, null); assert.equal(c.layout, 'type');
  assert.equal(JSON.stringify(cleanSettings(S)), JSON.stringify(S), 'good settings are untouched');
  const p = JSON.parse(JSON.stringify(autoSort([e('a', 'Infantry', 11, 300, 1900), e('b', 'Cavalry', 11, 320)], S)));
  assert.equal(checkPlan(p), p, 'a real plan passes');
  for (const bad of [null, 5, {}, { ...p, people: { a: { name: {} } } }, { ...p, shifts: [p.shifts[0]] }, { ...p, shifts: [{ buildings: [{ id: 'zz' }], reserves: [] }, p.shifts[1]] }]) assert.equal(checkPlan(bad), null);
  assert.equal(checkLive({ absent: 'x', holdMin: 1 }), null); assert.ok(checkLive({ absent: [], holdMin: 10, at: 1 }));
});
test('closing time', () => {
  const now = Date.parse('2027-01-01T15:00:00Z'), start = holdStart(S)!;
  assert.equal(closingTime(S, null, now), start, 'a new event made too late for its closing time stays open until the battle');
  assert.equal(closingTime(S, null, now - 86_400_000), start - 86_400_000, 'normally it closes a day before');
  assert.equal(closingTime({ ...S, closeDays: 0 }, null, now), null, 'stay open');
  assert.equal(closingTime(S, null, start + 1), start - 86_400_000, 'a battle in the past is closed');
  const short = { ...S, closesAt: start };
  assert.equal(closingTime({ ...short, title: 'x' }, short, now), start, 'renaming keeps the closing time');
  assert.equal(closingTime({ ...S, closeDays: 1 }, { ...S, closeDays: 0 }, now), start - 86_400_000, 'a leader can still close sign-ups now');
});
test('a plan stays the same when checked against the same sign-ups', () => {
  const list = [e('a', 'Infantry', 11, 300, 1900), e('b', 'Cavalry', 11, 320, 1700), e('c', 'Archer', 10, 280, 1500), ...Array.from({ length: 40 }, (_, i) => e(`m${i}`, (['Infantry', 'Cavalry', 'Archer'] as const)[i % 3]!, 8 + (i % 4), 200 + i * 5))];
  const p = autoSort(list, S);
  // Who sends how much is what matters, not the order the names were added in.
  const canon = (v: unknown) => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x));
  assert.equal(canon(refreshPeople(p, list, S.capCounts).shifts), canon(p.shifts));
});
test('times', () => {
  assert.equal(shiftTimes(S, 0), '12:00 – 15:00 UTC'); assert.equal(shiftTimes(S, 1), '15:00 – 18:00 UTC');
  assert.equal(computeClosesAt({ ...S, closeDays: 2 }), Date.parse('2026-12-31T12:00:00Z'));
  assert.equal(computeClosesAt({ ...S, closeDays: 0 }), null);
  assert.equal(currentShift(S, Date.parse('2027-01-02T13:00:00Z')), 0);
  assert.equal(currentShift(S, Date.parse('2027-01-02T16:00:00Z')), 1);
  assert.equal(currentShift(S, Date.parse('2027-01-02T19:00:00Z')), null);
});
test('sign-up cleaning and missing fields', () => {
  assert.equal(cleanSignup({ name: '', troop: 'Cavalry' }), null);
  assert.equal(cleanSignup({ name: 'A', troop: 'Dragons' }), null);
  const c = cleanSignup({ name: ' Frost ', troop: 'Cavalry', tier: 40, march: 350, captain: false, rally: 2000, shifts: [true] })!;
  assert.equal(c.name, 'Frost'); assert.equal(c.tier, 13); assert.equal(c.rally, 0, 'non-captains have no rally');
  assert.deepEqual(missingFields({ name: 'A', troop: 'Archer', tier: 10, march: 100, captain: true, rally: 0, shifts: [false, false] }), ['your rally size', 'at least one shift']);
});
test('captain score: tier first by default', () => {
  assert.ok(captainScore({ tier: 12, rally: 1500, den: 40 }, 'tier') > captainScore({ tier: 11, rally: 1900, den: 40 }, 'tier'));
  assert.ok(captainScore({ tier: 11, rally: 2500, den: 40 }, 'rally') > captainScore({ tier: 12, rally: 1500, den: 40 }, 'rally'));
});
test('spire layouts', () => {
  assert.deepEqual(spireTypes([], 'type'), { n: 'Infantry', e: 'Cavalry', s: 'Archer', w: null });
  const t = spireTypes([e('a', 'Archer', 9, 1), e('b', 'Archer', 9, 1), e('c', 'Cavalry', 9, 1)], 'double');
  assert.equal(t.n, 'Archer'); assert.equal(t.s, 'Archer');
});

const roster: Entry[] = [
  e('Ice', 'Cavalry', 12, 420, 2200), e('Valkor', 'Infantry', 12, 400, 1900, [true, false]), e('Nyra', 'Archer', 11, 380, 1800, [false, true]),
  e('Bran', 'Infantry', 11, 360, 1650), e('Sable', 'Cavalry', 11, 350, 1600, [false, true]), e('Hollow', 'Archer', 11, 340, 1500, [true, false]),
  e('Orla', 'Cavalry', 11, 360), e('Juno', 'Cavalry', 10, 330), e('Kes', 'Cavalry', 10, 310, 0, [true, false]), e('Fen', 'Cavalry', 10, 280),
  e('Ivo', 'Infantry', 10, 340, 0, [true, false]), e('Ashe', 'Infantry', 10, 300, 0, [true, false]), e('Dax', 'Infantry', 9, 230, 0, [true, false]),
  e('Mir', 'Archer', 11, 330), e('Pell', 'Archer', 10, 310, 0, [true, false]), e('Garr', 'Archer', 9, 250, 0, [true, false]), e('Quill', 'Archer', 9, 260, 0, [false, true]),
];
test('auto-sort: captains, one troop type per building, never over the rally size', () => {
  const p = autoSort(roster, S);
  for (const [i, sp] of p.shifts.entries()) {
    const ids = new Set<string>();
    for (const b of sp.buildings) {
      if (b.captain) { assert.ok(!ids.has(b.captain)); ids.add(b.captain); }
      for (const m of b.members) { assert.ok(!ids.has(m), 'nobody twice'); ids.add(m); assert.equal(p.people[m]!.troop, b.troop, 'same troop type as the building'); }
      const l = loadOf(b, p.people, S.capCounts);
      if (b.captain) assert.ok(l.used <= l.cap, `${b.id} over its rally size`);
    }
    for (const r of sp.reserves) { assert.ok(!ids.has(r)); ids.add(r); }
    assert.equal(ids.size, roster.filter((x) => x.shifts[i]).length, 'everyone on the shift is placed once');
  }
  const s1 = p.shifts[0];
  assert.equal(s1.buildings.find((b) => b.id === 'hall')!.captain, 'Ice', 'best captain takes the Hall');
  assert.equal(s1.buildings.find((b) => b.id === 'hall')!.troop, 'Cavalry', 'the Hall holds its captain\'s type');
  assert.equal(s1.buildings.find((b) => b.id === 'n')!.captain, 'Valkor');
  for (const sp of p.shifts) for (const b of sp.buildings) assert.ok(1 + b.members.length <= 8, 'at most 8 people per building');
  assert.equal(p.shifts[1].buildings.find((b) => b.id === 's')!.captain, 'Nyra');
});
test('buildings go to troop types with players to fill them', () => {
  // 20 Infantry, 2 Cavalry: the Hall goes to Infantry even though a Cavalry captain scores higher.
  const r = [e('A', 'Cavalry', 12, 400, 1500), e('C', 'Cavalry', 11, 400, 1500), e('B', 'Infantry', 11, 400, 1500), e('D', 'Archer', 11, 400, 1500), e('X', 'Archer', 11, 400, 1500), e('Y', 'Infantry', 10, 400, 1500),
    ...Array.from({ length: 18 }, (_, i) => e('inf' + i, 'Infantry', 9, 300))];
  const b = autoSort(r, S).shifts[0].buildings;
  const inf = b.filter((x) => x.troop === 'Infantry');
  assert.equal(inf.length, 2, 'both Infantry captains get a building');
  for (const x of inf) assert.ok(1 + x.members.length >= 6, `${x.id} reaches 6`);
  assert.equal(b[0]!.captain, 'A', 'just as many buildings fill either way, so the best captain keeps the Hall');
  // Only 2 Infantry captains but the Hall's type is free: with Cavalry short, it must not take a 3rd Cavalry slot.
  assert.ok(b.filter((x) => x.troop === 'Cavalry').length <= 2);
  // Plenty of every type: the best captain takes the Hall as before.
  const even = autoSort([...r, ...Array.from({ length: 18 }, (_, i) => e('cav' + i, 'Cavalry', 9, 300))], S).shifts[0].buildings;
  assert.equal(even[0]!.captain, 'A');
});
test('never more than 8 people in a building', () => {
  const r = [e('C', 'Archer', 12, 100, 9000), ...Array.from({ length: 20 }, (_, i) => e('a' + i, 'Archer', 9, 100))];
  assert.equal(autoSort(r, S).shifts[0].buildings[0]!.members.length, 7);
});
test('auto-sort: tight fill gets closer than strongest-first', () => {
  const caps = [e('C', 'Infantry', 12, 500, 1500)];
  const pool = [e('a', 'Infantry', 12, 600), e('b', 'Infantry', 9, 500), e('c', 'Infantry', 9, 500)];
  // The Infantry captain takes the Hall (best captain); its room is 1500 - 500 = 1000.
  const hallTight = autoSort([...caps, ...pool], { ...S, fill: 'tight', capCounts: true }).shifts[0].buildings.find((b) => b.id === 'hall')!;
  // b + c fill the 1m exactly at full march, so nobody needs to send less... but a still waits, so all three share it.
  assert.deepEqual([...hallTight.members].sort(), ['a', 'b', 'c']);
  const p = autoSort([...caps, ...pool], { ...S, fill: 'tight', capCounts: true });
  const l = loadOf(hallTight, p.people, true);
  assert.equal(l.used, 1500, 'rally used exactly'); assert.ok(Object.keys(hallTight.send ?? {}).length >= 2, 'some send less');
  for (const v of Object.values(hallTight.send ?? {})) assert.ok(v >= 10 && Number.isInteger(v), 'sends are whole thousands, at least 10k');
  const hallStrong = autoSort([...caps, ...pool], { ...S, fill: 'strong' }).shifts[0].buildings.find((b) => b.id === 'hall')!;
  assert.equal(hallStrong.members.length, 3);
});
test('smaller marches: only when players are waiting, never below 10k, max 8 people', () => {
  const full = autoSort([e('C', 'Archer', 12, 300, 2000), e('a', 'Archer', 9, 400), e('b', 'Archer', 9, 400)], S).shifts[0].buildings[0]!;
  assert.equal(full.send, undefined, 'room for everyone: full marches');
  const many = autoSort([e('C', 'Archer', 12, 300, 1100), ...Array.from({ length: 12 }, (_, i) => e('a' + i, 'Archer', 9, 300))], S);
  const h = many.shifts[0].buildings[0]!;
  assert.equal(h.members.length, 7, '8 people with the captain'); assert.equal(many.shifts[0].reserves.length, 5);
  assert.ok(loadOf(h, many.people, true).used <= 1100);
  for (const v of Object.values(h.send!)) assert.ok(v >= 10);
  { const [id, v] = Object.entries(h.send!)[0]!; assert.ok(mailText(many, S).includes(`${many.people[id]!.name} — <color #2ECC71>${fmtTroops(v)}</color>`), 'mail says how much to send'); }
  assert.ok(/ — full$/m.test(mailText(many, S)) || Object.keys(h.send!).length === h.members.length, 'full marches say full');
  assert.ok(findInPlan(many, Object.keys(h.send!)[0]!)[0]!.includes('send '), 'find yourself says how much to send');
  const moved = movePerson(many, 0, h.members[0]!, { kind: 'reserve' });
  assert.equal(moved.shifts[0].buildings[0]!.send?.[h.members[0]!], undefined, 'moving someone clears their smaller march');
  const tiny = autoSort([e('C', 'Archer', 12, 300, 340), ...Array.from({ length: 6 }, (_, i) => e('a' + i, 'Archer', 9, 300))], S).shifts[0].buildings[0]!;
  assert.equal(tiny.members.length, 4, '40k of room: four at 10k, never under 10k');
  assert.equal(roomFor({ rally: 1500, march: 500 }, true), 1000); assert.equal(roomFor({ rally: 1500, march: 500 }, false), 1500);
});
test('tight fill uses exact marches, not just 10k steps', () => {
  const p = autoSort([e('C', 'Archer', 12, 300, 1000), e('x', 'Archer', 9, 491), e('y', 'Archer', 9, 509)], { ...S, capCounts: false });
  assert.deepEqual(p.shifts[0].buildings[0]!.members.sort(), ['x', 'y'], '491k + 509k fill a 1m rally exactly');
});
test('moving people by hand', () => {
  let p = autoSort(roster, S);
  p = movePerson(p, 0, 'Juno', { kind: 'reserve' });
  assert.deepEqual(spotOf(p.shifts[0], 'Juno'), { kind: 'reserve' });
  p = movePerson(p, 0, 'Bran', { kind: 'captain', b: 'hall' });
  assert.deepEqual(spotOf(p.shifts[0], 'Bran'), { kind: 'captain', b: 'hall' });
  assert.deepEqual(spotOf(p.shifts[0], 'Ice'), { kind: 'reserve' }, 'old captain goes to reserves');
  assert.equal(p.shifts[0].buildings[0]!.troop, 'Infantry');
  assert.deepEqual(spotOf(p.shifts[1], 'Ice'), { kind: 'captain', b: 'hall' }, 'the other shift is untouched');
});
test('new sign-ups go to reserves, withdrawals drop out, moves stay', () => {
  let p = autoSort(roster, S);
  p = movePerson(p, 0, 'Juno', { kind: 'reserve' });
  const next = [...roster.filter((x) => x.id !== 'Fen'), e('New', 'Archer', 9, 200)];
  p = refreshPeople(p, next);
  assert.deepEqual(spotOf(p.shifts[0], 'New'), { kind: 'reserve' });
  assert.equal(spotOf(p.shifts[0], 'Fen'), null);
  assert.deepEqual(spotOf(p.shifts[0], 'Juno'), { kind: 'reserve' });
  // Someone who drops a shift leaves that shift's plan.
  const q = refreshPeople(p, next.map((x) => (x.id === 'Ice' ? { ...x, shifts: [false, true] as [boolean, boolean] } : x)));
  assert.equal(spotOf(q.shifts[0], 'Ice'), null);
  assert.deepEqual(spotOf(q.shifts[1], 'Ice'), { kind: 'captain', b: 'hall' });
});
test('gaps, mail text, find and stand-ins', () => {
  const g = gaps(roster.filter((x) => x.id !== 'Nyra'), S);
  assert.ok(g.some((x) => x.startsWith('No Archer captain on Shift 2')));
  const p = autoSort(roster, S);
  const mail = mailText(p, S);
  assert.ok(mail.includes('<b >【Hall of Might】</b > <color #2ECC71>Cavalry</color>\nCaptain <b >Ice</b >'));
  assert.ok(findInPlan(p, 'ice').some((x) => x.includes('captain of Hall of Might')));
  const q = movePerson(p, 1, 'Juno', { kind: 'reserve' });
  assert.equal(suggestStandIn(q, 1, 'hall'), 'Juno');
});

test('second troop type at the same tier', () => {
  // Cleaning: a second type equal to the main one is dropped; a march is needed.
  assert.equal(cleanSignup({ name: 'A', troop: 'Cavalry', alt: 'Cavalry', altMarch: 200 })!.alt, null);
  assert.deepEqual([cleanSignup({ name: 'A', troop: 'Cavalry', alt: 'Archer', altMarch: 250 })!.alt, cleanSignup({ name: 'A', troop: 'Cavalry', alt: 'Archer', altMarch: 250 })!.altMarch], ['Archer', 250]);
  assert.equal(cleanSignup({ name: 'A', troop: 'Cavalry', alt: 'Dragons', altMarch: 250 })!.alt, null);
  assert.ok(missingFields({ name: 'A', troop: 'Cavalry', tier: 11, march: 300, shifts: [true, false], alt: 'Archer', altMarch: 0 }).some((m) => m.includes('second troop type')));
  // 20 Infantry (too many for one building), 2 Archers. Infantry players with Archer as a second type fill the Archer Spire.
  const caps = [e('I1', 'Infantry', 12, 300, 2400), e('A1', 'Archer', 12, 300, 2400)];
  const inf = Array.from({ length: 20 }, (_, i) => ({ ...e('i' + i, 'Infantry', 10, 300), ...(i >= 10 ? { alt: 'Archer' as const, altMarch: 250 } : {}) }));
  const arc = [e('a0', 'Archer', 10, 300)];
  const r = [...caps, ...inf, ...arc];
  const p = autoSort(r, { ...S, layout: 'manual' }).shifts[0];
  const archer = p.buildings.find((b) => b.captain === 'A1')!;
  assert.ok(1 + archer.members.length >= 6, 'Archer building reaches 6 with second types');
  assert.ok(archer.members.includes('a0'), 'main-type Archers come first');
  assert.ok(archer.members.filter((m) => m !== 'a0').every((m) => archer.alt?.includes(m) && Number(m.slice(1)) >= 10), 'only players with Archer as second type, marked as such');
  const infB = p.buildings.find((b) => b.captain === 'I1')!;
  assert.ok(!infB.alt?.length, 'nobody sends a second type to their own main-type building');
  assert.ok(1 + infB.members.length >= 6, 'the Infantry building keeps 6 or more');
  // Load and words use the second type's march.
  const plan = autoSort(r, { ...S, layout: 'manual' });
  const ab = plan.shifts[0].buildings.find((b) => b.captain === 'A1')!;
  const who = ab.alt![0]!;
  assert.equal(loadOf({ ...ab, members: [who], send: undefined }, plan.people, false).used, 250);
  assert.ok(findInPlan(plan, plan.people[who]!.name).some((h) => h.includes('second troop type')));
  assert.ok(!mailText(plan, S).includes('troops)') && mailText(plan, S).includes(plan.people[who]!.name), 'mail lists them under the Archer building, no extra label');
  // Without second types nothing changes: the Archer building stays at 2.
  const plain = autoSort([...caps, ...inf.map(({ alt: _a, altMarch: _m, ...x }) => x), ...arc], { ...S, layout: 'manual' }).shifts[0].buildings.find((b) => b.captain === 'A1')!;
  assert.equal(plain.members.length, 1);
  // Moving by hand into their second type's building marks it; moving out clears it.
  const out = movePerson(plan, 0, who, { kind: 'reserve' });
  assert.ok(!out.shifts[0].buildings.some((b) => b.alt?.includes(who)));
  const back = movePerson(out, 0, who, { kind: 'member', b: ab.id });
  assert.ok(back.shifts[0].buildings.find((b) => b.id === ab.id)!.alt!.includes(who));
});
test('smaller marches: room goes to the highest tier first', () => {
  // Room 1600 for 7: four T12 (250k) send in full; the T9s come down evenly.
  const r = [e('C', 'Cavalry', 13, 400, 2000), ...['s1', 's2', 's3', 's4'].map((id) => e(id, 'Cavalry', 12, 250)), ...['w1', 'w2', 'w3', 'w4'].map((id) => e(id, 'Cavalry', 9, 250))];
  const p = autoSort(r, S); const b = p.shifts[0].buildings[0]!;
  assert.equal(b.members.length, 7);
  for (const id of ['s1', 's2', 's3', 's4']) assert.equal(b.send?.[id], undefined, `${id} (top tier) sends in full`);
  const weak = b.members.filter((m) => m.startsWith('w'));
  assert.equal(weak.length, 3); for (const id of weak) assert.equal(b.send?.[id], 200, 'the lower tier shares evenly');
  assert.equal(loadOf(b, p.people, true).used, 2000, 'filled to the rally size');
  // Only one lower-tier player and 60k left: they send 60k (over the 50k floor); the top tier keeps full marches.
  const t = autoSort([e('C', 'Archer', 13, 300, 1200), ...Array.from({ length: 4 }, (_, i) => e('a' + i, 'Archer', 12, 210)), e('z', 'Archer', 9, 200)], S);
  const tb = t.shifts[0].buildings[0]!;
  assert.ok(tb.members.includes('z')); assert.equal(1 + tb.members.length, 6);
  assert.deepEqual(tb.send, { z: 60 }, 'only the lower tier sends less');
  assert.equal(loadOf(tb, t.people, true).used, 1200);
  // 5k left: too little for the T9 (under 10k), and the T12s never send less to let them in, so the T9 waits.
  const vp = autoSort([e('C', 'Archer', 13, 300, 1145), ...Array.from({ length: 4 }, (_, i) => e('a' + i, 'Archer', 12, 210)), e('z', 'Archer', 9, 200)], S).shifts[0];
  // 30k left: the T9 goes in with a small march.
  assert.equal(autoSort([e('C', 'Archer', 13, 300, 1170), ...Array.from({ length: 4 }, (_, i) => e('a' + i, 'Archer', 12, 210)), e('z', 'Archer', 9, 200)], S).shifts[0].buildings[0]!.send?.z, 30);
  assert.ok(!vp.buildings[0]!.members.includes('z')); assert.equal(vp.buildings[0]!.send, undefined); assert.ok(vp.reserves.includes('z'));
  // Three tiers, 500k too much: T11 and T10 send in full; the T9s share the 100k left.
  const u = autoSort([e('C', 'Infantry', 13, 300, 1600), e('h1', 'Infantry', 11, 300), e('h2', 'Infantry', 11, 300), e('m1', 'Infantry', 10, 300), e('m2', 'Infantry', 10, 300), e('l1', 'Infantry', 9, 300), e('l2', 'Infantry', 9, 300)], S);
  const ub = u.shifts[0].buildings[0]!;
  assert.equal(ub.members.length, 6);
  assert.equal(ub.send?.h1, undefined); assert.equal(ub.send?.h2, undefined);
  assert.equal(ub.send?.l1, 50); assert.equal(ub.send?.l2, 50); assert.equal(ub.send?.m1, undefined); assert.equal(ub.send?.m2, undefined);
  // A lower tier is never left on a full march while a higher tier is cut.
  const w = autoSort([e('C', 'Infantry', 13, 300, 1930), e('t1', 'Infantry', 12, 366), e('t2', 'Infantry', 12, 362), e('d', 'Infantry', 11, 334), e('h', 'Infantry', 11, 324), e('y', 'Infantry', 8, 172), e('g', 'Infantry', 8, 166), e('c', 'Infantry', 8, 162)], S).shifts[0].buildings[0]!;
  assert.equal(w.members.length, 7);
  for (const id of ['y', 'g', 'c']) assert.ok(w.send![id]! >= 81 && w.send![id]! <= 82, 'T8s share what the T11s and T12s leave');
  for (const id of ['t1', 't2', 'd', 'h']) assert.equal(w.send?.[id], undefined, `${id} sends in full`);
  // A stronger player waiting takes a T8's place.
  const sw = autoSort([e('C', 'Infantry', 13, 300, 1400), ...Array.from({ length: 6 }, (_, i) => e('l' + i, 'Infantry', 8, 180)), e('big', 'Infantry', 12, 400)], { ...S, fill: 'tight' }).shifts[0];
  assert.ok(sw.buildings[0]!.members.includes('big'), 'the T12 gets a place'); assert.equal(sw.buildings[0]!.send?.big, undefined, 'and sends in full');
});
test('a reserve whose second type is a higher tier takes a lower tier\'s place', () => {
  // The West Spire case: T12s and T11s full, three T8 Infantry sharing the rest, and a T9 Cavalry
  // player who can also send T9 Infantry waiting in reserve.
  const r = [e('Lyra', 'Infantry', 11, 300, 1931), e('Cora', 'Infantry', 12, 366), e('Saga', 'Infantry', 12, 362), e('Dain', 'Infantry', 11, 334), e('Hild', 'Infantry', 11, 324),
    e('Ivar', 'Infantry', 8, 190), e('Ylva', 'Infantry', 8, 172), e('Magn', 'Infantry', 8, 166), { ...e('Nora', 'Cavalry', 9, 250), alt: 'Infantry' as const, altMarch: 250 }];
  const p = autoSort(r, { ...S, layout: 'manual' });
  const b = p.shifts[0].buildings.find((x) => x.captain === 'Lyra')!;
  assert.ok(b.members.includes('Nora') && b.alt?.includes('Nora'), 'Nora sits in with Infantry');
  assert.ok(p.shifts[0].reserves.every((id) => r.find((x) => x.id === id)!.tier === 8), 'only a T8 waits');
  for (const id of ['Cora', 'Saga', 'Dain', 'Hild']) assert.equal(b.send?.[id], undefined, id + ' sends in full');
  assert.equal(b.send?.Nora, 245, 'Nora fills the 245,000 left');
});
test('hand moves and sign-up edits keep sends right', () => {
  const r = [e('C', 'Infantry', 12, 300, 1300), e('a', 'Infantry', 12, 400), e('b', 'Infantry', 11, 400), e('c', 'Infantry', 9, 300), e('d', 'Cavalry', 10, 200)];
  let p = autoSort(r, { ...S, layout: 'manual' });
  const hall = () => p.shifts[0].buildings.find((x) => x.captain === 'C')!;
  assert.equal(hall().send?.c, 200, 'T9 sends what is left');
  p = movePerson(p, 0, 'a', { kind: 'reserve' }, true);
  assert.equal(hall().send?.c, undefined, 'room freed: T9 sends in full again');
  p = refreshPeople(p, r.map((x) => (x.id === 'c' ? { ...x, march: 100 } : x)), true);
  assert.ok(!hall().send?.c, 'a smaller march after the plan is never sent as more than they have');
  // A full building takes nobody more.
  const many = [e('K', 'Archer', 12, 100, 3000), ...Array.from({ length: 8 }, (_, i) => e('m' + i, 'Archer', 10, 100))];
  let q = autoSort(many, { ...S, layout: 'manual' }); const b = q.shifts[0].buildings.find((x) => x.captain === 'K')!;
  assert.equal(b.members.length, 7); const waiting = q.shifts[0].reserves[0]!;
  assert.equal(movePerson(q, 0, waiting, { kind: 'member', b: b.id }), q, 'no 9th person');
  q = movePerson(q, 0, 'K', { kind: 'reserve' }); q = movePerson(q, 0, waiting, { kind: 'member', b: b.id });
  q = movePerson(q, 0, 'K', { kind: 'captain', b: b.id });
  assert.equal(q.shifts[0].buildings.find((x) => x.id === b.id)!.members.length, 7, 'a captain joining 8 members: the weakest waits');
});

test('dates, times and numbers that do not exist are refused', () => {
  assert.equal(holdStart({ date: '2027-02-30', start: '12:00' }), null);
  assert.equal(holdStart({ date: '2027-01-02', start: '24:00' }), null);
  assert.ok(holdStart({ date: '2028-02-29', start: '23:59' }));
  assert.equal(parseTroops('1,000'), 1); assert.equal(parseTroops('185,000'), 185); assert.equal(parseTroops('1,900,000'), 1900); assert.equal(parseTroops('185'), 185);
});

test('every building keeps the same troop type in both shifts', () => {
  let r = 7; const rnd = () => ((r = (r * 48271) % 2147483647) / 2147483647);
  for (let k = 0; k < 300; k++) {
    const es: Entry[] = Array.from({ length: 20 + Math.floor(rnd() * 90) }, (_, i) => { const cap = rnd() < 0.25; const troop = (['Infantry', 'Cavalry', 'Archer'] as const)[Math.floor(rnd() * 3)]!;
      return { id: 'p' + i, name: 'P' + i, tag: '', troop, tier: 8 + Math.floor(rnd() * 6), march: 100 + Math.floor(rnd() * 300), den: cap ? 40 : 0, captain: cap, rally: cap ? 1400 + Math.floor(rnd() * 1200) : 0,
        shifts: [[true, true], [true, false], [false, true]][Math.floor(rnd() * 3)] as [boolean, boolean], ready: [true, true] }; });
    for (const layout of ['type', 'double', 'manual'] as const) {
      const p = autoSort(es, { ...S, layout });
      for (const b of p.shifts[0].buildings) {
        const o = p.shifts[1].buildings.find((x) => x.id === b.id)!;
        const capsIn = (i: 0 | 1) => es.filter((e) => e.shifts[i] && e.captain && e.rally > 0);
        // The Hall may only change type when one shift has no captain of the other shift's Hall type.
        const hallMayChange = b.id === 'hall' && (!capsIn(1).some((c) => c.troop === b.troop) || !capsIn(0).some((c) => c.troop === o.troop));
        if (b.captain && o.captain && !hallMayChange) assert.equal(o.troop, b.troop, `${layout} ${b.id}`);
        if (b.id === 'hall') for (const [i, x] of [[0, b], [1, o]] as const) if (capsIn(i).length) assert.ok(x.captain, 'the Hall always has a captain when anyone can captain');
      }
    }
  }
});

test('the plan copies in two parts, one per shift', () => {
  const p = autoSort(roster, S);
  const [m1, m2] = mailParts(p, S), [b1, b2] = bulletinParts(p, S);
  assert.ok(m1.includes('SHIFT 1 ·') && !m1.includes('SHIFT 2') && !m1.includes('Part'), 'part 1 is shift 1');
  assert.ok(m2.includes('SHIFT 2 ·') && !m2.includes('SHIFT 1'), 'part 2 is shift 2');
  for (const t of [m1, m2, b1, b2]) assert.ok(t.includes('"full" means your full march'), 'each part has the note');
  assert.ok(!b1.includes('\n') && !b2.includes('\n') && !m1.includes('<br>'), 'bulletin uses <br>, mail line breaks');
  assert.ok(!m1.includes('\n\n\n'), 'no doubled blank lines');
});

test('mail and bulletin text follow the look', () => {
  const r = [e('C', 'Archer', 12, 300, 2000), e('a', 'Archer', 10, 300), { ...e('b<x>', 'Archer', 10, 300), name: 'b<x>' }];
  const p = autoSort(r, S);
  const bull = bulletinText(p, S), mail = mailText(p, S);
  assert.ok(!bull.includes('\n') && bull.includes('<br>'), 'bulletin: one block with <br>');
  assert.ok(mail.includes('\n') && !mail.includes('<br>'), 'mail: normal line breaks');
  assert.ok(bull.startsWith('<style h2><color #E91E63>Conquest of Lords</color></style>'), 'default look: h2 pink title');
  assert.ok(bull.includes('<b >【Hall of Might】</b > <color #2ECC71>Archer</color>'), 'bold with a space; troop type in green');
  assert.ok(bull.includes('bx') && !bull.includes('b<x>'), 'names lose < and >');
  const plain = mailText(p, { ...S, look: { ...DEFAULT_LOOK, title: 'none', colors: false, bold: false } });
  assert.ok(!/[<>]/.test(plain), 'plain look has no tags');
  assert.equal(cleanLook({ title: 'h9', titleColor: 'zzz', colors: 'yes' }).title, 'h2');
  assert.equal(cleanLook({ titleColor: '3498db' }).titleColor, '3498DB');
  assert.equal(gameLength('abc'), 3); assert.equal(gameLength('Привет'), 12); assert.equal(gameLength('Ivan Иван'), 13);
});
test('rally size does not include the captain\'s own march (default)', () => {
  assert.equal(DEFAULT_SETTINGS.capCounts, false);
  // In the game a spire with a 750,000 rally size and a 164,000 captain march reads 164,000 / 914,000.
  assert.equal(roomFor({ rally: 750, march: 164 }, DEFAULT_SETTINGS.capCounts), 750);
  const D: Settings = { ...DEFAULT_SETTINGS, date: '2027-01-02', start: '12:00' };
  const p = autoSort([e('C', 'Archer', 12, 164, 750), ...Array.from({ length: 8 }, (_, i) => e('a' + i, 'Archer', 9, 100))], D);
  const b = p.shifts[0].buildings.find((x) => x.captain === 'C')!;
  const l = loadOf(b, p.people, D.capCounts);
  assert.equal(l.cap, 750); assert.ok(l.used <= 750 && l.used >= 700, `joiners fill the rally size on their own (used ${l.used})`);
  assert.equal(loadOf(b, p.people, true).used, l.used + 164, 'opting in adds the captain\'s march');
});
console.log(`conquest: ${n} tests passed`);
