/** Checks device linking: codes, keys, locking, and merging between two devices. */
import assert from 'node:assert/strict';
import { changeTime, unitKey, codeFromBytes, CODE_CHARS, dropOldTombstones, fingerprint, formatCode, joinUnits, keysFromCode, liveValues, mergeUnits, normalizeCode, open, seal, splitUnits, stampLocal, SYNC_PROTOCOL, upgradeUnits, upgradeDeletions, upgradeSeen, stripViewPrefs, type Units } from '../src/lib/syncCore';

let passed = 0;
function ok(cond: unknown, msg: string) {
  if (!cond) { console.error(`FAIL: ${msg}`); process.exit(1); }
  passed++;
}
const throws = (f: () => unknown) => { try { f(); return false; } catch { return true; } };

// Codes
const bytes = new Uint8Array(16).map((_, i) => (i * 37 + 11) & 255);
const code = codeFromBytes(bytes);
ok(code.length === CODE_CHARS, 'code has 25 characters');
ok(/^[0-9A-HJKMNP-TV-Z]+$/.test(code), 'code uses only easy-to-read characters');
ok(normalizeCode(formatCode(code).toLowerCase()) === code, 'code with dashes in lower case is accepted');
ok(normalizeCode(` ${formatCode(code)} `) === code, 'spaces around the code are ignored');
ok(normalizeCode(code.slice(1)) === null, 'a code that is too short is refused');
ok(normalizeCode(`${code.slice(0, 24)}U`) === null, 'a code with a letter not used in codes is refused');
ok(normalizeCode('0000000000000000000000000'.replace(/0/g, 'O')) === '0000000000000000000000000', 'O is read as 0');
ok(throws(() => codeFromBytes(new Uint8Array(4))), 'too few random bytes is an error');
const seenCodes = new Set<string>();
for (let i = 0; i < 200; i++) seenCodes.add(codeFromBytes(new Uint8Array(16).map(() => Math.floor(Math.random() * 256))));
ok(seenCodes.size === 200, '200 random codes are all different');

// Keys
const k1 = keysFromCode(code);
const k2 = keysFromCode(code);
ok(k1.id === k2.id && fingerprint([...k1.key]) === fingerprint([...k2.key]), 'the same code gives the same mailbox and key on every device');
ok(/^[0-9a-f]{64}$/.test(k1.id), 'mailbox id is 64 hex characters (the format the link store accepts)');
ok(k1.key.length === 32, 'key is 256 bits');
const other = keysFromCode(codeFromBytes(new Uint8Array(16).fill(1)));
ok(other.id !== k1.id, 'a different code gives a different mailbox');
ok(!k1.id.includes(code.toLowerCase()) && !k1.id.toUpperCase().includes(code), 'the mailbox id does not contain the code');

// Locking
const nonce = new Uint8Array(12).fill(7);
const secret = JSON.stringify({ lordName: 'Snow Queen', roster: { a: 1 } });
const sealed = seal(k1.key, secret, nonce);
ok(sealed.startsWith('v1.'), 'locked data is marked with its format version');
ok(!sealed.includes('Snow') && !sealed.includes('roster'), 'locked data does not show the contents');
ok(open(k1.key, sealed) === secret, 'locked data unlocks with the same key');
ok(throws(() => open(other.key, sealed)), 'locked data does not unlock with another key');
const tampered = sealed.slice(0, 20) + (sealed[20] === 'A' ? 'B' : 'A') + sealed.slice(21);
ok(throws(() => open(k1.key, tampered)), 'changed data is detected and refused');
ok(throws(() => open(k1.key, `v9.${sealed.slice(3)}`)), 'data from a newer format is refused');
ok(seal(k1.key, secret, new Uint8Array(12).fill(8)) !== sealed, 'a fresh nonce gives different scrambled text');
const unicode = 'Ślężna ★ 雪 🏰';
ok(open(k1.key, seal(k1.key, unicode, nonce)) === unicode, 'names in any language survive locking');
const big = 'x'.repeat(300_001);
ok(open(k1.key, seal(k1.key, big, nonce)) === big, 'large data survives locking');
ok(throws(() => seal(k1.key, 'a', new Uint8Array(8))), 'a wrong-size nonce is refused');

// Splitting and joining
const KEYS = ['roster', 'hives', 'citadel', 'curioChoice', 'soulficeChoice', 'realm'];
const profile = {
  roster: { h1: { stars: 3 }, h2: { stars: 5 } },
  hives: [{ id: 'B', name: 'Second' }, { id: 'A', name: 'First' }],
  citadel: { from: 20, to: 25 },
  curioChoice: {},
  soulficeChoice: { h1: { quality: 'gold' } },
  realm: { lordName: 'X' },
  notSynced: 1,
};
const units = splitUnits(profile, KEYS);
ok('roster/h1' in units && 'roster/h2' in units, 'each hero is its own unit');
ok('hives/A' in units && 'hives/B' in units, 'each hive plan is its own unit');
ok('citadel' in units && !('notSynced' in units), 'only synced keys are included');
const back = joinUnits(units, KEYS);
ok(JSON.stringify(back.hives) === JSON.stringify(profile.hives), 'hive plans keep their order');
ok(JSON.stringify(back.roster) === JSON.stringify(profile.roster), 'heroes come back unchanged');
ok(JSON.stringify(back.curioChoice) === '{}', 'an empty list stays empty');
ok(JSON.stringify(back.citadel) === JSON.stringify(profile.citadel), 'whole keys come back unchanged');

// Two devices
type Dev = { data: typeof profile; seen: Record<string, { f: string; t: number }> };
function sync(dev: Dev, remote: Units, now: number): Units {
  const current = splitUnits(dev.data, KEYS);
  dev.seen = stampLocal(current, dev.seen, now);
  const local: Units = {};
  for (const [u, s] of Object.entries(dev.seen)) local[u] = u in current ? { t: s.t, v: current[u] } : { t: s.t };
  const merged = mergeUnits(remote, local);
  dev.data = { ...dev.data, ...(joinUnits(liveValues(merged), KEYS) as Partial<typeof profile>) };
  dev.seen = {};
  for (const [u, r] of Object.entries(merged)) dev.seen[u] = { f: r.v === undefined ? '-' : fingerprint(r.v), t: r.t };
  return merged;
}
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const phone: Dev = { data: clone(profile), seen: {} };
let store = sync(phone, {}, 1000);
const pc: Dev = { data: { ...clone(profile), roster: { h9: { stars: 1 } }, hives: [], citadel: { from: 1, to: 2 } }, seen: {} };
// Joining: the computer's own copies count as oldest.
for (const [u, v] of Object.entries(splitUnits(pc.data, KEYS))) pc.seen[u] = { f: fingerprint(v), t: 0 };
store = sync(pc, store, 1001);
ok(pc.data.citadel.from === 20, 'joining keeps the linked copy where both devices have the same thing');
ok('h1' in pc.data.roster && 'h9' in pc.data.roster, "joining adds the heroes only the new device had");
ok(pc.data.hives.length === 2, 'joining brings over the hive plans');
store = sync(phone, store, 1002);
ok('h9' in phone.data.roster, 'the first device then gets what the new device added');

// Different edits on each device are both kept.
phone.data.roster = { ...phone.data.roster, h1: { stars: 4 } };
pc.data.roster = { ...pc.data.roster, h2: { stars: 6 } };
store = sync(phone, store, 2000);
store = sync(pc, store, 2001);
store = sync(phone, store, 2002);
ok(phone.data.roster.h1!.stars === 4 && phone.data.roster.h2!.stars === 6, 'edits to different heroes on two devices are both kept (phone)');
ok(pc.data.roster.h1!.stars === 4 && pc.data.roster.h2!.stars === 6, 'edits to different heroes on two devices are both kept (computer)');

// The same thing edited on both: the newer edit wins on both devices.
phone.data.citadel = { from: 21, to: 25 };
store = sync(phone, store, 3000);
pc.data.citadel = { from: 22, to: 25 };
store = sync(pc, store, 3005);
store = sync(phone, store, 3006);
ok(phone.data.citadel.from === 22 && pc.data.citadel.from === 22, 'the newer edit wins on both devices');

// Deleting
pc.data.hives = pc.data.hives.filter((h) => h.id !== 'A');
store = sync(pc, store, 4000);
store = sync(phone, store, 4001);
ok(phone.data.hives.length === 1 && phone.data.hives[0]!.id === 'B', 'a hive plan deleted on one device is deleted on the other');
const { h9: _gone, ...rest } = phone.data.roster as Record<string, { stars: number }>;
phone.data.roster = rest as typeof phone.data.roster;
store = sync(phone, store, 4100);
store = sync(pc, store, 4101);
ok(!('h9' in pc.data.roster), 'a hero removed on one device is removed on the other');
store = sync(pc, store, 4102);
ok(!('h9' in pc.data.roster), 'a removed hero does not come back on the next sync');

// A hive plan kept in a tidied-up form is not a new edit unless the player really changed it.
const tidied = stampLocal({ 'hives/T': { id: 'T', tidy: 1 } }, { 'hives/T': { f: 'online-form', t: 500 } }, 9_000);
ok(tidied['hives/T']!.t === 501, 'a tidied-up hive plan does not beat a newer edit from another device');
ok(stampLocal({ 'hives/T': { id: 'T', tidy: 1 } }, { 'hives/T': { f: 'online-form', t: 500 } }, 9_000, { 'hives/T': 8_000 })['hives/T']!.t === 8_000, 'a real hive edit keeps the time it was made');

// A device that was offline with old data does not bring deleted things back.
const tablet: Dev = { data: clone(phone.data), seen: clone(phone.seen) };
tablet.data.hives = [...tablet.data.hives, { id: 'A', name: 'First' }];
tablet.seen['hives/A'] = { f: fingerprint({ id: 'A', name: 'First', _order: 1 }), t: 1000 };
store = sync(tablet, store, 4200);
ok(!tablet.data.hives.some((h) => h.id === 'A'), 'an old copy on an offline device does not bring a deleted hive back');

// Nothing changed: syncing again gives the same data.
const before = fingerprint(store);
store = sync(phone, store, 5000);
store = sync(pc, store, 5001);
ok(fingerprint(store) === before, 'syncing with no changes changes nothing');

// Old deletions are forgotten after 90 days, recent ones are kept.
const withTomb: Units = { a: { t: 0 }, b: { t: 100 * 86_400_000 }, c: { t: 0, v: 1 } };
const cleaned = dropOldTombstones(withTomb, 120 * 86_400_000);
ok(!('a' in cleaned) && 'b' in cleaned && 'c' in cleaned, 'deletions older than 90 days are dropped; data is never dropped');

// Ties are settled the same way on every device.
const t1: Units = { x: { t: 5, v: 'one' } };
const t2: Units = { x: { t: 5, v: 'two' } };
ok(fingerprint(mergeUnits(t1, t2)) === fingerprint(mergeUnits(t2, t1)), 'two edits at the same moment end the same on every device');

// Citadel parts sync on their own.
const CK = ['citadel'];
const cit = { citadel: { from: 20, to: 25, levelSet: true, owned: { food: 5 }, bonuses: { vipPct: 3 }, equipLevels: { 'gear.1': 4 }, buildingLevels: {} } };
const cu = splitUnits(cit, CK);
ok('citadel.equipLevels/gear.1' in cu && 'citadel.owned/food' in cu, 'each citadel entry is its own unit');
ok(JSON.stringify(joinUnits(cu, CK).citadel) === JSON.stringify({ from: 20, to: 25, levelSet: true, owned: { food: 5 }, bonuses: { vipPct: 3 }, equipLevels: { 'gear.1': 4 }, buildingLevels: {} }) || (() => { const j = joinUnits(cu, CK).citadel as Record<string, unknown>; return j.from === 20 && fingerprint((j.equipLevels as object)) === fingerprint({ 'gear.1': 4 }) && fingerprint(j.buildingLevels) === fingerprint({}) && fingerprint(j.owned) === fingerprint({ food: 5 }); })(), 'the citadel comes back whole, empty lists included');
ok(unitKey('citadel.equipLevels/gear.1') === 'citadel' && unitKey('roster/h1') === 'roster' && unitKey('realm') === 'realm', 'every unit maps back to its section');
type CDev = { data: { citadel: Record<string, unknown> }; seen: Record<string, { f: string; t: number }> };
function csync(dev: CDev, remote: Units, now: number): Units {
  const current = splitUnits(dev.data, CK);
  dev.seen = stampLocal(current, dev.seen, now);
  const local: Units = {};
  for (const [u, st] of Object.entries(dev.seen)) local[u] = u in current ? { t: st.t, v: current[u] } : { t: st.t };
  const merged = mergeUnits(remote, local);
  dev.data = joinUnits(liveValues(merged), CK) as CDev['data'];
  dev.seen = {};
  for (const [u, r] of Object.entries(merged)) dev.seen[u] = { f: r.v === undefined ? '-' : fingerprint(r.v), t: r.t };
  return merged;
}
const cphone: CDev = { data: clone(cit), seen: {} };
let cstore = csync(cphone, {}, 100);
const cpc: CDev = { data: clone(cphone.data), seen: clone(cphone.seen) };
(cphone.data.citadel.equipLevels as Record<string, number>)['gear.1'] = 9;
(cpc.data.citadel.buildingLevels as Record<string, number>).farm = 7;
cstore = csync(cphone, cstore, 200);
cstore = csync(cpc, cstore, 201);
cstore = csync(cphone, cstore, 202);
for (const d of [cphone, cpc]) {
  const c = d.data.citadel as { equipLevels: Record<string, number>; buildingLevels: Record<string, number> };
  ok(c.equipLevels['gear.1'] === 9 && c.buildingLevels.farm === 7, 'gear changed on the phone and a building changed on the computer are both kept');
}

// Citadel settings each sync on their own.
const cs = splitUnits({ citadel: { from: 20, to: 25, levelSet: true, owned: {} } }, CK);
ok('citadel.from' in cs && 'citadel.to' in cs && 'citadel.levelSet' in cs, 'citadel level, target and "level set" are separate units');
const a1: CDev = { data: { citadel: { from: 20, to: 25, owned: {} } }, seen: {} };
let s1 = csync(a1, {}, 10);
const a2: CDev = { data: clone(a1.data), seen: clone(a1.seen) };
a1.data.citadel.from = 21;
a2.data.citadel.to = 30;
s1 = csync(a1, s1, 20); s1 = csync(a2, s1, 21); s1 = csync(a1, s1, 22);
ok(a1.data.citadel.from === 21 && a1.data.citadel.to === 30 && a2.data.citadel.from === 21 && a2.data.citadel.to === 30, 'level changed on one device and target on the other are both kept');
// Data saved by the previous app version (whole citadel in one unit) still reads correctly.
const oldFormat: Units = { citadel: { t: 5, v: { from: 18, to: 25, owned: { food: 2 }, equipLevels: { g: 3 } } } };
const fromOld = joinUnits(liveValues(oldFormat), CK).citadel as Record<string, unknown>;
ok(fromOld.from === 18 && fingerprint(fromOld.equipLevels) === fingerprint({ g: 3 }), 'a citadel saved by the previous version is read in full');
const mixed = joinUnits(liveValues(mergeUnits(oldFormat, { 'citadel.from': { t: 9, v: 19 } })), CK).citadel as Record<string, unknown>;
ok(mixed.from === 19 && fingerprint(mixed.owned) === fingerprint({ food: 2 }), 'a newer single setting from this version applies on top of old-format data');

// Downloaded values are not re-stamped as local edits on the next try.
const dl: CDev = { data: { citadel: { from: 1, to: 2, owned: {} } }, seen: {} };
csync(dl, {}, 1);
const remoteNewer: Units = { 'citadel.from': { t: 500, v: 150 }, citadel: { t: 1, v: { _maps: ['owned'] } } };
csync(dl, remoteNewer, 600);
const restamped = stampLocal(splitUnits(dl.data, CK), dl.seen, 700);
ok(dl.data.citadel.from === 150 && restamped['citadel.from']!.t === 500, 'a value just downloaded keeps its original change time when the sync is retried');
const third: Units = { ...remoteNewer, 'citadel.from': { t: 650, v: 160 } };
const after = mergeUnits(third, Object.fromEntries(Object.entries(restamped).map(([u, r]) => [u, { t: r.t, v: splitUnits(dl.data, CK)[u] }])));
ok(after['citadel.from']!.v === 160, 'a newer save from another device still wins after the retry');

// Wrong device clocks.
ok(changeTime(1_000, 0, {}) === 1_000, 'with a correct clock the change time is the time now');
ok(changeTime(1_000, 5_000, {}) === 6_000, 'a clock running 5 s slow is corrected by the store time');
ok(changeTime(9_000, -8_000, {}) === 1_000, 'a clock running 8 s fast is corrected by the store time');
ok(changeTime(1_000, 0, { x: { t: 50_000 } }) === 50_001, 'a change is always later than every change already seen, even with a clock set in the past');
const slowPhone = changeTime(1_000, 60_000, {});
const pcNow = changeTime(61_000, 0, {});
ok(Math.abs(slowPhone - pcNow) < 1, 'a phone a minute behind and a correct computer agree on the time once corrected');

// Data saved by the previous format (protocol 1) mixed with the current one.
const legacyNewer = upgradeUnits({ citadel: { t: 900, v: { from: 30, to: 31, owned: { food: 5 } } }, 'citadel.from': { t: 100, v: 12 } }, 1);
ok(legacyNewer['citadel.from']!.v === 30 && legacyNewer['citadel.from']!.t === 900, 'a newer value saved in the old format beats an older single setting');
ok((legacyNewer['citadel.owned/food'] as { v: unknown }).v === 5, 'old-format map entries become their own entries with their change time');
const legacyOlder = upgradeUnits({ citadel: { t: 50, v: { from: 30, to: 31, owned: {} } }, 'citadel.from': { t: 100, v: 12 } }, 1);
ok(legacyOlder['citadel.from']!.v === 12 && legacyOlder['citadel.to']!.v === 31, 'an older old-format value does not replace a newer single setting, other settings still arrive');
const current = { 'citadel.from': { t: 5, v: 1 } };
ok(upgradeUnits(current, SYNC_PROTOCOL) === current, 'data already in the current format is left alone');

// Offline edits keep the time they were made.
const offlineSeen = { 'roster/a': { f: fingerprint(1), t: 1_000 } };
const offline = stampLocal({ 'roster/a': 2 }, offlineSeen, 12_000 + 500, { 'roster/a': 9_000 });
ok(offline['roster/a']!.t === 9_000, 'an edit made offline at 9:00 is stamped 9:00, not when it was uploaded');
const webEdit: Units = { 'roster/a': { t: 12_000, v: 3 } };
ok(mergeUnits(webEdit, { 'roster/a': { t: offline['roster/a']!.t, v: 2 } })['roster/a']!.v === 3, 'a later edit on another device beats the earlier offline edit');
ok(stampLocal({ 'roster/a': 2 }, offlineSeen, 5_000, { 'roster/a': 99_000 })['roster/a']!.t === 5_000, 'an edit time in the future is not trusted');
ok(stampLocal({ 'roster/a': 2 }, offlineSeen, 5_000, { 'roster/a': 10 })['roster/a']!.t === 1_001, 'an edit is always later than the change it replaces');

// Hive dark/flat view settings stay on each device.
const hv = splitUnits({ hives: [{ id: 'h1', name: 'A', dark: true, flat: true, coords: true, pieces: [] }] }, ['hives']);
ok(!JSON.stringify(hv).includes('dark') && !JSON.stringify(hv).includes('flat') && !JSON.stringify(hv).includes('coords'), 'hive dark, flat and coordinate views are not synced');
const hv2 = splitUnits({ hives: [{ id: 'h1', name: 'A', pieces: [] }] }, ['hives']);
ok(fingerprint(hv) === fingerprint(hv2), 'switching a hive view does not count as a change to sync');

// Edit times are kept per item: editing hero B later doesn't make an earlier offline edit to hero A look newer.
{
  const seenAB = { 'roster/a': { f: fingerprint({ level: 100 }), t: 1_000 }, 'roster/b': { f: fingerprint({ level: 10 }), t: 1_000 } };
  const androidNow = { 'roster/a': { level: 150 }, 'roster/b': { level: 20 } };
  const journal = { 'roster/a': 9 * 3600_000, 'roster/b': 17 * 3600_000 };
  const stamped = stampLocal(androidNow, seenAB, 18 * 3600_000, journal);
  ok(stamped['roster/a']!.t === 9 * 3600_000 && stamped['roster/b']!.t === 17 * 3600_000, 'each hero keeps its own edit time');
  const web: Units = { 'roster/a': { t: 12 * 3600_000, v: { level: 160 } }, 'roster/b': { t: 1_000, v: { level: 10 } } };
  const local: Units = Object.fromEntries(Object.entries(stamped).map(([u, r]) => [u, { t: r.t, v: (androidNow as Record<string, unknown>)[u] }]));
  const res = mergeUnits(web, local);
  ok((res['roster/a']!.v as { level: number }).level === 160 && (res['roster/b']!.v as { level: number }).level === 20, 'reviewer scenario: hero A ends at 160 (web 12:00 beats offline 9:00), hero B at 20');
  const del = stampLocal({ 'roster/b': { level: 20 } }, seenAB, 18 * 3600_000, { 'roster/a': 10 * 3600_000 });
  ok(del['roster/a']!.f === '-' && del['roster/a']!.t === 10 * 3600_000, 'a deletion gets its own recorded time');
}

// After updating from the old format, Citadel settings that were only split up are not new edits.
{
  const legacyCit = { from: 20, owned: { food: 3 } };
  const oldSeen = { citadel: { f: fingerprint(legacyCit), t: 700 } };
  const cur = { citadel: { _maps: ['owned'] }, 'citadel.from': 20, 'citadel.owned/food': 3 };
  const up = upgradeSeen(oldSeen, cur, {}, { citadel: legacyCit });
  const st2 = stampLocal(cur, up, 5_000, {});
  ok(st2['citadel.from']!.t === 700 && st2['citadel.owned/food']!.t === 700, 'upgraded records keep the old change time instead of looking like new edits');
  const edited = stampLocal(cur, upgradeSeen(oldSeen, cur, { 'citadel.from': 4_000 }, { citadel: legacyCit }), 5_000, { 'citadel.from': 4_000 });
  ok(edited['citadel.from']!.t === 4_000, 'a real edit made after the update still counts');
  const newSeen = { citadel: { f: 'p', t: 0 }, 'citadel.to': { f: 'x', t: 0 } };
  ok(fingerprint(upgradeSeen(newSeen, cur, {})) === fingerprint(newSeen), 'a record already in the new format is left alone');
}

// Hive view settings sent by older versions are ignored.
{
  const legacy = { 'hives/h1': { t: 5, v: { id: 'h1', name: 'A', dark: true, flat: true, pieces: [] } } };
  const cleaned = upgradeUnits(legacy, 1);
  ok(!('dark' in (cleaned['hives/h1']!.v as object)) && !('flat' in (cleaned['hives/h1']!.v as object)), 'old synced hive plans lose their dark/flat view, so each device keeps its own');
  ok(stripViewPrefs({ 'roster/a': { t: 1, v: 1 } })['roster/a']!.v === 1, 'other units are untouched');
}

// Deletions are forgotten by the corrected clock, not the device's own.
{
  const day = 86_400_000;
  const tomb: Units = { 'roster/x': { t: 100 * day } };
  ok('roster/x' in dropOldTombstones(tomb, 110 * day), 'a recent deletion is kept');
  ok(!('roster/x' in dropOldTombstones(tomb, 100 * day + 91 * day)), 'a deletion older than 90 days is forgotten');
}

// Updating the app with unsent Citadel changes (reviewer scenario 4.2).
{
  const day = 86_400_000;
  const lastSynced = { from: 20, to: 30, owned: {} };
  const oldSeen = { citadel: { f: fingerprint(lastSynced), t: 1 * day } };
  const nowCit = { from: 21, to: 30, owned: {} }; // level 21 set offline before updating, not sent
  const cur = splitUnits({ citadel: nowCit }, ['citadel']);
  const up = upgradeSeen(oldSeen, cur, {}, { citadel: nowCit });
  const stamped = stampLocal(cur, up, 10 * day, {});
  const local: Units = Object.fromEntries(Object.entries(stamped).map(([u, r]) => [u, { t: r.t, v: cur[u] }]));
  // The other device kept level 20 (from the old sync) and changed the target at day 5.
  const remote = upgradeUnits({ citadel: { t: 1 * day, v: { from: 20, to: 30, owned: {} } } }, 1);
  remote['citadel.to'] = { t: 5 * day, v: 35 };
  const res = joinUnits(liveValues(mergeUnits(remote, local)), ['citadel']).citadel as { from: number; to: number };
  ok(res.from === 21 && res.to === 35, 'unsent Citadel level from before the update is kept, and the other device\'s new target too');
  // No unsent change: nothing counts as an edit.
  const same = splitUnits({ citadel: lastSynced }, ['citadel']);
  const st0 = stampLocal(same, upgradeSeen(oldSeen, same, {}, { citadel: lastSynced }), 10 * day, {});
  ok(Object.values(st0).every((r) => r.t === 1 * day), 'with no unsent changes, updating changes no edit times');
}

// Hive moves report is per device.
{
  const a = splitUnits({ hives: [{ id: 'h1', name: 'A', pieces: [], moved: [{ id: 'x' }] }] }, ['hives']);
  const b = splitUnits({ hives: [{ id: 'h1', name: 'A', pieces: [] }] }, ['hives']);
  ok(fingerprint(a) === fingerprint(b), 'dismissing the moves report is not a change to sync');
}

// Protocol 4: guide library, goals, saved messages and Armoury plans are synced entry by entry.
{
  const K = ['library', 'keepGoals', 'mailDesigns', 'armouryPlans', 'armouryInventory'];
  type D = Record<string, unknown>;
  const base: D = {
    library: { bookmarks: { 'g.a/b': 1 }, progress: {}, notes: { n0: { g: 'g', text: 'old', t: 1 } }, thanks: { g: ['x'] } },
    keepGoals: [{ id: 'z', name: 'Z' }, { id: 'a', name: 'A' }], mailDesigns: [{ name: 'M', code: 'c' }, { name: 'M', code: 'c' }],
    armouryPlans: { plans: [{ id: 'p1', name: 'P' }], active: 'p1' }, armouryInventory: { ess: { n: 5, t: 1 } },
  };
  const units = (d: D, seen: Record<string, { f: string; t: number }>, now: number): Units => { const c = splitUnits(d, K); return Object.fromEntries(Object.entries(stampLocal(c, seen, now)).map(([u, r]) => [u, u in c ? { t: r.t, v: c[u] } : { t: r.t }])); };
  const seenOf = (u: Units) => Object.fromEntries(Object.entries(u).map(([k, r]) => [k, { f: r.v === undefined ? '-' : fingerprint(r.v), t: r.t }]));
  const same = (x: unknown, y: unknown) => { try { assert.deepStrictEqual(x, y); return true; } catch { return false; } };
  ok(same(joinUnits(splitUnits(base, K), K), base), 'splitting and joining changes nothing, order and doubles included');
  const shared = units(base, {}, 100); const seen = seenOf(shared);
  const copy = () => JSON.parse(JSON.stringify(base)) as { library: { notes: D; progress: D }; keepGoals: D[]; mailDesigns: D[]; armouryPlans: { plans: D[]; active?: string } };
  const a = copy(); a.library.notes.n1 = { g: 'g', text: 'mine', t: 2 }; a.keepGoals.push({ id: 'phone', name: 'Phone' }); a.mailDesigns.push({ name: 'New', code: 'x' }); a.armouryPlans.plans.push({ id: 'p2', name: 'Q' });
  const b = copy(); b.library.progress.g = { p: 3 }; b.keepGoals.splice(0, 1); b.keepGoals.push({ id: 'pc', name: 'PC' }); b.mailDesigns.push({ name: 'Other', code: 'y' }); b.armouryPlans.plans[0]!.name = 'Renamed';
  const ua = units(a as unknown as D, seen, 200), ub = units(b as unknown as D, seen, 300);
  const m1 = joinUnits(liveValues(mergeUnits(ua, ub)), K) as unknown as typeof a, m2 = joinUnits(liveValues(mergeUnits(ub, ua)), K);
  ok(!!m1.library.notes.n1 && !!m1.library.notes.n0 && !!m1.library.progress.g, 'a note on one device and reading progress on another are both kept');
  ok(m1.keepGoals.map((g) => g.id).join() === 'a,pc,phone', 'goals added on two devices are both kept, a deleted one stays deleted');
  ok(m1.mailDesigns.length === 4 && m1.armouryPlans.plans.map((p) => p.name).join() === 'Renamed,Q' && m1.armouryPlans.active === 'p1', 'saved messages and Armoury plans from both devices are kept');
  ok(same(m1, m2), 'both devices end up with the same lists in the same order');
  // From the previous format: nothing lost, nothing mistaken for an edit.
  const old: Units = Object.fromEntries(['library', 'keepGoals', 'mailDesigns', 'armouryPlans', 'armouryInventory'].map((k) => [k, { t: 700, v: base[k] }]));
  const up = upgradeUnits(old, 3);
  ok(Object.values(up).every((u) => u.t === 700) && same(joinUnits(liveValues(up), K), base), 'data saved by the previous version arrives whole, with its change times');
  const cur = splitUnits(base, K); const oldSeen = seenOf(old);
  ok(Object.values(stampLocal(cur, upgradeSeen(oldSeen, cur, {}, base), 9_000)).every((r) => r.t === 700), 'updating the app is not an edit to any list');
  const cur2 = splitUnits(a as unknown as D, K); const st2 = stampLocal(cur2, upgradeSeen(oldSeen, cur2, { 'library.notes/n1': 5_000 }, a as unknown as D), 9_000, { 'library.notes/n1': 5_000 });
  ok(st2['library.notes/n1']!.t === 5_000 && st2['library.notes/n0']!.t <= 701, 'a note written just before the update is still sent');
}

// Deletions made just before a device updates to format 4 stay deleted; when both sides changed a list, nothing is dropped.
{
  const K = ['keepGoals', 'library'];
  const g = (...ids: string[]) => ({ keepGoals: ids.map((id) => ({ id })), library: { notes: Object.fromEntries(ids.map((id) => [id, { text: id }])) } });
  const seen = (d: Record<string, unknown>, t: number) => Object.fromEntries(K.map((k) => [k, { f: fingerprint(d[k]), t }]));
  const online = (d: Record<string, unknown>, t: number) => upgradeUnits(Object.fromEntries(K.map((k) => [k, { t, v: d[k] }])), 3);
  const all = g('a', 'b'), less = g('b'), more = g('a', 'b', 'c');
  const elsewhere = upgradeDeletions(seen(all, 100), 3, splitUnits(all, K), online(less, 200), {}, all);
  ok([...elsewhere.drop].sort().join() === 'keepGoals/a,library.notes/a' && !Object.keys(elsewhere.gone).length, 'an entry deleted on an updated device does not come back from one that updates later');
  const here = upgradeDeletions(seen(all, 100), 3, splitUnits(less, K), online(all, 100), { keepGoals: 150 }, less);
  ok(here.gone['keepGoals/a'] === 150 && here.gone['library.notes/a'] === 101 && !here.drop.size, 'an unsent deletion is sent after updating');
  const both = upgradeDeletions(seen(all, 100), 3, splitUnits(less, K), online(more, 200), { keepGoals: 150, library: 150 }, less);
  ok(!both.drop.size && !Object.keys(both.gone).length, 'when both devices changed a list, nothing counts as deleted');
  const pending = upgradeDeletions(seen(all, 100), 3, splitUnits(all, K), online(less, 90), { keepGoals: 150, 'library.notes/a': 150 }, all);
  ok(!pending.drop.size, 'an edit still waiting to be sent is never taken as a deletion');
  ok(!upgradeDeletions(seen(all, 100), 4, splitUnits(all, K), online(less, 200), {}, all).drop.size, 'only done once, when updating');
  const old = upgradeSeen(seen(all, 100), splitUnits(more, K), { keepGoals: 500 }, more, 1_000);
  ok(stampLocal(splitUnits(more, K), old, 1_000, { keepGoals: 500 })['keepGoals/a']!.t === 500, 'an unsent edit keeps the time it was made');
  joinUnits(JSON.parse('{"library.__proto__/polluted":1,"library.constructor/polluted":1}') as Record<string, unknown>, K);
  ok(!('polluted' in {}) && !('polluted' in Object), 'odd names in linked data cannot change the app itself');
}

// Also entry by entry: claimed codes, favourites, castles, daily ticks and the active Armoury plan.
{
  const K = ['claimedCodes', 'favouriteHeroes', 'favouriteEvents', 'bonusBase', 'castles', 'checklist', 'eventThemes', 'myStatsAt', 'homeFocus', 'briefingState', 'armouryPlans'];
  type D = { claimedCodes: string[]; favouriteHeroes: string[]; favouriteEvents: string[]; bonusBase: string[]; castles: { id: string; name: string; kind: string }[]; checklist: { dateKey: string; done: Record<string, boolean> }; eventThemes: Record<string, string>; myStatsAt: Record<string, number>; homeFocus: Record<string, unknown>; briefingState: Record<string, unknown>; armouryPlans: { plans: { id: string }[]; active?: string } };
  const base: D = {
    claimedCodes: ['OLD', 'A.B/C'], favouriteHeroes: ['saya', 'ace'], favouriteEvents: ['duel'], bonusBase: ['x'], castles: [{ id: 'main', name: 'Main', kind: 'main' }, { id: 'f1', name: 'Farm', kind: 'farm' }],
    checklist: { dateKey: '2026-12-26', done: { 'main:a': true, 'main:b': false } }, eventThemes: { 'e:1': 'T' }, myStatsAt: { atk: 5 }, homeFocus: { h: { s: 'done', exp: 9 } }, briefingState: {}, armouryPlans: { plans: [{ id: 'p1' }, { id: 'p2' }] },
  };
  const val = (d: D) => d as unknown as Record<string, unknown>;
  const stamp = (d: D, seen: Record<string, { f: string; t: number }>, now: number): Units => { const c = splitUnits(val(d), K); return Object.fromEntries(Object.entries(stampLocal(c, seen, now)).map(([u, r]) => [u, u in c ? { t: r.t, v: c[u] } : { t: r.t }])); };
  const seenOf = (u: Units) => Object.fromEntries(Object.entries(u).map(([k, r]) => [k, { f: r.v === undefined ? '-' : fingerprint(r.v), t: r.t }]));
  const back = (u: Units) => joinUnits(liveValues(u), K) as unknown as D;
  const copy = () => JSON.parse(JSON.stringify(base)) as D;
  assert.deepStrictEqual(back(stamp(base, {}, 1)), base); ok(true, 'splitting and joining these changes nothing');
  assert.deepStrictEqual(back(upgradeUnits(Object.fromEntries(K.map((k) => [k, { t: 7, v: val(base)[k] }])), 3)), base); ok(true, 'and data from the previous version arrives whole');
  const seen = seenOf(stamp(base, {}, 100));
  const a = copy(); a.claimedCodes.push('GIFTA'); a.favouriteHeroes = ['ace']; a.castles.push({ id: 'f2', name: 'Two', kind: 'farm' }); a.checklist.done['main:b'] = true; a.eventThemes['e:2'] = 'U'; a.armouryPlans.active = 'p1';
  const b = copy(); b.claimedCodes.push('GIFTB'); b.favouriteHeroes.push('gina'); b.castles.splice(1, 1); b.checklist.done['main:c'] = true; b.myStatsAt.def = 6; b.armouryPlans.plans.push({ id: 'p3' });
  const ua = stamp(a, seen, 200), ub = stamp(b, seen, 300), m = back(mergeUnits(ua, ub));
  assert.deepStrictEqual(m, back(mergeUnits(ub, ua))); ok(true, 'both devices end up the same');
  ok(m.claimedCodes.join() === 'OLD,A.B/C,GIFTB,GIFTA' && m.favouriteHeroes.join() === 'ace,gina', 'codes claimed and favourites changed on two devices are all kept');
  ok(m.castles.map((c) => c.id).join() === 'main,f2' && !!m.eventThemes['e:2'] && m.myStatsAt.def === 6, 'castles, themes and dates from both devices are kept');
  ok(m.checklist.done['main:b'] === true && m.checklist.done['main:c'] === true && m.checklist.done['main:a'] === true, 'daily ticks from both devices are kept');
  ok(m.armouryPlans.active === 'p1' && m.armouryPlans.plans.length === 3, 'the active Armoury plan stays active when the other device adds a plan');
  // A new day: yesterday's ticks never come back, and starting the day on both devices keeps both ticks.
  const d1 = copy(); d1.checklist = { dateKey: '2026-12-27', done: { 'main:a': true } };
  const d2 = copy(); d2.checklist = { dateKey: '2026-12-27', done: { 'main:b': true } };
  assert.deepStrictEqual(back(mergeUnits(stamp(d1, seen, 400), stamp(d2, seen, 500))).checklist, { dateKey: '2026-12-27', done: { 'main:a': true, 'main:b': true } }); ok(true, 'a new day started on two devices keeps both ticks');
  const late = copy(); late.checklist.done['main:z'] = true;
  assert.deepStrictEqual(back(mergeUnits(stamp(d1, seen, 400), stamp(late, seen, 600))).checklist, d1.checklist); ok(true, "yesterday's ticks sent late don't replace today's");
}

// Protocol 5: the Chronicle is synced entry by entry, so changes on two devices are both kept.
{
  type Ev = { id: string; kind: string; at: string; ref?: string; from?: number; to?: number; text: string };
  const ev = (kind: string, ref: string | undefined, to: number, at: string): Ev => ({ id: `${kind}:${ref ?? ''}::${to}:${at}`, kind, at, ...(ref ? { ref } : {}), to, text: `${kind} ${to}` });
  const K = ['chronicle', 'keepGoals'];
  const val = (c: Ev[]) => ({ chronicle: c, keepGoals: [{ id: 'g2' }, { id: 'g1' }] }) as Record<string, unknown>;
  const e1 = ev('building', 'wall', 20, '2026-12-01T10:00:00.000Z'), e2 = ev('citadel', undefined, 25, '2026-12-02T10:00:00.000Z');
  const phone = ev('hero-stars', 'saya', 5, '2026-12-03T10:00:00.000Z'), pc = ev('power', undefined, 3_200_000, '2026-12-03T09:00:00.000Z');
  const units = (c: Ev[], seen: Record<string, { f: string; t: number }>, now: number, edits = {}): Units => { const cur = splitUnits(val(c), K); return Object.fromEntries(Object.entries(stampLocal(cur, seen, now, edits)).map(([u, r]) => [u, u in cur ? { t: r.t, v: cur[u] } : { t: r.t }])); };
  const seenOf = (u: Units) => Object.fromEntries(Object.entries(u).map(([k, r]) => [k, { f: r.v === undefined ? '-' : fingerprint(r.v), t: r.t }]));
  const back = (u: Units) => (joinUnits(liveValues(u), K).chronicle as Ev[]);
  const base = units([e2, e1], {}, 100), seen = seenOf(base);
  assert.deepStrictEqual(back(base), [e2, e1]); ok(true, 'splitting and joining the Chronicle changes nothing');
  const a = units([phone, e2, e1], seen, 200), b = units([pc, e2, e1], seen, 300);
  assert.deepStrictEqual(back(mergeUnits(a, b)), [phone, pc, e2, e1]); assert.deepStrictEqual(back(mergeUnits(b, a)), [phone, pc, e2, e1]);
  ok(true, 'entries from two devices are both kept, newest first');
  ok(back(mergeUnits(units([], seen, 400), b)).map((x) => x.id).join() === pc.id, 'clearing the history clears it everywhere, except what another device added since');
  const twin = { ...phone, id: `${phone.id}x`, at: '2026-12-03T10:02:00.000Z' };
  ok(back(mergeUnits(a, units([twin, e2, e1], seen, 300))).filter((x) => x.kind === 'hero-stars').length === 1, 'one change noticed by both devices is listed once');
  const many = Array.from({ length: 499 }, (_, i) => ev('building', `b${i}`, 5, new Date(Date.UTC(2026, 0, 1) + i * 60_000).toISOString()));
  const full = back(mergeUnits(units([phone, ...many], {}, 200), units([pc, e2, e1], {}, 300)));
  ok(full.length === 500 && full[0]!.id === phone.id && !full.some((x) => x.id === many[0]!.id), 'a full history drops the oldest entries, not the newest');
  // From the previous version: the whole history was one unit.
  const c4 = val([e2, e1]).chronicle, order = { _ids: ['g2', 'g1'] };
  const old: Units = { chronicle: { t: 700, v: c4 }, keepGoals: { t: 600, v: order }, 'keepGoals/g1': { t: 600, v: { id: 'g1' } }, 'keepGoals/g2': { t: 650, v: { id: 'g2' } } };
  const up = upgradeUnits(old, 4);
  assert.deepStrictEqual(joinUnits(liveValues(up), K), val([e2, e1])); ok(up[`chronicle/${e1.id}`]!.t === 700 && up['keepGoals/g2']!.t === 650, 'format 4 data arrives whole, other lists untouched');
  const s4 = seenOf(old), now4 = splitUnits(val([e2, e1]), K);
  const calm = stampLocal(now4, upgradeSeen(s4, now4, {}, val([e2, e1]), 9_000, 4), 9_000);
  ok(calm[`chronicle/${e1.id}`]!.t === 700 && calm.keepGoals!.t === 600 && calm['keepGoals/g2']!.t === 650, 'updating the app from format 4 is not an edit');
  // The other device updated first and added an entry; this one updates later with an unsent entry of its own.
  const mine = [phone, e2, e1], cur = splitUnits(val(mine), K), edits = { chronicle: 5_000 };
  const later: Units = Object.fromEntries(Object.entries(stampLocal(cur, upgradeSeen(s4, cur, edits, val(mine), 9_000, 4), 9_000, edits)).map(([u, r]) => [u, { t: r.t, v: cur[u] }]));
  const online: Units = { ...up, [`chronicle/${pc.id}`]: { t: 2_000, v: pc } };
  const gone = upgradeDeletions(s4, 4, cur, online, edits, val(mine));
  assert.deepStrictEqual(back(mergeUnits(online, later)), [phone, pc, e2, e1]); ok(!gone.drop.size && !Object.keys(gone.gone).length, 'devices updating one after the other lose no entries');
}

console.log(`Device link checks passed: ${passed}`);
