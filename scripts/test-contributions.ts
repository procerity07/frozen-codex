/* Contributor recognition: every player who sent something is thanked once that data is verified. Run: npx tsx scripts/test-contributions.ts */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { codexRequests, codexVerified } from '../src/data/seed';
import { EMPTY_PREFS, markSubmitted, type CodexPrefs, type CodexRequest } from '../src/lib/codex';
import { contributions, contributionSummary, keysForId, keysOf, markThanked, newlyVerified, sentRecord } from '../src/lib/contributions';
import { parseManifest, validateCodexRequest } from '../src/db/ota-parse';
import { validateBackup } from '../src/lib/backupSchema';

let n = 0;
const t = (name: string, fn: () => void) => { fn(); n++; console.log('ok', name); };
const now = Date.parse('2026-12-21T12:00:00Z');
const reg = new Set(codexVerified);
const holy40 = codexRequests.find((r) => r.id === 'enhance-holystone-40')!;
const send = (p: CodexPrefs, r: CodexRequest, at = now, v = 216) => markSubmitted(p, r.id, at, sentRecord(r, at, v));
const state = (p: CodexPrefs, verified = reg, list = codexRequests) => contributions(p, list, verified);

t('permanent data keys: stable, meaningful, the same from the request or its id', () => {
  assert.deepEqual(keysOf(holy40), ['holystone.enhance.40.essence']);
  assert.deepEqual(keysForId('enhance-rune-23-27').slice(0, 2), ['rune.enhance.23.essence', 'rune.enhance.24.essence']);
  assert.deepEqual(keysForId('hero-bond-27'), ['heroBond.27.exp']);
  assert.deepEqual(keysForId('dragon-exp-49'), ['dragon.49.expToLevel']);
  assert.deepEqual(keysForId('citadel-35-requirements'), ['citadel.35.requirements']);
  assert.deepEqual(keysForId('scoring-al3'), ['aceLord.day3.points']);
  assert.ok(codexRequests.every((r) => r.dataKeys?.length && r.dataKeys.every((k) => validateCodexRequest(r).dataKeys?.includes(k))), 'every request carries its keys through the data pack');
  assert.ok(!codexRequests.some((r) => r.status !== 'done' && r.dataKeys!.every((k) => reg.has(k))), 'nothing open is already verified');
});

t('registry: generated from confirmed data, shipped in the data pack, never manual numbers', () => {
  for (const k of ['gear.enhance.17.essence', 'totem.enhance.17.essence', 'holystone.enhance.9.essence', 'citadel.35.requirements', 'realm-expedition.recurrence', 'fort-contest.recurrence']) assert.ok(reg.has(k), k);
  assert.ok(!reg.has('holystone.enhance.40.essence'), 'an estimate is not verified');
  assert.ok(codexVerified.every((k) => /^[A-Za-z0-9][\w.-]*$/.test(k) && !/\d{4,}/.test(k.split('.').slice(-1)[0]!)), 'keys only, no values');
  const m = JSON.parse(readFileSync('data-pack/manifest.json', 'utf8'));
  assert.deepEqual(m.packs.codexVerified, codexVerified, 'run npm run pack');
  assert.equal(parseManifest(m).packs.codexVerified?.length, codexVerified.length);
  assert.deepEqual(parseManifest({ version: 1, packs: { codexVerified: ['ok.key', 7, '<bad>'] } }).packs.codexVerified, ['ok.key'], 'bad keys skipped');
});

t('a successful submission is recorded; a failed one never is (only onDone records, after the server accepts)', () => {
  const p = send(EMPTY_PREFS, holy40);
  assert.equal(p.sent?.['enhance-holystone-40']?.title, 'Holystone Enhance +39 → +40');
  assert.deepEqual(p.sent?.['enhance-holystone-40']?.keys, ['holystone.enhance.40.essence']);
  assert.equal(p.sent?.['enhance-holystone-40']?.dataVersion, 216);
  const src = readFileSync('src/components/domain/SendInfo.tsx', 'utf8');
  assert.ok(src.indexOf('if (!res.ok) throw') < src.indexOf('onDone?.()'), 'onDone runs only after a successful send');
  assert.equal(EMPTY_PREFS.sent, undefined);
});

t('waiting until verified, then confirmed for every sender, whoever confirmed it', () => {
  const players = [send(EMPTY_PREFS, holy40, now), send(EMPTY_PREFS, holy40, now + 1000), send(EMPTY_PREFS, holy40, now + 2000)];
  for (const p of players) assert.equal(state(p)[0]!.state, 'waiting');
  // A fourth player's screenshot (or the developer) confirms it: the key arrives in the registry (app update or data pack).
  const after = new Set([...reg, 'holystone.enhance.40.essence']);
  for (const p of players) assert.equal(state(p, after)[0]!.state, 'confirmed');
  assert.deepEqual(state(EMPTY_PREFS, after), [], 'someone who never sent it is not thanked for it');
});

t('verification through a downloaded data pack, with no new app', () => {
  const p = send(EMPTY_PREFS, holy40);
  const pack = parseManifest({ version: 300, packs: { codexVerified: [...codexVerified, 'holystone.enhance.40.essence'] } });
  assert.equal(state(p, new Set(pack.packs.codexVerified))[0]!.state, 'confirmed');
});

t('no false confirmation: a request disappearing is not evidence', () => {
  const p = send(EMPTY_PREFS, holy40);
  assert.equal(state(p, reg, codexRequests.filter((r) => r.id !== 'enhance-holystone-40'))[0]!.state, 'waiting');
  const gone = markSubmitted(EMPTY_PREFS, 'something-removed', now);
  assert.equal(state(gone)[0]!.state, 'waiting', 'unknown old id with no evidence stays waiting');
});

t('renamed or regrouped requests still match by data key', () => {
  const p = send(EMPTY_PREFS, holy40);
  const renamed = codexRequests.map((r) => (r.id === 'enhance-holystone-40' ? { ...r, id: 'holystone-essence-39-40', title: 'Something else' } : r));
  const c = state(p, new Set([...reg, 'holystone.enhance.40.essence']), renamed)[0]!;
  assert.equal(c.title, 'Holystone Enhance +39 → +40', 'original title kept');
  assert.equal(c.state, 'confirmed');
});

t('partial verification: thanked for the part, whole only when every key is verified', () => {
  const r = codexRequests.find((x) => x.id === 'enhance-holystone-37-38')!;
  const p = send(EMPTY_PREFS, r);
  assert.equal(state(p)[0]!.state, 'waiting');
  assert.equal(state(p, new Set([...reg, 'holystone.enhance.37.essence']))[0]!.state, 'partial');
  assert.equal(state(p, new Set([...reg, 'holystone.enhance.37.essence', 'holystone.enhance.38.essence']))[0]!.state, 'confirmed');
});

t('historical submissions: old range ids, title-only records and broad requests are recognised retrospectively', () => {
  const oldRange = { ...EMPTY_PREFS, submitted: { 'enhance-gear-35-36': '2026-12-15T00:00:00.000Z' }, sentTitles: { 'enhance-gear-35-36': 'Gear Enhance +34 → +35 and +35 → +36' } };
  const c = state(oldRange)[0]!;
  assert.equal(c.state, 'partial', '+35 is verified, +36 is not yet');
  assert.equal(c.title, 'Gear Enhance +34 → +35 and +35 → +36');
  assert.equal(c.category, 'Equipment', 'category worked out from the data key');
  const noTitle = { ...EMPTY_PREFS, submitted: { 'enhance-totem-17': '2026-12-15T00:00:00.000Z' } };
  assert.equal(state(noTitle)[0]!.title, 'Totem Enhance +16 → +17');
  assert.equal(state(noTitle)[0]!.state, 'confirmed');
  const broad = { ...EMPTY_PREFS, submitted: { 'enhance-gear': '2026-12-14T10:00:00.000Z' } };
  const b = state(broad)[0]!;
  assert.equal(b.state, 'related', 'broad request: acknowledged without claiming its own value');
  assert.equal(b.title, 'Gear Essence cost per Enhance level');
  assert.equal(state(broad, new Set())[0]!.state, 'waiting', 'nothing of that family verified: still waiting');
  const wiki = { ...EMPTY_PREFS, submitted: { 'hero-skills-khaos': '2026-12-15T00:00:00.000Z', 'citadel-35-requirements': '2026-12-15T00:00:00.000Z' } };
  assert.ok(state(wiki).every((x) => x.state === 'confirmed'), 'requests closed because the data is verified');
});

t('progressing past the level, or the request leaving the list, does not lose recognition', () => {
  const p = send(EMPTY_PREFS, codexRequests.find((r) => r.id === 'enhance-holystone-40')!);
  const later = new Set([...reg, 'holystone.enhance.40.essence']);
  assert.equal(state(p, later, [])[0]!.state, 'confirmed', 'with no requests at all, recognition comes from the registry');
  assert.equal(state(p, later, [])[0]!.title, 'Holystone Enhance +39 → +40');
});

t('duplicates: sending again keeps one entry and the first date', () => {
  let p = send(EMPTY_PREFS, holy40, now);
  p = send(p, holy40, now + 86_400_000);
  assert.equal(contributions(p, codexRequests, reg).length, 1);
  assert.equal(p.submitted['enhance-holystone-40'], new Date(now).toISOString());
  assert.deepEqual(contributionSummary(state(p)), { submitted: 1, verified: 0, waiting: 1 });
});

t('a corrected value keeps the contributor\'s recognition (registry keys are only added)', () => {
  const p = send(EMPTY_PREFS, codexRequests.find((r) => r.id === 'enhance-holystone-40')!);
  const v1 = new Set([...reg, 'holystone.enhance.40.essence']);
  const corrected = new Set([...v1]); // a correction changes the number in the tables, not the key
  assert.equal(state(p, corrected)[0]!.state, 'confirmed');
  const content = readFileSync('src/services/content.ts', 'utf8');
  assert.ok(/new Set\(bundledVerified\)/.test(content) && /set\.add\(k\)/.test(content), 'downloaded keys add to the bundled ones, never replace them');
});

t('one-time thank-you: grouped, once per contribution, dismissable, and for returning players', () => {
  let p = send(EMPTY_PREFS, holy40, now);
  p = { ...p, submitted: { ...p.submitted, 'enhance-gear': '2026-12-14T10:00:00.000Z', 'enhance-totem-17': '2026-12-15T00:00:00.000Z' } };
  const fresh = newlyVerified(state(p), p);
  assert.deepEqual(fresh.map((c) => c.id).sort(), ['enhance-gear', 'enhance-totem-17'], 'historical ones are thanked too');
  p = markThanked(p, fresh.map((c) => c.id));
  assert.equal(newlyVerified(state(p), p).length, 0, 'not shown again');
  const later = new Set([...reg, 'holystone.enhance.40.essence']);
  assert.deepEqual(newlyVerified(state(p, later), p).map((c) => c.id), ['enhance-holystone-40'], 'a newly verified one is thanked once');
  assert.deepEqual(contributionSummary(state(p, later)), { submitted: 3, verified: 3, waiting: 0 });
});

t('backup and restore keep the full history; older backups still restore', () => {
  let p = send(EMPTY_PREFS, holy40, now);
  p = markThanked(p, ['enhance-holystone-40']);
  const base = { troopFocus: 'All', claimedCodes: [], alarms: {}, alarmLeadMinutes: 10, hapticsOn: true, showPortraits: true, reminders: [], hives: [], roster: {} };
  const res = validateBackup<{ codexPrefs: CodexPrefs }>({ app: 'frozen-codex', schema: 1, profile: { ...base, codexPrefs: p } }, []);
  assert.deepEqual(res.data.codexPrefs, p);
  const old = validateBackup<{ codexPrefs: CodexPrefs }>({ app: 'frozen-codex', schema: 1, profile: { ...base, codexPrefs: { off: false, snoozeUntil: 0, dismissed: {}, submitted: { 'enhance-gear': '2026-12-14T10:00:00.000Z' } } } }, []);
  assert.deepEqual(old.data.codexPrefs.submitted, { 'enhance-gear': '2026-12-14T10:00:00.000Z' });
  assert.equal(state(old.data.codexPrefs)[0]!.state, 'related', 'restored history is recognised');
});

t('offline: everything is worked out on the device from bundled data', () => {
  const p = send(EMPTY_PREFS, codexRequests.find((r) => r.id === 'enhance-holystone-37-38')!);
  assert.equal(contributions(p, codexRequests, new Set(codexVerified)).length, 1);
});

console.log(`Contributions: ${n} tests passed`);
