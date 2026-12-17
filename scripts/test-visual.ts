/**
 * Visual update: gallery preferences and columns, Events today grouping (live / soon / completed, UTC boundaries),
 * the shared cycle picker, profile avatars (scoped, validated, backed up) and the remembered sidebar.
 */
import assert from 'node:assert/strict';
import type { GameEvent } from '../src/types/game';
import { groupToday, todayEventRows, type TodayRow } from '../src/lib/todayEvents';
import { galleryColumns } from '../src/lib/heroArt';
import { DEFAULT_ART_PREFS, rosterLayout } from '../src/lib/artPrefs';
import { DEVICE_KEYS, PROFILE_KEYS, defaultState, useAppStore } from '../src/store/useAppStore';
import { validateBackup } from '../src/lib/backupSchema';
import { cycleForDate, rotationWeek, utcWeekStart } from '../src/lib/time';
import { events, heroes } from '../src/data/seed';

const mem = new Map<string, string>();
(globalThis as { window?: unknown }).window ??= { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear(), key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size; } } };

let n = 0; const t = (_: string, f: () => void) => { f(); n++; };
const H = 3_600_000;
const ev = (id: string, confidence: GameEvent['confidence'] = 'verified') => ({ id, name: id, confidence } as unknown as GameEvent);
const row = (id: string, s: number, e: number, conf?: GameEvent['confidence']): TodayRow => ({ ev: ev(id, conf), start: new Date(s), end: new Date(e), status: 'live', allianceTime: false });
const now = Date.parse('2026-12-17T14:00:00Z');

t('grouping: live, soon (chronological), completed, each event once', () => {
  const g = groupToday([row('b', now + 3 * H, now + 4 * H), row('a', now - H, now + H), row('c', now + H, now + 2 * H), row('d', now - 3 * H, now - 2 * H), row('a', now + 5 * H, now + 6 * H)], new Date(now));
  assert.deepEqual(g.live.map((r) => r.ev.id), ['a']);
  assert.deepEqual(g.soon.map((r) => r.ev.id), ['c', 'b']);
  assert.deepEqual(g.completed.map((r) => r.ev.id), ['d']);
});
t('grouping: estimated end times are never reported as completed', () => {
  const g = groupToday([row('x', now - 3 * H, now - H, 'estimate')], new Date(now));
  assert.equal(g.completed.length + g.live.length + g.soon.length, 0);
});
t('grouping: status follows the clock, not the stored status (boundary = end is exclusive)', () => {
  const r = row('y', now - H, now);
  assert.equal(groupToday([r], new Date(now)).completed.length, 1);
  assert.equal(groupToday([r], new Date(now - 1)).live.length, 1);
});
t('grouping: cross-midnight events from the real schedule stay live after 00:00 UTC', () => {
  const late = events.find((e) => e.id === 'conquest-of-lords')!; // Saturday 12:00 UTC for 22 hours (Ace Lord weeks; anchor 1 makes this one)
  const at = new Date('2026-12-20T05:00:00Z'); // Sunday, after midnight
  const g = groupToday(todayEventRows([late], at, { aceLordAnchorWeek: 1, rotationAnchorWeek: 1 }, {}), at);
  assert.deepEqual(g.live.map((r) => r.ev.id), ['conquest-of-lords'], 'Saturday run still live on Sunday morning');
  const after = new Date('2026-12-20T11:00:00Z');
  const g2 = groupToday(todayEventRows([late], after, { aceLordAnchorWeek: 1, rotationAnchorWeek: 1 }, {}), after);
  assert.equal(g2.live.length + g2.soon.length, 0);
});
t('UTC week boundary: Sunday 23:59 and Monday 00:00 fall in different weeks', () => {
  const sun = new Date('2026-12-20T23:59:59Z'); const mon = new Date('2026-12-21T00:00:00Z');
  assert.notEqual(utcWeekStart(sun).getTime(), utcWeekStart(mon).getTime());
  assert.notEqual(cycleForDate(sun, 0), cycleForDate(mon, 0));
  assert.notEqual(rotationWeek(sun, 0), rotationWeek(mon, 0));
});
t('cycle picker: choosing a week confirms the cycle and sets that week', () => {
  useAppStore.setState({ cycleConfirmed: false });
  const d = new Date(now);
  for (const w of [1, 2, 3, 4] as const) {
    useAppStore.getState().setCycleWeek(d, w);
    const s = useAppStore.getState();
    assert.equal(rotationWeek(d, s.rotationAnchorWeek), w);
    assert.equal(cycleForDate(d, s.aceLordAnchorWeek), w % 2 ? 'Ace Lord' : 'Arms Race');
  }
  assert.equal(useAppStore.getState().cycleConfirmed, true);
  assert.ok(DEVICE_KEYS.includes('cycleConfirmed'));
});
t('gallery prefs: grid by default, saved layout respected; columns 2 at 320, 3 at 390, 6–8 on desktop', () => {
  assert.equal(rosterLayout(DEFAULT_ART_PREFS), 'grid');
  assert.equal(rosterLayout({ ...DEFAULT_ART_PREFS, layout: 'list' }), 'list');
  assert.equal(galleryColumns(288, 8), 2); assert.equal(galleryColumns(358, 8), 3);
  const c = galleryColumns(1160, 8); assert.ok(c >= 6 && c <= 8);
});
t('avatar: per profile, validated, falls back to nothing for bad ids', () => {
  assert.ok(PROFILE_KEYS.includes('avatarHero' as never));
  assert.ok(DEVICE_KEYS.includes('railCollapsed'));
  const st = useAppStore.getState();
  st.setAvatarHero('khaos'); assert.equal(useAppStore.getState().avatarHero, 'khaos');
  st.setAvatarHero('<script>'); assert.equal(useAppStore.getState().avatarHero, null);
  st.setAvatarHero('khaos'); st.setAvatarHero(null); assert.equal(useAppStore.getState().avatarHero, null);
  assert.ok(!heroes.some((h) => h.id === 'not-a-hero'), 'unknown-id fixture is not a hero, so it shows the emblem');
});
t('avatar and rail survive a backup; bad values are dropped; old backups still load', () => {
  const hs = [{ id: 'khaos', rarity: 5 as const }];
  const base = { troopFocus: 'All', castles: [{ id: 'main', name: 'Main', kind: 'main' }], claimedCodes: [], roster: {} };
  const ok = validateBackup<typeof defaultState>({ app: 'frozen-codex', schema: 1, profile: { ...base, avatarHero: 'khaos', railCollapsed: true } }, hs).data;
  assert.equal(ok.avatarHero, 'khaos'); assert.equal(ok.railCollapsed, true);
  const bad = validateBackup<typeof defaultState>({ app: 'frozen-codex', schema: 1, profile: { ...base, realm: { number: '1', ageWeeks: 3, server: '', lordName: '' }, avatarHero: '../x' } }, hs).data;
  assert.equal(bad.avatarHero ?? null, null);
  const old = validateBackup<typeof defaultState>({ app: 'frozen-codex', schema: 1, profile: { ...base, realm: { number: '1', ageWeeks: 3, server: '', lordName: '' } } }, hs).data;
  assert.equal((old as Record<string, unknown>).avatarHero, undefined);
});
console.log(`test-visual: ${n} passed`);
