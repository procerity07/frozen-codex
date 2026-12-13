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

export function makeShareCode(d: ShareData): string {
  // Roster as compact rows: id, stars, level, enhancement, bond.
  const r = Object.entries(d.roster).map(([id, e]) => [id, e.stars, e.level, e.enhancement, e.bond]);
  return PREFIX + toB64(JSON.stringify({ r, c: d.curioChoice, t: d.citadel, s: d.myStats, p: d.realm, f: d.troopFocus, u: d.speedups, o: d.soulficeChoice }));
}

/** Decodes and fully checks a code with the same rules as backup files. Throws before anything is changed when
 *  any part is unusable, so a bad code can never half-load. Unknown heroes are skipped and counted. */
export function readShareCode(code: string, heroes: Pick<Hero, 'id' | 'rarity'>[]): ShareData & { skipped: number; warnings: string[] } {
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
    if (raw === undefined || raw === null) continue;
    let broken = false;
    const v = (schema[sk] as Schema<unknown>)(raw, { path: key, warn: (m) => { if (m.startsWith(`${key}: not`)) broken = true; if (warnings.length < 50) warnings.push(m); } });
    // A wrong type at the top would be swapped for defaults and wipe the player's own values, so it is refused.
    if (v === undefined || broken) throw new Error(`Part of this code (${key}) is damaged. Nothing was changed.`);
    out[key] = v;
  }
  return { roster: (out.roster as Record<string, RosterEntry>) ?? {}, ...out, skipped, warnings } as ShareData & { skipped: number; warnings: string[] };
}
