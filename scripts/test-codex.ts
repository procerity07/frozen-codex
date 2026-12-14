/** Build the Codex: matching, dismissals, snoozes, completion, metadata, image checks and pack validation. */
import assert from 'node:assert/strict';
import { checkImage, contextual, dismiss, DISMISS_DAYS, EMPTY_PREFS, forYou, homePick, markSubmitted, matches, mostWanted, openRequests, recentlyCompleted, snooze, statusConfidence, submissionMeta, visible, type CodexRequest } from '../src/lib/codex';
import { codexRequests } from '../src/data/seed';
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
  const prefs = markSubmitted(dismiss(EMPTY_PREFS, 'c35', now), 'h7', now);
  const res = validateBackup<{ codexPrefs: unknown; citadel: { from: number } }>({ app: 'frozen-codex', schema: 1, profile: { codexPrefs: prefs, troopFocus: 'All', claimedCodes: [], alarms: {}, alarmLeadMinutes: 10, hapticsOn: true, showPortraits: true, reminders: [], hives: [], roster: {}, citadel: { from: 30, to: 31, owned: {}, bonuses: { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 } } } }, []);
  assert.deepEqual(res.data.codexPrefs, prefs);
  assert.equal(res.data.citadel?.from, 30);
});
console.log(`Build the Codex: ${n} tests passed`);
