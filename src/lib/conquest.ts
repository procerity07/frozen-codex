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
  /** Whether the captain's own march takes up part of their rally size. */
  capCounts: boolean;
}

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
}

/** A sign-up as the leader sees it: its id is the hash the server gives it. */
export interface Entry extends Signup { id: string; updated?: number }

/** `send`: reinforcers asked to send less than their full march so more people fit (in thousands). */
export interface Building { id: BuildingId; troop: Troop | null; captain: string | null; members: string[]; send?: Record<string, number> }
export interface ShiftPlan { buildings: Building[]; reserves: string[] }
/** Names and numbers copied into the plan so the published board needs no sign-up list. */
export type People = Record<string, { name: string; tag: string; troop: Troop; tier: number; march: number; rally: number }>;
export interface Plan { shifts: [ShiftPlan, ShiftPlan]; people: People; at: number }

/** Battle-day status: which captains are missing (by shift and building) and how long the Hall has been held. */
export interface Live { absent: string[]; holdMin: number; at: number }

export const READY_CHECKS = ['Speed-ups and resources saved for retraining', 'I will be online at the start of my shift'] as const;

export const DEFAULT_SETTINGS: Settings = { title: 'Conquest of Lords', date: '', start: '12:00', closeDays: 2, closesAt: null, layout: 'type', rank: 'tier', fill: 'tight', capCounts: true };

// ---------- numbers ----------

/** Reads "350k", "1.9m", "1,9m", "350,000", "1.900.000" or "350" (taken as thousands when under 10,000). Returns thousands. */
export function parseTroops(text: string): number {
  let t = text.trim().toLowerCase().replace(/[\s_']/g, '');
  // "350,000" / "1.900.000": thousands separators. Otherwise a comma is a decimal point ("1,9m").
  t = /^\d{1,3}([.,]\d{3})+$/.test(t) ? t.replace(/[.,]/g, '') : t.replace(',', '.');
  const m = t.match(/^(\d+(?:\.\d+)?)(k|m)?$/);
  if (!m) return 0;
  const n = Number(m[1]);
  const k = m[2] === 'm' ? n * 1000 : m[2] === 'k' ? n : n >= 10_000 ? n / 1000 : n;
  return Math.max(0, Math.min(99_999, Math.round(k)));
}
/** 350 → "350k", 1900 → "1.9m", 1650 → "1.65m". */
export function fmtTroops(k: number): string {
  if (k >= 1000) return `${Math.round(k / 10) / 100}m`;
  return `${Math.round(k)}k`;
}

// ---------- time ----------

/** Start of the hold (ms), or null if the date/time is not set. */
export function holdStart(s: Pick<Settings, 'date' | 'start'>): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date) || !/^\d{2}:\d{2}$/.test(s.start)) return null;
  const t = Date.parse(`${s.date}T${s.start}:00Z`);
  return Number.isFinite(t) ? t : null;
}
export function computeClosesAt(s: Pick<Settings, 'date' | 'start' | 'closeDays'>): number | null {
  const t = holdStart(s);
  return t === null || !s.closeDays ? null : t - s.closeDays * 86_400_000;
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
  const sh = Array.isArray(o.shifts) ? o.shifts : [];
  const rd = Array.isArray(o.ready) ? o.ready : [];
  return {
    name, tag: text(o.tag, 5).toUpperCase(), troop, tier: clampInt(o.tier, 1, 15), march: clampInt(o.march, 0, 99_999), den: clampInt(o.den, 0, 999),
    captain, rally: captain ? clampInt(o.rally, 0, 99_999) : 0, shifts: [sh[0] === true, sh[1] === true], ready: [rd[0] === true, rd[1] === true],
  };
}

/** What is missing from a sign-up form, in words. Empty when it can be sent. */
export function missingFields(s: Partial<Signup>): string[] {
  const m: string[] = [];
  if (!s.name?.trim()) m.push('your name');
  if (!s.troop) m.push('a troop type');
  if (!s.tier) m.push('your tier');
  if (!s.march) m.push('your march size');
  if (s.captain && !s.rally) m.push('your rally size');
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
export const MIN_SEND = 100;

/** What a reinforcer sends to this building: their full march unless asked for less. */
export const sendOf = (b: Building, id: string, people: People) => b.send?.[id] ?? people[id]?.march ?? 0;

/**
 * Splits `room` between marches as evenly as possible: smaller marches send in full, the rest share what is
 * left, rounded down to 10k. Returns the amount each sends, or null if they cannot all send MIN_SEND.
 */
function share(marches: number[], room: number): number[] | null {
  if (marches.reduce((n, m) => n + Math.min(m, MIN_SEND), 0) > room) return null;
  const order = marches.map((m, i) => [m, i] as const).sort((a, b) => a[0] - b[0]);
  const out = new Array<number>(marches.length);
  let left = room;
  order.forEach(([m, i], k) => {
    const even = Math.floor(left / (order.length - k) / 10) * 10;
    out[i] = Math.min(m, Math.max(even, Math.min(m, MIN_SEND)));
    left -= out[i]!;
  });
  return out;
}

export function peopleOf(entries: Entry[]): People {
  const o: People = {};
  for (const e of entries) o[e.id] = { name: e.name, tag: e.tag, troop: e.troop, tier: e.tier, march: e.march, rally: e.rally };
  return o;
}

/**
 * The auto-sort, per shift:
 * 1. Everyone who ticked the shift is in that shift's pool (both ticked = both shifts).
 * 2. Captains are the willing ones with a rally size, best captain score first. The Hall of Might takes the
 *    best captain whose troop type has players to fill it (6 more than its Spires need), else the best
 *    captain of the type with the most players to spare; the Hall then holds that captain's troop type.
 * 3. Each Spire with a troop type takes the best unused captain of that type. With the "captain picks"
 *    layout, the next best captains take the Spires and each Spire holds its captain's type.
 * 4. Then buildings are filled biggest rally first, only with players of the captain's troop type, up to the rally
 *    size (less the captain's own march when that setting is on) and at most 8 people with the captain:
 *    either as close to the rally size as possible, or strongest first.
 * 5. A Spire still without a type (West, in the "one per troop type" layout) takes the best captain left
 *    whose troop type has the most players per building, chosen before filling starts.
 * 6. If players of a building's type are still waiting, up to 8 people go in by sharing the rally size:
 *    smaller marches send in full and the rest are asked to send less (never under 100k).
 * 7. Buildings of the same troop type even out: one under 6 people takes the weakest from one over 6.
 * 8. Everyone left over is in reserves for that shift.
 */
export function autoSort(all: Entry[], s: Settings): Plan {
  const types = spireTypes(all, s.layout);
  const sortShift = (i: 0 | 1): ShiftPlan => {
    const pool = all.filter((e) => e.shifts[i]);
    const caps = pool.filter((e) => e.captain && e.rally > 0).sort((a, b) => captainScore(b, s.rank) - captainScore(a, s.rank));
    const used = new Set<string>();
    const take = (e: Entry | undefined) => { if (e) used.add(e.id); return e ?? null; };
    // A building only goes to a troop type with players to fill it: 6 people per building of that type.
    // Spires with a fixed type count first; buildings whose type is free (the Hall, "captain picks" Spires)
    // take the best captain whose type still has 6 players to spare, or else the best captain.
    const players = (t: Troop) => pool.filter((e) => e.troop === t).length;
    const taken: Record<Troop, number> = { Infantry: 0, Cavalry: 0, Archer: 0 };
    for (const id of ['n', 'e', 's', 'w'] as const) { const t = types[id]; if (t && caps.some((c) => c.troop === t)) taken[t]++; }
    const extra = (t: Troop) => players(t) - 6 * taken[t];
    // Best captain whose type has 6 to spare; failing that, the best captain of the type with the most to spare.
    const free = () => {
      const left = caps.filter((c) => !used.has(c.id));
      return left.find((c) => extra(c.troop) >= 6) ?? [...left].sort((a, b) => extra(b.troop) - extra(a.troop))[0];
    };
    const hallCap = take(free());
    if (hallCap) taken[hallCap.troop]++;
    const buildings: Building[] = [{ id: 'hall', troop: hallCap?.troop ?? null, captain: hallCap?.id ?? null, members: [] }];
    for (const id of ['n', 'e', 's', 'w'] as const) {
      const t = types[id];
      let cap: Entry | null = null;
      if (t) cap = take(caps.find((c) => !used.has(c.id) && c.troop === t));
      else if (s.layout === 'manual') { cap = take(free()); if (cap) taken[cap.troop]++; }
      buildings.push({ id, troop: t ?? cap?.troop ?? null, captain: cap?.id ?? null, members: [] });
    }
    const byId = new Map(pool.map((e) => [e.id, e]));
    const fill = (b: Building) => {
      const cap = byId.get(b.captain!)!;
      const cands = pool.filter((e) => !used.has(e.id) && e.troop === b.troop).sort(strongest);
      const room = roomFor(cap, s.capCounts);
      const max = MAX_PER_BUILDING - 1;
      const pick = s.fill === 'strong' ? strongestFit(cands, room, max) : tightest(cands, room, max);
      pick.sort(strongest).forEach((e) => { used.add(e.id); b.members.push(e.id); });
    };
    // An untyped Spire takes the best captain left whose troop type has the most players per captain,
    // picked before filling so that captain is not used up as a reinforcer elsewhere.
    for (const b of buildings) {
      if (b.captain || b.troop) continue;
      const perCaptain = (t: Troop) => pool.filter((e) => !used.has(e.id) && e.troop === t).length / (1 + buildings.filter((x) => x.troop === t).length);
      const left = caps.filter((c) => !used.has(c.id));
      const more = (t: Troop) => players(t) - 6 * buildings.filter((x) => x.troop === t).length;
      const roomy = left.filter((c) => more(c.troop) >= 6);
      const cap = roomy.length ? roomy.sort((a, c) => perCaptain(c.troop) - perCaptain(a.troop))[0] : [...left].sort((a, c) => more(c.troop) - more(a.troop))[0];
      if (cap) { used.add(cap.id); b.captain = cap.id; b.troop = cap.troop; }
    }
    const byRally = buildings.filter((b) => b.captain).sort((a, b) => byId.get(b.captain!)!.rally - byId.get(a.captain!)!.rally);
    byRally.forEach(fill);
    // Players still waiting: fit more people in (up to 8) by asking for smaller marches, strongest players first.
    const fitMore = () => byRally.forEach((b) => {
      const room = roomFor(byId.get(b.captain!)!, s.capCounts);
      const extra = pool.filter((e) => !used.has(e.id) && e.troop === b.troop).sort(strongest);
      // Add waiting players strongest first, skipping anyone who would not fit even at the smallest march.
      const group = b.members.map((id) => byId.get(id)!);
      let sends = share(group.map((e) => e.march), room);
      const before = group.length;
      for (const e of extra) {
        if (group.length >= MAX_PER_BUILDING - 1) break;
        const next = share([...group, e].map((x) => x.march), room);
        if (next) { group.push(e); sends = next; }
      }
      if (!sends || group.length === before) return;
      b.send = undefined;
      group.forEach((e, k) => { used.add(e.id); if (sends![k]! < e.march) (b.send ??= {})[e.id] = sends![k]!; });
      b.members = group.sort(strongest).map((e) => e.id);
    });
    fitMore();
    // Buildings of the same troop type share players: one under 6 takes the weakest from one over 6.
    const resend = (b: Building) => {
      const ms = b.members.map((id) => byId.get(id)!);
      const sends = share(ms.map((e) => e.march), roomFor(byId.get(b.captain!)!, s.capCounts));
      if (!sends) return false;
      b.send = undefined;
      ms.forEach((e, k) => { if (sends[k]! < e.march) (b.send ??= {})[e.id] = sends[k]!; });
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
    const reserves = pool.filter((e) => !used.has(e.id)).sort(strongest).map((e) => e.id);
    return { buildings, reserves };
  };
  return { shifts: [sortShift(0), sortShift(1)], people: peopleOf(all), at: Date.now() };
}

/** Troops in a building: joiners' marches, plus the captain's when that setting is on. */
export function loadOf(b: Building, people: People, capCounts: boolean): { used: number; cap: number } {
  const c = b.captain ? people[b.captain] : undefined;
  const joiners = b.members.reduce((n, id) => n + sendOf(b, id, people), 0);
  return { used: joiners + (c && capCounts ? c.march : 0), cap: c?.rally ?? 0 };
}

// ---------- moving people by hand ----------

export type Spot = { kind: 'captain'; b: BuildingId } | { kind: 'member'; b: BuildingId } | { kind: 'reserve' };

/** Moves a person within one shift. Making someone captain sends the old captain to reserves. */
export function movePerson(plan: Plan, shift: 0 | 1, id: string, to: Spot): Plan {
  const sp: ShiftPlan = JSON.parse(JSON.stringify(plan.shifts[shift]));
  for (const b of sp.buildings) { if (b.captain === id) b.captain = null; b.members = b.members.filter((m) => m !== id); if (b.send) delete b.send[id]; }
  sp.reserves = sp.reserves.filter((m) => m !== id);
  if (to.kind === 'reserve') sp.reserves.push(id);
  else {
    const b = sp.buildings.find((x) => x.id === to.b)!;
    if (to.kind === 'captain') {
      if (b.captain) sp.reserves.push(b.captain);
      b.captain = id;
      const t = plan.people[id]?.troop;
      if (t) b.troop = t;
    } else b.members.push(id);
  }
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
export function refreshPeople(plan: Plan, entries: Entry[]): Plan {
  const shifts = plan.shifts.map((sp, i) => {
    // Only people still signed up for this shift stay on it (someone may have changed their shifts).
    const ids = new Set(entries.filter((e) => e.shifts[i]).map((e) => e.id));
    const out: ShiftPlan = {
      buildings: sp.buildings.map((b) => ({ ...b, captain: b.captain && ids.has(b.captain) ? b.captain : null, members: b.members.filter((m) => ids.has(m)) })),
      reserves: sp.reserves.filter((m) => ids.has(m)),
    };
    for (const e of entries) if (e.shifts[i] && !spotOf(out, e.id)) out.reserves.push(e.id);
    return out;
  }) as [ShiftPlan, ShiftPlan];
  return { shifts, people: peopleOf(entries), at: Date.now() };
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

/** Plain text of the plan for alliance mail or chat. */
export function mailText(plan: Plan, s: Settings): string {
  const name = (id: string | null) => (id ? plan.people[id]?.name ?? '?' : '');
  const lines = [`${s.title || 'Conquest of Lords'}${s.date ? ` · ${s.date}` : ''}`];
  plan.shifts.forEach((sp, i) => {
    lines.push('', `Shift ${i + 1} · ${shiftTimes(s, i as 0 | 1)}`);
    for (const b of sp.buildings) {
      if (!b.captain && !b.members.length) continue;
      const who = (id: string) => `${name(id)}${b.send?.[id] !== undefined ? ` (send ${fmtTroops(b.send[id]!)})` : ''}`;
      lines.push(`${buildingName(b.id)}${b.troop ? ` (${b.troop})` : ''}: Captain ${name(b.captain) || 'needed'}${b.members.length ? ` · ${b.members.map(who).join(', ')}` : ''}`);
    }
    if (sp.reserves.length) lines.push(`Reserves: ${sp.reserves.map(name).join(', ')}`);
  });
  lines.push('', 'Captains go in first. Everyone else reinforces their own building with the troop type shown. "Send" means send only that many troops.');
  return lines.join('\n');
}

/** Where a name appears in the plan, in words, for "Find yourself". Matches the start of the name, any case. */
export function findInPlan(plan: Plan, q: string): string[] {
  const t = q.trim().toLowerCase();
  if (!t) return [];
  const hits: string[] = [];
  plan.shifts.forEach((sp, i) => {
    for (const b of sp.buildings) {
      if (b.captain && plan.people[b.captain]?.name.toLowerCase().startsWith(t)) hits.push(`Shift ${i + 1}: captain of ${buildingName(b.id)}`);
      for (const m of b.members) if (plan.people[m]?.name.toLowerCase().startsWith(t)) hits.push(`Shift ${i + 1}: ${buildingName(b.id)}${b.troop ? ` (${b.troop})` : ''}${b.send?.[m] !== undefined ? `, send ${fmtTroops(b.send[m]!)}` : ''}`);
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
