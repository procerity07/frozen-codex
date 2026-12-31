/**
 * Conquest of Lords sign-up planner: types, the auto-sort rules, gap checks and the alliance-mail text.
 * Pure (no React Native imports) so scripts/test-conquest.ts can run it.
 *
 * Troop numbers (march and rally size) are kept in thousands: 350 = 350k, 1900 = 1.9m.
 */

export const TROOPS = ['Infantry', 'Cavalry', 'Archer'] as const;
export type Troop = (typeof TROOPS)[number];
export type BuildingId = 'hall' | 'n' | 'e' | 's' | 'w';
export const BUILDINGS: { id: BuildingId; name: string }[] = [
  { id: 'hall', name: 'Hall of Might' }, { id: 'n', name: 'North Spire' }, { id: 'e', name: 'East Spire' },
  { id: 's', name: 'South Spire' }, { id: 'w', name: 'West Spire' },
];
export const buildingName = (id: BuildingId) => BUILDINGS.find((b) => b.id === id)?.name ?? id;

export type Layout = 'type' | 'double' | 'manual';
export type Rank = 'tier' | 'rally';
export type Fill = 'tight' | 'strong';

export interface Settings {
  title: string;
  /** Battle day, YYYY-MM-DD. */
  date: string;
  /** When the 6-hour hold starts, HH:MM in UTC. Shift 1 runs 3 hours from here, then Shift 2. */
  start: string;
  /** Days before the battle that member sign-ups close (0 = they stay open). */
  closeDays: number;
  /** When member sign-ups close (ms since 1970), worked out from date, start and closeDays. The server enforces it. */
  closesAt: number | null;
  layout: Layout;
  rank: Rank;
  fill: Fill;
  /** Whether the captain's own march takes up part of their rally size. In the game it does not (the building shows march / (march + rally size)), so this is off unless an organiser turns it on. */
  capCounts: boolean;
  /** How the copied alliance mail and bulletin text look in the game. Missing on older events: DEFAULT_LOOK. */
  look?: Look;
}

/** In-game text styling for the copied plan. Colours are hex without '#'. */
export interface Look {
  /** Title size: h1 biggest, h3 smallest, 'none' normal text. */
  title: 'h1' | 'h2' | 'h3' | 'none';
  colors: boolean;
  titleColor: string;
  shiftColor: string;
  sendColor: string;
  /** Building names in bold. */
  bold: boolean;
}
export const DEFAULT_LOOK: Look = { title: 'h2', colors: true, titleColor: 'E91E63', shiftColor: 'F1C40F', sendColor: '2ECC71', bold: true };
/** Colours to pick from: pink, yellow, green, blue, orange, red, purple, white. */
export const LOOK_COLORS = ['E91E63', 'F1C40F', '2ECC71', '3498DB', 'E67E22', 'E74C3C', '9B59B6', 'FFFFFF'] as const;
const hex = (v: unknown, d: string) => (typeof v === 'string' && /^[0-9A-Fa-f]{6}$/.test(v) ? v.toUpperCase() : d);
/** A look from anywhere, with defaults for anything missing or odd. */
export function cleanLook(v: unknown): Look {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return {
    title: (['h1', 'h2', 'h3', 'none'] as const).includes(o.title as 'h1') ? (o.title as Look['title']) : DEFAULT_LOOK.title,
    colors: typeof o.colors === 'boolean' ? o.colors : DEFAULT_LOOK.colors,
    titleColor: hex(o.titleColor, DEFAULT_LOOK.titleColor), shiftColor: hex(o.shiftColor, DEFAULT_LOOK.shiftColor), sendColor: hex(o.sendColor, DEFAULT_LOOK.sendColor),
    bold: typeof o.bold === 'boolean' ? o.bold : DEFAULT_LOOK.bold,
  };
}
/** Characters as the game counts them: Russian (Cyrillic) letters count as 2. */
export { gameLength } from './messageDesigner';

export interface Signup {
  name: string;
  tag: string;
  troop: Troop;
  tier: number;
  /** Thousands. */
  march: number;
  /** Strongest Monster Den level they can solo. */
  den: number;
  captain: boolean;
  /** Thousands; 0 when not a captain. */
  rally: number;
  shifts: [boolean, boolean];
  ready: [boolean, boolean];
  /** A second troop type at the same tier, or none. A captain's super reinforcement lends everyone in the
   *  building the captain's stats, so these troops can still hold a building of that type. */
  alt?: Troop | null;
  /** March size with the second troop type (thousands); 0 when there is none. */
  altMarch?: number;
}

/** A sign-up as the leader sees it: its id is the hash the server gives it. */
export interface Entry extends Signup { id: string; updated?: number }

/** `send`: reinforcers asked to send less than their full march so more people fit (in thousands).
 *  `alt`: reinforcers who send their second troop type here. */
export interface Building { id: BuildingId; troop: Troop | null; captain: string | null; members: string[]; send?: Record<string, number>; alt?: string[] }
export interface ShiftPlan { buildings: Building[]; reserves: string[] }
/** Names and numbers copied into the plan so the published board needs no sign-up list. */
export type People = Record<string, { name: string; tag: string; troop: Troop; tier: number; march: number; rally: number; alt?: Troop; altMarch?: number }>;
export interface Plan { shifts: [ShiftPlan, ShiftPlan]; people: People; at: number }

/** Battle-day status: which captains are missing (by shift and building) and how long the Hall has been held. */
export interface Live { absent: string[]; holdMin: number; at: number }

export const READY_CHECKS = ['Speed-ups and resources saved for retraining', 'I will be online at the start of my shift'] as const;

export const DEFAULT_SETTINGS: Settings = { title: 'Conquest of Lords', date: '', start: '12:00', closeDays: 1, closesAt: null, layout: 'type', rank: 'tier', fill: 'tight', capCounts: false };

// ---------- numbers ----------

/** Reads "350k", "1.9m", "1,9m", "350,000", "1.900.000" or "350" (taken as thousands when under 10,000). Returns thousands. */
export function parseTroops(text: string): number {
  let t = text.trim().toLowerCase().replace(/[\s_']/g, '');
  // "350,000" / "1.900.000": thousands separators. Otherwise a comma is a decimal point ("1,9m").
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) return Math.max(0, Math.min(99_999, Math.round(Number(t.replace(/[.,]/g, '')) / 1000)));
  t = t.replace(',', '.');
  const m = t.match(/^(\d+(?:\.\d+)?)(k|m)?$/);
  if (!m) return 0;
  const n = Number(m[1]);
  const k = m[2] === 'm' ? n * 1000 : m[2] === 'k' ? n : n >= 10_000 ? n / 1000 : n;
  return Math.max(0, Math.min(99_999, Math.round(k)));
}
/** Thousands to the full number with commas: 350 → "350,000", 1900 → "1,900,000". */
export function fmtTroops(k: number): string {
  return String(Math.round(k * 1000)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// ---------- time ----------

/** Start of the hold (ms), or null if the date/time is not set. */
export function holdStart(s: Pick<Settings, 'date' | 'start'>): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date) || !/^\d{2}:\d{2}$/.test(s.start)) return null;
  const t = Date.parse(`${s.date}T${s.start}:00Z`);
  // Reject days and times that do not exist (2027-02-30, 24:00), which Date would roll over.
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 16) === `${s.date}T${s.start}` ? t : null;
}
export function computeClosesAt(s: Pick<Settings, 'date' | 'start' | 'closeDays'>): number | null {
  const t = holdStart(s);
  return t === null || !s.closeDays ? null : t - s.closeDays * 86_400_000;
}
/** The closing time to save. A new event whose chosen closing time has already passed stays open until the battle
 *  starts, or nobody could sign up. An edit that leaves the date, start and choice alone keeps its closing time. */
export function closingTime(s: Settings, before: Settings | null, now = Date.now()): number | null {
  if (before && before.date === s.date && before.start === s.start && before.closeDays === s.closeDays) return before.closesAt;
  const t = computeClosesAt(s);
  const start = holdStart(s);
  return !before && t !== null && t <= now && start !== null && start > now ? start : t;
}
const hhmm = (ms: number) => new Date(ms).toISOString().slice(11, 16);
/** "12:00 – 15:00 UTC" for shift 0 or 1. */
export function shiftTimes(s: Settings, shift: 0 | 1): string {
  const t = holdStart(s);
  if (t === null) return shift === 0 ? 'First 3 hours' : 'Next 3 hours';
  const a = t + shift * 3 * 3_600_000;
  return `${hhmm(a)} – ${hhmm(a + 3 * 3_600_000)} UTC`;
}
/** Which shift is running at `now`: 0, 1, or null before/after the hold. */
export function currentShift(s: Settings, now: number): 0 | 1 | null {
  const t = holdStart(s);
  if (t === null || now < t) return null;
  const h = (now - t) / 3_600_000;
  return h < 3 ? 0 : h < 6 ? 1 : null;
}

// ---------- checking sign-ups ----------

const clampInt = (v: unknown, lo: number, hi: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : '');

/** Cleans a sign-up from anywhere (the server holds whatever a device sent). Null when unusable. */
export function cleanSignup(v: unknown): Signup | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const name = text(o.name, 24);
  const troop = TROOPS.includes(o.troop as Troop) ? (o.troop as Troop) : null;
  if (!name || !troop) return null;
  const captain = o.captain === true;
  const alt = TROOPS.includes(o.alt as Troop) && o.alt !== troop ? (o.alt as Troop) : null;
  const sh = Array.isArray(o.shifts) ? o.shifts : [];
  const rd = Array.isArray(o.ready) ? o.ready : [];
  return {
    name, tag: text(o.tag, 5).toUpperCase(), troop, tier: clampInt(o.tier, 8, 13), march: clampInt(o.march, 0, 99_999), den: captain ? clampInt(o.den, 0, 999) : 0,
    captain, rally: captain ? clampInt(o.rally, 0, 99_999) : 0, shifts: [sh[0] === true, sh[1] === true], ready: [rd[0] === true, rd[1] === true],
    alt, altMarch: alt ? clampInt(o.altMarch, 0, 99_999) : 0,
  };
}

/** Event settings from anywhere, with defaults for anything missing or odd, so a damaged event still opens. */
export function cleanSettings(v: unknown): Settings {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const D = DEFAULT_SETTINGS;
  const one = <T extends string>(x: unknown, list: readonly T[], d: T): T => (list.includes(x as T) ? (x as T) : d);
  return {
    title: text(o.title, 40) || D.title, date: text(o.date, 10), start: typeof o.start === 'string' ? text(o.start, 5) : D.start,
    closeDays: o.closeDays === undefined ? D.closeDays : clampInt(o.closeDays, 0, 30),
    // Beyond this, dates can't be shown.
    closesAt: typeof o.closesAt === 'number' && Math.abs(o.closesAt) < 8e15 ? o.closesAt : null,
    layout: one(o.layout, ['type', 'double', 'manual'], D.layout), rank: one(o.rank, ['tier', 'rally'], D.rank), fill: one(o.fill, ['tight', 'strong'], D.fill),
    capCounts: typeof o.capCounts === 'boolean' ? o.capCounts : D.capCounts,
    ...(o.look === undefined ? {} : { look: cleanLook(o.look) }),
  };
}
const isMap = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const texts = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'string');
const orText = (v: unknown) => v === undefined || v === null || typeof v === 'string';
const orNum = (v: unknown) => v === undefined || v === null || typeof v === 'number';
/** The plan if every part has the right shape, else null. */
export function checkPlan(v: unknown): Plan | null {
  if (!isMap(v) || !isMap(v.people) || !Array.isArray(v.shifts) || v.shifts.length !== 2) return null;
  const okShift = (s: unknown) => isMap(s) && texts(s.reserves) && Array.isArray(s.buildings) && s.buildings.every((b) => isMap(b)
    && BUILDINGS.some((x) => x.id === b.id) && orText(b.troop) && orText(b.captain) && texts(b.members)
    && (b.alt == null || texts(b.alt)) && (b.send == null || (isMap(b.send) && Object.values(b.send).every((n) => typeof n === 'number'))));
  const okPerson = (p: unknown) => isMap(p) && typeof p.name === 'string' && orText(p.tag) && orText(p.troop) && orText(p.alt) && orNum(p.tier) && orNum(p.march) && orNum(p.rally) && orNum(p.altMarch);
  return v.shifts.every(okShift) && Object.values(v.people).every(okPerson) ? (v as unknown as Plan) : null;
}
/** The battle-day status if it has the right shape, else null. */
export function checkLive(v: unknown): Live | null {
  return isMap(v) && texts(v.absent) && typeof v.holdMin === 'number' ? (v as unknown as Live) : null;
}

/** What is missing from a sign-up form, in words. Empty when it can be sent. */
export function missingFields(s: Partial<Signup>): string[] {
  const m: string[] = [];
  if (!s.name?.trim()) m.push('your name');
  if (!s.troop) m.push('a troop type');
  if (!s.tier) m.push('your tier');
  if (!s.march) m.push('your march size');
  if (s.captain && !s.rally) m.push('your rally size');
  if (s.alt && !s.altMarch) m.push('your march size with your second troop type');
  if (!s.shifts?.[0] && !s.shifts?.[1]) m.push('at least one shift');
  return m;
}

// ---------- the auto-sort rules ----------

/** Higher = better captain. "tier": tier first, then rally, then Monster Den. "rally": rally size first. */
export function captainScore(e: Pick<Signup, 'tier' | 'rally' | 'den'>, rank: Rank): number {
  const r = e.rally / 100; // per 100k
  return rank === 'rally' ? r * 8 + e.tier * 10 + e.den : e.tier * 20 + r * 4 + e.den;
}
/** Order for joining a building: tier, then march size, then Monster Den. */
const strongest = (a: Entry, b: Entry) => b.tier - a.tier || b.march - a.march || b.den - a.den;

/** Which troop type each Spire holds, decided once for the whole event so it is the same in both shifts. */
export function spireTypes(entries: Entry[], layout: Layout): Record<Exclude<BuildingId, 'hall'>, Troop | null> {
  if (layout === 'manual') return { n: null, e: null, s: null, w: null };
  if (layout === 'type') return { n: 'Infantry', e: 'Cavalry', s: 'Archer', w: null };
  const count = (t: Troop) => entries.filter((x) => x.troop === t).length;
  const order = [...TROOPS].sort((a, b) => count(b) - count(a));
  return { n: order[0]!, s: order[0]!, e: order[1]!, w: order[2]! };
}

/** Room left for joiners in a building with this captain. */
export const roomFor = (cap: Pick<Signup, 'rally' | 'march'>, capCounts: boolean) => Math.max(0, cap.rally - (capCounts ? cap.march : 0));

/** Picks the joiners whose marches add up closest to `room` without going over. Ties keep stronger players. */
function tightest(pool: Entry[], room: number, max: number): Entry[] {
  // Counted in 10k steps (marches rounded up) so the table stays small; never overfills.
  // best[k][c]: a set of exactly k joiners filling c steps (k up to `max`).
  const step = 10;
  const R = Math.floor(room / step);
  const w = pool.map((p) => Math.max(1, Math.ceil(p.march / step)));
  const best: (number[] | null)[][] = Array.from({ length: max + 1 }, () => new Array(R + 1).fill(null));
  best[0]![0] = [];
  pool.forEach((_, i) => {
    for (let k = Math.min(max, i + 1); k >= 1; k--) {
      const prev = best[k - 1]!, cur = best[k]!;
      for (let c = R; c >= w[i]!; c--) if (!cur[c] && prev[c - w[i]!]) cur[c] = [...prev[c - w[i]!]!, i];
    }
  });
  // Most troops first; with equal troops, more people.
  let pickSet: number[] = [];
  for (let c = R; c > 0 && !pickSet.length; c--) for (let k = max; k >= 1; k--) if (best[k]![c]) { pickSet = best[k]![c]!; break; }
  const out = pickSet.map((i) => pool[i]!);
  // Rounding to 10k can leave real space: top up, strongest first, with exact marches.
  let used = out.reduce((n, p) => n + p.march, 0);
  for (const p of pool) if (out.length < max && !out.includes(p) && used + p.march <= room) { out.push(p); used += p.march; }
  return out;
}
function strongestFit(pool: Entry[], room: number, max: number): Entry[] {
  const out: Entry[] = [];
  let used = 0;
  for (const p of pool) if (out.length < max && used + p.march <= room) { out.push(p); used += p.march; }
  return out;
}

/** Most people in one building, captain included. */
export const MAX_PER_BUILDING = 8;
/** Smallest march anyone is asked to send (thousands). */
export const MIN_SEND = 10;

/** A reinforcer's full march in this building: with their second troop type if they send that here. */
export const marchIn = (b: Building, id: string, people: People) => (b.alt?.includes(id) ? people[id]?.altMarch ?? 0 : people[id]?.march ?? 0);
/** Which troop type someone sends to this building. */
export const troopIn = (b: Building, id: string, people: People) => (b.alt?.includes(id) ? people[id]?.alt : people[id]?.troop) ?? null;
/** What a reinforcer sends to this building: their full march unless asked for less. */
export const sendOf = (b: Building, id: string, people: People) => b.send?.[id] ?? marchIn(b, id, people);

/**
 * Fits marches into `room`, in whole thousands. Room goes to the highest tier first: a tier sends in full if it
 * fits in what the tiers above left, otherwise it shares that evenly (the biggest marches come down first, so
 * they end up level). So a higher tier never sends less to make room for a lower one, and only the lowest tiers
 * send small marches. Returns what each sends, or null if anyone would have to send under MIN_SEND.
 */
function share(marches: number[], tiers: number[], room: number): number[] | null {
  const out = [...marches];
  let left = room;
  for (const tier of [...new Set(tiers)].sort((x, y) => y - x)) {
    const ids = out.map((_, i) => i).filter((i) => tiers[i] === tier).sort((x, y) => marches[x]! - marches[y]!);
    const sum = ids.reduce((a, i) => a + marches[i]!, 0);
    if (sum <= left) { left -= sum; continue; }
    // Share `left` evenly, smallest marches first so they can send in full.
    for (let k = 0; k < ids.length; k++) {
      const i = ids[k]!;
      const even = Math.floor(left / (ids.length - k));
      if (Math.min(marches[i]!, even) < MIN_SEND) return null;
      out[i] = Math.min(marches[i]!, even);
      left -= out[i]!;
    }
  }
  return out;
}

export function peopleOf(entries: Entry[]): People {
  const o: People = {};
  for (const e of entries) o[e.id] = { name: e.name, tag: e.tag, troop: e.troop, tier: e.tier, march: e.march, rally: e.rally, ...(e.alt && e.altMarch ? { alt: e.alt, altMarch: e.altMarch } : {}) };
  return o;
}

/**
 * The auto-sort, per shift:
 * 1. Everyone who ticked the shift is in that shift's pool (both ticked = both shifts).
 * 2. Captains are the willing ones with a rally size, best captain score first. Buildings whose troop type
 *    is not fixed (the Hall, the West Spire in "one per troop type", every Spire in "captain picks") get the
 *    mix of types where the most buildings can reach 6 people; with plenty of every type that means the
 *    best captain takes the Hall, as before. Each building's captain is the best one left of its type.
 * 3. Then buildings are filled biggest rally first, only with players of the captain's troop type, up to the rally
 *    size (less the captain's own march when that setting is on) and at most 8 people with the captain:
 *    either as close to the rally size as possible, or strongest first.
 * 4. If players of a building's type are still waiting, up to 8 people go in by sharing the rally size:
 *    room goes to the highest tier first, so a higher tier never sends less to let a lower tier in; the lowest
 *    tier shares what is left evenly, never under 10k. A stronger waiting player takes a lower tier's place.
 * 5. Buildings of the same troop type even out: one under 6 people takes the weakest from one over 6.
 * 6. Second troop types (same tier, under the captain's super reinforcement): a building still under 6 takes
 *    waiting players whose second type matches, then players from a building with more than 6 whose second
 *    type matches. After that, spare room takes waiting players whose second type matches, up to 8.
 * 7. Everyone left over is in reserves for that shift.
 * The shift with more sign-ups is sorted first; the other shift keeps each building's troop type, the Hall included.
 */
export function autoSort(all: Entry[], s: Settings): Plan {
  const types = spireTypes(all, s.layout);
  const sortShift = (i: 0 | 1, locked: Partial<Record<BuildingId, Troop>> = {}): ShiftPlan => {
    const pool = all.filter((e) => e.shifts[i]);
    const caps = pool.filter((e) => e.captain && e.rally > 0).sort((a, b) => captainScore(b, s.rank) - captainScore(a, s.rank));
    // The Hall must never stand empty: with no captain of its type in this shift, it picks freely here.
    const lock = { ...locked };
    if (lock.hall && !caps.some((c) => c.troop === lock.hall)) delete lock.hall;
    const used = new Set<string>();
    const take = (e: Entry | undefined) => { if (e) used.add(e.id); return e ?? null; };
    // A building only goes to a troop type with players to fill it (6 people each). The buildings whose type is
    // free (the Hall, the West Spire in "one per troop type", every Spire in "captain picks") try every mix of
    // types and keep the one where the most buildings can reach 6; ties keep the best captains, best on the Hall.
    const players = (t: Troop) => pool.filter((e) => e.troop === t).length;
    const ids = ['hall', 'n', 'e', 's', 'w'] as const;
    const fixedType = (id: BuildingId): Troop | null => lock[id] ?? (id === 'hall' ? null : types[id as 'n']);
    const capsOf = (t: Troop) => caps.filter((c) => c.troop === t);
    // altTo[u][t]: players of main type u who can also send type t.
    const altTo = Object.fromEntries(TROOPS.map((u) => [u, Object.fromEntries(TROOPS.map((t) => [t, pool.filter((e) => e.troop === u && e.alt === t && !e.captain && (e.altMarch ?? 0) > 0).length]))])) as Record<Troop, Record<Troop, number>>;
    const flex = ids.filter((id) => !fixedType(id) && (id === 'hall' || s.layout !== 'double'));
    let bestMix: Record<string, Troop> = {}; let bestKey: number[] | null = null;
    for (let m = 0; m < 3 ** flex.length; m++) {
      const mix: Record<string, Troop> = {}; let x = m;
      for (const id of flex) { mix[id] = TROOPS[x % 3]!; x = Math.floor(x / 3); }
      const typeOf = (id: BuildingId) => fixedType(id) ?? mix[id]!;
      const left: Record<Troop, Entry[]> = { Infantry: capsOf('Infantry'), Cavalry: capsOf('Cavalry'), Archer: capsOf('Archer') };
      const got = ids.map((id) => left[typeOf(id)].shift() ?? null); // Hall first, so it gets the best of its type
      // Buildings that can reach 6: main-type players first, then spare players whose second type matches.
      const need = Object.fromEntries(TROOPS.map((t) => [t, 6 * ids.filter((id, j) => got[j] && typeOf(id) === t).length])) as Record<Troop, number>;
      const spare = Object.fromEntries(TROOPS.map((t) => [t, Math.max(0, players(t) - need[t])])) as Record<Troop, number>;
      const have = Object.fromEntries(TROOPS.map((t) => [t, Math.min(players(t), need[t])])) as Record<Troop, number>;
      for (const t of TROOPS) for (const u of TROOPS) {
        if (u === t || have[t] >= need[t]) continue;
        const n = Math.min(need[t] - have[t], spare[u], altTo[u][t]);
        have[t] += n; spare[u] -= n;
      }
      let can = 0;
      for (const t of TROOPS) can += Math.min(need[t] / 6, Math.floor(have[t] / 6));
      const opened = got.filter(Boolean).length;
      const hall = got[0] ? captainScore(got[0], s.rank) : -1;
      const sum = got.reduce((n, c) => n + (c ? captainScore(c, s.rank) : 0), 0);
      const key = [can, opened, hall, sum];
      const j = bestKey ? key.findIndex((v, n) => v !== bestKey![n]) : 0;
      if (!bestKey || (j >= 0 && key[j]! > bestKey[j]!)) { bestKey = key; bestMix = mix; }
    }
    const buildings: Building[] = ids.map((id) => {
      const t = fixedType(id) ?? bestMix[id] ?? null;
      const cap = t ? take(caps.find((c) => !used.has(c.id) && c.troop === t)) : null;
      return { id, troop: t && cap ? t : fixedType(id), captain: cap?.id ?? null, members: [] };
    });
    const byId = new Map(pool.map((e) => [e.id, e]));
    const fill = (b: Building) => {
      const cap = byId.get(b.captain!)!;
      // With more players than places, only the strongest compete for the places left in this troop type.
      const places = (MAX_PER_BUILDING - 1) * byRally.filter((x) => x.troop === b.troop && !x.members.length).length;
      const cands = pool.filter((e) => !used.has(e.id) && e.troop === b.troop).sort(strongest).slice(0, Math.max(places, MAX_PER_BUILDING - 1));
      const room = roomFor(cap, s.capCounts);
      const max = MAX_PER_BUILDING - 1;
      const pick = s.fill === 'strong' ? strongestFit(cands, room, max) : tightest(cands, room, max);
      pick.sort(strongest).forEach((e) => { used.add(e.id); b.members.push(e.id); });
    };
    const byRally = buildings.filter((b) => b.captain).sort((a, b) => byId.get(b.captain!)!.rally - byId.get(a.captain!)!.rally);
    byRally.forEach(fill);
    // Players still waiting: fit more people in (up to 8) by asking for smaller marches, strongest players first.
    // A member's march here: their second troop type's march if they send that.
    const mIn = (b: Building, e: Entry) => (b.alt?.includes(e.id) ? e.altMarch ?? 0 : e.march);
    const altFor = (b: Building) => (e: Entry) => e.alt === b.troop && (e.altMarch ?? 0) > 0;
    const byAlt = (a: Entry, c: Entry) => c.tier - a.tier || (c.altMarch ?? 0) - (a.altMarch ?? 0) || c.den - a.den;
    /** Adds `cands` to `b` in order while they fit (sharing the rally size), up to `upTo` people with the captain. */
    const addTo = (b: Building, cands: Entry[], asAlt: boolean, upTo: number) => {
      const room = roomFor(byId.get(b.captain!)!, s.capCounts);
      let group = b.members.map((id) => byId.get(id)!);
      const alt = new Set(b.alt ?? []);
      const mOf = (e: Entry) => (alt.has(e.id) ? e.altMarch ?? 0 : e.march);
      const fit = (g: Entry[]) => share(g.map(mOf), g.map((e) => e.tier), room);
      const fits = (g: Entry[]) => g.length + 1 <= upTo && !!fit(g);
      const added: Entry[] = [];
      const dropped: Entry[] = [];
      for (const e of cands) {
        if (asAlt) alt.add(e.id);
        if (fits([...group, e])) { group.push(e); added.push(e); continue; }
        // A stronger player (main or second troop type) takes the place of the weakest lower-tier players if that makes room.
        const weak = group.filter((x) => x.tier < e.tier).sort((x, y) => x.tier - y.tier || mOf(x) - mOf(y));
        let swapped = false;
        for (let k = 1; k <= weak.length && !swapped; k++) {
          const out = weak.slice(0, k);
          const rest = group.filter((x) => !out.includes(x));
          if (!fits([...rest, e])) continue;
          let next = [...rest, e]; const gone: Entry[] = [];
          for (const x of [...out].reverse()) { if (fits([...next, x])) next.push(x); else gone.push(x); }
          group = next; added.push(e); swapped = true; dropped.push(...gone);
        }
        if (!swapped && asAlt) alt.delete(e.id);
      }
      for (const x of dropped) if (!group.includes(x)) { used.delete(x.id); alt.delete(x.id); }
      const sends = fit(group);
      if (!sends || (!added.length && !dropped.length)) return added;
      b.alt = alt.size ? [...alt].filter((id) => group.some((x) => x.id === id)) : undefined;
      if (!b.alt?.length) b.alt = undefined;
      b.send = undefined;
      group.forEach((e, k) => { used.add(e.id); if (sends[k]! < mOf(e)) (b.send ??= {})[e.id] = sends[k]!; });
      b.members = group.sort(strongest).map((e) => e.id);
      return added;
    };
    const fitMore = () => byRally.forEach((b) => addTo(b, pool.filter((e) => !used.has(e.id) && e.troop === b.troop).sort(strongest), false, MAX_PER_BUILDING));
    fitMore();
    // Buildings of the same troop type share players: one under 6 takes the weakest from one over 6.
    const resend = (b: Building) => {
      const ms = b.members.map((id) => byId.get(id)!);
      const sends = share(ms.map((e) => mIn(b, e)), ms.map((e) => e.tier), roomFor(byId.get(b.captain!)!, s.capCounts));
      if (!sends) return false;
      b.send = undefined;
      ms.forEach((e, k) => { if (sends[k]! < mIn(b, e)) (b.send ??= {})[e.id] = sends[k]!; });
      return true;
    };
    for (let guard = 0; guard < 50; guard++) {
      const small = byRally.find((a) => a.members.length + 1 < 6 && byRally.some((c) => c !== a && c.troop === a.troop && c.members.length + 1 > 6));
      if (!small) break;
      const big = byRally.filter((c) => c !== small && c.troop === small.troop && c.members.length + 1 > 6).sort((x, y) => y.members.length - x.members.length)[0]!;
      const id = big.members[big.members.length - 1]!; // members are kept strongest first
      big.members = big.members.slice(0, -1); small.members = [...small.members, id].sort((x, y) => strongest(byId.get(x)!, byId.get(y)!));
      if (!resend(small)) { small.members = small.members.filter((m) => m !== id); big.members = [...big.members, id]; resend(big); break; }
      resend(big);
    }
    fitMore(); // space freed by evening out can take players still waiting
    // Second troop types. Buildings still under 6: waiting players first, then one from a building over 6.
    for (const b of byRally) {
      if (b.members.length + 1 >= 6) continue;
      addTo(b, pool.filter((e) => !used.has(e.id) && altFor(b)(e)).sort(byAlt), true, 6);
      for (let guard = 0; guard < 8 && b.members.length + 1 < 6; guard++) {
        const donors = byRally.filter((d) => d !== b && d.members.length + 1 > 6);
        const cands = donors.flatMap((d) => d.members.filter((id) => !d.alt?.includes(id) && altFor(b)(byId.get(id)!)).map((id) => ({ d, e: byId.get(id)! })))
          .sort((x, y) => byAlt(x.e, y.e));
        let moved = false;
        for (const { d, e } of cands) {
          used.delete(e.id);
          if (addTo(b, [e], true, 6).length) { d.members = d.members.filter((m) => m !== e.id); if (d.send) delete d.send[e.id]; resend(d); moved = true; break; }
          used.add(e.id);
        }
        if (!moved) break;
      }
    }
    fitMore(); // refill any place a player moved out of
    // Spare room: waiting players whose second type matches, up to 8. A waiting player whose second type is a
    // higher tier than someone seated takes their place; anyone moved out is placed again if there is room.
    const altFill = () => byRally.forEach((b) => addTo(b, pool.filter((e) => !used.has(e.id) && altFor(b)(e)).sort(byAlt), true, MAX_PER_BUILDING));
    altFill();
    fitMore();
    altFill();
    const reserves = pool.filter((e) => !used.has(e.id)).sort(strongest).map((e) => e.id);
    return { buildings, reserves };
  };
  // Every building keeps the same troop type in both shifts: the shift with more sign-ups picks, the other follows.
  // Only exception: the Hall changes type when the other shift has no captain of its type.
  const busy = (i: 0 | 1) => all.filter((e) => e.shifts[i]).length;
  const first: 0 | 1 = busy(1) > busy(0) ? 1 : 0;
  const a = sortShift(first);
  const lock: Partial<Record<BuildingId, Troop>> = {};
  for (const b of a.buildings) if (b.troop) lock[b.id] = b.troop;
  const b = sortShift(first === 0 ? 1 : 0, lock);
  return { shifts: first === 0 ? [a, b] : [b, a], people: peopleOf(all), at: Date.now() };
}

/** Troops in a building: joiners' marches, plus the captain's when that setting is on. */
export function loadOf(b: Building, people: People, capCounts: boolean): { used: number; cap: number } {
  const c = b.captain ? people[b.captain] : undefined;
  const joiners = b.members.reduce((n, id) => n + sendOf(b, id, people), 0);
  return { used: joiners + (c && capCounts ? c.march : 0), cap: c?.rally ?? 0 };
}

// ---------- moving people by hand ----------

/**
 * After a hand change: who in `b` sends their second troop type (their main type is not the building's but their
 * second type is), and the smaller sends needed to fit the rally size (same rule as the auto-sort). If it cannot
 * fit without someone going under 10,000, nobody is cut and the building shows as over.
 */
export function rebalance(b: Building, people: People, capCounts: boolean): void {
  const alt = b.members.filter((id) => { const p = people[id]; return !!p && !!b.troop && p.troop !== b.troop && p.alt === b.troop; });
  if (alt.length) b.alt = alt; else delete b.alt;
  delete b.send;
  const cap = b.captain ? people[b.captain] : undefined;
  if (!cap || !b.members.length) return;
  const sends = share(b.members.map((id) => marchIn(b, id, people)), b.members.map((id) => people[id]?.tier ?? 8), roomFor(cap, capCounts));
  if (!sends) return;
  b.members.forEach((id, k) => { if (sends[k]! < marchIn(b, id, people)) (b.send ??= {})[id] = sends[k]!; });
}

export type Spot = { kind: 'captain'; b: BuildingId } | { kind: 'member'; b: BuildingId } | { kind: 'reserve' };

/**
 * Moves a person within one shift. Making someone captain sends the old captain to reserves. A building already
 * holding 8 takes nobody more. The buildings they left and joined get their sends worked out again.
 */
export function movePerson(plan: Plan, shift: 0 | 1, id: string, to: Spot, capCounts = false): Plan {
  if (to.kind === 'member') { const t = plan.shifts[shift].buildings.find((x) => x.id === to.b); if (t && !t.members.includes(id) && t.members.length + (t.captain && t.captain !== id ? 1 : 0) >= MAX_PER_BUILDING) return plan; }
  const sp: ShiftPlan = JSON.parse(JSON.stringify(plan.shifts[shift]));
  const touched = new Set<BuildingId>(sp.buildings.filter((b) => b.captain === id || b.members.includes(id)).map((b) => b.id));
  if (to.kind !== 'reserve') touched.add(to.b);
  for (const b of sp.buildings) { if (b.captain === id) b.captain = null; b.members = b.members.filter((m) => m !== id); if (b.send) delete b.send[id]; if (b.alt) b.alt = b.alt.filter((m) => m !== id); }
  sp.reserves = sp.reserves.filter((m) => m !== id);
  if (to.kind === 'reserve') sp.reserves.push(id);
  else {
    const b = sp.buildings.find((x) => x.id === to.b)!;
    if (to.kind === 'captain') {
      if (b.captain) sp.reserves.push(b.captain);
      b.captain = id;
      // A captain joining 8 members with no captain: the weakest member waits in reserve.
      while (b.members.length + 1 > MAX_PER_BUILDING) {
        const weakest = [...b.members].sort((x, y) => (plan.people[x]?.tier ?? 0) - (plan.people[y]?.tier ?? 0) || marchIn(b, x, plan.people) - marchIn(b, y, plan.people))[0]!;
        b.members = b.members.filter((m) => m !== weakest); sp.reserves.push(weakest);
      }
      const t = plan.people[id]?.troop;
      if (t) b.troop = t;
    } else b.members.push(id); // into a building of their second troop type, they send that (rebalance marks it)
  }
  for (const b of sp.buildings) if (touched.has(b.id)) rebalance(b, plan.people, capCounts);
  const shifts: [ShiftPlan, ShiftPlan] = shift === 0 ? [sp, plan.shifts[1]] : [plan.shifts[0], sp];
  return { ...plan, shifts, at: Date.now() };
}
/** Where someone is in one shift. */
export function spotOf(sp: ShiftPlan, id: string): Spot | null {
  for (const b of sp.buildings) {
    if (b.captain === id) return { kind: 'captain', b: b.id };
    if (b.members.includes(id)) return { kind: 'member', b: b.id };
  }
  return sp.reserves.includes(id) ? { kind: 'reserve' } : null;
}
/** Adds new sign-ups to reserves and drops people who withdrew, keeping every hand-made move. */
export function refreshPeople(plan: Plan, entries: Entry[], capCounts = false): Plan {
  const shifts = plan.shifts.map((sp, i) => {
    // Only people still signed up for this shift stay on it (someone may have changed their shifts).
    const ids = new Set(entries.filter((e) => e.shifts[i]).map((e) => e.id));
    const out: ShiftPlan = {
      buildings: sp.buildings.map((b) => ({ ...b, captain: b.captain && ids.has(b.captain) ? b.captain : null, members: b.members.filter((m) => ids.has(m)),
        ...(b.alt ? { alt: b.alt.filter((m) => ids.has(m) && entries.find((e) => e.id === m)?.alt === b.troop) } : {}) })),
      reserves: sp.reserves.filter((m) => ids.has(m)),
    };
    for (const e of entries) if (e.shifts[i] && !spotOf(out, e.id)) out.reserves.push(e.id);
    return out;
  }) as [ShiftPlan, ShiftPlan];
  // Marches, troop types or tiers may have changed: work every building's sends out again.
  const people = peopleOf(entries);
  for (const sp of shifts) for (const b of sp.buildings) rebalance(b, people, capCounts);
  return { shifts, people, at: Date.now() };
}

// ---------- gaps ----------

export function gaps(entries: Entry[], s: Settings): string[] {
  const out: string[] = [];
  const types = spireTypes(entries, s.layout);
  for (const i of [0, 1] as const) {
    const pool = entries.filter((e) => e.shifts[i]);
    const caps = pool.filter((e) => e.captain && e.rally > 0);
    const n = 5;
    if (caps.length < n) out.push(`Shift ${i + 1} has ${caps.length} captain${caps.length === 1 ? '' : 's'} for ${n} buildings. Ask strong players on Shift ${i + 1} to tick "I can captain".`);
    for (const t of new Set(Object.values(types).filter(Boolean) as Troop[])) {
      if (!caps.some((c) => c.troop === t)) out.push(`No ${t} captain on Shift ${i + 1}, so the ${t} Spire would be empty.`);
    }
    if (!pool.length) out.push(`Nobody has signed up for Shift ${i + 1} yet.`);
  }
  const notReady = entries.filter((e) => !e.ready[0] || !e.ready[1]).length;
  if (notReady) out.push(`${notReady} member${notReady === 1 ? " hasn't" : "s haven't"} done the ready check.`);
  return out;
}

// ---------- sharing ----------

const MAIL_NOTE = 'Captains go in first. Everyone in a building sends the troop type in green beside its name. "full" means your full march; a number means send only that many troops.';

/**
 * The plan as in-game text, styled with the event's look (tags from the game's text guide: <style hN>,
 * <color #hex>, and <b > with a space, which the game does not block). Mail keeps normal line breaks; the
 * bulletin needs <br>. Names lose any < or > so they cannot break the tags.
 */
function planText(plan: Plan, s: Settings, br: boolean, part?: 0 | 1): string {
  const L = cleanLook(s.look);
  const clean = (t: string) => t.replace(/[<>]/g, '');
  const name = (id: string | null) => (id ? clean(plan.people[id]?.name ?? '?') : '');
  const c = (h: string, t: string) => (L.colors ? `<color #${h}>${t}</color>` : t);
  const b = (t: string) => (L.bold ? `<b >${t}</b >` : t);
  const title = clean(s.title || 'Conquest of Lords');
  const out = [L.title === 'none' ? b(c(L.titleColor, title)) : `<style ${L.title}>${c(L.titleColor, title)}</style>`];
  if (s.date) out.push(s.date);
  // A block per building: its name with the troop type everyone sends, the captain, then one line per member
  // with what they send ("full", or the smaller amount).
  plan.shifts.forEach((sp, i) => {
    if (part !== undefined && part !== i) return;
    out.push('', b(c(L.shiftColor, `SHIFT ${i + 1} · ${shiftTimes(s, i as 0 | 1)}`)));
    for (const bd of sp.buildings) {
      if (!bd.captain && !bd.members.length) continue;
      out.push('', `${b(`【${buildingName(bd.id)}】`)}${bd.troop ? ` ${c(L.sendColor, bd.troop)}` : ''}`, `Captain ${bd.captain ? b(name(bd.captain)) : 'needed'}`);
      for (const id of bd.members) out.push(`${name(id)} — ${bd.send?.[id] !== undefined ? c(L.sendColor, fmtTroops(bd.send[id]!)) : 'full'}`);
    }
    if (sp.reserves.length) out.push('', `Reserves: ${sp.reserves.map(name).join(', ')}`);
  });
  out.push('', MAIL_NOTE);
  return out.join(br ? '<br>' : '\n');
}
/** The plan in two parts to copy one after the other: part 1 is Shift 1, part 2 is Shift 2. */
export const mailParts = (plan: Plan, s: Settings): [string, string] => [planText(plan, s, false, 0), planText(plan, s, false, 1)];
export const bulletinParts = (plan: Plan, s: Settings): [string, string] => [planText(plan, s, true, 0), planText(plan, s, true, 1)];
/** The plan for alliance mail: normal line breaks. */
export const mailText = (plan: Plan, s: Settings) => planText(plan, s, false);
/** The plan for the alliance bulletin (and notice): one block, lines joined with <br>. */
export const bulletinText = (plan: Plan, s: Settings) => planText(plan, s, true);

/** Where a name appears in the plan, in words, for "Find yourself". Matches the start of the name, any case. */
export function findInPlan(plan: Plan, q: string): string[] {
  const t = q.trim().toLowerCase();
  if (!t) return [];
  const hits: string[] = [];
  plan.shifts.forEach((sp, i) => {
    for (const b of sp.buildings) {
      if (b.captain && plan.people[b.captain]?.name.toLowerCase().startsWith(t)) hits.push(`Shift ${i + 1}: captain of ${buildingName(b.id)}`);
      for (const m of b.members) if (plan.people[m]?.name.toLowerCase().startsWith(t)) hits.push(`Shift ${i + 1}: ${buildingName(b.id)}${b.troop ? ` (${b.troop})` : ''}${b.alt?.includes(m) ? ', with your second troop type' : ''}${b.send?.[m] !== undefined ? `, send ${fmtTroops(b.send[m]!)}` : ''}`);
    }
    for (const m of sp.reserves) if (plan.people[m]?.name.toLowerCase().startsWith(t)) hits.push(`Shift ${i + 1}: reserve`);
  });
  return hits;
}

/** Reserve who could replace a missing captain: same troop type, willing captain first, then strongest. */
export function suggestStandIn(plan: Plan, shift: 0 | 1, b: BuildingId): string | null {
  const sp = plan.shifts[shift];
  const bd = sp.buildings.find((x) => x.id === b);
  if (!bd?.troop) return null;
  const c = sp.reserves.filter((id) => plan.people[id]?.troop === bd.troop)
    .sort((x, y) => (plan.people[y]!.rally > 0 ? 1 : 0) - (plan.people[x]!.rally > 0 ? 1 : 0) || plan.people[y]!.tier - plan.people[x]!.tier || plan.people[y]!.march - plan.people[x]!.march);
  return c[0] ?? null;
}
export const absentKey = (shift: 0 | 1, b: BuildingId) => `${shift}:${b}`;
