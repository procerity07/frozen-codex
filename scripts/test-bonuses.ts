/** Shared bonus system: resolving, duplicates, expiry, presets, calculators, Discord text and data safeguards. */
import assert from 'node:assert/strict';
import { adjustDuration, applyPreset, discordDuration, effectiveBuild, EMPTY_BONUS_SETTINGS, makePreset, removeExpired, resetBonuses, resolve, validValue, type BonusSettings, type CustomBonus } from '../src/lib/bonuses';
import { buildCostOf, planCitadel, recommendUpgrades, type BuildBonuses } from '../src/lib/calculators';
import { citadelLevels, buildingCosts } from '../src/data/seed/progression';
import { trainingCost } from '../src/lib/training';
import { canPublish } from '../src/lib/modifiers';
import { formatMessage, NOTE_MAX, REQUEST_NOTE_MAX } from '../src/lib/submitFormat';
import { validateBackup } from '../src/lib/backupSchema';
import { DEVICE_KEYS, PROFILE_KEYS } from '../src/store/useAppStore';

let n = 0; const t = (name: string, f: () => void) => { f(); n++; console.log(`ok ${name}`); };
const now = Date.parse('2026-12-14T12:00:00Z'); const H = 3_600_000;
const S = (x: Partial<BonusSettings> = {}): BonusSettings => ({ ...EMPTY_BONUS_SETTINGS, ...x });
const cb = (id: string, x: Partial<CustomBonus> = {}): CustomBonus => ({ id, label: id, category: 'buildSpeed', value: 10, enabled: true, ...x });
const B = (x: Partial<BuildBonuses> = {}): BuildBonuses => ({ civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0, ...x });

t('no bonuses: base values unchanged', () => {
  const r = resolve('buildSpeed', { settings: S(), now });
  assert.equal(r.total, 0); assert.deepEqual(adjustDuration(3600, 0), { base: 3600, adjusted: 3600, saved: 0 });
  const e = effectiveBuild(B(), {}, S(), now); const l = citadelLevels.find((x) => x.level === 27)!;
  assert.equal(planCitadel(citadelLevels, 26, 27, {}, e.bonuses).totals.food, l.cost.food);
});
t('single and combined speed bonuses add, and divide time', () => {
  const r = resolve('buildSpeed', { planner: [{ label: 'civil', value: 25, origin: 'planner' }, { label: 'vip', value: 15, origin: 'planner' }], settings: S({ custom: [cb('buff', { value: 60 })] }), now });
  assert.equal(r.total, 100); assert.equal(adjustDuration(7200, r.total)!.adjusted, 3600); // +100% halves, not "−100%"
  assert.equal(adjustDuration(10000, 25)!.adjusted, 8000); // +25% speed = 80% of the time, not 75%
});
t('recorded totals replace the parts they include (no double counting)', () => {
  const planner = [{ label: 'civil', value: 25, origin: 'planner' as const }];
  const r = resolve('buildSpeed', { recorded: { buildSpeed: 40 }, planner, settings: S({ includeRecorded: true }), now });
  assert.equal(r.total, 40); assert.deepEqual(r.skipped.map((s) => s.reason), ['duplicate']);
  const off = resolve('buildSpeed', { recorded: { buildSpeed: 40 }, planner, settings: S({ includeRecorded: false }), now });
  assert.equal(off.total, 25);
});
t('missing recorded values are unknown, not zero', () => {
  const r = resolve('buildSpeed', { recorded: {}, planner: [{ label: 'civil', value: 25, origin: 'planner' }], settings: S({ includeRecorded: true }), now });
  assert.equal(r.unknown, true); assert.equal(r.total, 25); assert.ok(r.skipped.some((s) => s.reason === 'not-recorded'));
});
t('cost cuts per resource; recorded for some resources only keeps the typed cut for the rest', () => {
  const r = resolve('buildCost', { recorded: { buildCostPct: 8 }, planner: [{ label: 'Cost cut', value: 5, origin: 'planner' }], settings: S({ includeRecorded: true }), now });
  assert.deepEqual(r.byResource, { food: 8, wood: 5, stone: 5, iron: 5 });
});
t('Lord Details cuts are no longer applied from food to every resource', () => {
  const b = B({ costPctBy: { food: 10, wood: 0, stone: 0, iron: 0 } });
  assert.equal(buildCostOf(1000, 'food', b), 900); assert.equal(buildCostOf(1000, 'wood', b), 1000);
});
t('next-upgrade tips now honour switches and flat cuts like the planner', () => {
  const b = B({ costReductionPct: 10, flatCut: { food: 1000 }, off: { costReductionPct: true } });
  const tips = recommendUpgrades(citadelLevels, 26, {}, buildingCosts, {}, b, {});
  const cit = tips.find((x) => x.id === 'citadel')!; const l = citadelLevels.find((x) => x.level === 27)!;
  assert.equal(cit.cost.food, (l.cost.food ?? 0) - 1000);
});
t('custom and temporary bonuses: off, expired and invalid are skipped', () => {
  const custom = [cb('on'), cb('off', { enabled: false }), cb('old', { expiresAt: now - 1 }), cb('soon', { expiresAt: now + H }), cb('bad', { value: -5 }), cb('nan', { value: Number.NaN })];
  const r = resolve('buildSpeed', { settings: S({ custom }), now });
  assert.equal(r.total, 20);
  assert.deepEqual(r.skipped.map((s) => s.reason).sort(), ['expired', 'invalid', 'invalid', 'off']);
  assert.equal(r.applied.find((l) => l.label === 'soon')!.origin, 'temporary');
  assert.deepEqual(removeExpired(S({ custom }), now).custom.map((b) => b.id), ['on', 'off', 'soon', 'bad', 'nan']);
});
t('invalid and extreme inputs', () => {
  assert.equal(validValue('buildCost', 100), true); assert.equal(validValue('buildCost', 101), false); assert.equal(validValue('buildSpeed', 2001), false);
  assert.equal(adjustDuration(-1, 10), null); assert.equal(adjustDuration(100, Number.POSITIVE_INFINITY), null);
  const r = resolve('buildCost', { settings: S({ custom: [cb('a', { category: 'buildCost', value: 80 }), cb('b', { category: 'buildCost', value: 70 })] }), now });
  assert.equal(r.byResource!.food, 100); // capped, never a negative cost
  assert.equal(buildCostOf(500, 'food', B({ costReductionPct: 100 })), 0);
});
t('presets save and restore; temporary bonuses restart; reset keeps presets', () => {
  const s = S({ includeRecorded: true, custom: [cb('perm'), cb('tmp', { expiresAt: now + 5 * H })] });
  const p = makePreset(s, 'p1', ' Day 2 ', now);
  assert.equal(p.name, 'Day 2'); assert.deepEqual(p.bonuses.map((b) => b.hours ?? null), [null, 5]);
  const later = now + 48 * H;
  const back = applyPreset(S(), p, later, (i) => `n${i}`);
  assert.equal(back.includeRecorded, true); assert.equal(back.custom[1]!.expiresAt, later + 5 * H); assert.equal(back.custom[0]!.expiresAt, undefined);
  assert.deepEqual(resetBonuses({ ...back, presets: [p] }), { includeRecorded: false, custom: [], presets: [p] });
});
t('training uses resolved bonuses; formula still marked assumed', () => {
  const sp = resolve('trainSpeed', { planner: [{ label: 'typed', value: 50, origin: 'planner' }], settings: S({ custom: [cb('buff', { category: 'trainSpeed', value: 50 })] }), now });
  assert.equal(sp.stacking, 'assumed');
  const r = trainingCost({ count: 100, perTroop: { food: 10, wood: 0, stone: 0, iron: 0, seconds: 60 }, speedPct: sp.total, costCutPct: 0, capacity: 0 }, 1);
  assert.equal(r.seconds, 3000);
});
t('Discord text: activity, base, bonuses, adjusted, saved, assumptions; nothing personal', () => {
  const r = resolve('trainSpeed', { recorded: { trainSpeed: 30 }, settings: S({ includeRecorded: true, custom: [cb('Speed buff', { category: 'trainSpeed', value: 20, expiresAt: now + 2 * H })] }), now });
  const txt = discordDuration(r, 3 * 3600, now);
  assert.match(txt, /\*\*Activity:\*\* Training speed/); assert.match(txt, /\*\*Base duration:\*\* 3h/);
  assert.match(txt, /Lord Details \+30% \(Lord Details\), Speed buff \+20% \(temporary, 2h left\) = \+50%/);
  assert.match(txt, /\*\*Adjusted duration:\*\* 2h/); assert.match(txt, /\*\*Time saved:\*\* 1h/);
  assert.match(txt, /stacking rule not verified/); assert.ok(!/realm|lord name|castle/i.test(txt.replace('Lord Details', '')));
  assert.doesNotMatch(discordDuration(resolve('buildSpeed', { settings: S(), now }), 60, now), /Assumptions/);
});
t('send function message: new lines shown, old clients unchanged', () => {
  const f = (o: Record<string, string>) => ({ get: (k: string) => o[k] ?? null });
  assert.equal(formatMessage(f({ page: 'Event: Lich', note: 'hi @everyone', version: 'v2.0.0 android' })).content, '**Page:** Event: Lich\n**Note:** hi @​everyone\nApp v2.0.0 android');
  const c = formatMessage(f({ page: 'Build the Codex · x', request: 'citadel-35', activity: 'building', bonuses: 'active', recordedBonuses: 'cost −5%' })).content;
  assert.match(c, /\*\*Activity:\*\* building/); assert.match(c, /\*\*Bonuses:\*\* Bonuses were active/); assert.match(c, /Recorded bonuses \(shared by player\):\*\* cost −5%/);
  assert.doesNotMatch(formatMessage(f({ page: 'p', bonuses: 'weird' })).content, /Bonuses/);
});
t('a note that would be cut is refused, one at the limit is not', () => {
  const f = (o: Record<string, string>) => formatMessage({ get: (k: string) => o[k] ?? null });
  const lines = Array.from({ length: NOTE_MAX / 2 }, () => 'a').join('\r\n');
  assert.equal(f({ page: 'p', note: lines }).tooLong, false); assert.equal(f({ page: 'p', note: 'a'.repeat(NOTE_MAX + 1) }).tooLong, true);
  const full = { page: 'x'.repeat(120), request: 'x'.repeat(40), record: 'x'.repeat(100), category: 'Equipment', dataVersion: '186', activity: 'training', bonuses: 'active', recordedBonuses: 'x'.repeat(200), name: 'x'.repeat(40), version: '2026-12-28 649ed92 web' };
  const r = f({ ...full, note: 'n'.repeat(REQUEST_NOTE_MAX) }); assert.equal(r.tooLong, false); assert.ok(r.content.endsWith('web'));
});
t('personal values never become publishable game data', () => {
  assert.equal(canPublish('verified'), true); assert.equal(canPublish('derived-accepted'), true);
  for (const p of ['ocr-player', 'manual-player', 'temporary-assumption', 'unverified'] as const) assert.equal(canPublish(p), false);
});
t('bonus settings are device-only and survive a backup round trip', () => {
  assert.ok((DEVICE_KEYS as readonly string[]).includes('bonusSettings')); assert.ok(!(PROFILE_KEYS as readonly string[]).includes('bonusSettings'));
  const bs = S({ includeRecorded: true, custom: [cb('a', { expiresAt: now + H }), cb('c', { category: 'buildCost', value: 5, resource: 'wood' })], presets: [makePreset(S({ custom: [cb('z')] }), 'p', 'P', now)] });
  const res = validateBackup<{ bonusSettings: BonusSettings; citadel: { bonuses: BuildBonuses } }>({ app: 'frozen-codex', schema: 1, profile: { bonusSettings: bs, troopFocus: 'All', claimedCodes: [], alarms: {}, alarmLeadMinutes: 10, hapticsOn: true, showPortraits: true, reminders: [], hives: [], roster: {}, citadel: { from: 30, to: 31, owned: {}, bonuses: B({ costPctBy: { food: 3, wood: 4, stone: 0, iron: 0 } }) } } }, []);
  assert.deepEqual(res.data.bonusSettings, bs);
  assert.deepEqual(res.data.citadel?.bonuses.costPctBy, { food: 3, wood: 4, stone: 0, iron: 0 });
});
console.log(`Bonuses: ${n} tests passed`);
