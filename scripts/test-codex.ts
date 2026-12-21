/** Build the Codex: matching, dismissals, snoozes, completion, metadata, image checks and pack validation. */
import assert from 'node:assert/strict';
import { sentState, checkImage, contextual, family, findRequest, varied, dismiss, DISMISS_DAYS, EMPTY_PREFS, forYou, homePick, markSubmitted, matches, mostWanted, openRequests, recentlyCompleted, snooze, statusConfidence, submissionMeta, visible, type CodexRequest } from '../src/lib/codex';
import { CODEX_PACK_VERSION, codexRequests, upgradeTable, dragonExpToLevel } from '../src/data/seed';
import { BOND_IN_GAME } from '../src/data/seed/heroSystems';
import { ENHANCE_CONFIRMED, ENHANCE_MAX } from '../src/data/seed/codexConfirmed';
import { andList, enhanceSteps, groupRuns, missingLevels } from '../src/lib/codexGaps';
import { parseManifest, validateCodexRequest } from '../src/db/ota-parse';
import { splitUnits } from '../src/lib/syncCore';
import { DEVICE_KEYS, PROFILE_KEYS } from '../src/store/useAppStore';
import { validateBackup } from '../src/lib/backupSchema';

const DAY = 86_400_000;
const now = Date.parse('2026-12-14T12:00:00Z');
const base: Omit<CodexRequest, 'id'> = { category: 'Citadel', title: 't', detail: 'd', status: 'verify', priority: 2, where: 'w', capture: ['c'], records: ['citadel'], added: '2026-12-01' };
const r = (id: string, x: Partial<CodexRequest> = {}): CodexRequest => ({ ...base, id, ...x });
let n = 0; const t = (name: string, f: () => void) => { f(); n++; console.log(`ok ${name}`); };

const c35 = r('c35', { match: { citadelMin: 34, citadelMax: 34 }, records: ['citadel:35'], priority: 1 });
const hero7 = r('h7', { category: 'Heroes', match: { heroStarsMin: 6 }, records: ['hero-promotion'] });
const eq = r('eq', { category: 'Equipment', match: { equipLevelMin: 1 }, records: ['gear'] });
const owned = r('own', { category: 'Heroes', match: { heroOwned: 'kaira' }, records: ['hero:kaira'] });
const nomatch = r('open', { priority: 1, records: ['vip'] });
const done = r('done', { status: 'done', completedOn: '2026-12-10', match: { citadelMin: 1 } });
const review = r('rev', { status: 'review', match: { citadelMin: 1 } });
const list = [c35, hero7, eq, owned, nomatch, done, review];

t('matches progression', () => {
  assert.equal(matches(c35, { citadel: 34, heroStars: {} }), true);
  assert.equal(matches(c35, { citadel: 35, heroStars: {} }), false);
  assert.equal(matches(hero7, { heroStars: { a: 5, b: 6 } }), true);
  assert.equal(matches(hero7, { heroStars: { a: 5 } }), false);
  assert.equal(matches(eq, { heroStars: {}, equipMax: 3 }), true);
  assert.equal(matches(owned, { heroStars: { kaira: 3 } }), true);
  assert.equal(matches(owned, { heroStars: {} }), false);
});
t('no castle set up: nothing personal, but every open request can be browsed', () => {
  const blank = { heroStars: {} };
  assert.deepEqual(forYou(list, blank, EMPTY_PREFS, now), []);
  assert.equal(homePick(list, blank, EMPTY_PREFS, now), null);
  assert.deepEqual(openRequests(list).map((x) => x.id).sort(), ['c35', 'eq', 'h7', 'open', 'own', 'rev']);
  assert.deepEqual(mostWanted(list, EMPTY_PREFS, now).map((x) => x.id), ['c35', 'open']);
});
t('active profile decides the Home pick', () => {
  assert.equal(homePick(list, { citadel: 34, heroStars: { x: 6 } }, EMPTY_PREFS, now)?.id, 'c35');
  assert.equal(homePick(list, { citadel: 20, heroStars: { x: 6 } }, EMPTY_PREFS, now)?.id, 'h7');
});
t('dismiss for 7 days, then it comes back; forever stays hidden', () => {
  const p = dismiss(EMPTY_PREFS, 'c35', now);
  assert.equal(visible(c35, p, now + DAY), false);
  assert.equal(visible(c35, p, now + DISMISS_DAYS * DAY + 1), true);
  const f = dismiss(EMPTY_PREFS, 'c35', now, true);
  assert.equal(visible(c35, f, now + 1000 * DAY), false);
});
t('snooze and turning suggestions off hide Home and screen requests', () => {
  const h = { citadel: 34, heroStars: {} };
  assert.equal(homePick(list, h, snooze(EMPTY_PREFS, now), now + DAY), null);
  assert.equal(homePick(list, h, snooze(EMPTY_PREFS, now), now + 8 * DAY)?.id, 'c35');
  const off = { ...EMPTY_PREFS, off: true };
  assert.equal(homePick(list, h, off, now), null);
  assert.equal(contextual(list, ['citadel:35'], off, now), null);
});
t('sent requests stop prompting while awaiting review', () => {
  const p = markSubmitted(EMPTY_PREFS, 'c35', now);
  assert.equal(homePick(list, { citadel: 34, heroStars: {} }, p, now)?.id ?? null, null);
  assert.equal(contextual(list, ['citadel:35'], p, now), null);
});
t('completed and under-review requests disappear; recently completed listed', () => {
  assert.equal(contextual(list, ['citadel'], EMPTY_PREFS, now), null);
  assert.equal(forYou(list, { citadel: 40, heroStars: {} }, EMPTY_PREFS, now).some((x) => x.id === 'done' || x.id === 'rev'), false);
  assert.deepEqual(recentlyCompleted(list, now).map((x) => x.id), ['done']);
});
t('contextual shows one request, only where a gap exists', () => {
  assert.equal(contextual(list, ['hero:kaira', 'hero-promotion'], EMPTY_PREFS, now)?.id, 'h7');
  assert.equal(contextual(list, ['shops'], EMPTY_PREFS, now), null);
  assert.equal(contextual(list, [], EMPTY_PREFS, now), null);
});
t('submission metadata holds only request context', () => {
  const m = submissionMeta(c35, 186, '2.4.0', 'android', now);
  assert.deepEqual(Object.keys(m).sort(), ['category', 'dataVersion', 'date', 'page', 'record', 'request', 'version']);
  assert.equal(m.request, 'c35'); assert.equal(m.record, 'citadel:35'); assert.equal(m.dataVersion, '186'); assert.equal(m.date, '2026-12-14T12:00:00.000Z');
  assert.ok(!JSON.stringify(m).match(/roster|backup|lordName|linkCode|heroIds/i));
});
t('image size and format checks', () => {
  assert.equal(checkImage({ name: 'a.png', size: 1000, mimeType: 'image/png' }), null);
  assert.equal(checkImage({ name: 'a.jpg', size: 1000, mimeType: 'image/jpg' }), null);
  assert.match(checkImage({ name: 'a.gif', size: 10, mimeType: 'image/gif' })!, /PNG, JPEG or WebP/);
  assert.match(checkImage({ name: 'a.png', size: 9 * 1024 * 1024, mimeType: 'image/png' })!, /8 MB/);
  assert.match(checkImage({ name: 'x.pdf', size: 10, mimeType: 'application/pdf' })!, /isn't/);
});
t('status maps to the app confidence levels', () => {
  assert.equal(statusConfidence('missing'), 'missing'); assert.equal(statusConfidence('conflict'), 'conflict');
  assert.equal(statusConfidence('outdated'), 'outdated'); assert.equal(statusConfidence('done'), 'verified'); assert.equal(statusConfidence('verify'), 'estimate');
});
t('bundled catalogue is valid, unique and survives the data pack', () => {
  assert.ok(codexRequests.length >= 15);
  assert.equal(new Set(codexRequests.map((x) => x.id)).size, codexRequests.length);
  for (const q of codexRequests) assert.deepEqual(validateCodexRequest(JSON.parse(JSON.stringify(q))), JSON.parse(JSON.stringify(q)));
  const m = parseManifest({ version: 5, packs: { codexRequests: [...codexRequests, { id: 'bad', status: 'nope' }] } });
  assert.equal(m.packs.codexRequests!.length, codexRequests.length);
  assert.deepEqual(m.incomplete, ['codexRequests']);
});
t('preferences are device-only: not synced, existing data untouched', () => {
  assert.ok((DEVICE_KEYS as readonly string[]).includes('codexPrefs'));
  assert.ok(!(PROFILE_KEYS as readonly string[]).includes('codexPrefs'));
  assert.ok(!Object.keys(splitUnits({ codexPrefs: EMPTY_PREFS }, PROFILE_KEYS)).length);
  const prefs = markSubmitted(dismiss(EMPTY_PREFS, 'c35', now), 'h7', now, 'Hero 7 skills');
  const res = validateBackup<{ codexPrefs: unknown; citadel: { from: number } }>({ app: 'frozen-codex', schema: 1, profile: { codexPrefs: prefs, troopFocus: 'All', claimedCodes: [], alarms: {}, alarmLeadMinutes: 10, hapticsOn: true, showPortraits: true, reminders: [], hives: [], roster: {}, citadel: { from: 30, to: 31, owned: {}, bonuses: { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 } } } }, []);
  assert.deepEqual(res.data.codexPrefs, prefs);
  assert.equal(res.data.citadel?.from, 30);
});

// ---------------------------------------------------------------- generated requests
const levelsOf = (id: string, prefix: string) => { const [a, b] = id.slice(prefix.length).split('-').map(Number); return { a: a!, b: b ?? a! }; };
t('missing levels are found and grouped into short runs of consecutive levels', () => {
  assert.deepEqual(missingLevels(1, 8, [1, 5, 6]), [2, 3, 4, 7, 8]);
  assert.deepEqual(groupRuns([2, 3, 4, 7, 8], 5), [[2, 4], [7, 8]]);
  assert.deepEqual(groupRuns([1, 2, 3, 4, 5, 6, 7], 5), [[1, 5], [6, 7]]);
  assert.deepEqual(groupRuns([9, 3, 3, 4], 5), [[3, 4], [9, 9]]);
  assert.deepEqual(groupRuns([], 5), []);
  assert.equal(enhanceSteps(16, 16), '+15 → +16');
  assert.equal(enhanceSteps(16, 17), '+15 → +16 and +16 → +17');
  assert.equal(enhanceSteps(23, 27), '+22 → +23 to +26 → +27');
  assert.equal(andList(['a', 'b', 'c']), 'a, b and c');
});
t('enhance: every level is either confirmed or asked for exactly once, never both', () => {
  for (const kind of Object.keys(ENHANCE_CONFIRMED) as (keyof typeof ENHANCE_CONFIRMED)[]) {
    const reqs = codexRequests.filter((q) => q.id.startsWith(`enhance-${kind}-`));
    const asked = reqs.flatMap((q) => { const { a, b } = levelsOf(q.id, `enhance-${kind}-`); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
    assert.equal(new Set(asked).size, asked.length, `${kind}: a level is asked twice`);
    const known = Object.keys(ENHANCE_CONFIRMED[kind]).map(Number);
    for (const l of known) assert.ok(!asked.includes(l), `${kind} +${l} is confirmed but still asked for`);
    for (let l = 2; l <= ENHANCE_MAX; l++) assert.ok(asked.includes(l) || known.includes(l), `${kind} +${l} is neither confirmed nor asked`);
    for (const q of reqs) { assert.equal(q.status, 'verify'); assert.ok(q.legacyIds?.includes(`enhance-${kind}`)); assert.equal(q.match?.equipKind, kind); }
  }
});
t('confirmed gear, rune and totem costs are what the tables use (verified data kept)', () => {
  for (const kind of ['gear', 'rune', 'totem'] as const) {
    const table = upgradeTable(kind);
    for (const [l, e] of Object.entries(ENHANCE_CONFIRMED[kind])) assert.equal(table.find((r) => r.level === Number(l))?.essence, e, `${kind} +${l}`);
  }
});
t('bond: confirmed levels are never asked for; the rest are covered once', () => {
  const reqs = codexRequests.filter((q) => q.id.startsWith('hero-bond-') && q.id !== 'hero-bond-levels');
  const asked = reqs.flatMap((q) => { const { a, b } = levelsOf(q.id, 'hero-bond-'); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
  for (const l of Object.keys(BOND_IN_GAME).map(Number)) assert.ok(!asked.includes(l), `bond Lv. ${l}`);
  assert.equal(new Set(asked).size, asked.length);
  for (let l = 2; l <= 94; l++) assert.ok(asked.includes(l) || l in BOND_IN_GAME, `bond Lv. ${l} not covered`);
  for (const q of reqs) assert.ok(q.evidence?.startsWith('Estimated'), 'bond estimates are labelled as estimates');
});
t('dragon: only levels with no value are "missing"; placeholders are "verify"', () => {
  for (const q of codexRequests.filter((x) => x.id.startsWith('dragon-exp-'))) {
    const { a, b } = levelsOf(q.id, 'dragon-exp-');
    for (let l = a; l <= b; l++) assert.equal(q.status === 'missing', !(l in dragonExpToLevel), `dragon Lv. ${l}`);
  }
});
t('wiki data is treated as proven: no requests to re-check it', () => {
  assert.ok(!codexRequests.some((q) => /^(hero-skills|glory|bond-group)-/.test(q.id)), 'wiki-sourced heroes, bonds and Glory are not asked for');
  assert.ok(!codexRequests.some((q) => q.id.startsWith('dragon-exp-') && q.status === 'verify'), 'wiki dragon EXP is not re-checked');
  for (const id of ['citadel-35-requirements', 'citadel-41-45-requirements']) assert.equal(codexRequests.find((q) => q.id === id)?.status, 'done', id);
});
t('a newly confirmed level drops out, and a request with nothing left disappears', () => {
  const known = Object.keys(ENHANCE_CONFIRMED.gear).map(Number);
  const before = groupRuns(missingLevels(2, ENHANCE_MAX, known), 5);
  assert.ok(before.some(([a, b]) => a <= 16 && 16 <= b));
  const after = groupRuns(missingLevels(2, ENHANCE_MAX, [...known, 16, 17]), 5);
  assert.ok(!after.some(([a, b]) => a <= 17 && 16 <= b), '+16 and +17 no longer asked');
  assert.equal(after.length, before.length - 1, 'the +16/+17 request is gone');
});
t('requests replaced by specific ones keep "don\'t ask again" and sent history', () => {
  const child = codexRequests.find((q) => q.id === 'enhance-gear-16')!;
  assert.equal(visible(child, dismiss(EMPTY_PREFS, 'enhance-gear', now, true), now), false, 'never-ask on the old id hides the new ones');
  assert.equal(visible(child, dismiss(EMPTY_PREFS, 'enhance-gear', now), now + DISMISS_DAYS * DAY + 1), true, 'a 7-day dismissal runs out');
  assert.equal(visible(child, markSubmitted(EMPTY_PREFS, 'enhance-gear', now), now), true, 'a send under the old id covered other levels');
  assert.equal(findRequest(codexRequests, 'enhance-gear')?.legacyIds?.[0], 'enhance-gear');
  assert.equal(findRequest(codexRequests, 'hero-bond-levels')?.category, 'Heroes');
  for (const id of ['citadel-35-requirements', 'citadel-41-45-requirements', 'training-cost-stacking', 'sophia-new-questions', 'curio-ascension-unlocks']) assert.ok(codexRequests.some((q) => q.id === id), `${id} kept`);
});
t('equipment requests match the player\'s level for that kind only', () => {
  const q = codexRequests.find((x) => x.id === 'enhance-gear-16')!;
  assert.equal(matches(q, { heroStars: {}, equipMaxByKind: { gear: 15 } }), true);
  assert.equal(matches(q, { heroStars: {}, equipMaxByKind: { gear: 16 } }), false);
  assert.equal(matches(q, { heroStars: {}, equipMaxByKind: { gear: 20 } }), false);
  assert.equal(matches(q, { heroStars: {}, equipMaxByKind: { rune: 15 } }), false);
  assert.equal(matches(q, { heroStars: {}, equipMax: 15 }), false);
});
t('every open request says what, where, what to capture, why and how many screenshots', () => {
  for (const q of codexRequests.filter((x) => x.status !== 'done')) {
    assert.ok(q.detail && q.where && q.capture.length && q.why && q.shots, `${q.id} is missing guidance`);
    assert.ok(q.title.length <= 160 && q.detail.length <= 600 && (q.evidence ?? '').length <= 1000, `${q.id} too long`);
  }
});
t('short lists show at most two of each series, lowest levels first', () => {
  const bond = codexRequests.filter((q) => q.id.startsWith('hero-bond-'));
  assert.equal(family(bond[0]!), 'hero-bond-levels');
  assert.equal(family({ id: 'hero-skills-khaos' } as never), 'hero-skills');
  const v = varied(forYou(codexRequests, { citadel: 36, heroStars: { khaos: 5 }, equipMaxByKind: { gear: 15 } }, EMPTY_PREFS, now));
  assert.ok(v.filter((q) => family(q) === 'hero-bond-levels').length <= 2);
  assert.ok(v.some((q) => q.id === 'enhance-gear-16'));
  assert.equal(v.filter((q) => family(q) === 'hero-bond-levels')[0]!.id, 'hero-bond-2-6');
});
t('an older downloaded request list never replaces the newer built-in one', () => {
  const m = JSON.parse(require('node:fs').readFileSync('data-pack/manifest.json', 'utf8'));
  assert.deepEqual(m.packs.codexRequests.map((r: { id: string }) => r.id), codexRequests.map((r) => r.id), 'run npm run pack');
  assert.ok(CODEX_PACK_VERSION <= m.version, 'CODEX_PACK_VERSION must not be ahead of the data pack');
});
t('sent history: confirmed once completed, replaced or no longer asked for', () => {
  const open = codexRequests.find((q) => q.status !== 'done')!;
  assert.equal(sentState(codexRequests, open.id).confirmed, false, 'still open: waiting for review');
  const old = sentState(codexRequests, 'enhance-gear');
  assert.ok(old.confirmed && old.request.title === 'Gear Essence cost per Enhance level' && old.request.status === 'done', 'replaced request shows as confirmed under its own title');
  assert.ok(sentState(codexRequests, 'citadel-35-requirements').confirmed, 'completed request is confirmed');
  const part = sentState(codexRequests, 'enhance-gear-16-17');
  assert.ok(!part.confirmed && part.request.title === 'Gear Enhance +15 → +16 and +16 → +17', 'part of a range still asked for: waiting, under the title it was sent with');
  const one = sentState(codexRequests, 'enhance-gear-17');
  assert.ok(one.confirmed && one.request.title === 'Gear Enhance +16 → +17', `confirmed by someone else still counts, same title (${one.request.title})`);
  assert.equal(sentState(codexRequests, 'research-x', 'Research: X').request.title, 'Research: X', 'stored title is used');
  const p2 = markSubmitted(EMPTY_PREFS, 'enhance-gear-16', 0, 'Gear Enhance +15 → +16');
  assert.equal(p2.sentTitles?.['enhance-gear-16'], 'Gear Enhance +15 → +16', 'title kept when sending');
});
console.log(`Build the Codex: ${n} tests passed`);
