import { affordable, trainingCost } from '../src/lib/training';
import { formatDuration as fmtDur } from '../src/lib/time';
import { skillsCheckedInGame } from '../src/lib/heroData';
import { normalizeLegend, outpostAreas } from '../src/lib/hive';
import { denMarches, marchTips, recommendMarch } from '../src/lib/march';
import { ascendCosts } from '../src/data/seed/progression';
import { isRuleLine } from '../src/lib/eventSections';
import { combineReads, findAnchors, parsePlus, slotRects, SCAN_STEPS } from '../src/lib/equipScan';
import { todayEventRows, nextRun } from '../src/lib/todayEvents';
import { searchEverything } from '../src/lib/globalSearch';
import { currentTier, parseTierText } from '../src/lib/tiers';
import { cleanSourceNotes } from '../src/lib/text';
import { packContent } from './pack-content';
import { readFileSync as readPackFile } from 'node:fs';
import { cycleForDate as tCycle, rotationWeek as tRotation, weekIndex as tWeekIndex } from '../src/lib/time';
import { pastExpiry } from '../src/lib/giftCodes';
import { anchorFor, cleanAllianceTime, currentSlot, runEvery, swapDay, timeForWeek, timeNow, upcomingStarts } from '../src/lib/allianceTimes';
import { autoLayout, inForest, tileOf, zoneOf, coordsOf, exportCode, importCode, migrateHive, removeStray, clearMoved, relocationText, relocationRows, MAX_OUTPOSTS, newHive, smallHive, parseMembers, pieceAt, putPiece, resize, unplaced } from '../src/lib/hive';
import { nextOccurrence, weeklyTriggers, normalizeTime, describeDays } from '../src/lib/reminders';
/* Validates seed integrity, runs the real migrations + seeder on SQLite, and exercises search + calculators. */
import assert from 'node:assert/strict';
import type { SQLiteDatabase } from 'expo-sqlite';
import * as seed from '../src/data/seed';
import { migrations } from '../src/db/schema';
import { bundledEventsToSeed, bundledHeroesToSeed, mergePackEvents, mergePackHeroes, seedDatabase, upsertEvents, upsertHeroes } from '../src/db/seed';
import { combatRoleLabel, normalizeHero } from '../src/lib/heroData';
import { reKillPointsByTier } from '../src/lib/calculators';
import { compareVersions, isNewer, needsNewApk, notesToBlocks, parseRelease } from '../src/lib/appUpdate';
import { chunk, parsePortraitResponse, portraitQueryUrl } from '../src/lib/portraits';
import { bondCapForEnhancement, civilBonuses, clampEntry, makeRosterFile, maxStars, newEntry, parseRosterFile, promotionStatus, requiredEnhancementForBond, shardsBetween, specialtyUnlocked, unlockLevelOf } from '../src/lib/roster';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Hero } from '../src/types/game';
import { ftsQuery, fuzzyScore } from '../src/lib/fuzzy';
import { bagPoints, colExchange, phaseProgress, planCitadel, reKillPoints, bondExpBetween, bondGiftPlan, curioCost } from '../src/lib/calculators';
import { cycleForDate, nextUtcOccurrence, rotationWeek, weekIndex, msUntilUtcMidnight } from '../src/lib/time';
import { doubleDipPlan } from '../src/lib/planner';
import { eventsOn, isEventOn, todayThemes } from '../src/lib/schedule';
import { parseManifest } from '../src/db/ota-parse';
import { nodeDb } from './sqlite-adapter';

let checks = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); checks++; };
const uniq = (xs: string[], what: string) => { const d = xs.filter((x, i) => xs.indexOf(x) !== i); ok(d.length === 0, `duplicate ${what}: ${d.join(', ')}`); };

// ---------- Referential integrity ----------
const heroIds = new Set(seed.heroes.map((h) => h.id));
const eventIds = new Set(seed.events.map((e) => e.id));
uniq(seed.heroes.map((h) => h.id), 'hero id');
uniq(seed.events.map((e) => e.id), 'event id');
uniq(seed.sophiaQuestions.map((q) => q.id), 'sophia id');
uniq(seed.giftCodes.map((c) => c.code), 'gift code');
ok(seed.events.length >= 47, `expected >= 47 events, got ${seed.events.length}`);
ok(seed.heroes.length >= 40, `expected >= 40 heroes, got ${seed.heroes.length}`);
for (const r of [2, 3, 4, 5, 6] as const) if (r >= 4) ok(seed.heroes.some((h) => h.rarity === r), `no ${r}-star hero`);
for (const e of seed.events) for (const h of e.featuredHeroes) ok(heroIds.has(h), `event ${e.id} features unknown hero ${h}`);
for (const g of seed.bondGroups) for (const m of g.members) ok(heroIds.has(m), `bond group ${g.id} has unknown member ${m}`);
ok(seed.heroCurios.length === 62 && seed.heroCurios.every((c) => c.exclusive.length >= 4 && c.exclusive.every((a) => a.values.length === 5)), 'all 62 curios (61 wiki + Frostheart) have exclusive attributes for 5 qualities');
{ const ic = seed.heroCurios.find((c) => c.name === 'Iron Claw')!; ok(ic.heroId === 'boyd' && ic.exclusive[2]!.name === 'Cavalry ATK' && ic.exclusive[2]!.values.join() === '4,20,80,200,200' && ic.exclusive[3]!.values[3] === null && ic.exclusive[3]!.values[4] === 20 && ic.exclusive[3]!.heroEnhancement === 6, 'Iron Claw (Boyd) values match the wiki'); }
ok(['tamamo-mae', 'zumera', 'herukab', 'velosa'].every((id) => seed.heroes.some((h) => h.id === id)) && seed.heroCurios.filter((c) => seed.heroes.some((h) => h.id === c.heroId)).length === 62, 'Tamamo Mae, Zumera, Herukab, Velosa, Lexis, Celeya, Grimhand and Ocularion added; 62 curios have a hero page');
ok(seed.curioLegion.find((r) => r.enhancement === 1 && r.stars === 7)!.pct === 31, 'curio legion attribute table');
for (const c of seed.eventCurrencies) ok(eventIds.has(c.eventId), `currency ${c.id} unknown event ${c.eventId}`);
for (const c of seed.cycleDays) ok(eventIds.has(c.eventId), `cycle days unknown event ${c.eventId}`);
for (const b of seed.bagItems) for (const k of Object.keys(b.points)) ok(k in seed.bagDayLabels, `bag item ${b.id} unknown day ${k}`);
ok(seed.citadelLevels.length === 45, 'citadel must have 45 levels');
ok(seed.gloryBuildings.length === 14 && !seed.gloryBuildings.some((g) => g.building === 'Medical Tent'), 'glory buildings must be the 14 in the in-game Glory Level list');
ok(ascendCosts.holystone!.start === 3 && Object.keys(ascendCosts.holystone!.steps).every((k) => Number(k) >= 3), 'holystones start at 3★ (no 2★ holystones in-game)');
ok(seed.shops.length === 13, 'shops must be 13');
for (const s of seed.shops) ok(new Set(s.items.map((x) => x.name)).size === s.items.length, `${s.id}: item names must be unique`);
ok(seed.bondLevels.length === 98 && seed.bondLevels[0]!.expToNext === 1400 && seed.bondLevels[97]!.expToNext === 370000 && seed.bondLevels[0]!.title === 'Stranger' && seed.bondLevels[79]!.title === 'Confidant', 'bond levels match wiki endpoints');
for (const e of seed.events) ok(/^\d{2}:\d{2}$/.test(e.startUtc), `event ${e.id} bad startUtc`);
const allSeedText = JSON.stringify(seed);
// Star ratings (★ ☆) are normal text in the game's notation; any other pictograph is treated as an emoji.
ok(!/\p{Extended_Pictographic}/u.test(allSeedText.replace(/[\u2605\u2606]/g, '')), 'seed data must not contain emoji');

// ---------- SQLite: real migrations + seeder + FTS ----------
(async () => {
  const db = nodeDb();
  for (const m of migrations) await db.execAsync(m);
  await seedDatabase(db as unknown as SQLiteDatabase);
  const n = (t: string) => (db.raw.prepare(`SELECT COUNT(*) n FROM ${t}`).get() as { n: number }).n;
  ok(n('heroes') === seed.heroes.length, 'heroes seeded');
  ok(n('events') === seed.events.length, 'events seeded');
  ok(n('sophia') === seed.sophiaQuestions.length, 'sophia seeded');
  ok(n('heroes_fts') === seed.heroes.length, 'heroes fts seeded');

  // re-seed is idempotent
  await seedDatabase(db as unknown as SQLiteDatabase);
  ok(n('heroes_fts') === seed.heroes.length, 'reseed idempotent');

  const heroSearch = (q: string) => db.raw.prepare('SELECT name FROM heroes WHERE id IN (SELECT id FROM heroes_fts WHERE heroes_fts MATCH ?)').all(ftsQuery(q)!) as { name: string }[];
  ok(heroSearch('anast').some((r) => r.name === 'Anastasia'), 'prefix search anast');
  ok(heroSearch('astrology').length >= 4, 'source search astrology');
  ok(heroSearch('troop capacity').some((r) => r.name === 'Saya'), 'civil skill search');

  const sophia = (q: string) => db.raw.prepare('SELECT s.answer FROM sophia_fts f JOIN sophia s ON s.id = f.id WHERE sophia_fts MATCH ? ORDER BY bm25(sophia_fts, 0, 4, 1, 2) LIMIT 3').all(ftsQuery(q)!) as { answer: string }[];
    ok(sophia('hall of might scramble')[0]?.answer === '6 hours', 'sophia in-game scramble question');
  ok(sophia('polar bear skin')[0]?.answer === 'Black', 'sophia in-game general question');
  ok(sophia('deluxe recruit 5')[0]?.answer === '25%', 'sophia probabilities shown as percentages');
  ok(sophia('instant output cooldown')[0]?.answer === '12 hours', 'sophia instant output');
  ok(sophia('fire counter')[0]?.answer === 'Nature', 'sophia fire');
  ok(ftsQuery('"; DROP TABLE x; --') !== null && sophia('"; DROP TABLE x; --').length === 0, 'fts injection safe');
  ok(fuzzyScore('anastasa', 'Anastasia Frost Empress') >= 0.6, 'fuzzy typo');

  // OTA rows survive a reseed
  await upsertHeroes(db as unknown as SQLiteDatabase, [{ ...seed.heroes[0]!, notes: 'OTA override' }], 'ota');
  db.raw.exec("UPDATE meta SET value = '0' WHERE key = 'seed_version'");
  await seedDatabase(db as unknown as SQLiteDatabase);
  const kept = db.raw.prepare('SELECT data FROM heroes WHERE id = ?').get(seed.heroes[0]!.id) as { data: string };
  ok(JSON.parse(kept.data).notes === 'OTA override', 'OTA row preserved over reseed');

  // ---------- OTA manifest parsing ----------
  const m = parseManifest({ version: 3, packs: { heroes: [seed.heroes[1], { bogus: true }], giftCodes: [{ code: 'NEW1', rewards: 'x', addedOn: '2026-01-01', status: 'active' }], sophia: [{ id: 'z', question: 'q', answer: 'a' }] } });
  ok(m.packs.heroes!.length === 1 && m.packs.giftCodes!.length === 1 && m.packs.sophia![0]!.keywords.length === 0, 'manifest filters invalid rows');
  assert.throws(() => parseManifest({ packs: {} }));

  // ---------- Calculators ----------
  const bag = bagPoints(seed.bagItems, { omni5: 10, omni4: 5, bond5: 2 }, 'AL1');
  ok(bag.total === 10 * 30000 + 5 * 10000 + 2 * 18750, `bag total ${bag.total}`);
  ok(seed.aceLordPhases.map((p) => p.points).join() === '15000,30000,60000,120000,300000,600000', 'Ace Lord Day 1 phases match in-game');
  ok(seed.bagItems.filter((i) => i.points.AL1).every((i) => i.verifiedDays?.includes('AL1')), 'all Ace Lord Day 1 bag values confirmed in-game');
  ok(phaseProgress(600000, seed.aceLordPhases).reached.length === 6, 'phase 6 reached at 600k');
  ok(colExchange(12000, 10, 'lost').powerNeeded === 30_000_000, 'CoL 12k lost = 30M power');
  ok(colExchange(100, 1, 'killed').powerNeeded === 1_000_000, 'CoL 100 killed = 1M power');
  ok(reKillPoints([10, 10, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1]) === 10 + 180, 'RE points');
  const plan = planCitadel(seed.citadelLevels, 10, 12, { food: 1e12 }, { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 100, costReductionPct: 0 });
  ok(plan.levels.length === 2 && plan.deficit.food === 0 && plan.deficit.wood > 0 && Math.abs(plan.netSeconds - plan.baseSeconds / 2) < 1e-6, 'citadel plan');
  ok(plan.unknownTimeLevels.length === 0 && plan.baseSeconds === 57_447 + 89_459, 'every level 11-12 has a build time (wiki)');
  ok(seed.citadelLevels.filter((l) => l.level <= 40).every((l) => l.baseSeconds !== null), 'all Citadel levels 1-40 have build times');
  const c12 = seed.citadelLevels.find((l) => l.level === 12)!;
  ok(c12.cost.food === 1_136_000 && c12.cost.stone === 25_300 && c12.baseSeconds === 89_459, 'citadel 12 values (wiki)');
  // In-game check: Citadel 26 -> 27 with -5% and flat -3.1M food / -300k iron, +40% speed = 104M food, 5.60M iron, 15d 05:16:05.
  const c27 = planCitadel(seed.citadelLevels, 26, 27, {}, { civilSpeedPct: 40, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 5, flatCut: { food: 3_100_000, wood: 1_500_000, stone: 660_000, iron: 300_000 } });
  ok(Math.floor(c27.totals.food / 1e6) === 104 && Math.floor(c27.totals.iron / 1e4) === 560 && Math.floor(c27.totals.wood / 1e5) === 200 && Math.abs(c27.netSeconds - 1_314_965) < 2, 'Citadel 26->27 matches the in-game screen');
  // In-game check: Citadel 34 -> 35 with -5% and flat -3.1M food / -1.6M wood / -700k stone / -350k iron, +185.4% speed
  // = 354M food, 143M wood, 42.2M stone, 1,200 Astronomy Tomes, 32d 11:53:58; needs Wall, Wishing Pool and Dragon Lair 34.
  const c35 = planCitadel(seed.citadelLevels, 34, 35, {}, { civilSpeedPct: 185.4, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 5, flatCut: { food: 3_100_000, wood: 1_600_000, stone: 700_000, iron: 350_000 } });
  ok(Math.floor(c35.totals.food / 1e6) === 354 && Math.floor(c35.totals.wood / 1e6) === 143 && Math.floor(c35.totals.stone / 1e5) === 422 && Math.abs(c35.netSeconds - 2_807_638) < 2, 'Citadel 34->35 matches the in-game screen');
  ok(seed.citadelLevels.find((l) => l.level === 35)!.requires.some((r) => r.building === 'Dragon Lair' && r.level === 34), 'Citadel 35 needs Dragon Lair 34 (in-game)');
  // In-game check: Citadel 35 -> 36 (no builder gear) needs 23.6M iron, 500 Glory Codex, 22.0K Ancient Tomes, 1,000 Gold Statues
  // and Wall, War Hall and Institute 35; with -5% and the -3.1M food cut it shows 371M food, 150M wood, 44.3M stone, 22.1M iron.
  const c36 = seed.citadelLevels.find((l) => l.level === 36)!;
  ok(Math.floor(c36.cost.iron / 1e5) === 236 && c36.cost.gloryCodex === 500 && c36.cost.ancientTome === 22_000 && c36.cost.goldStatue === 1_000, 'Citadel 36 costs match the in-game screen');
  ok(['Wall', 'War Hall', 'Institute'].every((b) => c36.requires.some((r) => r.building === b && r.level === 35)), 'Citadel 36 needs Wall, War Hall and Institute 35 (in-game)');
  const p36 = planCitadel(seed.citadelLevels, 35, 36, {}, { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 5, flatCut: { food: 3_100_000, wood: 1_600_000, stone: 700_000, iron: 350_000 } });
  ok(Math.floor(p36.totals.food / 1e6) === 371 && Math.floor(p36.totals.wood / 1e6) === 150 && Math.floor(p36.totals.stone / 1e5) === 443 && Math.floor(p36.totals.iron / 1e5) === 221, 'Citadel 35->36 with cuts matches the in-game screen');
  // In-game check: Citadel 32 -> 33 with the same cuts = 354M food, 106M wood, 42.2M stone, 21.0M iron; Wall and Archery Camp 32.
  const p33 = planCitadel(seed.citadelLevels, 32, 33, {}, { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 5, flatCut: { food: 3_100_000, wood: 1_600_000, stone: 700_000, iron: 350_000 } });
  ok(Math.floor(p33.totals.food / 1e6) === 354 && Math.floor(p33.totals.wood / 1e6) === 106 && Math.floor(p33.totals.stone / 1e5) === 422 && Math.floor(p33.totals.iron / 1e5) === 210, 'Citadel 32->33 matches the in-game screen');
  ok(seed.citadelLevels.find((l) => l.level === 40)!.cost.iron === 28_801_000 && seed.citadelLevels.find((l) => l.level === 40)!.cost.goldStatue === 10_400, 'citadel 40 iron and Gold Statues (wiki)');
  ok(seed.citadelLevels.every((l, i) => l.level === i + 1), 'citadel levels ordered 1-40');
  ok(seed.dragonExpToLevel[42] === 6_350_000, 'Dragon Lv. 42 EXP matches the in-game screen');
  ok(seed.draconicStones.length === 8 && seed.draconicStones.every((d) => !/not verified/i.test(d.effect)), 'every Draconic Stone type has its stats');
  ok(bondExpBetween(seed.bondLevels, 1, 2) === 1400, 'bond exp L1');
  ok(bondGiftPlan(seed.bondGifts, { 5: 1, 1: 100 }, 5050).shortfall === 0, 'bond gift plan');
  ok(curioCost(seed.curioStarCosts, 4, 6).spinel === 2500 && curioCost(seed.curioStarCosts, 4, 6).crystal === 100, 'curio cost');

  // ---------- Time & schedule ----------
  const mon = new Date(Date.UTC(2026, 10, 23, 12));
  const anchor = weekIndex(mon);
  ok(cycleForDate(mon, anchor) === 'Ace Lord' && cycleForDate(new Date(mon.getTime() + 7 * 864e5), anchor) === 'Arms Race', 'cycle alternates');
  ok(rotationWeek(new Date(mon.getTime() + 21 * 864e5), anchor) === 4, 'rotation week 4');
  const nxt = nextUtcOccurrence(mon, 'Sat', '10:00');
  ok(nxt.toISOString() === '2026-11-28T10:00:00.000Z', `next Sat 10:00 ${nxt.toISOString()}`);
  ok(msUntilUtcMidnight(mon) === 12 * 3600_000, 'reset countdown');
  const a = { aceLordAnchorWeek: anchor, rotationAnchorWeek: anchor };
  const sat = new Date(Date.UTC(2026, 10, 28, 11));
  ok(eventsOn(seed.events, sat, a).some((e) => e.id === 'conquest-of-lords'), 'CoL on Ace Lord Saturday');
  ok(!eventsOn(seed.events, sat, a).some((e) => e.id === 'realm-expedition'), 'no RE on Ace Lord Saturday');
  ok(todayThemes(mon, a, seed.events).map((t) => t.theme).join('|') === 'Heroes Assemble (Hero Upgrade)', 'Monday themes (no Alliance Duel)');
  ok(todayThemes(new Date(mon.getTime() + 86_400_000), a, seed.events).map((t) => t.theme).join('|') === 'Path to Development (Build & Research)|Curio', 'Tuesday shows Curio as the daily event');
  ok(!eventsOn(seed.events, mon, a).some((e) => e.id === 'alliance-duel'), 'Alliance Duel not scheduled');
  ok(doubleDipPlan(seed.events).length === 7, 'double dip plan');


  // ---------- Hero audit: combat role, older records, revision precedence ----------
  const byId = (id: string) => seed.heroes.find((h) => h.id === id)!;
  ok(seed.heroes.every((h) => h.audit && h.audit.sourceUrls.length > 0 && h.audit.sourceUrls.every((u) => u.startsWith('https://'))), 'every hero has an audit trail with https sources');
  ok(seed.heroes.every((h) => h.revision === seed.HERO_DATA_REVISION), 'bundled heroes carry the data revision');
  ok(seed.heroes.every((h) => !h.audit!.verified.includes('combatRole') || h.combatRole !== undefined), 'combatRole only marked verified when set');
  ok(byId('tania').unitType === 'Cavalry', 'user correction preserved: Tania is Cavalry');
  ok(byId('tania').role === 'Cavalry Support', 'user pack edit preserved: Tania role text');
  ok(byId('anastasia').element === 'Fire' && byId('khaos').unitType === 'Civil' && byId('khaos').rarity === 5, 'audited corrections present');

  const rdb = nodeDb();
  for (const m of migrations) await rdb.execAsync(m);
  await seedDatabase(rdb as unknown as SQLiteDatabase);
  const readHero = (id: string) => normalizeHero(JSON.parse((rdb.raw.prepare('SELECT data FROM heroes WHERE id = ?').get(id) as { data: string }).data) as Hero);

  // (a) A hero with verified role data survives save + load.
  const withRole: Hero = { ...byId('edith'), combatRole: 'Support' };
  await upsertHeroes(rdb as unknown as SQLiteDatabase, [withRole], 'seed');
  ok(readHero('edith').combatRole === 'Support' && combatRoleLabel(readHero('edith')) === 'Support', 'combat role round-trips through SQLite');

  // (b) An older record (hosted pack v2: no combatRole / audit / revision) loads and falls back safely.
  // Frozen copy of the hosted v2 pack (before the audit), used as real "older online data".
  const packPath = join(__dirname, 'fixtures', 'manifest-v2.json');
  const oldPack = parseManifest(JSON.parse(readFileSync(packPath, 'utf8')));
  const oldKhaos = oldPack.packs.heroes!.find((h) => h.id === 'khaos')!;
  ok(oldKhaos.combatRole === undefined && oldKhaos.audit === undefined && oldKhaos.revision === undefined, 'hosted v2 pack hero has no new fields');
  const odb = nodeDb();
  for (const m of migrations) await odb.execAsync(m);
  await upsertHeroes(odb as unknown as SQLiteDatabase, [oldKhaos], 'ota');
  const loadedOld = normalizeHero(JSON.parse((odb.raw.prepare('SELECT data FROM heroes WHERE id = ?').get('khaos') as { data: string }).data) as Hero);
  ok(loadedOld.name === 'Khaos' && combatRoleLabel(loadedOld) === 'Not verified', 'older record loads with "Not verified" fallback');

  // (c) Invalid role values from a pack are dropped, not rendered.
  const bad = parseManifest({ version: 9, packs: { heroes: [{ ...byId('eric'), combatRole: 'Tank', audit: { checkedOn: 1 } }] } });
  ok(bad.packs.heroes![0]!.combatRole === undefined && bad.packs.heroes![0]!.audit === undefined, 'invalid combatRole/audit from pack dropped');

  // (d) A stale online pack cannot overwrite corrected bundled heroes.
  const merged = await mergePackHeroes(rdb as unknown as SQLiteDatabase, oldPack.packs.heroes!);
  ok(merged.applied === 0 && merged.skipped.length === oldPack.packs.heroes!.length, `stale v2 pack skipped (${merged.skipped.length} heroes)`);
  ok(readHero('khaos').unitType === 'Civil' && readHero('tania').element === 'Ice', 'corrections kept after stale pack');

  // (e) Existing install that already synced the v2 pack: re-seed replaces those rows with corrected data.
  const xdb = nodeDb();
  for (const m of migrations) await xdb.execAsync(m);
  await upsertHeroes(xdb as unknown as SQLiteDatabase, oldPack.packs.heroes!, 'ota');
  xdb.raw.exec("INSERT INTO meta (key, value) VALUES ('seed_version', '3')");
  ok((await bundledHeroesToSeed(xdb as unknown as SQLiteDatabase)).length === seed.heroes.length, 'all stale pack heroes superseded by bundled revision');
  await seedDatabase(xdb as unknown as SQLiteDatabase);
  const xk = JSON.parse((xdb.raw.prepare("SELECT data, source FROM heroes WHERE id = 'khaos'").get() as { data: string }).data) as Hero;
  ok(xk.unitType === 'Civil' && xk.revision === seed.HERO_DATA_REVISION, 'existing install receives corrected Khaos on re-seed');
  ok((xdb.raw.prepare("SELECT COUNT(*) n FROM heroes_fts WHERE id = 'khaos'").get() as { n: number }).n === 1, 'FTS row replaced, not duplicated');

  // (f) A future pack at the same or newer revision still applies.
  const newer = await mergePackHeroes(rdb as unknown as SQLiteDatabase, [{ ...byId('eric'), revision: seed.HERO_DATA_REVISION + 1, notes: 'pack v4 note' }]);
  ok(newer.applied === 1 && readHero('eric').notes === 'pack v4 note', 'newer-revision pack row applies');


  // ---------- Round 2: tiers removed, 2–4★ roster, wiki corrections ----------
  ok(seed.heroes.every((h) => !('tiers' in h)), 'no bundled hero carries tier ratings');
  const tieredOld = oldPack.packs.heroes!.find((h) => h.id === 'tania')! as Hero & { tiers?: unknown };
  ok(tieredOld.tiers === undefined, 'tiers stripped from older pack records on import');
  ok(!('tiers' in normalizeHero({ ...byId('eric'), tiers: { pve: 'S' } } as Hero)), 'tiers stripped from stored records on load');
  const LOW = ['baron', 'lucia', 'tulios', 'capos', 'tooka', 'sophia', 'ada', 'axel', 'andre', 'odell', 'viola', 'luke', 'gerolin', 'roger',
    'cassandra', 'dolly', 'wallace', 'schubert', 'ysera', 'penny', 'aemon', 'hannah', 'christina', 'hanzo', 'claudia', 'william', 'chloe', 'elsa', 'gina'];
  ok(LOW.every((id) => seed.heroes.some((h) => h.id === id && h.rarity <= 4)), 'all wiki 2–4★ heroes present');
  ok(seed.heroes.filter((h) => h.rarity <= 4).length === LOW.length, `2–4★ count = ${LOW.length}`);
  ok(seed.heroes.filter((h) => h.rarity <= 4).every((h) => h.audit && h.audit.sourceUrls.length >= 2 && h.combatRole === undefined), 'new heroes sourced; no invented roles');
  ok(seed.heroes.every((h) => h.match3Skill === undefined || typeof h.match3Skill.name === 'string'), 'match-3 optional and well-formed');
  ok(JSON.stringify(reKillPointsByTier) === JSON.stringify([0, 1, 2, 4, 6, 12, 18, 25, 30, 45, 80, 100]), 'RE kill points match wiki');
  ok(seed.royalArmsRace.every((r) => r.themes.length >= 5) && seed.events.find((e) => e.id === 'royal-arms-race')!.days.join() === 'Thu,Fri,Sat', 'Royal Arms Race Thu–Sat (in-game Event Schedule) with theme sets');
  ok(seed.gloryBuildings.find((g) => g.building === 'Institute')!.stat === 'Infantry DEF' && seed.gloryBuildings.find((g) => g.building === 'Embassy')!.stat === 'Archer HP', 'Glory mapping matches wiki');
  ok(seed.totemSets.map((t) => t.forgeLevel).join() === '16,20,22,30,31', 'Totem set unlock levels');
  ok(seed.runeSets.length === 4, 'four rune types');
  ok(seed.bondGifts.map((g) => g.exp).join() === '100,500,1000,5000,10000', 'bond gift EXP');
  ok(seed.aceLordPhases[0]!.points === 15000 && seed.aceLordPhases[5]!.points === 600000, 'Ace Lord phase endpoints');
  ok(seed.events.every((e) => e.revision === seed.EVENT_DATA_REVISION), 'bundled events carry revision');

  // Stale v2 pack cannot overwrite corrected events; existing installs get corrected events on re-seed.
  const stale = await mergePackEvents(rdb as unknown as SQLiteDatabase, oldPack.packs.events!);
  ok(stale.applied === 0 && stale.skipped.length === oldPack.packs.events!.length, `stale v2 events skipped (${stale.skipped.length})`);
  ok(!(await rdb.getAllAsync<{ id: string }>("SELECT id FROM events WHERE id = 'alliance-duel'")).length, 'removed events are not re-added by old packs');
  const edb = nodeDb();
  for (const m of migrations) await edb.execAsync(m);
  await upsertEvents(edb as unknown as SQLiteDatabase, oldPack.packs.events!, 'ota');
  edb.raw.exec("INSERT INTO meta (key, value) VALUES ('seed_version', '3')");
  ok((await bundledEventsToSeed(edb as unknown as SQLiteDatabase)).length === seed.events.length, 'stale pack events superseded on re-seed');
  await seedDatabase(edb as unknown as SQLiteDatabase);
  const rar = JSON.parse((edb.raw.prepare("SELECT data FROM events WHERE id = 'royal-arms-race'").get() as { data: string }).data);
  ok(rar.days.join() === 'Thu,Fri,Sat', 'existing install receives corrected Royal Arms Race');

  // The published pack must parse and agree with the bundled data revisions.
  const livePack = parseManifest(JSON.parse(readFileSync(join(__dirname, '..', 'data-pack', 'manifest.json'), 'utf8')));
  ok(livePack.version >= 3 && livePack.packs.heroes!.every((h) => seed.heroes.some((b) => b.id === h.id) && (h.revision ?? 0) <= seed.HERO_DATA_REVISION), 'published pack heroes exist in the app and are never newer');
  ok(seed.upgradeTable('gear')[39]!.essence === 210_000 && seed.upgradeTable('gear').length === 40, 'user gear table kept');
  ok(seed.upgradeTable('holystone').length === 40 && seed.upgradeTable('holystone')[29]!.arcaneCore === 1, 'holystone curve unchanged');

  // In-game Event Schedule, week of Mon 23 Nov 2026 (Ace Lord week, rotation week 3).
  const wk = new Date(Date.UTC(2026, 10, 23, 12));
  const wa = { aceLordAnchorWeek: weekIndex(wk), rotationAnchorWeek: weekIndex(wk) - 2 };
  const on = (day: number, id: string) => eventsOn(seed.events, new Date(Date.UTC(2026, 10, day, 12)), wa).some((e) => e.id === id);
  ok(on(23, 'scorching-front') && on(23, 'wonder-house') && on(23, 'shadow-expedition') && on(23, 'alliance-trial') && on(23, 'sophias-test'), 'Monday 23 Nov matches in-game');
  ok(on(25, 'oblivion-war') && on(26, 'royal-arms-race') && !on(24, 'timeless-heroes-limited-recruitment'), 'mid-week events match in-game');
  ok(on(23, 'resource-supply') && on(29, 'holystone-upgrades'), 'new week-long events present');
  ok(on(24, 'alliance-party') && on(27, 'alliance-party') && !on(25, 'alliance-party'), 'Alliance Party Tue and Fri');
  ok(on(24, 'undead-scourge') && on(26, 'undead-scourge') && !on(25, 'undead-scourge'), 'Undead Scourge Tue and Thu');
  ok(on(26, 'elemental-seal-i-ii-iii') && on(27, 'elemental-seal-i-ii-iii') && on(26, 'sophias-test'), 'Elemental Seal and Sophia Thursday');

  // ---------- App update check ----------
  ok(isNewer('v1.0.10', '1.0.9') && isNewer('1.1.0', '1.0.99') && !isNewer('V1.0.3', '1.0.3') && compareVersions('1.0.4', 'v1.0.5') < 0, 'version comparison');
  ok(!isNewer('garbage', '1.0.0') && isNewer('1.0.1', 'garbage'), 'unparseable versions sort lowest');
  ok(needsNewApk('v2.0.0', '1.0.210') && needsNewApk('2.1.0', '2.0.9') && !needsNewApk('v2.0.7', '2.0.3') && !needsNewApk('2.0.0', '2.0.0') && !needsNewApk('1.9.0', '2.0.1'), 'a new APK is only offered when major.minor goes up');
  const relRaw = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'release-latest.json'), 'utf8'));
  const rel = parseRelease(relRaw, 'procerity07/frozen-codex');
  ok(rel !== null && rel.apkUrl.endsWith('.apk') && rel.apkUrl.startsWith('https://github.com/procerity07/frozen-codex/'), 'real release parses with APK link');
  ok(parseRelease({ ...relRaw, assets: [{ browser_download_url: 'https://evil.example/x.apk' }] }, 'procerity07/frozen-codex') === null, 'foreign download links rejected');
  ok(parseRelease({ ...relRaw, draft: true }, 'procerity07/frozen-codex') === null, 'draft releases ignored');
  const blocks = notesToBlocks(rel!.notes);
  ok(blocks.some((b) => b.kind === 'heading') && blocks.some((b) => b.kind === 'bullet') && !blocks.some((b) => /^Install:|^Built from|^## /.test(b.text)), 'release notes render as headings and bullets');

  // ---------- My Heroes roster (wiki progression rules) ----------
  const saya = byId('saya'); const gina = byId('gina'); const baron = byId('baron');
  ok(shardsBetween(0, 8) === 1040 && shardsBetween(-1, 8) === 1050 && shardsBetween(4, 5) === 75, 'enhancement shard costs (total 1,050)');
  ok(clampEntry(baron, { stars: 6, level: 999, enhancement: 8, bond: 200 }).stars === 2 && clampEntry(gina, { enhancement: 8 }).enhancement === 5, 'stars and below-5★ enhancement clamped');
  ok(clampEntry(saya, { stars: 5, level: 999 }).level === 400 && clampEntry(saya, { stars: 6, level: 999 }).level === 400 && maxStars(saya) === 7, '5★ heroes reach Lv. 400 without 6★; 5★ can reach 7★');
  ok(clampEntry(saya, { level: Number.NaN, bond: -3 } as never).level === 0 && clampEntry(saya, undefined).bond === 0, 'bad saved values fall back safely (level and bond start empty)');
  ok(clampEntry(gina, { stars: 4, level: 50, enhancement: 3, bond: 40 }).bond === 0 && clampEntry(saya, { stars: 5, level: 50, enhancement: 3, bond: 40 }).bond === 40, 'only 5- and 6-star heroes keep a bond level');
  ok(promotionStatus(saya, { stars: 5, level: 310, enhancement: 5, bond: 1 }).eligible && !promotionStatus(saya, { stars: 5, level: 309, enhancement: 5, bond: 1 }).eligible && !promotionStatus(gina, newEntry(gina)).possible, 'promotion rule Lv. 310 + 5');
  ok(bondCapForEnhancement(0) === 5 && bondCapForEnhancement(5) === 55 && bondCapForEnhancement(7) === 86 && bondCapForEnhancement(8) === null && requiredEnhancementForBond(56) === 6, 'bond enhancement gates');
  ok(specialtyUnlocked({ stars: 6, level: 350, enhancement: 8, bond: 1 }) && !specialtyUnlocked({ stars: 6, level: 349, enhancement: 8, bond: 1 }), 'specialty at +8 and Lv. 350');
  const cb = civilBonuses(seed.heroes, { saya: { stars: 5, level: 131, enhancement: 8, bond: 1 }, gina: { stars: 4, level: 100, enhancement: 5, bond: 1 } });
  const sayaCap = cb.find((b) => b.heroId === 'saya' && b.skill === 'Troop Capacity')!;
  ok(sayaCap.active && sayaCap.value === 22500, 'Saya 5★ +8 troop capacity = +22,500');
  const ginaCap = cb.find((b) => b.heroId === 'gina' && b.skill === 'Troop Capacity')!;
  ok(!ginaCap.active && ginaCap.note === 'Unlocks at Lv. 131', 'locked skills reported below unlock level');
  ok(cb.find((b) => b.heroId === 'saya' && b.skill === 'Construction Speed')!.value === 75, '5★ +8 Saya construction speed = 75% (in-game)');
  ok(civilBonuses(seed.heroes, { saya: { stars: 5, level: 131, enhancement: 0, bond: 1 } }).find((b) => b.skill === 'Construction Speed')!.value === null, 'Saya Hero0 construction speed stays unverified (not shown in-game)');
  ok(cb.find((b) => b.heroId === 'gina' && b.skill === 'EXP Potion Output')!.value === 100, 'Gina 4★ +5 EXP Potion Output = 100% (in-game)');
  const saya6 = civilBonuses(seed.heroes, { saya: { stars: 6, level: 400, enhancement: 6, bond: 1 } }).find((b) => b.skill === 'Construction Speed')!;
  ok(saya6.value === 48 && saya6.unit === '%', 'Saya 6★ +6 construction speed = +48%');

  // Roster import/export
  const rf = parseRosterFile(JSON.parse(JSON.stringify(makeRosterFile({ tania: { stars: 5, level: 999, enhancement: 9, bond: 3 }, nobody: { stars: 5, level: 1, enhancement: 0, bond: 1 } }))), seed.heroes);
  ok(rf.entries.tania!.level === 400 && rf.entries.tania!.enhancement === 8 && rf.skipped.join() === 'nobody', 'roster import clamps values and skips unknown heroes');
  ok(Object.keys(parseRosterFile({ app: 'frozen-codex', profile: { roster: { saya: { stars: 5, level: 210, enhancement: 1, bond: 10 } } } }, seed.heroes).entries).join() === 'saya', 'roster import reads full backups');
  assert.throws(() => parseRosterFile({ hello: 1 }, seed.heroes));
  ok(['sodoma', 'setemos', 'tutanhet', 'sirona', 'isabella'].every((id) => seed.heroes.some((h) => h.id === id)) && byId('isabella').rarity === 6, 'five added heroes present');
  ok(JSON.stringify(byId('saya').civilSkills.find((c) => c.name === 'Troop Capacity')!.tiers!['6']) === JSON.stringify([null, null, null, null, null, 12500, 16000, 20000, 30000]), 'Saya 6★ troop capacity from in-game table');

  // Hero portraits (real wiki API response)
  const wiki = JSON.parse(readFileSync(join(__dirname, 'fixtures', 'wiki-portraits.json'), 'utf8'));
  const pb = [{ id: 'tania', name: 'Tania' }, { id: 'snowball-and-ivy', name: 'Snowball & Ivy' }, { id: 'ysera', name: 'Ysera' }, { id: 'kujo-mamoru', name: 'Kujo Mamoru' }];
  const pm = parsePortraitResponse(wiki, pb);
  ok(!!pm.tania && !!pm['kujo-mamoru'] && pm.ysera === undefined, 'portraits found; hero without wiki image falls back');
  ok(Object.values(pm).every((u) => u.startsWith('https://static.wikia.nocookie.net/puzzles-chaos/')), 'portrait links stay on the wiki image host');
  const evil = JSON.parse(JSON.stringify(wiki));
  for (const pg of Object.values(evil.query.pages) as { thumbnail?: { source: string } }[]) if (pg.thumbnail) pg.thumbnail.source = 'https://evil.example/x.jpg';
  ok(Object.keys(parsePortraitResponse(evil, pb)).length === 0 && Object.keys(parsePortraitResponse(null, pb)).length === 0, 'foreign or broken responses rejected');
  ok(chunk(seed.heroes, 50).length === 2 && portraitQueryUrl(['Snowball & Ivy']).includes('Snowball%20%26%20Ivy'), 'portrait requests batched and encoded');

  console.log(`Seed validation passed: ${checks} checks · ${seed.heroes.length} heroes · ${seed.events.length} events · ${seed.sophiaQuestions.length} Sophia answers · ${seed.giftCodes.length} codes`);
})().catch((e) => { console.error(e); process.exit(1); });
// User reminders
{
  const base = { id: 't', title: 't', enabled: true } as const;
  const mon = new Date(Date.UTC(2026, 10, 23, 10, 0)); // Monday 10:00 UTC
  ok(nextOccurrence({ ...base, days: [], time: '12:00', zone: 'utc' }, mon)!.toISOString() === '2026-11-23T12:00:00.000Z', 'daily UTC reminder later today');
  ok(nextOccurrence({ ...base, days: [], time: '09:00', zone: 'utc' }, mon)!.toISOString() === '2026-11-24T09:00:00.000Z', 'daily UTC reminder rolls to tomorrow');
  ok(nextOccurrence({ ...base, days: [0], time: '00:00', zone: 'utc' }, mon)!.toISOString() === '2026-11-30T00:00:00.000Z', 'weekly Monday reset reminder');
  ok(nextOccurrence({ ...base, days: [5], time: '10:00', zone: 'utc' }, mon)!.toISOString() === '2026-11-28T10:00:00.000Z', 'Saturday reminder');
  ok(weeklyTriggers({ ...base, days: [], time: '12:00', zone: 'utc' }, mon).length === 7 && weeklyTriggers({ ...base, days: [2, 4], time: '12:00', zone: 'utc' }, mon).length === 2, 'one weekly trigger per chosen day');
  // Clock changes: a daily local reminder keeps all 7 days across the spring and autumn changes.
  for (const ref of [new Date(2026, 2, 26), new Date(2026, 9, 22)]) ok(weeklyTriggers({ ...base, days: [], time: '07:30', zone: 'local' }, ref).length === 7, `local daily reminder keeps 7 days around ${ref.toDateString()}`);
  ok(weeklyTriggers({ ...base, days: [0], time: '07:30', zone: 'local' })[0]!.weekday === 2, 'local Monday reminder maps to weekday 2');
  ok(normalizeTime('7:05') === '07:05' && normalizeTime('24:00') === null && normalizeTime('ab') === null, 'reminder time validation');
  ok(describeDays([]) === 'Every day' && describeDays([5, 6]) === 'Weekends' && describeDays([0, 2]) === 'Mon, Wed', 'reminder day labels');
}

// Skill value grids and source-note cleanup
{
  const sel = parseTierText(seed.heroes.find((h) => h.name === 'Selantia')!.marchSkills[1]!.description)!;
  ok(currentTier(sel, 5, 1) === 30 && currentTier(sel, 5, 8) === 250 && currentTier(sel, 6, 8) === 350 && currentTier(sel, 6, 2) === null, 'skill grid: Selantia values by stars and enhancement');
  ok(currentTier(parseTierText(seed.heroes[0]!.marchSkills[0]!.description)!, 5, 8) === 500, 'skill grid: main troop skill stays 500% at +8');
  const withNumbers = seed.heroes.flatMap((h) => h.marchSkills).filter((m) => /\d\/\d|\d% at/.test(m.description));
  ok(withNumbers.every((m) => parseTierText(m.description)), 'every skill with per-level numbers can be shown as a grid');
  ok(cleanSourceNotes('In-game. +4% at +2 (in-game). Values as shown in-game at +5.') === '+4% at +2.', 'source notes removed from display text');
}

// Global search
ok(searchEverything('boyd', seed.events)[0]?.title === 'Boyd' && searchEverything('oblivion', seed.events)[0]?.kind === 'Event' && searchEverything('iron claw', seed.events)[0]?.kind === 'Curio' && searchEverything('x', seed.events).length === 0, 'global search finds heroes, events and curios');

// Every event with rules has a Rules tab (at least one line that is not a points table or reward list).
{
  const missing = seed.events.filter((e) => e.rules.length && !e.rules.some(isRuleLine)).map((e) => e.name);
  ok(!missing.length, `every event has a Rules tab${missing.length ? ': missing ' + missing.join(', ') : ''}`);
}

// Hive migration never drops pieces
{
  const base = newHive('Stray test');
  const hall = base.ref;
  const outs = Array.from({ length: MAX_OUTPOSTS + 2 }, (_, i) => ({ id: `o${i}`, kind: 'outpost', col: hall.col + 30 + i * 3, row: hall.row + 30, size: 2 }));
  const raw = { ...base, pieces: [...outs, { id: 'w1', kind: 'warehouse', col: hall.col + 30, row: hall.row + 40, size: 2 }, { id: 'b1', kind: 'blocked', col: hall.col + 31, row: hall.row + 40, size: 1 }] };
  const m1 = migrateHive(raw);
  const total = (h: { pieces: unknown[]; stray?: unknown[] }) => h.pieces.length + (h.stray?.length ?? 0);
  ok(total(m1) === raw.pieces.length, 'hive migration: every piece is either placed or kept aside');
  ok((m1.stray ?? []).length === 2 && m1.stray!.every((p) => p.kind === 'outpost' && /outposts fit/.test(p.reason)), 'hive migration: outposts over the limit are kept aside with the reason');
  ok(m1.pieces.some((p) => p.id === 'w1') && m1.pieces.some((p) => p.id === 'b1'), 'hive migration: a warehouse overlapping a blocked tile is moved next to it, not lost');
  const m2 = migrateHive(JSON.parse(JSON.stringify(m1)));
  ok(total(m2) === total(m1) && (m2.stray ?? []).length === 2 && JSON.stringify(m2.pieces.map((p) => [p.id, p.col, p.row]).sort()) === JSON.stringify(m1.pieces.map((p) => [p.id, p.col, p.row]).sort()), 'hive migration run again: nothing moves, nothing duplicates');
  const s0 = m2.stray![0]!;
  const freed = { ...m2, pieces: m2.pieces.filter((p) => p.id !== 'o0') };
  const placed = putPiece(freed, { ...s0, col: hall.col - 40, row: hall.row - 40 });
  ok(!!placed && placed.pieces.some((p) => p.id === s0.id) && !placed.stray!.some((p) => p.id === s0.id), 'placing a waiting piece moves it from the waiting list onto the map');
  ok(removeStray(m2, s0.id).stray!.length === 1, 'a waiting piece can be removed by the player');
  ok((importCode(exportCode(m2), 'x').stray ?? []).length === 2, 'waiting pieces travel in hive share codes');
  const tiny = migrateHive({ cols: 4, rows: 4, pieces: [{ kind: 'blocked', col: 0, row: 0 }, { kind: 'warehouse', col: 0, row: 0 }], ref: { col: 0, row: 0, x: 0, y: 0 } });
  ok(tiny.pieces.length + (tiny.stray?.length ?? 0) === 2, 'old small plan: blocked tile and warehouse both survive');
  const b1 = m1.pieces.find((p) => p.id === 'b1')!;
  const rep = (m1.moved ?? []).find((m) => m.id === 'b1');
  ok(!!rep && rep.from.col === hall.col + 31 && rep.from.row === hall.row + 40 && rep.to.col === b1.col && rep.to.row === b1.row, 'hive migration: a moved piece is reported with where it was and where it went');
  ok((m1.moved ?? []).length === 1, 'hive migration: pieces that stayed put are not reported');
  ok(JSON.stringify(m2.moved) === JSON.stringify(m1.moved), 'hive migration run again: the moves report is kept, not doubled');
  ok(!clearMoved(m2).moved, 'the moves report can be dismissed');
  const many = Array.from({ length: 400 }, (_, i) => ({ id: `s${i}`, kind: 'outpost', col: 1, row: 1, size: 2, reason: 'no free space nearby' }));
  ok((migrateHive({ ...base, stray: many }).stray ?? []).length === 400, 'hive migration: a long waiting list is never cut short');
  // An old fixed-size plan: its waiting pieces get the same tile conversion as its placed pieces.
  const oldPlan = { cols: 10, rows: 10, ref: { col: 0, row: 0, x: 500, y: 500 }, pieces: [{ id: 'k1', kind: 'gather', col: 2, row: 2 }], stray: [{ id: 'k2', kind: 'gather', col: 2, row: 2, reason: 'no free space nearby' }] };
  const conv = migrateHive(oldPlan);
  const k1 = conv.pieces.find((p) => p.id === 'k1')!, k2 = conv.stray!.find((p) => p.id === 'k2')!;
  ok(k1.col === k2.col && k1.row === k2.row, 'old plan: waiting pieces keep the same place on the world map as placed ones');
}

// Search: tools, short forms, typos and exact links
{
  const tools = [{ label: 'Equipment', sub: 'Gear, runes, totems and holystones', href: '/progression?view=Equipment', keys: 'gear rune totem essence' }];
  ok(searchEverything('essence', [], 40, { tools }).some((r) => r.kind === 'Tool'), 'search finds tools by their keywords');
  ok(searchEverything('equipmnet', [], 40, { tools }).some((r) => r.title === 'Equipment'), 'search allows a small typo');
  const g = searchEverything('VIP Privileges', [], 40).find((r) => r.kind === 'Guide');
  ok(!!g && g.href.includes('guide=vip'), 'a guide result opens that guide');
  const shopHit = searchEverything(seed.shops[0]!.items[0]!.name, [], 40).find((r) => r.kind === 'Shop item');
  ok(!!shopHit && shopHit.href.includes(`shop=${seed.shops[0]!.id}`), 'a shop item result opens its shop');
}

// Hive relocation instructions
{
  const h0 = newHive('Reloc');
  const h1 = putPiece(putPiece(h0, { kind: 'member', col: h0.ref.col + 40, row: h0.ref.row + 40, name: 'Zed' })!, { kind: 'member', col: h0.ref.col + 44, row: h0.ref.row + 40, name: 'amy' })!;
  const rows = relocationRows(h1);
  const c = coordsOf(h1, h0.ref.col + 40, h0.ref.row + 40);
  ok(rows[0]!.name === 'amy' && rows[1]!.name === 'Zed' && rows[1]!.x === c.x && rows[1]!.y === c.y, 'relocation list: members by name with their in-game X:Y');
  ok(relocationText(h1).includes(`Zed → X:${c.x} Y:${c.y}`), 'relocation message lists each member and where to move');
}

// Recommended march
{
  const H = (n: string) => seed.heroes.find((h) => h.name === n)!;
  const e = (stars: number, level: number, enhancement: number) => ({ stars, level, enhancement, bond: 1 });
  const civil = seed.heroes.find((h) => h.unitType === 'Civil')!;
  const r: Record<string, ReturnType<typeof e>> = {
    [H('Boyd').id]: e(5, 320, 6), [H('Tania').id]: e(5, 300, 5), [H('Ysera').id]: e(4, 200, 5), [H('Christina').id]: e(4, 200, 5),
    [H('Selantia').id]: e(5, 150, 5), [H('Sodoma').id]: e(5, 140, 3), [H('Freya').id]: e(5, 140, 5), [civil.id]: e(5, 300, 8),
  };
  const adv = recommendMarch(seed.heroes, r, 'Cavalry', 'advanced');
  ok(adv.picks.length === 5 && adv.picks.filter((p) => p.hero.unitType === 'Cavalry').length === 4 && adv.picks.some((p) => p.hero.name === 'Selantia' && p.role === 'hybrid'), 'advanced Cavalry march: 4 Cavalry + Selantia as hybrid');
  ok(['Boyd', 'Tania', 'Ysera', 'Christina'].every((n) => adv.picks.some((p) => p.hero.name === n)) && !adv.picks.some((p) => p.hero.name === 'Sodoma'), 'advanced Cavalry core: 4-star +5 heroes beat a 5-star +3');
  ok(!adv.picks.some((p) => p.hero.id === civil.id) && !recommendMarch(seed.heroes, r, 'Infantry', 'beginner').picks.some((p) => p.hero.id === civil.id), 'civil heroes are never in a march');
  const lowSel = recommendMarch(seed.heroes, { ...r, [H('Selantia').id]: e(5, 20, 5) }, 'Cavalry', 'advanced');
  ok(lowSel.picks.find((p) => p.role !== 'core')?.hero.name === 'Selantia' && lowSel.notes.some((n) => /Level up Selantia/.test(n)), 'underleveled hybrid is still used, with a level-up note');
  const inf = recommendMarch(seed.heroes, { [H('Apan').id]: e(5, 1, 0), [H('Kujo Mamoru').id]: e(5, 60, 2), [H('Rodriguez').id]: e(5, 1, 0), [H('Wallace').id]: e(4, 70, 1), [H('Dolly').id]: e(4, 70, 1), [H('Tutanhet').id]: e(5, 70, 0) }, 'Infantry', 'advanced');
  ok(!inf.picks.some((p) => p.hero.name === 'Dolly') && inf.picks.some((p) => p.hero.name === 'Tutanhet' && p.role === 'troop-buffer'), 'Infantry fifth: Tutanhet (Troop ATK), never Dolly (Archer-only stats)');
  const sodomaVs = recommendMarch(seed.heroes, { [H('Sodoma').id]: e(5, 140, 5), [H('Tania').id]: e(5, 140, 5) }, 'Cavalry', 'beginner').picks;
  ok(sodomaVs[0]?.hero.name === 'Tania' && sodomaVs[1]?.hero.name === 'Sodoma', 'Cavalry ATK hero ranks above all-troop Sodoma at the same enhancement; Sodoma still used');
  const beg = recommendMarch(seed.heroes, r, 'Cavalry', 'beginner');
  ok(beg.picks.filter((p) => p.hero.unitType === 'Cavalry').length === 5, 'beginner march: five of the chosen type');
  {
    const cav = seed.heroes.filter((h) => h.unitType === 'Cavalry');
    const five = cav.find((h) => h.rarity === 5)!;
    const three = cav.filter((h) => h.rarity === 3).slice(0, 1);
    const rr: Record<string, RosterEntry> = {};
    for (const h of cav.filter((h) => h.id !== five.id && h.rarity !== 3).slice(0, 4)) rr[h.id] = { stars: Math.max(4, h.rarity), enhancement: 5, level: 200 } as RosterEntry;
    rr[five.id] = { stars: 5, enhancement: 4, level: 310 } as RosterEntry;
    for (const h of three) rr[h.id] = { stars: 3, enhancement: 5, level: 130 } as RosterEntry;
    const m = recommendMarch(seed.heroes, rr, 'Cavalry', 'beginner');
    ok(three.length === 1 && m.picks.some((p) => p.hero.id === three[0]!.id) && !m.picks.some((p) => p.hero.id === five.id), 'march: a 3★ +5 hero is picked before a 5★ +4 hero');
  }
  const three = seed.heroes.find((h) => h.rarity === 3 && h.unitType === 'Archer')!;
  const five = seed.heroes.find((h) => h.rarity === 5 && h.unitType === 'Archer' && h.id !== H('Freya').id)!;
  const rank = recommendMarch(seed.heroes, { [three.id]: e(3, 100, 5), [five.id]: e(5, 100, 2) }, 'Archer', 'beginner').picks;
  ok(rank[0]?.hero.id === three.id, 'enhancement first: a 3-star +5 ranks above a 5-star +2');
  const four = seed.heroes.find((h) => h.rarity === 4 && h.unitType === 'Archer')!;
  const tie = recommendMarch(seed.heroes, { [four.id]: e(4, 100, 3), [five.id]: e(5, 100, 3) }, 'Archer', 'beginner').picks;
  ok(tie[0]?.hero.id === five.id, 'same enhancement: the higher-star hero ranks first');
  {
    // Tips: 3★/4★ heroes below +5 that are in the march or would get in at +5; never 5★ heroes or ones already +5.
    const rt = { [H('Boyd').id]: e(5, 320, 6), [H('Tania').id]: e(5, 300, 3), [H('Ysera').id]: e(4, 200, 4), [H('Christina').id]: e(4, 200, 5), [H('Hannah').id]: e(3, 130, 2), [H('Selantia').id]: e(5, 150, 4) };
    const tips = marchTips(seed.heroes, rt, 'Cavalry', 'advanced');
    ok(tips.map((x) => x.hero.name).join() === 'Ysera,Hannah', 'march tips: only the 3★/4★ heroes below +5');
    const y = tips[0]!, hn = tips[1]!;
    ok(y.inMarch && y.replaces === null && y.shards === 75 && y.mainFrom === 300 && y.atk.length === 1 && y.atk[0]!.from === 40 && y.atk[0]!.to === 50, 'march tip: +4 → +5 costs 75 shards, troop skill 300% and Cavalry ATK 40% → 50%');
    ok(!hn.inMarch && hn.replaces?.name === 'Tania' && hn.shards === 160, 'march tip: a hero outside the march names who it replaces');
    const full = { ...rt, [H('Tania').id]: e(5, 300, 5), [H('Ysera').id]: e(4, 200, 5) };
    ok(marchTips(seed.heroes, full, 'Cavalry', 'advanced').length === 0, 'march tips: none when the march is already +5');
    ok(marchTips(seed.heroes, {}, 'Cavalry', 'advanced').length === 0, 'march tips: none without heroes');
    const over = marchTips(seed.heroes, { ...full, [H('Tania').id]: e(5, 300, 4), [H('Capos').id]: e(4, 100, 5), [H('Hannah').id]: e(3, 71, 4) }, 'Cavalry', 'beginner').find((x) => x.hero.name === 'Hannah');
    ok(over?.replaces?.name === 'Tania' && over.shards === 75, 'march tip: a 3★ taken to +5 beats a 5★ +4');
    const den = denMarches(seed.heroes, { ...full, [H('Apan').id]: e(5, 100, 2), [civil.id]: e(5, 300, 8) });
    ok(den.map((m) => m.type).join() === 'Cavalry,Infantry' && den[0]!.total > den[1]!.total && denMarches(seed.heroes, {}).length === 0, 'den marches: strongest first, only troop types the player has');
    ok(den[0]!.total === 2300 && den[0]!.same === 2000, 'den marches: the hybrid counts five troop skills, five of one type only four');
    const pair = marchTips(seed.heroes, { [H('Boyd').id]: e(5, 320, 6), [H('Tania').id]: e(5, 300, 4), [H('Selantia').id]: e(5, 150, 5), [H('Christina').id]: e(4, 200, 5), [H('Ysera').id]: e(4, 132, 3), [H('Hannah').id]: e(3, 71, 2), [H('Sodoma').id]: e(5, 140, 2) }, 'Cavalry', 'beginner');
    ok(pair.length === 2 && pair.every((x) => !pair.some((y) => y.hero.id === x.replaces?.id)), 'march tips never replace a hero another tip says to raise');
  }
  const two = seed.heroes.find((h) => h.rarity === 2 && h.unitType === 'Cavalry');
  if (two) { const b = recommendMarch(seed.heroes, { [two.id]: e(2, 100, 5), [H('Boyd').id]: e(5, 100, 4) }, 'Cavalry', 'beginner').picks; ok(b[0]?.hero.name === 'Boyd', 'a 5-star +4 ranks above a 2-star +5'); }
  const same = seed.heroes.filter((h) => h.rarity === 5 && h.unitType === 'Archer').slice(0, 2);
  const rank5 = recommendMarch(seed.heroes, { [same[0]!.id]: e(5, 100, 2), [same[1]!.id]: e(5, 100, 5) }, 'Archer', 'beginner').picks;
  ok(rank5[0]?.hero.id === same[1]!.id, 'same stars: +5 ranks first');
}

// Hive planner (tiles: castles and outposts 2x2, fort and gate 3x3)
{
  ok(newHive('w').world === true && newHive('w').cols === 440 && coordsOf(newHive('w'), 220, 220).x === 267, 'new plans are the whole map, centred on the Hall');
  // Forest corners checked in game: the first buildable tiles past each corner, with forest one step in.
  ok([[267, 575, 267, 573], [267, 491, 267, 493], [309, 533, 307, 533], [225, 533, 227, 533]].every(([x, y, ix, iy]) => zoneOf(x!, y!) === 'Outer realm' && zoneOf(ix!, iy!) === 'Forest ring'), 'forest corners match the game');
  let h = putPiece(smallHive('t', 'Test', 24, 24), { kind: 'fort', col: 11, row: 11 })!;
  h = { ...h, ref: { col: 0, row: 22, x: 252, y: 506 } };
  ok(coordsOf(h, 0, 22).x === 252 && coordsOf(h, 2, 22).x === 254 && coordsOf(h, 0, 20).y === 504, 'tile coords: neighbouring castles 2 apart (Y down)');
  ok(coordsOf({ ...h, yDown: false }, 0, 20).y === 508, 'tile coords with Y going up');
  h = putPiece(h, { kind: 'member', col: 4, row: 6, name: '  Crisa ' })!;
  ok(!!h && h.pieces.some((p) => p.name === 'Crisa' && p.size === 2), 'member castle is 2x2');
  ok(h.pieces.some((p) => p.kind === 'fort' && p.size === 3) && putPiece(h, { kind: 'member', col: 12, row: 12, name: 'InFort' }) === null, 'fort is 3x3');
  ok(putPiece(h, { kind: 'member', col: 5, row: 7, name: 'Overlap' }) === null && putPiece(h, { kind: 'member', col: 23, row: 0, name: 'Edge' }) === null, 'overlaps and off-plan placements rejected');
  ok(!!putPiece(h, { kind: 'outpost', col: 6, row: 6 }) && pieceAt(h, 5, 7)?.name === 'Crisa', 'outpost fits in a single tile next to a castle');
  h = { ...h, members: parseMembers('Crisa\nSemiX, ~-Ice-~\ncrisa') };
  ok(h.members.length === 3 && unplaced(h).join() === 'SemiX,~-Ice-~', 'member list dedupes and tracks placed names');
  const coloured = putPiece({ ...h, legend: { ...h.legend, green: 'Farms' } }, { kind: 'member', col: 0, row: 0, name: 'FarmA', color: 'green' })!;
  const back = importCode('shared: ' + exportCode(coloured), 'n');
  const xy = (hv: typeof h, n: string) => { const q = hv.pieces.find((p) => p.name === n)!; const c = coordsOf(hv, q.col, q.row); return c.x + ':' + c.y; };
  ok(xy(back, 'Crisa') === xy(coloured, 'Crisa') && back.world === true && back.pieces.find((p) => p.name === 'FarmA')?.color === 'green' && back.legend.green === 'Farms' && back.members.length === 3 && back.pieces.filter((p) => p.kind === 'fort').length === 1, 'hive share code round-trips');
  ok(resize(h, 5, 5).pieces.every((p) => p.col + p.size <= 5) && resize(h, 99, 1).cols === 60 && resize(h, 1, 1).rows === 2, 'hive resize clamps and drops pieces outside');
  const firstNames = { gold: 'R4 / R5', red: 'My leaders', orange: 'Fighter', purple: 'Support', pink: 'Ally / guest' };
  ok(normalizeLegend({ ...newHive('n', 'n').legend, purple: 'Support', red: 'Rally leader' }).purple === 'Support', 'a name the player chose stays, even if the first version used it');
  ok(normalizeLegend(firstNames).gold === 'Alliance member' && normalizeLegend(firstNames).red === 'My leaders' && normalizeLegend({ red: 'My leaders' }).red === 'My leaders', 'old default labels upgrade; custom labels kept');
  { const o = putPiece(newHive('o'), { kind: 'outpost', col: 4, row: 4 })!; ok(o.pieces[0]!.size === 2 && pieceAt(o, 5, 5)?.kind === 'outpost' && !pieceAt(o, 6, 4), 'outposts cover 2x2 tiles'); }
  { let w = newHive('w'); const hw = tileOf(w, 267, 533); const c = Math.round(hw.col) + 26, r = Math.round(hw.row); w = putPiece(w, { kind: 'member', col: c + 1, row: r, name: 'Z' })!;
    const saved = JSON.parse(JSON.stringify(w)); saved.pieces.push({ id: 'op', kind: 'outpost', col: c, row: r, size: 1 });
    const m = migrateHive(saved); const o2 = m.pieces.find((p) => p.kind === 'outpost'); const z = m.pieces.find((p) => p.name === 'Z');
    ok(!!o2 && o2.size === 2 && !!z && z.col === c + 1 && z.row === r && Math.hypot(o2.col - c, o2.row - r) <= 3, 'saved 1x1 outposts grow to 2x2 nearby, castles stay put'); }
  { // Nothing in the forest or lake: by hand, by moving, by auto layout, or from old saved plans.
    const w = newHive('f'); const hall = tileOf(w, 267, 533); const hc = Math.round(hall.col), hr = Math.round(hall.row);
    ok(!putPiece(w, { kind: 'member', col: hc + 20, row: hr + 5, name: 'Edge' }) && !!putPiece(w, { kind: 'member', col: hc + 21, row: hr + 5, name: 'Grass' }) && !putPiece(w, { kind: 'outpost', col: hc, row: hr }), 'nothing can be placed on forest or lake tiles');
    const lay = autoLayout(w, { col0: hc + 5, row0: hc - 5 + (hr - hc), col1: hc + 45, row1: hr + 35 }, 'all');
    const inF = (p: { col: number; row: number; size: number }) => p.col - hc <= 20 && p.col + p.size - 1 - hc >= -20 && p.row - hr <= 20 && p.row + p.size - 1 - hr >= -20;
    ok(lay.ok && lay.hive.pieces.length > 10 && !lay.hive.pieces.some(inF), 'auto layout next to the forest keeps every piece out of it');
    { const g = outpostAreas(lay.hive); let f = 0; for (const a of g) for (let c = a.col0; c <= a.col1; c++) for (let r = a.row0; r <= a.row1; r++) if (inForest(lay.hive, c, r, 1)) f++;
      // A castle may sit half inside green when space is tight, never less.
      const gs = new Set<number>(); for (const a of g) for (let c = a.col0; c <= a.col1; c++) for (let r = a.row0; r <= a.row1; r++) gs.add(c * 1000 + r);
      const out = lay.hive.pieces.filter((p) => p.kind === 'member' && [0, 1].flatMap((i) => [0, 1].map((j) => gs.has((p.col + i) * 1000 + p.row + j))).filter(Boolean).length < 2).length;
      ok(f === 0 && out === 0, `auto layout beside the forest: green territory stops at the forest edge and covers every castle at least half (forest tiles ${f}, outside ${out})`); }
    const saved = JSON.parse(JSON.stringify(w)); saved.pieces = [{ id: 'old', kind: 'member', col: hc + 10, row: hr + 10, size: 2, name: 'Lost' }];
    const mv = migrateHive(saved).pieces.find((p) => p.name === 'Lost');
    ok(!!mv && !inF(mv), 'a castle saved in the forest moves out to the grass, not lost');
    let agree = true; for (let c = hc - 30; c <= hc + 30; c++) for (let r = hr - 30; r <= hr + 30; r++) { const g = coordsOf(w, c, r); if (inForest(w, c, r, 1) !== (zoneOf(g.x, g.y) !== 'Outer realm')) agree = false; }
    ok(agree, 'forest tiles match the in-game forest edges tile for tile');
    // Outposts right beside the forest, on each side and at a corner: the green territory stops at the forest edge.
    let clean = true;
    for (const [c, r] of [[hc + 21, hr], [hc - 23, hr], [hc, hr + 21], [hc, hr - 23], [hc + 21, hr + 21]] as [number, number][]) {
      const wo = putPiece(w, { kind: 'outpost', col: c, row: r }); if (!wo) { clean = false; continue; }
      for (const a of outpostAreas(wo)) for (let x = a.col0; x <= a.col1; x++) for (let y = a.row0; y <= a.row1; y++) if (inForest(wo, x, y, 1)) clean = false;
    }
    ok(clean, 'outpost territory never reaches into the forest');
  }
  const hp = h;
  const op = outpostAreas(putPiece(hp, { kind: 'outpost', col: 16, row: 16 })!)[0]!;
  ok(!putPiece([1,2,3,4,5].reduce((x, i) => putPiece(x, { kind: 'outpost', col: i * 3, row: 0 })!, hp), { kind: 'outpost', col: 20, row: 20 }), 'at most 5 outposts');
  ok(op.col0 === 12 && op.col1 === 21 && op.row0 === 12 && op.row1 === 21, 'outpost territory: 10x10 tiles around the outpost');
  // First-version plans (one square = one castle) convert to tiles.
  const v1 = migrateHive({ id: 'old', name: 'Old', cols: 2, rows: 2, cells: [{ kind: 'member', name: 'A', color: 'gold' }, { kind: 'marker' }, { kind: 'fort' }, { kind: 'blocked' }], ref: { col: 0, row: 1, x: 252, y: 506 }, yDown: true, members: [], legend: {} });
  ok(v1.world === true && v1.pieces.find((p) => p.name === 'A')?.size === 2 && zoneOf(...Object.values(coordsOf(v1, v1.pieces.find((p) => p.name === 'A')!.col, v1.pieces.find((p) => p.name === 'A')!.row)) as [number, number]) === 'Outer realm' && v1.pieces.some((p) => p.kind === 'outpost') && v1.pieces.find((p) => p.kind === 'fort')?.size === 3, 'first-version plans convert to tiles (old Fort kept as 3x3; anything touching the forest moves out)');
  const oldFort = migrateHive({ v: 2, id: 'f', name: 'F', cols: 24, rows: 24, pieces: [{ kind: 'fort', col: 11, row: 11 }, { kind: 'member', col: 13, row: 11, name: 'Next' }], ref: { col: 0, row: 0, x: 0, y: 0 } });
  ok(oldFort.pieces.some((p) => p.kind === 'fort' && p.size === 3) && oldFort.pieces.some((p) => p.name === 'Next'), 'saved 2x2 Fort becomes 3x3 without losing castles');
  const fromV1 = importCode('FCHIVE1:' + JSON.stringify({ n: 'X', c: 2, r: 1, g: 'mF', m: { 0: 'Bob' }, ref: { col: 0, row: 0, x: 260, y: 560 } }), 'z');
  const bob = fromV1.pieces.find((p) => p.name === 'Bob'), ft = fromV1.pieces.find((p) => p.kind === 'fort');
  ok(!!bob && !!ft && coordsOf(fromV1, ft.col, ft.row).x - coordsOf(fromV1, bob.col, bob.row).x === 2, 'old share codes still import');
  let threw = false; try { importCode('hello', 'x'); } catch { threw = true; }
  ok(threw, 'invalid hive code rejected');
}

// Alliance-chosen event times
{
  const gate = seed.events.find((e) => e.id === 'infernal-gate')!;
  const tue = new Date(Date.UTC(2026, 10, 24, 8, 0)); // Tuesday 08:00 UTC
  const a0 = { aceLordAnchorWeek: 0, rotationAnchorWeek: 0 };
  const fixed = cleanAllianceTime({ time: '19:00', zone: 'utc', anchorWeek: anchorFor(tue, 'A') })!;
  const s1 = upcomingStarts(gate, fixed, tue, a0, 14);
  ok(s1[0]!.toISOString() === '2026-11-24T19:00:00.000Z' && s1[1]!.toISOString() === '2026-11-27T19:00:00.000Z', 'alliance time on event days (Tue, Fri)');
  const alt = cleanAllianceTime({ time: '19:00', altTime: '21:00', zone: 'utc', anchorWeek: anchorFor(tue, 'A') })!;
  const nextWeek = new Date(tue.getTime() + 7 * 86_400_000);
  ok(timeForWeek(alt, tue) === '19:00' && timeForWeek(alt, nextWeek) === '21:00', 'alternating weekly times');
  ok(upcomingStarts(gate, alt, tue, a0, 14).slice(0, 4).map((d) => d.toISOString().slice(11, 16)).join() === '19:00,19:00,21:00,21:00', 'alternating times across two weeks');
  const thisWeekB = cleanAllianceTime({ time: '19:00', altTime: '21:00', zone: 'utc', anchorWeek: anchorFor(tue, 'B') })!;
  ok(timeForWeek(thisWeekB, tue) === '21:00', 'choose which time applies this week');
  // Events that run every second week swap per run, whichever time is chosen for the next run and whether this is a run week or not.
  const scourge = seed.events.find((e) => e.id === 'undead-scourge')!;
  const every = runEvery(scourge);
  ok(every === 2 && runEvery(gate) === 1, 'how often an event runs');
  // An alliance picking its own days changes the days, not the weeks; swapping counts from the next run at the chosen time.
  const allWeeks = cleanAllianceTime({ time: '19:00', zone: 'utc', anchorWeek: 0 })!;
  const thu = upcomingStarts(scourge, { ...allWeeks, days: ['Thu'] }, tue, a0, 56);
  ok(thu.length === 4 && thu.every((d) => isEventOn(scourge, d, a0)), 'own days keep to the weeks the event runs');
  for (const offset of [0, 1, 2, 3, 5, 8, 13]) for (const days of [undefined, ['Thu'] as const, ['Tue', 'Wed'] as const]) for (const slot of ['A', 'B'] as const) {
    const at0 = new Date(tue.getTime() + offset * 86_400_000 + 20 * 3_600_000), base = { time: '18:00', altTime: '19:00', zone: 'utc' as const, days: days ? [...days] : undefined };
    const first = swapDay(scourge, { ...base, time: slot === 'A' ? '18:00' : '19:00', altTime: undefined, anchorWeek: 0 }, at0, a0);
    const at = cleanAllianceTime({ ...base, anchorWeek: anchorFor(first, slot, runEvery(scourge)) })!;
    const want = slot === 'A' ? '18:00' : '19:00';
    ok(timeNow(scourge, at, at0, a0) === want && upcomingStarts(scourge, at, at0, a0)[0]!.toISOString().slice(11, 16) === want, `the time picked for the next run is the next start (day ${offset}, ${days ?? 'usual'}, ${slot})`);
  }
  ok(pastExpiry('Expires December 03rd', '2026-11-28', new Date('2026-12-26')) && !pastExpiry('Expires December 28th', '2026-12-20', new Date('2026-12-26')) && !pastExpiry('Expires January 05th', '2026-12-20', new Date('2027-01-05T20:00:00Z')) && pastExpiry('Expires January 05th', '2026-12-20', new Date('2027-01-06T01:00:00Z')) && !pastExpiry('50 gems', '2026-12-20', new Date()), 'codes whose noted last day has passed');
  for (const from of [tue, nextWeek]) for (const slot of ['A', 'B'] as const) {
    const first = upcomingStarts(scourge, cleanAllianceTime({ time: '23:59', zone: 'utc', anchorWeek: 0 })!, from, a0)[0]!;
    const two = cleanAllianceTime({ time: '19:00', altTime: '21:00', zone: 'utc', anchorWeek: anchorFor(first, slot, every) })!;
    const byWeek = upcomingStarts(scourge, two, from, a0, 56).filter((d) => d.getUTCDay() === 2).map((d) => d.getUTCHours());
    ok(byWeek.slice(0, 4).join() === (slot === 'A' ? '19,21,19,21' : '21,19,21,19') && currentSlot(two, first, every) === slot, `an every-second-week event swaps each run (${slot})`);
  }
  // Local times stay inside the game (UTC) day, on both sides of the world.
  const tzBefore = process.env.TZ;
  for (const [tz, time] of [['America/Los_Angeles', '19:00'], ['America/New_York', '22:00'], ['Asia/Tokyo', '03:00'], ['Europe/London', '19:00'], ['Pacific/Auckland', '08:00']] as const) {
    process.env.TZ = tz;
    const got = upcomingStarts(gate, cleanAllianceTime({ time, zone: 'local', anchorWeek: 0 })!, tue, a0, 20);
    ok(got.length >= 5 && got.every((d) => ['Tue', 'Fri'].includes(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()]!) && `${String(d.getHours()).padStart(2, '0')}:00` === time), `local time on the right game day (${tz})`);
  }
  if (tzBefore === undefined) delete process.env.TZ; else process.env.TZ = tzBefore;
  const ownDays = cleanAllianceTime({ time: '19:00', zone: 'utc', anchorWeek: 0, days: ['Wed', 'Sat'] })!;
  ok(upcomingStarts(gate, ownDays, tue, a0, 7).map((d) => d.getUTCDay()).join() === '3,6', 'alliance can choose its own days');
  const planDay = new Date(tue.getTime() + 2 * 864e5).toISOString().slice(0, 10);
  const planned = cleanAllianceTime({ time: '19:00', zone: 'utc', anchorWeek: anchorFor(tue, 'A'), date: planDay, dateTime: '20:30' })!;
  const ps = upcomingStarts(gate, planned, tue, a0, 7).map((d) => d.toISOString().slice(0, 16));
  ok(ps.includes(`${planDay}T20:30`), 'planned date and time is scheduled');
  const rowsT = todayEventRows(seed.events, new Date(Date.UTC(2026, 10, 24, 20, 0)), a0, { 'infernal-gate': cleanAllianceTime({ time: '19:30', zone: 'utc', anchorWeek: 0 })! });
  const gateRow = rowsT.find((r) => r.ev.id === 'infernal-gate');
  const order = { live: 0, upcoming: 1, ended: 2 } as const;
  ok(!!gateRow && gateRow.allianceTime && gateRow.start.toISOString().slice(11, 16) === '19:30' && rowsT.every((r, i) => i === 0 || order[rowsT[i - 1]!.status] <= order[r.status]), "today's events: alliance time used; live first, then upcoming, then ended");
  // Overnight runs stay live after midnight UTC (Conquest of Lords Sat 12:00 to Sun 10:00; Realm Expedition Sat 10:00 to Sun 10:00).
  for (const id of ['conquest-of-lords', 'realm-expedition']) {
    const ev = seed.events.find((e) => e.id === id)!;
    let sat = Date.UTC(2026, 10, 21, 12);
    while (!eventsOn([ev], new Date(sat), a0).length) sat += 7 * 864e5;
    const sun1 = new Date(sat - 12 * 36e5 + 864e5 + 36e5);
    const r = todayEventRows([ev], sun1, a0, {})[0];
    ok(!!r && r.status === 'live' && r.end.getUTCHours() === 10 && r.end.getUTCDay() === 0, `${id}: still live on Sunday 01:00 UTC`);
    const r2 = todayEventRows([ev], new Date(sun1.getTime() + 10 * 36e5), a0, {})[0];
    ok(!r2 || r2.status === 'ended', `${id}: over on Sunday 11:00 UTC`);
    const nr = nextRun(ev, sun1, a0, {});
    ok(!!nr && nr.status === 'live' && nr.start.getUTCDay() === 6, `${id}: countdown keeps the current run`);
  }
  ok(cleanAllianceTime({ time: '25:00', zone: 'utc', anchorWeek: 0 }) === null && !cleanAllianceTime({ time: '19:00', altTime: '19:00', zone: 'utc', anchorWeek: 0 })!.altTime, 'alliance time validation');
}

// One 4-week picker keeps cycle and rotation consistent
{
  const now = new Date(Date.UTC(2026, 10, 24, 12));
  for (const wk of [1, 2, 3, 4] as const) {
    const w = tWeekIndex(now);
    const rotA = w - (wk - 1);
    const aceA = wk % 2 === 1 ? w : w + 1; // same rule as setCycleWeek in the store
    const next = new Date(now.getTime() + 7 * 86_400_000);
    ok(tRotation(now, rotA) === wk && tCycle(now, aceA) === (wk % 2 === 1 ? 'Ace Lord' : 'Arms Race'), `week ${wk} sets a matching cycle`);
    ok(tRotation(next, rotA) === (wk % 4) + 1 && tCycle(next, aceA) !== tCycle(now, aceA), `week ${wk} rolls over consistently`);
  }
}

// The online data pack must match the bundled data (run `npm run pack` after data changes)
{
  const pack = JSON.parse(readPackFile(new URL('../data-pack/manifest.json', import.meta.url), 'utf8')) as { version: number; packs: unknown };
  ok(JSON.stringify(pack.packs) === JSON.stringify(packContent()), 'data pack is up to date (run npm run pack)');
  const parsed = parseManifest(pack);
  ok(parsed.packs.shops!.length === seed.shops.length && parsed.packs.sophia!.length === seed.sophiaQuestions.length, 'data pack parses, including shops');
}

// Heroes whose skills came from in-game screenshots are recognised (unchecked ones get a warning)
{
  const checked = seed.heroes.filter(skillsCheckedInGame).map((h) => h.id);
  ok(['tania', 'boyd', 'edith', 'sirona', 'claudia', 'gina'].every((id) => checked.includes(id)) && checked.length >= 28, 'in-game checked heroes detected');
  ok(!skillsCheckedInGame({ marchSkills: [{ name: 'x', description: 'wiki text' }], match3Skill: undefined, civilSkills: [] } as never), 'unchecked heroes flagged');
}

// Every hero has the shared main troop skill table, capped at 500% (+5)
ok(seed.heroes.every((h) => h.marchSkills[0]?.name === 'Troop skill' && h.marchSkills.filter((m) => m.name === 'Troop skill').length === 1 && /500% at \+5/.test(h.marchSkills[0]!.description)), 'main troop skill on every hero, once');

// 5★ unlock rules: 1st troop/civil skill on obtaining, 2nd at Lv. 31, 3rd at Lv. 131
{
  const monica = seed.heroes.find((h) => h.id === 'monica')!;
  ok(monica.civilSkills.map((c) => unlockLevelOf(c)).join() === ',31,131', 'Monica: Castle Battle HP on obtaining, DEF Lv. 31, ATK Lv. 131');
  const saya = seed.heroes.find((h) => h.id === 'saya')!;
  ok(saya.civilSkills.find((c) => c.name === 'Free Speedup Time') && unlockLevelOf(saya.civilSkills.find((c) => c.name === 'Free Speedup Time')!) === null && unlockLevelOf(saya.civilSkills.find((c) => c.name === 'Troop Capacity')!) === 131, 'Saya keeps stated levels; remaining slot is on obtaining');
  const lowMonica = civilBonuses(seed.heroes, { monica: { stars: 5, level: 30, enhancement: 8, bond: 1 } });
  ok(lowMonica.filter((b) => b.active).length === 1, 'below Lv. 31 only the first civil skill is active');
  ok(seed.heroes.filter((h) => h.rarity === 5 && h.match3Skill).every((h) => /Lv\. 71/.test(h.match3Skill!.description)), '5★ hero skill unlock levels shown');
  const odell = seed.heroes.find((h) => h.id === 'odell')!;
  ok(odell.civilSkills.map((c) => unlockLevelOf(c)).join() === ',31,131', '4★ Odell: civil skills on obtaining / Lv. 31 / Lv. 131');
  const claudia = seed.heroes.find((h) => h.id === 'claudia')!;
  ok(unlockLevelOf(claudia.civilSkills[0]!) === null && /Lv\. 31/.test(claudia.marchSkills[1]!.description) && /Lv\. 71/.test(claudia.marchSkills[2]!.description), '3★ Claudia: Lv. 31 and Lv. 71 troop unlocks');
  const isa = seed.heroes.find((h) => h.id === 'isabella')!;
  ok(isa.civilSkills.map((c) => unlockLevelOf(c)).join() === ',31,131', '6★ Isabella: passives on obtaining / Lv. 31 / Lv. 131');
}

ok(fmtDur(5 * 3600_000 + 12 * 60_000 + 9_000) === '05:12:09' && fmtDur(2 * 86_400_000 + 3 * 3600_000 + 12 * 60_000 + 9_000) === '2d 03h 12m 09s', 'countdowns of 24h+ show days');

// Troop training calculator
{
  const per = { food: 100, wood: 100, stone: 20, iron: 5, seconds: 10 };
  const r = trainingCost({ count: 1000, perTroop: per, speedPct: 100, costCutPct: 20, capacity: 300 }, 10);
  ok(r.food === 80000 && r.iron === 4000 && r.seconds === 5000 && r.batches === 4 && r.power === 60000, 'training cost, speed, batches and power');
  ok(affordable({ food: 800, wood: 10000, stone: 10000, iron: 10000 }, per, 20) === 10, 'troops affordable limited by the scarcest resource');
  ok(affordable({ food: 0 }, per, 100) === Infinity, 'a 100% cost cut sets no resource limit');
}

// Citadel planner: every level 1-40, boosts on/off, flat cuts
{
  const nb = { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 };
  for (let from = 1; from < 40; from++) {
    const pl = planCitadel(seed.citadelLevels, from, from + 1, {}, nb);
    ok(pl.levels.length === 1 && pl.levels[0]!.level === from + 1, `Citadel ${from} -> ${from + 1} plans one level`);
  }
  const full = planCitadel(seed.citadelLevels, 1, 40, {}, nb);
  ok(full.levels.length === 39 && full.totals.food > 0, 'Citadel 1 -> 40 covers every level');
  const cut = planCitadel(seed.citadelLevels, 20, 21, {}, { ...nb, costReductionPct: 10, flatCut: { food: 1000 } });
  const base = planCitadel(seed.citadelLevels, 20, 21, {}, nb);
  ok(cut.totals.food === Math.max(0, Math.round(base.totals.food * 0.9) - 1000), 'percentage then flat cut per upgrade');
  const offd = planCitadel(seed.citadelLevels, 20, 21, {}, { ...nb, costReductionPct: 10, off: { costReductionPct: true } });
  ok(offd.totals.food === base.totals.food, 'switched-off boosts are ignored');
  ok(planCitadel(seed.citadelLevels, 1, 2, {}, { ...nb, builderGearPct: 100 }).speed === 2, 'speed boosts add up');
}


// Equipment screenshot reader: anchors, piece boxes and reading rules (synthetic words, no real screenshots).
{
  const W = 900; const H = 2000;
  const w = (text: string, x: number, y: number) => ({ text, bbox: { x0: x, y0: y - 15, x1: x + 50, y1: y + 15 } });
  const base = [w('LORD', 150, 115), w('INFO', 260, 115), w('GEAR', 80, 1371), w('RUNE', 270, 1371), w('TOTEM', 450, 1371)];
  const a = findAnchors(base, H)!;
  ok(!!a && Math.abs(a.titleY - 115) < 1 && Math.abs(a.tabsY - 1371) < 1 && findAnchors([w('HERO', 150, 115)], H) === null, 'Lord Info anchors found; other screens rejected');
  const rects = slotRects('gear', a, W);
  const words = [...base, w('+16', rects[0]!.x + 20, rects[0]!.y + rects[0]!.h / 2), w('+8', rects[3]!.x + 20, rects[3]!.y + rects[3]!.h / 2)];
  const reads = combineReads(rects, words, ['+16', null, null, '+9', null, null]);
  ok(reads[0]!.value === 16 && reads[0]!.sure && reads[3]!.value === 9 && !reads[3]!.sure && reads[1]!.value === null && rects.length === 6, 'gear levels read; disagreeing reads marked for checking');
  ok(parsePlus('+1O') === 10 && parsePlus('Lv.43') === null && SCAN_STEPS.length === 16, 'scan parsing and 16 guided steps');
}
