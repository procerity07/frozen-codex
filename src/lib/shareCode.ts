import type { Hero } from '@/types/game';
import { clampEntry, type RosterEntry } from '@/lib/roster';

/** Short text code holding a player's roster (and curios / citadel) to paste on another device. */
export interface ShareData { roster: Record<string, RosterEntry>; curioChoice?: Record<string, unknown>; citadel?: unknown; myStats?: Record<string, number>; realm?: unknown; troopFocus?: string; speedups?: Record<string, number>; soulficeChoice?: Record<string, unknown> }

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

export function readShareCode(code: string, heroes: Pick<Hero, 'id' | 'rarity'>[]): ShareData & { skipped: number } {
  const t = code.trim().replace(/\s+/g, '');
  const i = t.indexOf(PREFIX);
  if (i < 0) throw new Error('This is not a Frozen Codex share code.');
  let obj: { r?: unknown[]; c?: Record<string, unknown>; t?: unknown; s?: Record<string, number>; p?: unknown; f?: unknown; u?: Record<string, number>; o?: Record<string, unknown> };
  try { obj = JSON.parse(fromB64(t.slice(i + PREFIX.length))); } catch { throw new Error('The code is incomplete or damaged. Copy it again.'); }
  const roster: Record<string, RosterEntry> = {};
  let skipped = 0;
  for (const row of Array.isArray(obj.r) ? obj.r : []) {
    if (!Array.isArray(row)) { skipped++; continue; }
    const [id, stars, level, enhancement, bond] = row as [string, number, number, number, number];
    const hero = heroes.find((h) => h.id === id);
    if (!hero) { skipped++; continue; }
    roster[id] = clampEntry(hero, { stars, level, enhancement, bond });
  }
  return { roster, curioChoice: obj.c && typeof obj.c === 'object' ? obj.c : undefined, citadel: obj.t, myStats: obj.s && typeof obj.s === 'object' ? obj.s : undefined, realm: obj.p, troopFocus: typeof obj.f === 'string' && ['All', 'Infantry', 'Cavalry', 'Archer'].includes(obj.f) ? obj.f : undefined, speedups: obj.u && typeof obj.u === 'object' ? obj.u : undefined, soulficeChoice: obj.o && typeof obj.o === 'object' ? obj.o : undefined, skipped };
}
