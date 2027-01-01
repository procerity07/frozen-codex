/**
 * Home command centre: Today's Focus ordering, dedupe, stability and dismissal expiry; War Council classification;
 * My Kingdom readiness (never "ready" with unknowns, cost basis); layout migration and personalisation;
 * profile scoping and backups of the new keys; shared clocks.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { BagItem, EventCurrency, GameEvent } from '../src/types/game';
import type { TodayRow } from '../src/lib/todayEvents';
import { applyFocusState, buildFocus, nextUtcReset, type FocusInput } from '../src/lib/homeFocus';
import { buildCouncil } from '../src/lib/warCouncil';
import type { EventPrep } from '../src/lib/eventPrep';
import { citadelReadiness, hasCostCuts } from '../src/lib/homeKingdom';
import { DEFAULT_LAYOUT, HOME_SECTIONS, arrange, move, normaliseLayout, orderGoals, simplifyLayout } from '../src/lib/homeLayout';
import { DEVICE_KEYS, PROFILE_KEYS, defaultState, useAppStore } from '../src/store/useAppStore';
import { validateBackup } from '../src/lib/backupSchema';

const root = join(__dirname, '..');

const mem = new Map<string, string>();
(globalThis as { window?: unknown }).window ??= { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear(), key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size; } } };

let n = 0; const t = (_: string, f: () => void) => { f(); n++; };
const H = 3_600_000;
const now = new Date(Date.UTC(2026, 11, 16, 20, 0, 0));
const ev = (id: string, name = id, confidence: GameEvent['confidence'] = 'verified') => ({ id, name, confidence, summary: '', category: 'Weekly' } as unknown as GameEvent);
const row = (id: string, status: TodayRow['status'], startH: number, endH: number, alliance = false): TodayRow => ({ ev: ev(id), status, start: new Date(now.getTime() + startH * H), end: new Date(now.getTime() + endH * H), allianceTime: alliance });
const cur = (id: string, eventId: string, expires = true): EventCurrency => ({ id, name: `${id} coins`, eventId, expires, guidance: '' });
const base = (o: Partial<FocusInput> = {}): FocusInput => ({ now, rows: [], currencies: [], themes: [], royal: null, steps: [], openCodes: 0, eventConfidence: () => 'verified', ...o });

// ------------------------------------------------------------------ Today's Focus
t('priority order P1..P5 and deadline tiebreak', () => {
  const f = buildFocus(base({
    rows: [row('feast', 'live', -10, 3), row('fort', 'live', -2, 2), row('war', 'upcoming', 2, 5)],
    currencies: [cur('feast-coin', 'feast'), cur('fort-coin', 'fort')],
    themes: [{ label: 'Ace Lord · Day 3', theme: 'Daily Activity', eventId: 'ace-lord' }],
    steps: [{ key: 'citadel', title: 'Upgrade Citadel', detail: 'ready', href: '/tools/citadel' }], openCodes: 2,
  }));
  assert.deepEqual(f.map((x) => x.priority), [1, 1, 2, 3, 4, 5]);
  assert.equal(f[0]!.ref.id, 'fort-coin', 'earlier deadline first within P1');
});
t('only confirmed expiring currencies, only in the last 24h', () => {
  const f = buildFocus(base({ rows: [row('a', 'live', -1, 30), row('b', 'live', -1, 5)], currencies: [cur('a1', 'a'), cur('b1', 'b', false)] }));
  assert.equal(f.length, 0);
});
t('stable ids and order across countdown ticks', () => {
  const inp = base({ rows: [row('fort', 'live', -2, 2), row('war', 'upcoming', 2, 5)], currencies: [cur('fc', 'fort')], openCodes: 1 });
  const a = buildFocus(inp).map((x) => x.id);
  const b = buildFocus({ ...inp, now: new Date(now.getTime() + 25_000) }).map((x) => x.id);
  assert.deepEqual(a, b);
});
t('dedupes the same event (theme vs starting soon)', () => {
  const f = buildFocus(base({ rows: [row('ace-lord', 'upcoming', 1, 5)], themes: [{ label: 'Ace Lord · Day 3', theme: 'X', eventId: 'ace-lord' }] }));
  assert.equal(f.filter((x) => x.ref.id === 'ace-lord').length, 1);
  assert.equal(f[0]!.priority, 2);
});
t('no data → no recommendations (nothing invented)', () => assert.deepEqual(buildFocus(base()), []));
t('dismissal hides until boundary, then expires', () => {
  const f = buildFocus(base({ openCodes: 1 }));
  const st = { [f[0]!.id]: { s: 'dismissed' as const, exp: f[0]!.boundary } };
  assert.equal(applyFocusState(f, st, now.getTime()).open.length, 0);
  assert.equal(applyFocusState(f, st, now.getTime()).dismissed.length, 1);
  assert.equal(applyFocusState(f, st, f[0]!.boundary + 1).open.length, 1);
  assert.equal(f[0]!.boundary, nextUtcReset(now), 'daily items expire at 00:00 UTC');
});
t('event-bound items expire at the event boundary and new instances get new ids', () => {
  const f = buildFocus(base({ rows: [row('fort', 'live', -2, 2)], currencies: [cur('fc', 'fort')] }));
  assert.equal(f[0]!.boundary, now.getTime() + 2 * H);
  const g = buildFocus(base({ now: new Date(now.getTime() + 7 * 86_400_000), rows: [{ ...row('fort', 'live', -2, 2), start: new Date(now.getTime() + 7 * 86_400_000 - 2 * H), end: new Date(now.getTime() + 7 * 86_400_000 + 2 * H) }], currencies: [cur('fc', 'fort')] }));
  assert.notEqual(f[0]!.id, g[0]!.id);
});

// ------------------------------------------------------------------ War Council
const item = (id: string, points: BagItem['points'], confidence: BagItem['confidence'] = 'verified', group: BagItem['group'] = 'Speedups'): BagItem => ({ id, label: id, group, unit: 'item', points, confidence });
const day = (key: string, d: number, items: BagItem[], isToday = false) => ({ key, day: d, label: `L${d}`, items, isToday }) as EventPrep['today'] & object;
t('use / save / unknown classification', () => {
  const a = item('a', { AL3: 10, AL5: 5 }), b = item('b', { AL3: 10, AL5: 30 }), c = item('c', { AL5: 7 }), d = item('d', { AL3: 4 }, 'estimate');
  const prep = { event: 'Ace Lord', eventId: 'ace-lord', today: day('AL3', 3, [a, b, d], true), later: [day('AL5', 5, [a, b, c])], holdBack: [] } as unknown as EventPrep;
  const out = buildCouncil({ prep, tomorrowStarts: [ev('fort', 'Fort Contest')] });
  const k = Object.fromEntries(out.map((x) => [x.subject, x.kind]));
  assert.deepEqual(k, { a: 'use', b: 'save', c: 'save', d: 'unknown', 'Fort Contest': 'prepare' });
  assert.equal(out[0]!.kind, 'use');
});
t('goal conflict is flagged, not overridden', () => {
  const s = item('s', { AL3: 10 }, 'verified', 'Shards');
  const prep = { event: 'Ace Lord', eventId: 'ace-lord', today: day('AL3', 3, [s], true), later: [], holdBack: [] } as unknown as EventPrep;
  assert.match(buildCouncil({ prep, tomorrowStarts: [], goalGroups: new Set(['Shards']) })[0]!.why, /goals that use this/);
});

// ------------------------------------------------------------------ My Kingdom
const levels = [{ level: 21, requires: [{ building: 'Wall', level: 20 }], cost: { food: 1000, wood: 500 }, baseSeconds: 100 }] as never;
const bonus = { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 };
t('unknown inventory or buildings → never ready', () => {
  assert.equal(citadelReadiness(levels, { from: 20, owned: {}, bonuses: bonus })!.status, 'unknown');
  assert.equal(citadelReadiness(levels, { from: 20, owned: { food: 5000, wood: 5000 }, bonuses: bonus })!.status, 'unknown');
});
t('ready only when everything known and enough', () => {
  const r = citadelReadiness(levels, { from: 20, owned: { food: 1000, wood: 500 }, bonuses: bonus, buildingLevels: { wall: 20 } })!;
  assert.equal(r.status, 'ready'); assert.equal(r.basis, 'base');
  assert.equal(citadelReadiness(levels, { from: 20, owned: { food: 999, wood: 500 }, bonuses: bonus, buildingLevels: { wall: 20 } })!.status, 'not-ready');
});
t('cost cuts are applied once via the planner formula and shown as the basis', () => {
  const b2 = { ...bonus, costReductionPct: 10 };
  const r = citadelReadiness(levels, { from: 20, owned: { food: 900, wood: 450 }, bonuses: b2, buildingLevels: { wall: 20 } })!;
  assert.equal(r.basis, 'adjusted'); assert.ok(r.resources[0]!.need < 1000); assert.equal(r.status, 'ready');
  assert.equal(hasCostCuts({ ...b2, off: { costReductionPct: true } }), false, 'switched-off cuts ignored');
});
t('missing cost data → unknown with reason', () => {
  const r = citadelReadiness([{ level: 21, requires: [], cost: {}, baseSeconds: null }] as never, { from: 20, owned: {}, bonuses: bonus })!;
  assert.notEqual(r.status, 'ready');
});

// ------------------------------------------------------------------ Layout and personalisation
t('old saves get defaults; unknown ids dropped; new sections inserted; focus never hidden', () => {
  assert.deepEqual(normaliseLayout(undefined).order, [...HOME_SECTIONS]);
  const l = normaliseLayout({ order: ['tools', 'gone', 'focus'], hidden: ['focus', 'realm', 'x'] });
  assert.ok(!l.order.includes('gone')); assert.equal(l.order.length, HOME_SECTIONS.length); assert.deepEqual(l.hidden, ['realm']);
  assert.equal(l.order.indexOf('tools') < l.order.indexOf('focus'), true, 'player order kept');
});
t('columns and mobile order', () => {
  // Default Home is the shorter one; every section still has a column when switched on.
  assert.deepEqual(arrange(DEFAULT_LAYOUT).all, ['denMarch', 'focus', 'checklist', 'events', 'kingdom', 'tools', 'community']);
  const a = arrange({ ...DEFAULT_LAYOUT, hidden: [] });
  assert.deepEqual(a.all, ['denMarch', 'focus', 'checklist', 'events', 'council', 'kingdom', 'tools', 'community', 'realm']);
  assert.deepEqual(a.main, ['denMarch', 'focus', 'events', 'council', 'community']); assert.deepEqual(a.side, ['checklist', 'kingdom', 'tools', 'realm']);
});
t('saved layouts move to the shorter Home once, keeping the player order', () => {
  const l = simplifyLayout({ order: ['tools', 'focus'], hidden: ['community'], collapsed: [] });
  assert.deepEqual(l.hidden.sort(), ['community', 'council', 'realm']); assert.ok(l.collapsed.includes('checklist'));
  // The den march card is new, so it goes first; the player's own order follows.
  assert.deepEqual(l.order.slice(0, 2), ['denMarch', 'tools']); assert.ok(l.order.indexOf('tools') < l.order.indexOf('focus'));
});
t('move and goal ordering', () => {
  assert.deepEqual(move(['a', 'b', 'c'], 'c', -1), ['a', 'c', 'b']); assert.deepEqual(move(['a'], 'a', -1), ['a']);
  const g = [{ key: 'x' }, { key: 'y' }, { key: 'z' }];
  assert.deepEqual(orderGoals(g, { primaryGoal: 'z', pinnedGoals: ['y'] }).map((x) => x.key), ['z', 'y', 'x']);
  assert.equal(normaliseLayout({ pinnedGoals: ['a', 'b', 'c', 'd'] }).pinnedGoals.length, 3);
});
t('home state belongs to each profile and survives backups', () => {
  for (const k of ['homeFocus', 'homeLayout']) assert.ok((PROFILE_KEYS as readonly string[]).includes(k) && !(DEVICE_KEYS as readonly string[]).includes(k), k);
  const st = useAppStore.getState();
  st.setFocusState('codes:2026-12-16', 'dismissed', Date.now() + H);
  st.setHomeLayout({ primaryGoal: 'citadel', hidden: ['realm'] });
  const first = st.activeProfile;
  const second = useAppStore.getState().addProfile('Farm');
  useAppStore.getState().switchProfile(second);
  assert.deepEqual(useAppStore.getState().homeFocus, {}); assert.equal(normaliseLayout(useAppStore.getState().homeLayout).primaryGoal, '');
  useAppStore.getState().switchProfile(first);
  assert.equal(useAppStore.getState().homeFocus['codes:2026-12-16']!.s, 'dismissed');
  const heroes = [{ id: 'khaos', rarity: 5 as const }];
  const r = validateBackup<typeof defaultState>({ app: 'frozen-codex', schema: 1, profile: { troopFocus: 'All', castles: [{ id: 'main', name: 'Main', kind: 'main' }], claimedCodes: [], roster: {}, homeLayout: useAppStore.getState().homeLayout, homeFocus: useAppStore.getState().homeFocus } }, heroes).data;
  assert.equal(r.homeLayout!.primaryGoal, 'citadel'); assert.equal(r.homeFocus!['codes:2026-12-16']!.s, 'dismissed');
  const old = validateBackup<typeof defaultState>({ app: 'frozen-codex', schema: 1, profile: { troopFocus: 'All', castles: [{ id: 'main', name: 'Main', kind: 'main' }], claimedCodes: [], roster: {}, realm: { number: '1', ageWeeks: 3, server: '', lordName: '' } } }, heroes).data;
  assert.equal((old as Record<string, unknown>).homeLayout, undefined, 'older backups restore unchanged');
});
t('expired focus entries are pruned on write', () => {
  const st = useAppStore.getState();
  useAppStore.setState({ homeFocus: { old: { s: 'done', exp: 1 } } });
  st.setFocusState('new', 'done', Date.now() + H);
  assert.deepEqual(Object.keys(useAppStore.getState().homeFocus), ['new']);
});

// ------------------------------------------------------------------ Shared clocks and wiring
t('one timer per interval', () => {
  const src = readFileSync(join(root, 'src/store/useNow.ts'), 'utf8');
  assert.ok(src.includes('clocks.get(ms)') && src.includes('cur.stop()') && src.includes('clearInterval(id)'));
});
t('Home keeps every feature reachable', () => {
  const home = readFileSync(join(root, 'app/(tabs)/index.tsx'), 'utf8');
  for (const c of ['KingdomBanner', 'TodaysFocus', 'ActiveEvents', 'ChecklistSection', 'WarCouncil', 'MyKingdom', 'MyTools', 'CodexHomeCard', 'RealmInfo', 'UpdateBanner', 'AutoWhatsNew', 'CustomiseHome']) assert.ok(home.includes(`<${c}`), c);
assert.ok(!home.includes('<GetStarted') && !home.includes('MyAccount'), 'no account setup tracker on Home');
  const realm = readFileSync(join(root, 'src/components/home/RealmInfo.tsx'), 'utf8');
  assert.ok(realm.includes('<Dashboard') && realm.includes('<CycleWeekPicker'));
  const kingdom = readFileSync(join(root, 'src/components/home/MyKingdom.tsx'), 'utf8');
  assert.ok(kingdom.includes('<UpdateCastle'));
});

t('estimate-only day values never become Use now / Save', () => {
  const x = { ...item('x', { AL6: 50000 }, 'estimate'), verifiedDays: ['AL3'] } as BagItem;
  const prep = { event: 'Ace Lord', eventId: 'ace-lord', today: day('AL6', 6, [x], true), later: [], holdBack: [] } as unknown as EventPrep;
  assert.equal(buildCouncil({ prep, tomorrowStarts: [] })[0]!.kind, 'unknown');
});
console.log(`Home command centre: ${n} tests passed`);
