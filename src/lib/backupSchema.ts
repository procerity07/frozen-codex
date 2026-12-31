/**
 * Schema for backup files. Every field has a type, and numbers have a range. Nested objects are checked
 * field by field. A bad value falls back to the default (or the bad entry is dropped) and is listed in
 * `warnings`, so one broken field never stops the rest of a backup loading, and nothing malformed gets
 * into the app's saved state. Pure (no React Native imports) so scripts/test-backup.ts can run it.
 */
import { DEFAULT_LAYOUT, type HomeLayout } from '@/lib/homeLayout';
import { DEFAULT_ART_PREFS } from '@/lib/artPrefs';
import type { BagDayKey, Hero, MyCode } from '@/types/game';
import { DEFAULT_BRIEFING, DEFAULT_STRATEGY, MODES, normaliseStrategy, PARTICIPATIONS, PRESETS, RULE_KINDS, TROOP_PICKS, type AutomationRule, type BriefingPrefs, type ItemRule, type NotifyKey, type Override, type Reserve, type StrategySettings, type TroopPrefs } from '@/lib/strategy/types';
import { clampEntry, type RosterEntry } from '@/lib/roster';
import { migrateHive, type Hive } from '@/lib/hive';
import { cleanAllianceTime, type AllianceTime } from '@/lib/allianceTimes';
import type { Reminder } from '@/lib/reminders';
import type { BuildBonuses } from '@/lib/calculators';
import type { AppState, CurioChoice } from '@/store/useAppStore';
import { DRACONIC_QUALITIES } from '@/data/seed/draconicStones';
import { DRACONIC_LIMITS, type DraconicEntry, type DraconicStones } from '@/lib/draconic';
import { ARMOURY_SECTIONS, MATERIALS, PLAN_LIMITS, STAR_TOP, type ArmouryInventory, type ArmouryPlan, type ArmouryPlans, type ArmouryPrefs, type PlanTarget } from '@/lib/armoury';
import { APPRECIATIONS, LIBRARY_LIMITS as LL, type LibraryPrefs, type LibraryState } from '@/lib/library';

/** Backup file format version written by this app. Bump it and add a step to MIGRATIONS when the format changes. */
import { DEFAULT_KEEP, type ChronEvent, type CostOverride, type KeepGoal, type KeepProfile, type KeepSnapshot, type TrophyState } from '@/lib/keep/types';
import { BONUS_CATEGORIES, COST_RESOURCES, type BonusPreset, type BonusSettings, type CustomBonus } from '@/lib/bonuses';
export const BACKUP_SCHEMA = 1;

type Ctx = { path: string; warn: (msg: string) => void };
/** Checks a value; returns the cleaned value, or `undefined` when it is unusable. */
export type Schema<T> = (v: unknown, c: Ctx) => T | undefined;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const sub = (c: Ctx, key: string | number): Ctx => ({ ...c, path: c.path ? `${c.path}.${key}` : String(key) });
// Keys that could change object prototypes are never copied.
const BAD_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export const num = (min: number, max: number, int = true): Schema<number> => (v, c) => {
  if (typeof v !== 'number' || !Number.isFinite(v)) { if (v !== undefined) c.warn(`${c.path}: not a number`); return undefined; }
  const n = int ? Math.round(v) : v;
  if (n < min || n > max) { c.warn(`${c.path}: ${n} is outside ${min}–${max}`); return Math.min(max, Math.max(min, n)); }
  return n;
};
export const str = (max = 200, pattern?: RegExp): Schema<string> => (v, c) => {
  if (typeof v !== 'string') { if (v !== undefined) c.warn(`${c.path}: not text`); return undefined; }
  if (pattern && !pattern.test(v)) { c.warn(`${c.path}: wrong format`); return undefined; }
  return v.length > max ? v.slice(0, max) : v;
};
export const bool: Schema<boolean> = (v, c) => {
  if (typeof v !== 'boolean') { if (v !== undefined) c.warn(`${c.path}: not true/false`); return undefined; }
  return v;
};
export const oneOf = <T extends string>(values: readonly T[]): Schema<T> => (v, c) => {
  if (typeof v === 'string' && (values as readonly string[]).includes(v)) return v as T;
  if (v !== undefined) c.warn(`${c.path}: unknown value`);
  return undefined;
};
/** Array of items; bad items are dropped. */
export const arr = <T>(item: Schema<T>, max = 1000): Schema<T[]> => (v, c) => {
  if (!Array.isArray(v)) { if (v !== undefined) c.warn(`${c.path}: not a list`); return undefined; }
  if (v.length > max) c.warn(`${c.path}: only the first ${max} kept`);
  const out: T[] = [];
  v.slice(0, max).forEach((x, i) => { const r = item(x, sub(c, i)); if (r !== undefined) out.push(r); });
  return out;
};
/** The most of each that can be saved. Backups and linked devices keep this many, so saving stops there too. */
export const MAX_MARCHES = 200;
export const MAX_HIVES = 200;

/** Object used as a map (string keys); bad entries are dropped. */
export const rec = <T>(value: Schema<T>, maxKeys = 2000, keyMax = 100): Schema<Record<string, T>> => (v, c) => {
  if (!isObj(v)) { if (v !== undefined) c.warn(`${c.path}: not an object`); return undefined; }
  const out: Record<string, T> = {};
  let n = 0;
  for (const [k, x] of Object.entries(v)) {
    if (BAD_KEYS.has(k) || k.length > keyMax) { c.warn(`${c.path}: skipped key`); continue; }
    if (++n > maxKeys) { c.warn(`${c.path}: only the first ${maxKeys} kept`); break; }
    const r = value(x, sub(c, k));
    if (r !== undefined) out[k] = r;
  }
  return out;
};
/**
 * Object with known fields. Required fields that are missing or bad take the value in `fallback`
 * (or make the whole object unusable when there is no fallback); optional fields are left out.
 */
export const obj = <T extends object>(shape: { [K in keyof T]-?: Schema<T[K]> }, fallback?: T, optional: string[] = []): Schema<T> => (v, c) => {
  if (v === undefined) return undefined; // missing: the app keeps its own default
  if (!isObj(v)) { c.warn(`${c.path}: not an object`); return fallback ? { ...fallback } : undefined; }
  const out: Partial<T> = {};
  for (const k of Object.keys(shape) as (keyof T)[]) {
    const r = shape[k](v[k as string], sub(c, k as string));
    if (r !== undefined) out[k] = r;
    else if (optional.includes(k as string)) continue;
    else if (fallback) out[k] = fallback[k];
    else { c.warn(`${sub(c, k as string).path}: missing, entry skipped`); return undefined; }
  }
  return out as T;
};

// ---- Personal Strategy ----
const DAY_KEY = /^(AL[1-7]|AR[1-6])$/;
const HHMM_24 = /^([01]\d|2[0-3]):[0-5]\d$/;
const t24 = str(5, HHMM_24);
const itemRule = obj<ItemRule>({ kind: oneOf(RULE_KINDS), event: str(80), day: str(3, DAY_KEY) as Schema<BagDayKey> }, undefined, ['event', 'day']);
const reserve = obj<Reserve>({ qty: num(0, 1e9, false), unit: oneOf(['count', 'minutes', 'hours', 'days'] as const) });
const override = obj<Override>({ id: str(60), mode: (v, c) => (v === null ? null : oneOf(MODES)(v, c)), item: str(100), allow: bool, until: num(0, 1e14), end: oneOf(['time', 'reset', 'event-start', 'event-end'] as const), set: num(0, 1e14) }, undefined, ['mode', 'item', 'allow']);
const notifyKeys = Object.keys(DEFAULT_BRIEFING.notify) as NotifyKey[];
const strategySchema: Schema<StrategySettings> = (v, c) => {
  const r = obj<StrategySettings>({
    v: num(1, 1) as Schema<1>, configured: bool, preset: oneOf(PRESETS),
    troop: obj<TroopPrefs>({ style: oneOf(['mixed', 'none', 'single'] as const), second: (x, cc) => (x === null ? null : oneOf(TROOP_PICKS)(x, cc)), order: arr(oneOf(TROOP_PICKS), 3) }, DEFAULT_STRATEGY.troop),
    events: rec(oneOf(PARTICIPATIONS), 300, 80), freeRewards: bool,
    categoryRules: rec(itemRule, 50, 40), itemRules: rec(itemRule, 500, 100), reserves: rec(reserve, 500, 100),
    overrides: arr(override, 20), priorities: arr(oneOf(['heroes', 'buildings', 'research', 'equipment', 'troops', 'dragon'] as const), 6),
    briefing: obj<BriefingPrefs>({
      logins: arr(t24, 4), bedtime: t24, quiet: obj({ on: bool, from: t24, to: t24 }, DEFAULT_BRIEFING.quiet), briefingAt: t24,
      notify: obj(Object.fromEntries(notifyKeys.map((k) => [k, bool])) as { [K in NotifyKey]: Schema<boolean> }, DEFAULT_BRIEFING.notify), maxPerDay: num(0, 10), detail: oneOf(['compact', 'standard', 'detailed'] as const),
    }, DEFAULT_BRIEFING),
    automations: arr(obj<AutomationRule>({ id: str(60), template: str(60), on: bool, params: rec((x, cc) => (typeof x === 'number' ? num(-1e9, 1e9, false)(x, cc) : str(100)(x, cc)), 10, 40) }, undefined, ['params']), 30),
    targets: rec(num(0, 1e12), 13, 3) as Schema<Partial<Record<BagDayKey, number>>>, durations: rec(num(0, 600), 50, 40), setAt: num(0, 1e14),
  }, DEFAULT_STRATEGY)(v, c);
  if (!r) return r;
  for (const k of Object.keys(r.targets)) if (!DAY_KEY.test(k)) delete (r.targets as Record<string, number>)[k];
  return normaliseStrategy(r);
};

// ---- Field schemas ----
const nullNum: Schema<number | null> = (v, c) => (v === null ? null : num(0, 1e13)(v, c));
const BIG = 1e15; // resource counts can be very large
const pct = num(0, 1000, false);
const count = num(0, BIG);
const week = num(0, 100_000);
const id = str(100);
const hhmm = /^\d{1,2}:\d{2}$/;
const QUALITIES = ['Common', 'Uncommon', 'Superb', 'Epic', 'Legendary'] as const;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const castle = obj({ id, name: str(60), kind: oneOf(['main', 'farm'] as const) });
type Castle = { id: string; name: string; kind: 'main' | 'farm' };
/** Castle list with exactly one main castle and no repeated ids, so screens that need a castle always have one. */
const castles: Schema<Castle[]> = (v, c) => {
  const list = arr(castle, 20)(v, c);
  if (!list) return undefined;
  const seen = new Set<string>();
  const out: Castle[] = [];
  let main = false;
  for (const x of list) {
    if (seen.has(x.id)) { c.warn(`${c.path}: repeated castle ${x.id} skipped`); continue; }
    seen.add(x.id);
    if (x.kind === 'main') { if (main) { c.warn(`${c.path}: second main castle kept as a farm`); out.push({ ...x, kind: 'farm' }); continue; } main = true; }
    out.push(x);
  }
  if (!main) { c.warn(`${c.path}: no main castle, one was added`); out.unshift({ id: seen.has('main') ? `main-${Date.now().toString(36)}` : 'main', name: 'Main Castle', kind: 'main' }); }
  return out;
};
const reminder: Schema<Reminder> = obj<Reminder>({
  id, title: str(120), days: arr(num(0, 6), 7), time: str(5, hhmm), zone: oneOf(['utc', 'local'] as const), enabled: bool,
});
const allianceTime: Schema<AllianceTime> = (v, c) => {
  const r = obj<AllianceTime>({
    time: str(5, hhmm), altTime: str(5, hhmm), anchorWeek: week, zone: oneOf(['utc', 'local'] as const),
    days: arr(oneOf(WEEKDAYS), 7), date: str(10, /^\d{4}-\d{2}-\d{2}$/), dateTime: str(5, hhmm),
  }, undefined, ['altTime', 'days', 'date', 'dateTime'])(v, c);
  return r ? cleanAllianceTime(r) ?? undefined : undefined;
};
const bonuses = obj<BuildBonuses>({
  civilSpeedPct: pct, builderGearPct: pct, vipPct: pct, institutePct: pct, costReductionPct: num(0, 100, false),
  flatCut: obj({ food: count, wood: count, stone: count, iron: count }, undefined, ['food', 'wood', 'stone', 'iron']),
  costPctBy: obj({ food: num(0, 100, false), wood: num(0, 100, false), stone: num(0, 100, false), iron: num(0, 100, false) }, undefined, ['food', 'wood', 'stone', 'iron']),
  off: rec(bool, 10),
}, { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 }, ['flatCut', 'costPctBy', 'off']);
const levels = rec(num(0, 1000));
const citadel = obj<AppState['citadel']>({
  from: num(1, 100), to: num(1, 100), owned: rec(count, 50), bonuses: bonuses as Schema<BuildBonuses>,
  buildingLevels: levels, equipLevels: levels, equipGoals: levels, pieceLevels: levels, pieceStars: rec(num(0, 10)), skipBuildings: bool, levelSet: bool, researchLevels: levels, researchGoals: levels, researchSpeedPct: num(0, 1000, false), setGear: rec(num(0, 10)),
}, { from: 15, to: 25, owned: {}, bonuses: { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 } },
['buildingLevels', 'equipLevels', 'equipGoals', 'pieceLevels', 'pieceStars', 'skipBuildings', 'levelSet', 'researchLevels', 'researchGoals', 'researchSpeedPct', 'setGear']);
const curio = obj<CurioChoice>({
  kind: oneOf(['exclusive', 'light'] as const), quality: oneOf(QUALITIES), stars: num(0, 10), enhancement: num(0, 100), equipped: bool,
}, undefined, ['equipped']);
const soulfice = obj<AppState['soulficeChoice'][string]>({ quality: str(30), kind: str(30), enhancement: num(0, 100), equipped: bool }, undefined, ['equipped']);
const hive: Schema<Hive> = (v, c) => {
  if (!isObj(v)) { c.warn(`${c.path}: not a hive plan`); return undefined; }
  try { return migrateHive(v); } catch { c.warn(`${c.path}: hive plan could not be read`); return undefined; }
};

const gid = str(100, /^[a-z0-9][a-z0-9_#-]{0,99}$/i);
/** Library data: unknown guide ids are kept (a newer app version may have them); text and counts are capped. */
const library = obj<LibraryState>({
  bookmarks: rec(num(0, 1e14), 1000),
  progress: rec(obj<LibraryState['progress'][string]>({ s: num(0, 1000), p: num(0, 100), t: num(0, 1e14), done: bool, v: num(1, 10_000) }, undefined, ['done', 'v']), LL.progress),
  sections: rec(num(0, 1e14), LL.sections),
  authors: rec(num(0, 1e14), 200),
  collections: rec(obj({ name: str(LL.collectionName), ids: arr(gid, LL.collectionSize), t: num(0, 1e14) }), LL.collections),
  notes: rec(obj<LibraryState['notes'][string]>({ g: gid, s: num(0, 1000), text: str(LL.noteText), t: num(0, 1e14) }, undefined, ['s']), LL.notes),
  thanks: rec(arr(oneOf(APPRECIATIONS.map((a) => a.id)), 4), 1000),
  dismissed: rec(num(0, 1e14), LL.dismissed),
}, { bookmarks: {}, progress: {}, sections: {}, authors: {}, collections: {}, notes: {}, thanks: {}, dismissed: {} });
/** Armoury plans keep only targets (piece key -> level/stars); unknown piece keys from a newer version are kept by the key pattern. */
const armouryPlans = obj<ArmouryPlans>({
  plans: arr(obj<ArmouryPlan>({ id: str(40), name: str(PLAN_LIMITS.name), created: num(0, 1e14), updated: num(0, 1e14), archived: bool, note: str(PLAN_LIMITS.note),
    targets: rec(obj<PlanTarget>({ lv: num(0, 200), st: num(0, STAR_TOP) }, undefined, ['lv', 'st']), 100) }, undefined, ['archived', 'note']), PLAN_LIMITS.plans),
  active: str(40),
}, { plans: [] }, ['active']);
const armouryInventory: Schema<ArmouryInventory> = rec(obj({ n: num(0, 1e12), t: num(0, 1e14) }), MATERIALS.length + 20) as Schema<ArmouryInventory>;
const draconicStones: Schema<DraconicStones> = rec(obj<DraconicEntry>({ q: oneOf(DRACONIC_QUALITIES), lv: num(0, DRACONIC_LIMITS.level), st: num(0, 12) }, undefined, ['q', 'lv', 'st']), 12) as Schema<DraconicStones>;
const armouryPrefs = obj<ArmouryPrefs>({ section: oneOf(ARMOURY_SECTIONS), view: oneOf(['visual', 'quick'] as const), compact: bool, relevantOnly: bool, hideInventory: bool },
  { section: 'overview', view: 'visual', compact: true, relevantOnly: false, hideInventory: false });
const libraryPrefs = obj<LibraryPrefs>({ view: oneOf(['shelf', 'list'] as const), textScale: num(0.8, 1.6, false) }, { view: 'shelf', textScale: 1 });

/** Profile fields and their schemas. Keys not listed here are never restored. */
export function profileSchema(heroes: Pick<Hero, 'id' | 'rarity'>[]) {
  const byId = new Map(heroes.map((h) => [h.id, h]));
  const roster: Schema<Record<string, RosterEntry>> = (v, c) => {
    const raw = rec((x: unknown) => (isObj(x) ? x : undefined), 500)(v, c);
    if (!raw) return undefined;
    const out: Record<string, RosterEntry> = {};
    for (const [hid, e] of Object.entries(raw)) {
      const hero = byId.get(hid);
      if (!hero) {
        // A hero this version doesn't know yet (added by newer game data elsewhere) is kept, checked by its own
        // stars, so it isn't lost; badly formed ids are refused.
        if (!/^[a-z0-9][a-z0-9_-]{0,39}$/i.test(hid)) { c.warn(`roster.${hid}: not a hero id, skipped`); continue; }
        const st = Math.round(Number((e as Partial<RosterEntry>).stars) || 2);
        out[hid] = clampEntry({ rarity: (st >= 5 ? 5 : Math.max(2, Math.min(4, st))) as Hero['rarity'] }, e as Partial<RosterEntry>);
        c.warn(`roster.${hid}: hero not in this version's data yet, kept as saved`);
        continue;
      }
      out[hid] = clampEntry(hero, e as Partial<RosterEntry>); // keeps stars, level, +N and bond in the game's limits
    }
    return out;
  };
  return {
    troopFocus: oneOf(['Infantry', 'Cavalry', 'Archer', 'All'] as const),
    realm: obj({ number: str(20), ageWeeks: num(0, 10_000), server: str(20), lordName: str(60) }, { number: '', ageWeeks: 0, server: '', lordName: '' }),
    castles,
    checklist: obj({ dateKey: str(20), done: rec(bool) }, { dateKey: '', done: {} }),
    cooldowns: rec(num(0, 1e14)),
    claimedCodes: arr(str(60), 2000),
    myCodes: arr(obj<MyCode>({ code: str(60), rewards: str(200), addedOn: str(20) }), 500),
    aceLordAnchorWeek: week,
    rotationAnchorWeek: week,
    alarms: rec(bool),
    alarmLeadMinutes: num(0, 1440),
    manifestUrl: str(500, /^(|https:\/\/.*)$/),
    bagInventory: rec(count),
    citadel,
    savedCalcs: rec(rec(num(-BIG, BIG, false), 200), 200),
    dismissedUpdate: str(40),
    roster,
    showPortraits: bool,
    hapticsOn: bool,
    openSections: rec(bool, 300, 80),
    favouriteTools: arr(str(80), 20),
    favouritesSet: bool,
    onboarded: bool,
    seenWhatsNew: str(40),
    setupHidden: bool,
    tourDone: bool,
    reminders: arr(reminder, 100),
    hives: arr(hive, MAX_HIVES),
    mailDesigns: arr(obj<{name:string; code:string}>({ name: str(60), code: str(16000) }), 50),
    allianceTimes: rec(allianceTime, 100),
    translateMode: str(20),
    myStats: rec(num(-BIG, BIG, false), 500),
    myStatsAt: rec(num(0, 1e14), 500),
    bonusBase: arr(str(20), 20),
    curioChoice: rec(curio, 500),
    speedups: rec(count, 100),
    resourceUse: oneOf(['remember', 'ignore'] as const),
    ownedAt: num(0, 1e14),
    speedupMode: oneOf(['itemised', 'quick'] as const),
    speedupQuickMins: num(0, 10_000_000),
    relocated: rec(arr(str(120), 200), 50),
    wishlist: rec(obj({ stars: num(1, 7), enhancement: num(0, 8) }), 200),
    bonusSettings: obj<BonusSettings>({
      includeRecorded: bool,
      custom: arr(obj<CustomBonus>({ id: str(40), label: str(60), category: oneOf(BONUS_CATEGORIES), value: num(0, 2000, false), resource: oneOf(COST_RESOURCES), enabled: bool, expiresAt: num(0, 1e14) }, undefined, ['resource', 'expiresAt']), 50),
      presets: arr(obj<BonusPreset>({ id: str(40), name: str(40), includeRecorded: bool, bonuses: arr(obj<BonusPreset['bonuses'][number]>({ label: str(60), category: oneOf(BONUS_CATEGORIES), value: num(0, 2000, false), resource: oneOf(COST_RESOURCES), enabled: bool, hours: num(1, 24 * 365) }, undefined, ['resource', 'hours']), 50) }), 20),
    }, { includeRecorded: false, custom: [], presets: [] }),
    codexPrefs: obj<{ off: boolean; snoozeUntil: number; dismissed: Record<string, number>; submitted: Record<string, string>; sentTitles: Record<string, string>; sent: Record<string, { title: string; category: string; keys: string[]; at: string; dataVersion: number }>; thanked: string[] }>({ off: bool, snoozeUntil: num(0, 1e14), dismissed: rec(num(-1, 1e14), 500), submitted: rec(str(40), 500), sentTitles: rec(str(200), 500),
      sent: rec(obj({ title: str(200), category: str(40), keys: arr(str(80), 60), at: str(40), dataVersion: num(0, 1e9) }), 500), thanked: arr(str(100), 2000) },
      { off: false, snoozeUntil: 0, dismissed: {}, submitted: {}, sentTitles: {}, sent: {}, thanked: [] }, ['sentTitles', 'sent', 'thanked']),
    formations: rec(obj({ name: str(60), troop: str(20), heroIds: arr(str(80), 5), at: num(0, 1e14, false) }), MAX_MARCHES),
    soulficeChoice: rec(soulfice, 500),
    library,
    libraryPrefs,
    armouryPlans,
    armouryInventory,
    armouryPrefs,
    draconicStones,
    eventMotion: oneOf(['auto', 'on', 'off'] as const),
    kingdomMotion: oneOf(['auto', 'on', 'off'] as const),
    cycleConfirmed: bool,
    railCollapsed: bool,
    keep: obj<KeepProfile>({ title: str(40), crest: str(40), frame: str(40), court: arr(str(60, /^[a-z0-9-]+$/), 5), pinned: arr(str(60), 3), allianceName: str(60), allianceTag: str(8), power: nullNum, markers: bool, setupDone: bool, folded: arr(str(40), 40), hidden: arr(str(40), 20) }, DEFAULT_KEEP),
    keepGoals: arr(obj<KeepGoal>({ id: str(40), kind: oneOf(['building', 'hero-stars', 'collection', 'power', 'custom'] as const), name: str(120), ref: str(60), target: num(0, 1e13), current: num(0, 1e13), priority: ((v: unknown) => (v === 1 || v === 2 || v === 3 ? v : 2)) as Schema<1 | 2 | 3>, deadline: str(10, /^\d{4}-\d{2}-\d{2}$/), notes: str(500), created: str(40), completed: str(40), archived: bool }, undefined, ['ref', 'current', 'deadline', 'notes', 'completed', 'archived']), 200),
    keepOverrides: rec(obj<CostOverride>({ v: num(0, 1e15), note: str(200), at: str(40) }, undefined, ['note']), 2000, 80),
    trophies: rec(obj<TrophyState>({ at: str(40), found: bool }, undefined, ['found']), 200, 60),
    chronicle: arr(obj<ChronEvent>({ id: str(200), kind: oneOf(['citadel', 'building', 'hero', 'hero-stars', 'hero-enh', 'power', 'goal', 'achievement'] as const), at: str(40), ref: str(60), from: num(-1, 1e13), to: num(-1, 1e13), correction: bool, text: str(200), href: str(120) }, undefined, ['ref', 'from', 'to', 'correction', 'href']), 500),
    keepSnap: ((v: unknown, c: Ctx) => (v === null ? null : obj<KeepSnapshot>({ citadel: nullNum, buildings: rec(num(0, 100)), heroes: rec(obj({ s: num(0, 20), e: num(0, 20) })), power: nullNum, goalsDone: arr(str(60), 500) })(v, c))) as Schema<KeepSnapshot | null>,
    avatarHero: (v: unknown) => (v === undefined ? undefined : typeof v === 'string' && /^[a-z0-9-]{1,60}$/.test(v) ? v : null),
    homeFocus: rec(obj({ s: oneOf(['done', 'dismissed'] as const), exp: num(0, 1e14) }), 500, 200),
    strategy: strategySchema,
    briefingState: rec(obj({ s: oneOf(['done', 'dismissed', 'snoozed'] as const), exp: num(0, 1e14), sig: str(200) }, undefined, ['sig']), 500, 200),
    favouriteHeroes: arr(str(80), 500),
    favouriteEvents: arr(str(80), 200),
    eventThemes: rec(str(80), 200),
    eventProgress: rec(obj({ score: num(0, 1e15), at: num(0, 1e14) }), 500),
    artPrefs: obj({ gallery: oneOf(['standard', 'art'] as const), layout: oneOf(['grid', 'list'] as const), sort: oneOf(['focus', 'name', 'rarity'] as const), names: bool, interval: num(5, 20), shuffle: bool, enhancedOnly: bool, thumbs: bool }, DEFAULT_ART_PREFS, ['layout', 'sort']),
    homeLayout: obj<HomeLayout>({ order: arr(str(20), 20), hidden: arr(str(20), 20), collapsed: arr(str(20), 20), compactShortcuts: bool, primaryGoal: str(120), pinnedGoals: arr(str(120), 3), hiddenTasks: arr(str(80), 100) }, DEFAULT_LAYOUT),
  } satisfies Record<string, Schema<unknown>>;
}

/**
 * Steps that bring an older backup's profile up to the current format, keyed by the version they start from.
 * Version 0 is a bare profile with no wrapper (the oldest exports): it needs no field changes.
 */
const MIGRATIONS: Record<number, (p: Record<string, unknown>) => Record<string, unknown>> = {
  0: (p) => p,
};

/** Fewest usable fields a backup must have (exports hold about 30). Files without the app's wrapper need more. */
export const MIN_FIELDS_WRAPPED = 5;
export const MIN_FIELDS_BARE = 10;

export interface BackupResult<T> { data: Partial<T>; warnings: string[]; fromSchema: number }

/** Reads a parsed backup file (any version) into profile data that is safe to load. Throws only when nothing usable is there. */
export function validateBackup<T>(raw: unknown, heroes: Pick<Hero, 'id' | 'rarity'>[]): BackupResult<T> {
  if (!isObj(raw)) throw new Error('Backup is not a JSON object');
  const wrapped = raw.app === 'frozen-codex';
  if (wrapped && !isObj(raw.profile)) throw new Error('Backup has no profile data');
  if (wrapped && !(typeof raw.schema === 'number' && Number.isInteger(raw.schema) && raw.schema >= 1)) throw new Error('This backup has no valid version number');
  let schema = wrapped ? (raw.schema as number) : 0;
  if (schema > BACKUP_SCHEMA) throw new Error('This backup was made by a newer version of Frozen Codex. Update the app, then import it again.');
  let profile = (wrapped ? raw.profile : raw) as Record<string, unknown>;
  const fromSchema = schema;
  while (schema < BACKUP_SCHEMA) { profile = (MIGRATIONS[schema] ?? ((p) => p))(profile); schema++; }

  const warnings: string[] = [];
  const out: Record<string, unknown> = {};
  for (const [k, s] of Object.entries(profileSchema(heroes)) as [string, Schema<unknown>][]) {
    const r = s(profile[k], { path: k, warn: (m) => { if (warnings.length < 200) warnings.push(m); } });
    if (r !== undefined) out[k] = r;
  }
  // A real export holds every field. Too few usable ones means this is not a Frozen Codex backup (or it is badly
  // damaged), and loading it would reset the rest of the profile, so it is refused before anything changes.
  const need = wrapped ? MIN_FIELDS_WRAPPED : MIN_FIELDS_BARE;
  if (Object.keys(out).length < need) throw new Error(Object.keys(out).length ? 'This file has too little Frozen Codex data to be a backup. Nothing was changed.' : 'No Frozen Codex data found in this file. Nothing was changed.');
  return { data: out as Partial<T>, warnings, fromSchema };
}

// Compile-time check: every saved profile field has a schema (fails to build when a new field is added without one).
type Unchecked = Exclude<keyof import('@/store/useAppStore').PersistedState, keyof ReturnType<typeof profileSchema> | 'profiles' | 'activeProfile' | 'profileData'>;
const allFieldsChecked: [Unchecked] extends [never] ? true : Unchecked = true;
void allFieldsChecked;
