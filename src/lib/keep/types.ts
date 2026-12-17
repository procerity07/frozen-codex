/** Royal Keep data saved per profile. Everything optional stays optional; missing fields get safe defaults. */
export interface KeepProfile {
  /** Cosmetic picks (ids from the trophy config). Only unlocked ones are shown. */
  title: string; crest: string; frame: string;
  /** Royal Court: [0] is the featured hero, then up to four favourites. Hero ids only; never changes the roster. */
  court: string[];
  /** Up to three pinned achievements. */
  pinned: string[];
  /** Optional identity fields (the realm and lord name already live in `realm`). */
  allianceName: string; allianceTag: string;
  /** Personal power as entered by the player (null = not entered; 0 is a real value). */
  power: number | null;
  /** Show district markers over the castle art. */
  markers: boolean;
  /** First-visit setup was finished or skipped. */
  setupDone: boolean;
  /** Section ids the player folded (remembered). */
  folded: string[];
  /** Share-card fields the player hid. */
  hidden: string[];
}
export const DEFAULT_KEEP: KeepProfile = {
  title: '', crest: '', frame: '', court: [], pinned: [], allianceName: '', allianceTag: '', power: null, markers: false, setupDone: false, folded: [], hidden: ['realm', 'alliance', 'power'],
};

export type KeepGoalKind = 'building' | 'hero-stars' | 'collection' | 'power' | 'custom';
export interface KeepGoal {
  id: string; kind: KeepGoalKind; name: string;
  /** building id or hero id for linked goals. */
  ref?: string;
  /** Target value; for custom goals the player also records `current`. */
  target: number; current?: number;
  priority: 1 | 2 | 3;
  deadline?: string; notes?: string;
  created: string; completed?: string; archived?: boolean;
}

/** A player-entered in-game value for one upgrade: key `${buildingId}:${level}:${resource | 'seconds'}`. */
export interface CostOverride { v: number; note?: string; at: string }

export type ChronKind = 'citadel' | 'building' | 'hero' | 'hero-stars' | 'hero-enh' | 'power' | 'goal' | 'achievement';
export interface ChronEvent {
  id: string; kind: ChronKind; at: string;
  ref?: string; from?: number; to?: number;
  /** A level going down is recorded as a correction, not progress. */
  correction?: boolean;
  text: string; href?: string;
}

/** Last confirmed values, compared to the next ones to write Chronicle entries. */
export interface KeepSnapshot {
  citadel: number | null;
  buildings: Record<string, number>;
  heroes: Record<string, { s: number; e: number }>;
  power: number | null;
  goalsDone: string[];
}

export interface TrophyState { at: string; /** Already met the first time Frozen Codex checked (date is when it was recognised). */ found?: boolean }
