/**
 * Kingdom achievements: cosmetic Frozen Codex milestones only. They never mean an in-game reward.
 * Conditions use recorded player data; an achievement is never revoked (e.g. when new heroes are added).
 */
import type { TrophyState } from './types';

export interface KeepFacts {
  profileNamed: boolean;
  citadel: number | null;
  ownedHeroes: number; totalHeroes: number;
  /** Equipment goals reached (recorded pieces all at the goal level). */
  equipGoalsDone: number;
  /** Highest recorded bond level on any owned hero. */
  maxBond: number;
  goalsDone: number;
}
export type TrophyCategory = 'Kingdom' | 'Castle' | 'Heroes' | 'Equipment' | 'Goals';
export interface Trophy {
  id: string; name: string; description: string; category: TrophyCategory;
  /** Progress towards the condition (have/need), or null for yes/no conditions. */
  progress: (f: KeepFacts) => { have: number; need: number } | null;
  met: (f: KeepFacts) => boolean;
  /** Cosmetic unlocked with it (a title id), shown in the Trophy Room. */
  reward?: { title?: string; crest?: string; frame?: string };
}

const castle = (lv: number) => ({ progress: (f: KeepFacts) => ({ have: Math.min(f.citadel ?? 0, lv), need: lv }), met: (f: KeepFacts) => (f.citadel ?? 0) >= lv });

export const TROPHIES: readonly Trophy[] = [
  { id: 'new-beginning', name: 'A New Beginning', description: 'Name your kingdom profile or enter your Citadel level.', category: 'Kingdom', progress: () => null, met: (f) => f.profileNamed || f.citadel !== null, reward: { title: 'founder' } },
  { id: 'stone-and-steel', name: 'Stone and Steel', description: 'Reach Citadel 15.', category: 'Castle', ...castle(15), reward: { crest: 'tower' } },
  { id: 'seat-of-power', name: 'Seat of Power', description: 'Reach Citadel 25.', category: 'Castle', ...castle(25), reward: { title: 'lord-of-the-keep' } },
  { id: 'royal-ascension', name: 'Royal Ascension', description: 'Reach Citadel 30.', category: 'Castle', ...castle(30), reward: { frame: 'gold' } },
  { id: 'soul-forged', name: 'Soul Forged', description: 'Reach Citadel 31, where the Soul Forge Temple unlocks.', category: 'Castle', ...castle(31), reward: { crest: 'crown' } },
  { id: 'the-collector', name: 'The Collector', description: 'Own 50 different heroes.', category: 'Heroes', progress: (f) => ({ have: Math.min(f.ownedHeroes, 50), need: 50 }), met: (f) => f.ownedHeroes >= 50, reward: { title: 'collector' } },
  { id: 'hall-of-legends', name: 'Hall of Legends', description: 'Own every hero in the collection at the time.', category: 'Heroes', progress: (f) => ({ have: Math.min(f.ownedHeroes, f.totalHeroes), need: f.totalHeroes }), met: (f) => f.totalHeroes > 0 && f.ownedHeroes >= f.totalHeroes, reward: { frame: 'legend' } },
  { id: 'bound-by-fate', name: 'Bound by Fate', description: 'Record a hero at bond level 5 or higher.', category: 'Heroes', progress: (f) => ({ have: Math.min(f.maxBond, 5), need: 5 }), met: (f) => f.maxBond >= 5, reward: { crest: 'rose' } },
  { id: 'master-craftsman', name: 'Master Craftsman', description: 'Reach one of your equipment goals.', category: 'Equipment', progress: () => null, met: (f) => f.equipGoalsDone > 0, reward: { title: 'craftsman' } },
  { id: 'royal-council', name: 'The Royal Council', description: 'Complete a development goal.', category: 'Goals', progress: () => null, met: (f) => f.goalsDone > 0, reward: { title: 'strategist' } },
];

/** Newly met achievements. `first` marks the first ever check, so their date is when Frozen Codex recognised them. */
export function evaluateTrophies(f: KeepFacts, have: Record<string, TrophyState>, now: string): Record<string, TrophyState> {
  const first = Object.keys(have).length === 0;
  const out: Record<string, TrophyState> = {};
  for (const t of TROPHIES) if (!have[t.id] && t.met(f)) out[t.id] = first ? { at: now, found: true } : { at: now };
  return out;
}

export const TITLES: Record<string, string> = { founder: 'Founder of the Realm', 'lord-of-the-keep': 'Lord of the Keep', collector: 'The Collector', craftsman: 'Master Craftsman', strategist: 'Royal Strategist' };
export const CRESTS: Record<string, string> = { tower: 'Tower', crown: 'Crown', rose: 'Rose' };
export const FRAMES: Record<string, string> = { gold: 'Gold', legend: 'Legend' };
/** Cosmetics unlocked by the achievements the player has. */
export function unlockedCosmetics(have: Record<string, TrophyState>) {
  const out = { titles: [] as string[], crests: [] as string[], frames: [] as string[] };
  for (const t of TROPHIES) if (have[t.id] && t.reward) {
    if (t.reward.title) out.titles.push(t.reward.title);
    if (t.reward.crest) out.crests.push(t.reward.crest);
    if (t.reward.frame) out.frames.push(t.reward.frame);
  }
  return out;
}
