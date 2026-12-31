/* Checks backup validation with good, old, malformed and hostile files. Run: npx tsx scripts/test-backup.ts */
import { validateBackup } from '../src/lib/backupSchema';
import { heroes } from '../src/data/seed';
import { citadelFromCode, makeShareCode, mergeDeep, readShareCode } from '../src/lib/shareCode';
import { parseNumberText } from '../src/lib/numberText';
import { searchEverything } from '../src/lib/globalSearch';

let fail = 0;
const ok = (cond: unknown, msg: string) => { if (!cond) { fail++; console.error('FAIL', msg); } };
const h5 = heroes.find((h) => h.rarity === 5)!;
const h3 = heroes.find((h) => h.rarity <= 3)!;
const v = (raw: unknown) => validateBackup<Record<string, any>>(raw, heroes);
// Fields every real export has, used to pad small test files up to a believable backup.
const base = { troopFocus: 'All', castles: [{ id: 'main', name: 'Main Castle', kind: 'main' }], claimedCodes: [], alarms: {}, alarmLeadMinutes: 10,
  manifestUrl: '', bagInventory: {}, savedCalcs: {}, showPortraits: true, hapticsOn: true, onboarded: true, tourDone: true };

// Good current backup passes untouched.
const good = { app: 'frozen-codex', schema: 1, exportedAt: '', profile: { ...base,
  realm: { number: '456', ageWeeks: 30, server: '456', lordName: 'Lord' }, alarmLeadMinutes: 10, claimedCodes: ['A1'],
  roster: { [h5.id]: { stars: 6, level: 200, enhancement: 5, bond: 40 } },
  reminders: [{ id: 'r1', title: 'Shield', days: [0, 3], time: '20:00', zone: 'utc', enabled: true }],
  citadel: { from: 15, to: 25, owned: { food: 1000 }, setGear: { 'tech.hand': 6 }, bonuses: { civilSpeedPct: 10, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 } },
} };
let r = v(good);
ok(r.warnings.length === 0, `good backup has no warnings: ${r.warnings.join('; ')}`);
ok(r.data.roster[h5.id].stars === 6 && r.data.reminders.length === 1 && r.data.citadel.owned.food === 1000 && r.data.citadel.setGear?.['tech.hand'] === 6, 'good values kept');

// Old unwrapped profile (schema 0) is migrated.
r = v({ ...base, realm: { number: '1', ageWeeks: 2, server: '1', lordName: 'x' }, hapticsOn: false });
ok(r.fromSchema === 0 && r.data.hapticsOn === false, 'bare old profile reads');

// Malformed nested data is fixed or dropped, never passed through.
r = v({ app: 'frozen-codex', schema: 1, profile: {
  realm: { number: 5, ageWeeks: -3, server: '1', lordName: 'x' },
  alarmLeadMinutes: 1e9, claimedCodes: ['OK', 7, null],
  roster: { [h5.id]: { stars: 99, level: -5, enhancement: 'x', bond: 1e6 }, [h3.id]: { stars: 6, bond: 50 }, nobody: { stars: 5 } },
  reminders: [{ id: 'r', title: 't', days: [9], time: '25:99x', zone: 'utc', enabled: true }, 'junk'],
  citadel: { from: 'a', to: 25, owned: { food: -1 }, bonuses: 'x' },
  myStats: { a: NaN, b: 3 }, cooldowns: { a: 'soon' }, castles: [{ id: 'm', name: 'Main', kind: 'palace' }],
  allianceTimes: { 'infernal-gate': { time: '20:00', anchorWeek: 3, zone: 'mars' } },
  hives: [42], manifestUrl: 'javascript:alert(1)',
} });
const d = r.data;
ok(d.realm.number === '' && d.realm.ageWeeks === 0, 'realm fields fixed');
ok(d.alarmLeadMinutes === 1440, 'number clamped to range');
ok(d.claimedCodes.length === 1, 'bad list items dropped');
ok(d.roster[h5.id].stars === 7 && d.roster[h5.id].level >= 0 && d.roster[h5.id].enhancement === 0 && d.roster[h5.id].bond === 99, 'roster clamped to game limits');
ok(d.roster[h3.id].stars === h3.rarity && d.roster[h3.id].bond === 0, 'low-star hero limits');
ok('nobody' in d.roster, 'a hero this version does not know yet is kept, not dropped');
ok(d.reminders.length === 0, 'bad reminders dropped');
ok(d.citadel.from === 15 && d.citadel.owned.food === 0 && d.citadel.bonuses.civilSpeedPct === 0, 'citadel fixed');
ok(!('a' in d.myStats) && d.myStats.b === 3 && !('a' in d.cooldowns), 'bad map values dropped');
ok(d.castles.length === 1 && d.castles[0].kind === 'main' && d.castles[0].id === 'main', 'castle with unknown kind dropped and a main castle put back');
ok(Object.keys(d.allianceTimes).length === 0, 'bad alliance time dropped');
ok(d.hives.length === 0, 'non-object hive dropped');
ok(!('manifestUrl' in d), 'non-https data URL refused');
ok(r.warnings.length > 10, `warnings listed (${r.warnings.length})`);

// Hostile keys are not copied.
r = v(JSON.parse('{"app":"frozen-codex","schema":1,"profile":{"alarms":{"__proto__":{"x":true},"a":true},"hapticsOn":true,"onboarded":true,"tourDone":true,"alarmLeadMinutes":5,"claimedCodes":[]}}'));
ok(r.data.alarms.a === true && !Object.prototype.hasOwnProperty.call(r.data.alarms, '__proto__') && ({} as any).x === undefined, 'prototype keys skipped');

// Files that are not backups, or are from a newer version, are refused.
for (const [raw, why] of [[null, 'null'], [[1, 2], 'array'], [{ app: 'frozen-codex', schema: 1 }, 'no profile'], [{ foo: 1 }, 'unrelated'], [{ app: 'frozen-codex', schema: 99, profile: {} }, 'newer'], [{ app: 'frozen-codex', schema: 1, profile: {} }, 'empty profile'], [{ app: 'frozen-codex', schema: 1, profile: { hapticsOn: true, foo: 1 } }, 'too few fields'], [{ app: 'frozen-codex', profile: base }, 'no version'], [{ app: 'frozen-codex', schema: '1', profile: base }, 'text version'], [{ hapticsOn: true, onboarded: true, tourDone: true }, 'small bare object'], [{}, 'empty object']] as const) {
  let threw = false; try { v(raw); } catch { threw = true; } ok(threw, `refuses ${why}`);
}

// Castle lists always end up with exactly one main castle and unique ids.
{
  const c0 = v({ app: 'frozen-codex', schema: 1, profile: { ...base, castles: [] } }).data.castles as { id: string; kind: string }[];
  ok(c0.length === 1 && c0[0]!.kind === 'main', 'empty castle list gets a main castle');
  const c2 = v({ app: 'frozen-codex', schema: 1, profile: { ...base, castles: [{ id: 'a', name: 'A', kind: 'main' }, { id: 'a', name: 'B', kind: 'farm' }, { id: 'b', name: 'C', kind: 'main' }] } }).data.castles as { id: string; kind: string }[];
  ok(c2.length === 2 && c2.filter((x) => x.kind === 'main').length === 1, 'repeated ids dropped, second main kept as a farm');
}

// Share codes use the same checks as backups.
{
  const enc = (o: unknown) => 'FC1.' + Buffer.from(JSON.stringify(o)).toString('base64url');
  const good = readShareCode(makeShareCode({ roster: { [h5.id]: { stars: 99, level: 5, enhancement: 0, bond: 0 } as any }, troopFocus: 'Cavalry' }), heroes);
  ok(good.troopFocus === 'Cavalry' && good.roster[h5.id] && good.roster[h5.id].stars! <= 10, 'share code loads and clamps stars');
  ok(readShareCode(enc({ r: [['nope', 1, 1, 0, 0]], f: 'Archer' }), heroes).skipped === 1, 'share code skips unknown heroes');
  const part = readShareCode(enc({ t: { from: 20 } }), heroes);
  ok(part.citadel?.from === 20 && !('to' in (part.citadel ?? {})) && !('owned' in (part.citadel ?? {})), 'share code leaves out citadel parts it does not hold');
  const bad: [unknown, string][] = [[{}, 'empty code'], [{ t: {} }, 'empty citadel'], [{ t: { from: 'bad' } }, 'bad citadel level'], [{ t: null }, 'null citadel'], [{ r: [['nope', 1, 1, 0, 0]] }, 'only unknown heroes'], [{ r: 'x' }, 'roster not a list'], [{ r: [[5]] }, 'bad roster row'], [{ t: 'castle' }, 'citadel not an object'], [{ f: 'Dragons' }, 'unknown troop type'], [{ s: [1, 2] }, 'stats not an object'], [[1], 'payload not an object'], [{ r: [[h5.id]] }, 'hero row with no numbers'], [{ r: [[h5.id, 'bad', null, 'x', -2]] }, 'hero row with wrong types'], [{ r: [[h5.id, 5, 1.5, 0, 0]] }, 'hero row with a fraction'], [{ r: [[h5.id, 5, 10, 0, 0], [h5.id, 5, 20, 0, 0]] }, 'duplicate hero']];
  for (const [raw, why] of bad) { let threw = false; try { readShareCode(enc(raw), heroes); } catch { threw = true; } ok(threw, `share code refuses ${why}`); }
  let threw = false; try { readShareCode('hello', heroes); } catch { threw = true; } ok(threw, 'share code refuses non-codes');
}

if (fail) { console.error(`${fail} backup check(s) failed`); process.exit(1); }
console.log('Backup validation passed: all checks');

// Loaded parts merge into nested maps instead of replacing them
{

  const base = { from: 20, pieceLevels: { 'gear.helmet': 15, 'gear.armour': 18, 'gear.weapon': 20 }, owned: { food: 5 } };
  const m = mergeDeep(base, { pieceLevels: { 'gear.helmet': 20 } });
  if (!(m.pieceLevels['gear.helmet'] === 20 && m.pieceLevels['gear.armour'] === 18 && m.pieceLevels['gear.weapon'] === 20 && m.from === 20 && m.owned.food === 5)) { console.error('FAIL: partial equipment import keeps other pieces'); process.exit(1); }
  console.log('Nested merge checks passed');
}

// Number boxes, Citadel flag in codes, oversized codes, search uses current records
{
  const fail = (m: string) => { console.error('FAIL: ' + m); process.exit(1); };
  const cases: [string, { decimal?: boolean; negative?: boolean }, number | null][] = [
    ['1,500', {}, 1500], ['12.5', {}, null], ['12.5', { decimal: true }, 12.5], ['-50', {}, null], ['-50', { negative: true }, -50],
    ['1.5M', {}, 1_500_000], ['2k', {}, 2000], ['1B', {}, 1e9], ['1.2345K', {}, null], ['abc', {}, null], ['1,50', {}, null], ['', {}, null], ['.5', { decimal: true }, 0.5],
    ['1 2', {}, null], ['1. 5M', {}, null], ['0.0000001', { decimal: true }, null], ['1.0000001', {}, null], ['9007199254740993', {}, null], ['1.1K', {}, 1100], ['12.0', {}, 12], [' 42 ', {}, 42], ['2.25', { decimal: true }, 2.25],
  ];
  for (const [t, o, want] of cases) if (parseNumberText(t, o) !== want) fail(`number box reads "${t}" ${JSON.stringify(o)} as ${want}`);
  if (citadelFromCode({ from: 15, to: 25, levelSet: false }).from !== undefined) fail('code with an unset Citadel leaves the level alone');
  if (citadelFromCode({ from: 15, to: 25, levelSet: true }).levelSet !== true) fail('code with a set Citadel keeps the flag');
  if (citadelFromCode({ from: 15, to: 25 }).from !== undefined) fail('older code with starting values is not treated as set');
  if (citadelFromCode({ from: 22, to: 25 }).levelSet !== true) fail('older code with a changed level is treated as set');
  { const c = citadelFromCode({ from: 15, to: 30, levelSet: false }); if (c.from !== undefined || c.to !== 30) fail('unset level is left out but a real goal is kept'); }
  if (citadelFromCode({ to: 30 }).to !== 30) fail('a code holding only a goal keeps it');
  let threw = false; try { readShareCode('FC1.' + 'A'.repeat(400_000), heroes); } catch (e) { threw = /too long/.test(String(e)); }
  if (!threw) fail('oversized code refused before decoding');
  const live = searchEverything('zzqtest', [], 40, { heroes: [{ id: 'zzqtest', name: 'Zzqtest', rarity: 5, element: 'Fire', unitType: 'Archer', title: '', role: '' } as never], shops: [], sophia: [] });
  if (!live.some((r) => r.kind === 'Hero' && r.title === 'Zzqtest')) fail('search uses current hero records');
  { const r = v({ ...base, wishlist: { khaos: { stars: 7, enhancement: 8 } }, formations: { f1: { name: 'Archer march', troop: 'Archer', heroIds: ['khaos'], at: 1 } }, relocated: { h1: ['A@1:2'] } }) as any;
    const w = (r.data ?? r).wishlist?.khaos; if (!w || w.stars !== 7 || w.enhancement !== 8) fail('7-star wish list target survives backup validation');
    if (!(r.data ?? r).formations?.f1 || !(r.data ?? r).relocated?.h1?.length) fail('formations and relocation ticks survive backup validation'); }
  console.log('Number box, Citadel flag, size limit and search checks passed');
}
