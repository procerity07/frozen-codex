import type { Hero } from '@/types/game';
import type { RosterEntry } from '@/lib/roster';
import { profileSchema, type Schema } from '@/lib/backupSchema';

/** Short text code holding a player's roster (and curios / citadel) to paste on another device. */
type P = import('@/store/useAppStore').PersistedState;
export interface ShareData { roster: Record<string, RosterEntry>; curioChoice?: P['curioChoice']; citadel?: P['citadel']; myStats?: P['myStats']; realm?: P['realm']; troopFocus?: P['troopFocus']; speedups?: P['speedups']; soulficeChoice?: P['soulficeChoice'] }

const PREFIX = 'FC1.';

const toB64 = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64 = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

const BROKEN = /: (not |wrong format|unknown value|missing)/;
const isPlain = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Keeps only the keys the code itself holds (at every level). An object left empty is dropped. */
function prune(v: unknown, raw: unknown): unknown {
  if (!isPlain(v) || !isPlain(raw)) return v;
  const o: Record<string, unknown> = {};
  for (const k of Object.keys(v)) if (k in raw) { const x = prune(v[k], raw[k]); if (x !== undefined) o[k] = x; }
  return Object.keys(o).length ? o : undefined;
}

export function makeShareCode(d: ShareData): string {
  // Roster as compact rows: id, stars, level, enhancement, bond.
  const r = Object.entries(d.roster).map(([id, e]) => [id, e.stars, e.level, e.enhancement, e.bond]);
  return PREFIX + toB64(JSON.stringify({ r, c: d.curioChoice, t: d.citadel, s: d.myStats, p: d.realm, f: d.troopFocus, u: d.speedups, o: d.soulficeChoice }));
}

/** Decodes and fully checks a code with the same rules as backup files. Throws before anything is changed when
 *  any part is unusable, so a bad code can never half-load. Unknown heroes are skipped and counted. */
export function readShareCode(code: string, heroes: Pick<Hero, 'id' | 'rarity'>[]): ShareData & { skipped: number; warnings: string[] } {
  // A full account is a few kilobytes; anything far larger is refused before it is decoded.
  if (code.length > 300_000) throw new Error('This code is too long to be a Frozen Codex share code. Nothing was changed.');
  const t = code.trim().replace(/\s+/g, '');
  const i = t.indexOf(PREFIX);
  if (i < 0) throw new Error('This is not a Frozen Codex share code.');
  let obj: unknown;
  try { obj = JSON.parse(fromB64(t.slice(i + PREFIX.length))); } catch { throw new Error('The code is incomplete or damaged. Copy it again.'); }
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) throw new Error('The code is damaged. Nothing was changed.');
  const o = obj as Record<string, unknown>;
  if (o.r !== undefined && !Array.isArray(o.r)) throw new Error('The hero list in this code is damaged. Nothing was changed.');
  const rows = (o.r as unknown[] | undefined) ?? [];
  if (rows.length > 2000) throw new Error('This code holds too many heroes. Nothing was changed.');
  const rawRoster: Record<string, unknown> = {};
  let skipped = 0;
  for (const row of rows) {
    if (!Array.isArray(row) || typeof row[0] !== 'string') throw new Error('The hero list in this code is damaged. Nothing was changed.');
    const [id, stars, level, enhancement, bond] = row as unknown[];
    // Every row must be complete: id plus four whole numbers. A short or mistyped row could otherwise
    // reset a developed hero to defaults.
    const nums = [stars, level, enhancement, bond];
    if (row.length !== 5 || !nums.every((n) => typeof n === 'number' && Number.isInteger(n) && n >= 0)) {
      throw new Error(`The entry for "${String(id).slice(0, 40)}" in this code is incomplete or damaged. Nothing was changed.`);
    }
    if ((id as string) in rawRoster) throw new Error(`This code lists "${String(id).slice(0, 40)}" more than once. Nothing was changed.`);
    if (!heroes.some((h) => h.id === id)) { skipped++; continue; }
    rawRoster[id as string] = { stars, level, enhancement, bond };
  }
  const schema = profileSchema(heroes);
  const warnings: string[] = [];
  const fields: [keyof ShareData, keyof typeof schema, unknown][] = [
    ['roster', 'roster', rawRoster], ['curioChoice', 'curioChoice', o.c], ['citadel', 'citadel', o.t], ['myStats', 'myStats', o.s],
    ['realm', 'realm', o.p], ['troopFocus', 'troopFocus', o.f], ['speedups', 'speedups', o.u], ['soulficeChoice', 'soulficeChoice', o.o],
  ];
  const out: Record<string, unknown> = {};
  for (const [key, sk, raw] of fields) {
    if (raw === undefined) continue;
    if (raw === null) throw new Error(`Part of this code (${key}) is empty or damaged. Nothing was changed.`);
    let broken = false;
    // Wrong types, unknown values and missing required parts are refused. Numbers outside the game's range are
    // adjusted and reported; unknown heroes are skipped and counted.
    const v = (schema[sk] as Schema<unknown>)(raw, { path: key, warn: (m) => { if (BROKEN.test(m)) broken = true; if (warnings.length < 50) warnings.push(m); } });
    if (v === undefined || broken) throw new Error(`Part of this code (${key}) is damaged. Nothing was changed.`);
    // Anything the code leaves out stays out, so the player's own values are never swapped for defaults.
    const kept = prune(v, raw);
    if (kept !== undefined) out[key] = kept;
  }
  const loaded = Object.keys(out).filter((k) => k !== 'roster' || Object.keys(out.roster as object).length);
  if (!loaded.length) throw new Error(skipped ? 'None of the heroes in this code are known to this version of the app, and it holds nothing else. Nothing was changed.' : 'This code holds no account data. Nothing was changed.');
  return { roster: (out.roster as Record<string, RosterEntry>) ?? {}, ...out, skipped, warnings } as ShareData & { skipped: number; warnings: string[] };
}

/** Merges a loaded part into what is saved, at every level: maps such as equipment levels, stars, owned
 *  materials and build boosts gain or update entries instead of being replaced. Lists are replaced. */
export function mergeDeep<T>(base: T, add: unknown): T {
  if (!isPlain(base) || !isPlain(add)) return (add === undefined ? base : add) as T;
  const o: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(add)) o[k] = mergeDeep(base[k], v);
  return o as T;
}

/** The Citadel part of a code. A code that says the level was never entered leaves your level alone; older codes
 *  without the flag count as entered only if the level or goal differs from the starting values. */
export function citadelFromCode(c: Partial<P['citadel']>): Partial<P['citadel']> {
  const { levelSet, ...rest } = c;
  const set = levelSet ?? ('from' in c && (c.from !== 15 || (c.to ?? 25) !== 25));
  if (set) return { ...rest, levelSet: true };
  // The current level and the goal are separate: an unentered level is left out, but a goal the code really
  // holds (anything other than the starting 25) is kept.
  const { from: _f, to, ...other } = rest;
  return to !== undefined && to !== 25 ? { ...other, to } : other;
}

