/**
 * Living Kingdom home banner: pure helpers. The art follows the game's server clock (UTC, the same clock the app
 * header shows); the daily reset is a separate schedule (msUntilUtcMidnight). Ranges are inclusive start, exclusive end.
 */
import type { CycleWeek } from '@/types/game';

export type KingdomPhase = 'morning' | 'afternoon' | 'evening' | 'night';
export const KINGDOM_PHASES: readonly KingdomPhase[] = ['morning', 'afternoon', 'evening', 'night'];
/** [phase, start hour] in server time, in order through the day. Night wraps past midnight. */
const STARTS: readonly [KingdomPhase, number][] = [['morning', 5], ['afternoon', 10], ['evening', 17], ['night', 21]];

export function kingdomPhase(d: Date): KingdomPhase {
  const h = d.getUTCHours();
  if (h >= 5 && h < 10) return 'morning';
  if (h >= 10 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  return 'night';
}

/** Milliseconds until the art should next change (always > 0). */
export function msUntilNextPhase(d: Date): number {
  const t = d.getTime();
  const day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  for (const off of [0, 1]) for (const [, h] of STARTS) { const at = day + off * 86_400_000 + h * 3_600_000; if (at > t) return at - t; }
  return 86_400_000;
}

const DEFAULT_PROFILE = /^Profile \d+$/;
/** The player's chosen name, or undefined for an anonymous or default-named profile. */
export function displayName(name: string | undefined | null): string | undefined {
  const n = (name ?? '').trim();
  return n && !DEFAULT_PROFILE.test(n) ? n : undefined;
}

export interface WelcomeInput {
  name?: string | null; citadelLevel?: number; citadelSet?: boolean; troopFocus?: string; cycle?: Exclude<CycleWeek, 'Both' | 'Random'>;
  /** Local hour (0–23) for a time-of-day greeting. Server resets are worked out separately and never from this. */
  hour?: number; realm?: string; returning?: boolean;
}
/** Local time-of-day greeting. */
export const timeGreeting = (h: number) => (h < 5 ? 'GOOD EVENING' : h < 12 ? 'GOOD MORNING' : h < 18 ? 'GOOD AFTERNOON' : 'GOOD EVENING');
export interface Welcome { greeting: string; heading?: string; meta: string[] }

/** Builds the banner text. Unknown values are left out rather than invented. */
export function welcome(i: WelcomeInput): Welcome {
  const heading = displayName(i.name);
  const meta: string[] = [];
  if (heading && i.citadelSet && typeof i.citadelLevel === 'number' && i.citadelLevel > 0) meta.push(`Citadel ${i.citadelLevel}`);
  if (heading && i.troopFocus && i.troopFocus !== 'All') meta.push(i.troopFocus);
  if (i.cycle) meta.push(`${i.cycle} Week`);
  if (i.hour !== undefined && (heading || i.returning)) {
    // Returning player: local greeting, then the name (or Commander) and only what is known.
    const m: string[] = [];
    if (i.realm?.trim()) m.push(`Realm ${i.realm.trim()}`);
    if (i.citadelSet && typeof i.citadelLevel === 'number' && i.citadelLevel > 0) m.push(`Citadel ${i.citadelLevel}`);
    if (i.cycle) m.push(`${i.cycle} Week`);
    return { greeting: timeGreeting(i.hour), heading: heading ?? 'Commander', meta: m };
  }
  return heading ? { greeting: 'WELCOME BACK', heading, meta } : { greeting: 'Welcome to Frozen Codex', meta };
}
