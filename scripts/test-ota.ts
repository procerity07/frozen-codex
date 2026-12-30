/* Tests runtime validation of the online data pack: malformed records are rejected and never replace stored data. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SQLiteDatabase } from 'expo-sqlite';
import * as seed from '../src/data/seed';
import { migrations } from '../src/db/schema';
import { mergePackEvents, mergePackHeroes, seedDatabase, upsertGiftCodes, upsertSophia } from '../src/db/seed';
import { parseManifest, shopsToStore, validateEvent, validateGiftCode, validateHero, validateShop, validateSophia } from '../src/db/ota-parse';
import { nodeDb } from './sqlite-adapter';

let checks = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); checks++; };
const rejects = (f: () => unknown, msg: string) => { assert.throws(f, undefined, msg); checks++; };
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

const hero = clone(seed.heroes[0]!);
const event = clone(seed.events[0]!);
const shop = clone(seed.shops[0]!);
const q = clone(seed.sophiaQuestions[0]!);
const code = { code: 'TESTCODE1', rewards: 'Gems', addedOn: '2026-12-01', status: 'active' };

// ---------- Real data passes ----------
const live = parseManifest(JSON.parse(readFileSync(join(__dirname, '..', 'data-pack', 'manifest.json'), 'utf8')));
ok(live.rejected.length === 0, `live data pack must pass validation: ${JSON.stringify(live.rejected.slice(0, 3))}`);
const bundled = parseManifest({ version: 1, packs: { heroes: seed.heroes, events: seed.events, giftCodes: seed.giftCodes, sophia: seed.sophiaQuestions, shops: seed.shops } });
ok(bundled.rejected.length === 0, `bundled data must pass validation: ${JSON.stringify(bundled.rejected.slice(0, 3))}`);

// ---------- Manifest envelope ----------
for (const [raw, why] of [[null, 'null'], [[], 'array'], [{ packs: {} }, 'no version'], [{ version: '3', packs: {} }, 'string version'], [{ version: 2.5, packs: {} }, 'fractional version'], [{ version: 0, packs: {} }, 'version 0'], [{ version: 3 }, 'no packs'], [{ version: 3, packs: [] }, 'packs array']] as const) {
  rejects(() => parseManifest(raw), `manifest with ${why} must be refused`);
}
{ const m = parseManifest({ version: 3, packs: { heroes: 'nope' } }); ok(m.packs.heroes!.length === 0 && m.rejected[0]!.reason === 'pack is not a list', 'non-list pack gives no records'); }

// ---------- Heroes ----------
ok(validateHero(hero).id === hero.id, 'valid hero passes');
const badHeroes: [string, unknown][] = [
  ['missing id', { ...hero, id: undefined }],
  ['bad id', { ...hero, id: '../x' }],
  ['empty name', { ...hero, name: '' }],
  ['unknown element', { ...hero, element: 'Water' }],
  ['rarity 7', { ...hero, rarity: 7 }],
  ['rarity as text', { ...hero, rarity: '6' }],
  ['unknown unit type', { ...hero, unitType: 'Mage' }],
  ['skills not a list', { ...hero, marchSkills: 'x' }],
  ['skill without name', { ...hero, marchSkills: [{ description: 'd' }] }],
  ['civil value NaN', { ...hero, civilSkills: [{ name: 'a', description: 'b', requirement: '', value: Number.NaN }] }],
  ['civil stat unknown', { ...hero, civilSkills: [{ name: 'a', description: 'b', requirement: '', stat: 'luck' }] }],
  ['bad charge', { ...hero, match3Skill: { name: 'm', description: 'd', pattern: '', effects: [], charge: 'Instant' } }],
  ['negative base stats', { ...hero, baseStats: { atk: -1, def: 0, hp: 0 } }],
  ['fractional revision', { ...hero, revision: 1.5 }],
  ['unknown confidence', { ...hero, confidence: 'sure' }],
  ['huge notes', { ...hero, notes: 'x'.repeat(30_000) }],
  ['not an object', 'hero'],
];
for (const [why, v] of badHeroes) rejects(() => validateHero(v), `hero with ${why} must be rejected`);
{ const h = validateHero({ ...hero, evil: 'x', tiers: { S: 1 } }) as unknown as Record<string, unknown>; ok(!('evil' in h) && !('tiers' in h), 'unknown hero fields are stripped'); }
{ const h = validateHero({ ...hero, combatRole: 'Tank' }); ok(h.combatRole === undefined, 'unknown combat role is dropped, not applied'); }

// ---------- Events ----------
ok(validateEvent(event).id === event.id, 'valid event passes');
const badEvents: [string, unknown][] = [
  ['unknown category', { ...event, category: 'Party' }],
  ['unknown cycle week', { ...event, cycleWeek: 'Odd' }],
  ['bad weekday', { ...event, days: ['Funday'] }],
  ['repeated day', { ...event, days: ['Mon', 'Mon'] }],
  ['bad start time', { ...event, startUtc: '25:00' }],
  ['negative duration', { ...event, durationHours: -2 }],
  ['rules missing', { ...event, rules: undefined }],
  ['rules not text', { ...event, rules: [1, 2] }],
  ['rotation week 5', { ...event, rotationWeek: 5 }],
  ['window backwards', { ...event, window: { from: '2026-12-10', until: '2026-12-01' } }],
  ['window bad date', { ...event, window: { from: 'soon', until: '2026-12-01' } }],
  ['reward group without lines', { ...event, rewardGroups: [{ title: 't' }] }],
];
for (const [why, v] of badEvents) rejects(() => validateEvent(v), `event with ${why} must be rejected`);

// ---------- Gift codes ----------
ok(validateGiftCode(code).code === 'TESTCODE1', 'valid code passes');
ok(!('userAdded' in validateGiftCode({ ...code, userAdded: true })), 'a pack can never mark a code as player-added');
for (const [why, v] of [['spaces', { ...code, code: 'BAD CODE' }], ['too short', { ...code, code: 'AB' }], ['symbols', { ...code, code: '<script>' }], ['bad date', { ...code, addedOn: 'yesterday' }], ['bad status', { ...code, status: 'used' }], ['number code', { ...code, code: 12345 }]] as const) {
  rejects(() => validateGiftCode(v), `gift code with ${why} must be rejected`);
}

// ---------- Sophia ----------
ok(validateSophia(q).id === q.id, 'valid Sophia answer passes');
ok(validateSophia({ id: 'new-q', question: 'Q?', answer: 'A' }).keywords.length === 0, 'missing keywords default to none');
for (const [why, v] of [['empty answer', { ...q, answer: '' }], ['unknown category', { ...q, category: 'Gossip' }], ['keywords not text', { ...q, keywords: [1] }]] as const) {
  rejects(() => validateSophia(v), `Sophia answer with ${why} must be rejected`);
}

// ---------- Shops ----------
ok(validateShop(shop).items.length === shop.items.length, 'valid shop passes');
for (const [why, v] of [['items missing', { ...shop, items: undefined }], ['bad verdict', { ...shop, items: [{ ...shop.items[0], f2p: 'Great' }] }], ['item without price', { ...shop, items: [{ ...shop.items[0], price: undefined }] }], ['bad checked date', { ...shop, checkedOn: '12/01/2026' }]] as const) {
  rejects(() => validateShop(v), `shop with ${why} must be rejected`);
}
{
  const allGood = parseManifest({ version: 5, packs: { shops: [shop, seed.shops[1]] } });
  ok(shopsToStore(allGood)?.length === 2, 'a fully valid shop pack is stored');
  const oneBad = parseManifest({ version: 5, packs: { shops: [shop, { ...seed.shops[1], items: [{ name: 'x' }] }] } });
  ok(oneBad.packs.shops!.length === 1 && shopsToStore(oneBad) === null, 'a shop pack with any invalid shop does not replace the stored shop list');
}

// ---------- Duplicates and mixed packs ----------
{
  const m = parseManifest({ version: 7, packs: { heroes: [hero, { ...hero, name: 'Impostor' }, { ...hero, id: 'x', element: 'Water' }], giftCodes: [code, { ...code, code: 'testcode1' }] } });
  ok(m.packs.heroes!.length === 1 && m.packs.heroes![0]!.name === hero.name, 'duplicate hero ids: the first valid record wins');
  ok(m.packs.giftCodes!.length === 1, 'duplicate gift codes (any case) are dropped');
  ok(m.rejected.length === 3 && m.incomplete.includes('heroes') && m.incomplete.includes('giftCodes'), 'every dropped record is reported');
}

// ---------- Invalid updates never overwrite stored data ----------
(async () => {
  const db = nodeDb();
  for (const mig of migrations) await db.execAsync(mig);
  await seedDatabase(db as unknown as SQLiteDatabase);
  const sdb = db as unknown as SQLiteDatabase;
  const row = (t: string, k: string, v: string) => db.raw.prepare(`SELECT * FROM ${t} WHERE ${k} = ?`).get(v) as Record<string, string> | undefined;

  const heroBefore = row('heroes', 'id', hero.id)!.data;
  const eventBefore = row('events', 'id', event.id)!.data;
  const sophiaBefore = JSON.stringify(row('sophia', 'id', q.id));
  const codeBefore = JSON.stringify(row('gift_codes', 'code', seed.giftCodes[0]!.code.toUpperCase()));

  const bad = parseManifest({ version: 99, packs: {
    heroes: [{ ...hero, rarity: 9, revision: 999, name: 'Broken' }],
    events: [{ ...event, days: ['Never'], revision: 999 }],
    sophia: [{ ...q, answer: '' }],
    giftCodes: [{ ...seed.giftCodes[0], status: 'hacked' }],
  } });
  ok(bad.rejected.length === 4 && bad.packs.heroes!.length === 0, 'all four broken records are rejected');
  await mergePackHeroes(sdb, bad.packs.heroes!);
  await mergePackEvents(sdb, bad.packs.events!);
  await upsertSophia(sdb, bad.packs.sophia!, 'ota');
  await upsertGiftCodes(sdb, bad.packs.giftCodes!, 'ota');
  ok(row('heroes', 'id', hero.id)!.data === heroBefore, 'a broken hero update leaves the stored hero unchanged');
  ok(row('events', 'id', event.id)!.data === eventBefore, 'a broken event update leaves the stored event unchanged');
  ok(JSON.stringify(row('sophia', 'id', q.id)) === sophiaBefore, 'a broken Sophia update leaves the stored answer unchanged');
  ok(JSON.stringify(row('gift_codes', 'code', seed.giftCodes[0]!.code.toUpperCase())) === codeBefore, 'a broken gift code update leaves the stored code unchanged');

  // A mixed pack still applies its valid records.
  const mixed = parseManifest({ version: 100, packs: { heroes: [{ ...hero, revision: 10_000, notes: 'fixed note' }, { ...seed.heroes[1], element: 'Water' }] } });
  await mergePackHeroes(sdb, mixed.packs.heroes!);
  ok(JSON.parse(row('heroes', 'id', hero.id)!.data).notes === 'fixed note', 'valid records in a mixed pack are applied');
  ok(JSON.parse(row('heroes', 'id', seed.heroes[1]!.id)!.data).element === seed.heroes[1]!.element, 'the invalid record in a mixed pack is not applied');

  // A reseed (new app version) restores the bundled gift-code status and Sophia answers, so it must also forget which online pack was merged:
  // otherwise the next sync says "up to date" and the corrections stay lost.
  await upsertGiftCodes(sdb, [{ code: seed.giftCodes[0]!.code, rewards: 'Gems', addedOn: '2026-12-01', status: 'active' }], 'ota');
  await sdb.runAsync("INSERT OR REPLACE INTO meta (key, value) VALUES ('ota_version', '999'), ('ota_checked_at', '2026-12-01T00:00:00.000Z')");
  await sdb.runAsync("UPDATE meta SET value = '0' WHERE key = 'seed_version'");
  await seedDatabase(sdb);
  ok(!row('meta', 'key', 'ota_version') && !row('meta', 'key', 'ota_checked_at'), 'a reseed forgets the merged online pack version so the pack is merged again');
  ok(row('meta', 'key', 'seed_version')!.value === String(seed.SEED_VERSION), 'the seed version is recorded after a reseed');

  console.log(`OTA validation passed: ${checks} checks`);
})().catch((e) => { console.error(e); process.exit(1); });
