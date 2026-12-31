import { DEFAULT_STRATEGY, normaliseStrategy, type BriefingState, type StrategySettings } from '@/lib/strategy/types';
import { EMPTY_BONUS_SETTINGS, type BonusSettings } from '@/lib/bonuses';
import { EMPTY_PREFS, type CodexPrefs } from '@/lib/codex';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { useSyncExternalStore } from 'react';
import { onOtherTabChange } from '@/lib/otherTabs';
import type { TroopFocus } from '@/types/game';
import type { RosterEntry } from '@/lib/roster';
import type { Reminder } from '@/lib/reminders';
import type { Hive } from '@/lib/hive';
import type { AllianceTime } from '@/lib/allianceTimes';
import { DEFAULT_KEEP, type ChronEvent, type CostOverride, type KeepGoal, type KeepProfile, type KeepSnapshot, type TrophyState } from '@/lib/keep/types';
import { appendChronicle } from '@/lib/keep/chronicle';
import { weekIndex } from '@/lib/time';
import type { BuildBonuses, ResourceKey } from '@/lib/calculators';
import type { CurioQuality, MyCode } from '@/types/game';
import { DEFAULT_LAYOUT, move, normaliseLayout, simplifyLayout, type HomeLayout } from '@/lib/homeLayout';
import { DEFAULT_ART_PREFS, type ArtPrefs } from '@/lib/artPrefs';
import type { EventMotion } from '@/lib/sceneMotion';
import { EMPTY_DRACONIC, type DraconicStones } from '@/lib/draconic';
import { DEFAULT_ARMOURY_PREFS, EMPTY_PLANS, type ArmouryInventory, type ArmouryPlans, type ArmouryPrefs } from '@/lib/armoury';
import { DEFAULT_LIBRARY_PREFS, EMPTY_LIBRARY, withLibraryDefaults, type LibraryPrefs, type LibraryState } from '@/lib/library';

export interface CurioChoice { kind: 'exclusive' | 'light'; quality: CurioQuality; stars: number; enhancement: number; /** Owned and equipped on this hero (needs hero Lv. 211+). */ equipped?: boolean }

export interface Castle { id: string; name: string; kind: 'main' | 'farm' }

export interface ProfileInfo { id: string; name: string }

export interface AppState {
  /** Profiles on this device (one per game account). */
  profiles: ProfileInfo[];
  activeProfile: string;
  /** Saved data of the profiles not in use. The active profile's data lives in the normal fields. */
  profileData: Record<string, Record<string, unknown>>;
  troopFocus: TroopFocus;
  realm: { number: string; ageWeeks: number; server: string; lordName: string };
  castles: Castle[];
  checklist: { dateKey: string; done: Record<string, boolean> };
  cooldowns: Record<string, number>;
  claimedCodes: string[];
  /** Gift codes the player added by hand. */
  myCodes: MyCode[];
  aceLordAnchorWeek: number;
  rotationAnchorWeek: number;
  alarms: Record<string, boolean>;
  alarmLeadMinutes: number;
  manifestUrl: string;
  bagInventory: Record<string, number>;
  citadel: { from: number; to: number; owned: Partial<Record<ResourceKey, number>>; bonuses: BuildBonuses; buildingLevels?: Record<string, number>; equipLevels?: Record<string, number>; equipGoals?: Record<string, number>; pieceLevels?: Record<string, number>; pieceStars?: Record<string, number>; skipBuildings?: boolean; researchLevels?: Record<string, number>; researchGoals?: Record<string, number>; researchSpeedPct?: number; /** Builder, Tech and Training gear worn: "set.slot" to star level (see lib/setGear). */ setGear?: Record<string, number>; /** True once the player has entered their Citadel level. */ levelSet?: boolean };
  savedCalcs: Record<string, Record<string, number>>;
  /** App version whose update banner the user dismissed with "Later". */
  dismissedUpdate: string;
  /** My Heroes: owned heroes by id. Entries are re-validated against game rules wherever they are read. */
  roster: Record<string, RosterEntry>;
  /** Show the enhanced hero portraits stored with the app (off = letter badges).*/
  showPortraits: boolean;
  hapticsOn: boolean;
  /** Which labelled sections the player left open or closed, by section id (device only). */
  openSections: Record<string, boolean>;
  /** Tool labels pinned to Home's quick tools (empty = the default set). */
  favouriteTools: string[];
  /** True once the player has starred or unstarred a tool, so an empty list means "none", not "defaults". */
  favouritesSet: boolean;
  /** First-run setup finished or skipped. */
  onboarded: boolean;
  /** Version whose "What's new" notes were last shown. */
  seenWhatsNew: string;
  /** The Home "Get started" card was hidden. */
  setupHidden: boolean;
  /** The 6-step tab tour was finished or skipped. */
  tourDone: boolean;
  /** Reminders the user created. */
  reminders: Reminder[];
  /** Hive plans (alliance castle layouts). */
  hives: Hive[];
  mailDesigns: {name:string; code:string}[];
  /** Start times your alliance chose, by event id. */
  allianceTimes: Record<string, AllianceTime>;
  /** 'auto' = follow the phone's language, 'off' = English, or a language code. */
  translateMode: string;
  /** Totals the player copied from the in-game Lord Details screen (passive stats). */
  myStats: Record<string, number>;
  /** When each personal bonus was last typed in (ms). Values saved before this existed have no date. */
  myStatsAt: Record<string, number>;
  /** Calculator contexts where the player chose base values over their own bonuses. */
  bonusBase: string[];
  /** Curio set up per hero: exclusive or Code of Light, quality, ascension stars and enhancement. */
  curioChoice: Record<string, CurioChoice>;
  /** Soulfice equipped per hero. */
  soulficeChoice: Record<string, { quality: string; kind: string; enhancement: number; equipped?: boolean }>;
  /** Speedups the player owns, by size in minutes. */
  speedups: Record<string, number>;
  speedupMode: 'itemised' | 'quick';
  speedupQuickMins: number;
  setSpeedupMode: (m: 'itemised' | 'quick') => void;
  setSpeedupQuickMins: (n: number) => void;
  /** Saved march lineups, by id. Hero ids only, so they follow the player's own roster. */
  formations: Record<string, { name: string; troop: string; heroIds: string[]; at: number }>;
  saveFormation: (id: string, f: { name: string; troop: string; heroIds: string[] }) => void;
  removeFormation: (id: string) => void;
  /** Heroes the player wants, with target stars and enhancement. */
  /** Hive relocation checklist: per hive, the castles marked as moved ("name@x:y"). */
  relocated: Record<string, string[]>;
  toggleRelocated: (hiveId: string, key: string | null) => void;
  wishlist: Record<string, { stars: number; enhancement: number }>;
  /** Build the Codex: dismissed, snoozed and sent requests. Device-only, never synced. */
  codexPrefs: CodexPrefs;
  /** Custom/temporary bonuses and presets for calculators. Device-only: never synced or part of the game profile. */
  bonusSettings: BonusSettings;
  setBonusSettings: (b: BonusSettings) => void;
  /** The Codex Library: bookmarks, reading progress, notes and collections for this profile. Never part of a guide. */
  library: LibraryState;
  /** Library display choices for this device (shelf or list, reading text size). */
  libraryPrefs: LibraryPrefs;
  /** Applies a change from lib/libraryOps to this profile's library. */
  updateLibrary: (op: (l: LibraryState) => LibraryState) => void;
  setLibraryPrefs: (p: Partial<LibraryPrefs>) => void;
  /** The Royal Armoury: named equipment plans for this profile. Plans never change recorded levels. */
  armouryPlans: ArmouryPlans;
  /** Equipment materials the player typed in for this profile. A missing material is unknown; 0 is a confirmed zero. */
  armouryInventory: ArmouryInventory;
  /** Armoury display choices for this device (last section, visual or quick edit, number style). */
  armouryPrefs: ArmouryPrefs;
  /** Draconic Stones the player recorded for this profile, by slot (quality, enhance level, ascended stars). */
  draconicStones: DraconicStones;
  updateDraconicStones: (op: (d: DraconicStones) => DraconicStones) => void;
  updateArmouryPlans: (op: (p: ArmouryPlans) => ArmouryPlans) => void;
  updateArmouryInventory: (op: (i: ArmouryInventory) => ArmouryInventory) => void;
  setArmouryPrefs: (p: Partial<ArmouryPrefs>) => void;
  /** Event header animation on this device: 'auto' follows the system reduced-motion setting. */
  eventMotion: EventMotion;
  setEventMotion: (m: EventMotion) => void;
  /** Home banner animation on this device: 'auto' follows reduced motion and data saver. */
  kingdomMotion: EventMotion;
  /** The player confirmed the realm's event cycle (picked a week or tapped "Looks right"); the default is a calculation. */
  cycleConfirmed: boolean;
  /** Hero whose portrait stands for this profile (hero id only); null shows the troop emblem. */
  avatarHero: string | null;
  /** Website: the sidebar is collapsed to icons. */
  railCollapsed: boolean;
  /** The Royal Keep (per profile): identity extras, cosmetics, court, preferences. */
  keep: KeepProfile;
  /** Royal Council goals added in The Royal Keep (the Citadel, equipment and hero wishlist goals stay where they were). */
  keepGoals: KeepGoal[];
  /** In-game values the player entered for single upgrades, never mixed into the shared game data. */
  keepOverrides: Record<string, CostOverride>;
  /** Achievements earned (cosmetic Frozen Codex milestones), by id. */
  trophies: Record<string, TrophyState>;
  /** Royal Chronicle entries, newest first. */
  chronicle: ChronEvent[];
  /** Last confirmed values the Chronicle compares against (null until first seen). */
  keepSnap: KeepSnapshot | null;
  /** Home: completed or dismissed Today's Focus items (per profile). Each entry expires at its reset or event boundary. */
  homeFocus: Record<string, { s: 'done' | 'dismissed'; exp: number }>;
  setFocusState: (id: string, s: 'done' | 'dismissed' | null, exp: number) => void;
  restoreFocus: () => void;
  /** Personal Strategy settings (per profile). Advice built from them is never stored. */
  strategy: StrategySettings;
  setStrategy: (p: Partial<StrategySettings>) => void;
  /** Daily briefing items marked done, dismissed or snoozed (per profile). Each entry expires. */
  briefingState: BriefingState;
  setBriefingItem: (id: string, s: 'done' | 'dismissed' | 'snoozed' | null, exp: number, sig?: string) => void;
  /** Home layout and goal pins (per profile). */
  homeLayout: HomeLayout;
  /** Favourite heroes (per profile). Independent of ownership: any hero can be a favourite. */
  favouriteHeroes: string[];
  /** Starred events (stable event ids). Starring never turns on an alarm. */
  favouriteEvents: string[];
  toggleFavouriteEvent: (id: string) => void;
  /** Optional event scores the player saved, keyed "eventId:occurrence:stage" so a past week never shows as this week. */
  eventProgress: Record<string, { score: number; at: number }>;
  setEventProgress: (key: string, score: number | null) => void;
  /** Random themes the player saw in-game, keyed "eventId:date:slot". A theme is never assumed. */
  eventThemes: Record<string, string>;
  setEventTheme: (key: string, theme: string | null) => void;
  toggleFavouriteHero: (id: string) => void;
  /** The Codex Collection presentation on this device. */
  artPrefs: ArtPrefs;
  setArtPrefs: (p: Partial<ArtPrefs>) => void;
  setHomeLayout: (p: Partial<HomeLayout>) => void;
  moveFavouriteTool: (label: string, by: -1 | 1) => void;
  setKingdomMotion: (m: EventMotion) => void;
  setCodexPrefs: (p: CodexPrefs) => void;
  setWish: (heroId: string, w: { stars: number; enhancement: number } | null) => void;

  setTroopFocus: (f: TroopFocus) => void;
  setRealm: (r: Partial<AppState['realm']>) => void;
  addCastle: (name: string) => void;
  removeCastle: (id: string) => void;
  renameCastle: (id: string, name: string) => void;
  toggleCheck: (castleId: string, itemId: string, todayKey: string) => void;
  startCooldown: (castleId: string, itemId: string, at: number) => void;
  toggleClaimed: (code: string) => void;
  flipCycle: (now: Date) => void;
  setRotationWeek: (now: Date, week: 1 | 2 | 3 | 4) => void;
  /** Sets the 4-week rotation; weeks 1 and 3 are Ace Lord weeks, 2 and 4 Arms Race weeks. */
  setCycleWeek: (now: Date, week: 1 | 2 | 3 | 4) => void;
  confirmCycle: () => void;
  setAvatarHero: (id: string | null) => void;
  setKeep: (k: Partial<KeepProfile>) => void;
  setKeepGoals: (g: KeepGoal[]) => void;
  setKeepOverride: (key: string, o: CostOverride | null) => void;
  setTrophies: (t: Record<string, TrophyState>) => void;
  recordChronicle: (events: ChronEvent[], snap: KeepSnapshot) => void;
  clearChronicle: () => void;
  setRailCollapsed: (v: boolean) => void;
  setAlarm: (eventId: string, on: boolean) => void;
  setAlarmLead: (m: number) => void;
  setManifestUrl: (u: string) => void;
  setBagQty: (id: string, qty: number) => void;
  resetBag: () => void;
  setCitadel: (c: Partial<AppState['citadel']>) => void;
  /** 'remember' saves what you own; 'ignore' leaves it out of every calculation. 'Use once' is screen-only state. */
  resourceUse: 'remember' | 'ignore';
  ownedAt: number;
  setResourceUse: (m: 'remember' | 'ignore') => void;
  setOwned: (owned: Partial<Record<ResourceKey, number>>) => void;
  saveCalc: (key: string, values: Record<string, number>) => void;
  importState: (data: Partial<PersistedState>) => void;
  dismissUpdate: (version: string) => void;
  setRosterEntry: (heroId: string, entry: RosterEntry) => void;
  removeFromRoster: (heroId: string) => void;
  mergeRoster: (entries: Record<string, RosterEntry>) => void;
  setShowPortraits: (on: boolean) => void;
  setHapticsOn: (on: boolean) => void;
  toggleFavouriteTool: (label: string) => void;
  setOnboarded: (on: boolean) => void;
  setSeenWhatsNew: (version: string) => void;
  setTourDone: (done: boolean) => void;
  saveReminder: (r: Reminder) => void;
  removeReminder: (id: string) => void;
  saveHive: (h: Hive) => void;
  removeHive: (id: string) => void;
  setAllianceTime: (eventId: string, at: AllianceTime | null) => void;
  setTranslateMode: (m: string) => void;
  setMyStat: (key: string, value: number) => void;
  clearMyStats: (keys: string[]) => void;
  setBonusBase: (context: string, base: boolean) => void;
  setCurioChoice: (heroId: string, c: CurioChoice) => void;
  setSpeedup: (minutes: string, qty: number) => void;
  setSoulficeChoice: (heroId: string, c: AppState['soulficeChoice'][string]) => void;
  /** Adds a profile and returns its id. */
  addProfile: (name: string) => string;
  /** Adds a new profile holding `data` (profile data only) and opens it, in one step. Null when there is no free
   *  slot; no other profile is ever changed. */
  restoreAsNewProfile: (name: string, data: Partial<PersistedState>) => string | null;
  renameProfile: (id: string, name: string) => void;
  removeProfile: (id: string) => void;
  switchProfile: (id: string) => void;
}

export type PersistedState = Omit<AppState, { [K in keyof AppState]: AppState[K] extends (...a: never[]) => unknown ? K : never }[keyof AppState]>;

const now = new Date();

export const defaultState: PersistedState = {
  profiles: [{ id: 'p1', name: 'Profile 1' }],
  activeProfile: 'p1',
  profileData: {},
  troopFocus: 'All',
  realm: { number: '', ageWeeks: 0, server: '', lordName: '' },
  castles: [{ id: 'main', name: 'Main Castle', kind: 'main' }],
  checklist: { dateKey: '', done: {} },
  cooldowns: {},
  claimedCodes: [],
  myCodes: [] as MyCode[],
  aceLordAnchorWeek: weekIndex(now),
  rotationAnchorWeek: weekIndex(now),
  alarms: {},
  alarmLeadMinutes: 10,
  manifestUrl: '',
  bagInventory: {},
  citadel: { from: 15, to: 25, owned: {}, bonuses: { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 } },
  savedCalcs: {},
  dismissedUpdate: '',
  roster: {},
  showPortraits: true,
  hapticsOn: true,
  openSections: {},
  favouriteTools: [],
  favouritesSet: false,
  onboarded: false,
  seenWhatsNew: '',
  tourDone: false,
  setupHidden: false,
  reminders: [],
  hives: [],
  mailDesigns: [],
  allianceTimes: {},
  translateMode: 'auto',
  myStats: {},
  myStatsAt: {},
  bonusBase: [],
  curioChoice: {},
  speedups: {},
  resourceUse: 'remember',
  ownedAt: 0,
  speedupMode: 'itemised',
  speedupQuickMins: 0,
  formations: {},
  wishlist: {},
  relocated: {},
  codexPrefs: EMPTY_PREFS,
  bonusSettings: EMPTY_BONUS_SETTINGS,
  soulficeChoice: {},
  library: EMPTY_LIBRARY,
  libraryPrefs: DEFAULT_LIBRARY_PREFS,
  armouryPlans: EMPTY_PLANS,
  armouryInventory: {},
  armouryPrefs: DEFAULT_ARMOURY_PREFS,
  draconicStones: EMPTY_DRACONIC,
  eventMotion: 'auto' as EventMotion,
  kingdomMotion: 'auto' as EventMotion,
  cycleConfirmed: false,
  avatarHero: null as string | null,
  keep: DEFAULT_KEEP,
  keepGoals: [] as KeepGoal[],
  keepOverrides: {} as Record<string, CostOverride>,
  trophies: {} as Record<string, TrophyState>,
  chronicle: [] as ChronEvent[],
  keepSnap: null as KeepSnapshot | null,
  railCollapsed: false,
  homeFocus: {} as Record<string, { s: 'done' | 'dismissed'; exp: number }>,
  strategy: DEFAULT_STRATEGY as StrategySettings,
  briefingState: {} as BriefingState,
  homeLayout: DEFAULT_LAYOUT,
  favouriteHeroes: [] as string[],
  favouriteEvents: [] as string[],
  eventProgress: {} as Record<string, { score: number; at: number }>,
  eventThemes: {} as Record<string, string>,
  artPrefs: DEFAULT_ART_PREFS,
};

/** Profile bookkeeping: never part of a backup or share code. */
/** Keeps the saved data well inside phone and browser storage limits. */
export const MAX_PROFILES = 10;

export const PROFILE_META = ['profiles', 'activeProfile', 'profileData'] as const;
/** Shared by every profile on this device: app settings, alerts and reminders (phone alarms can't belong to one profile). */
/** Most tools Home has room for (one more tile is "All tools"). Starring is capped at the same number. */
export const MAX_FAVOURITES = 7;
export const DEVICE_KEYS = ['myCodes', 'manifestUrl', 'dismissedUpdate', 'showPortraits', 'hapticsOn', 'openSections', 'favouriteTools', 'favouritesSet', 'onboarded', 'seenWhatsNew', 'setupHidden', 'tourDone', 'translateMode', 'alarms', 'alarmLeadMinutes', 'reminders', 'allianceTimes', 'aceLordAnchorWeek', 'rotationAnchorWeek', 'codexPrefs', 'bonusSettings', 'libraryPrefs', 'armouryPrefs', 'eventMotion', 'kingdomMotion', 'artPrefs', 'cycleConfirmed', 'railCollapsed'] as const;
/** Everything that belongs to one game account. */
export const PROFILE_KEYS = (Object.keys(defaultState) as (keyof PersistedState)[])
  .filter((k) => !(PROFILE_META as readonly string[]).includes(k) && !(DEVICE_KEYS as readonly string[]).includes(k));

function pickProfile(s: Partial<PersistedState>): Partial<PersistedState> {
  const out: Record<string, unknown> = {};
  for (const k of PROFILE_KEYS) if (k in s) out[k] = s[k];
  return out as Partial<PersistedState>;
}

function freshProfile(): Partial<PersistedState> {
  return pickProfile(defaultState);
}

/** Raise with a new step in `migrate`. Open website tabs on an older version reload when they see a newer one. */
const STORE_VERSION = 4;

/** Saved profile storage that reports a failed write (device full, browser over quota) instead of failing silently. */
let saveFailed = false;
const saveListeners = new Set<() => void>();
function setSaveFailed(v: boolean) { if (saveFailed !== v) { saveFailed = v; saveListeners.forEach((l) => l()); } }
const guardedStorage: StateStorage = {
  getItem: (name) => AsyncStorage.getItem(name),
  setItem: async (name, value) => {
    try { await AsyncStorage.setItem(name, value); setSaveFailed(false); } catch { setSaveFailed(true); }
  },
  removeItem: (name) => AsyncStorage.removeItem(name),
};
/** Plain read of the same flag (for tests and non-React code). */
export const saveDidFail = () => saveFailed;
/** True while the latest attempt to save the profile on this device failed. */
export function useSaveFailed(): boolean {
  return useSyncExternalStore((l) => { saveListeners.add(l); return () => { saveListeners.delete(l); }; }, () => saveFailed, () => false);
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...defaultState,
      setTroopFocus: (troopFocus) => set({ troopFocus }),
      setTranslateMode: (translateMode) => set({ translateMode }),
      setCurioChoice: (heroId, c) => set({ curioChoice: { ...get().curioChoice, [heroId]: c } }),
      setSoulficeChoice: (heroId, c) => set({ soulficeChoice: { ...get().soulficeChoice, [heroId]: c } }),
      saveFormation: (id, f) => set({ formations: { ...get().formations, [id]: { ...f, at: Date.now() } } }),
      toggleRelocated: (hiveId, key) => { const cur = get().relocated[hiveId] ?? []; const next = key === null ? [] : cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]; set({ relocated: { ...get().relocated, [hiveId]: next } }); },
      setWish: (heroId, w) => { const n = { ...get().wishlist }; if (w) n[heroId] = w; else delete n[heroId]; set({ wishlist: n }); },
      setCodexPrefs: (p) => set({ codexPrefs: p }),
      setBonusSettings: (b) => set({ bonusSettings: b }),
      updateLibrary: (op) => set({ library: op(withLibraryDefaults(get().library)) }),
      setLibraryPrefs: (p) => set({ libraryPrefs: { ...DEFAULT_LIBRARY_PREFS, ...get().libraryPrefs, ...p } }),
      updateArmouryPlans: (op) => set({ armouryPlans: op({ ...EMPTY_PLANS, ...get().armouryPlans }) }),
      updateDraconicStones: (op) => set({ draconicStones: op({ ...get().draconicStones }) }),
      updateArmouryInventory: (op) => set({ armouryInventory: op({ ...get().armouryInventory }) }),
      setEventMotion: (eventMotion) => set({ eventMotion }),
      setKingdomMotion: (kingdomMotion) => set({ kingdomMotion }),
      setFocusState: (id, st, exp) => {
        const now = Date.now();
        // Drop expired entries on every write so the map never grows without bound.
        const next = Object.fromEntries(Object.entries(get().homeFocus ?? {}).filter(([k, v]) => v.exp > now && k !== id));
        if (st) next[id] = { s: st, exp };
        set({ homeFocus: next });
      },
      setStrategy: (p) => set({ strategy: normaliseStrategy({ ...normaliseStrategy(get().strategy), ...p }) }),
      setBriefingItem: (id, st, exp, sig) => {
        const now = Date.now();
        const next: BriefingState = Object.fromEntries(Object.entries(get().briefingState ?? {}).filter(([k, v]) => v.exp > now && k !== id));
        if (st) next[id] = sig ? { s: st, exp, sig } : { s: st, exp };
        set({ briefingState: next });
      },
      restoreFocus: () => set({ homeFocus: Object.fromEntries(Object.entries(get().homeFocus ?? {}).filter(([, v]) => v.s === 'done' && v.exp > Date.now())) }),
      setHomeLayout: (p) => set({ homeLayout: normaliseLayout({ ...normaliseLayout(get().homeLayout), ...p }) }),
      toggleFavouriteEvent: (id) => { const f = get().favouriteEvents ?? []; set({ favouriteEvents: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] }); },
      setEventProgress: (key, score) => {
        const cutoff = Date.now() - 42 * 86_400_000; // keep six weeks, enough for "previous week" without growing forever
        const next = Object.fromEntries(Object.entries(get().eventProgress ?? {}).filter(([k, v]) => k !== key && v.at > cutoff));
        if (score != null && Number.isFinite(score) && score >= 0) next[key] = { score: Math.floor(score), at: Date.now() };
        set({ eventProgress: next });
      },
      setEventTheme: (key, theme) => {
        // Keys start with eventId:YYYY-MM-DD; keep the last two weeks.
        const cutoff = new Date(Date.now() - 14 * 86_400_000).toISOString().slice(0, 10);
        const next = Object.fromEntries(Object.entries(get().eventThemes ?? {}).filter(([k]) => k !== key && (k.split(':')[1] ?? '') >= cutoff));
        if (theme) next[key] = theme;
        set({ eventThemes: next });
      },
      toggleFavouriteHero: (id) => { const f = get().favouriteHeroes ?? []; set({ favouriteHeroes: f.includes(id) ? f.filter((x) => x !== id) : [...f, id] }); },
      setArtPrefs: (p) => set({ artPrefs: { ...DEFAULT_ART_PREFS, ...get().artPrefs, ...p } }),
      moveFavouriteTool: (label, by) => set({ favouritesSet: true, favouriteTools: move(get().favouriteTools, label, by) }),
      setArmouryPrefs: (p) => set({ armouryPrefs: { ...DEFAULT_ARMOURY_PREFS, ...get().armouryPrefs, ...p } }),
      removeFormation: (id) => { const n = { ...get().formations }; delete n[id]; set({ formations: n }); },
      setSpeedupMode: (m) => set({ speedupMode: m }),
      setSpeedupQuickMins: (n) => set({ speedupQuickMins: Math.max(0, Math.floor(n) || 0) }),
      setSpeedup: (m, qty) => set({ speedups: { ...get().speedups, [m]: Math.max(0, Math.floor(qty) || 0) } }),
      setMyStat: (key, value) => set({ myStats: { ...get().myStats, [key]: value }, myStatsAt: { ...get().myStatsAt, [key]: Date.now() } }),
      clearMyStats: (keys) => { const m = { ...get().myStats }; const a = { ...get().myStatsAt }; for (const k of keys) { delete m[k]; delete a[k]; } set({ myStats: m, myStatsAt: a }); },
      setBonusBase: (ctx, base) => set({ bonusBase: base ? [...new Set([...(get().bonusBase ?? []), ctx])] : (get().bonusBase ?? []).filter((x) => x !== ctx) }),
      setRealm: (r) => set({ realm: { ...get().realm, ...r } }),
      addCastle: (name) => set({ castles: [...get().castles, { id: `farm-${Date.now().toString(36)}`, name: name.trim() || `Farm ${get().castles.length}`, kind: 'farm' }] }),
      removeCastle: (id) => set({ castles: get().castles.filter((c) => c.id !== id || c.kind === 'main') }),
      renameCastle: (id, name) => set({ castles: get().castles.map((c) => (c.id === id ? { ...c, name } : c)) }),
      toggleCheck: (castleId, itemId, todayKey) => {
        const cur = get().checklist;
        const done = cur.dateKey === todayKey ? { ...cur.done } : {};
        const k = `${castleId}:${itemId}`;
        done[k] = !done[k];
        set({ checklist: { dateKey: todayKey, done } });
      },
      startCooldown: (castleId, itemId, at) => set({ cooldowns: { ...get().cooldowns, [`${castleId}:${itemId}`]: at } }),
      toggleClaimed: (code) => {
        const s = new Set(get().claimedCodes);
        if (s.has(code)) s.delete(code); else s.add(code);
        set({ claimedCodes: [...s] });
      },
      flipCycle: (d) => {
        // Make the current week the opposite of what it is now.
        const w = weekIndex(d);
        const isAce = ((w - get().aceLordAnchorWeek) % 2 + 2) % 2 === 0;
        set({ aceLordAnchorWeek: isAce ? w + 1 : w });
      },
      setRotationWeek: (d, week) => set({ rotationAnchorWeek: weekIndex(d) - (week - 1) }),
      setCycleWeek: (d, week) => { const w = weekIndex(d); set({ rotationAnchorWeek: w - (week - 1), aceLordAnchorWeek: week % 2 === 1 ? w : w + 1, cycleConfirmed: true }); },
      confirmCycle: () => set({ cycleConfirmed: true }),
      setAvatarHero: (id) => set({ avatarHero: id && /^[a-z0-9-]{1,60}$/.test(id) ? id : null }),
      setRailCollapsed: (railCollapsed) => set({ railCollapsed }),
      setKeep: (k) => set({ keep: { ...DEFAULT_KEEP, ...get().keep, ...k } }),
      setKeepGoals: (keepGoals) => set({ keepGoals }),
      setKeepOverride: (key, o) => { const next = { ...get().keepOverrides }; if (o) next[key] = o; else delete next[key]; set({ keepOverrides: next }); },
      setTrophies: (t) => set({ trophies: { ...get().trophies, ...t } }),
      recordChronicle: (events, keepSnap) => set({ chronicle: appendChronicle(get().chronicle, events), keepSnap }),
      clearChronicle: () => set({ chronicle: [] }),
      setAlarm: (eventId, on) => set({ alarms: { ...get().alarms, [eventId]: on } }),
      setAlarmLead: (alarmLeadMinutes) => set({ alarmLeadMinutes }),
      setManifestUrl: (manifestUrl) => set({ manifestUrl }),
      setBagQty: (id, qty) => set({ bagInventory: { ...get().bagInventory, [id]: Math.max(0, Math.floor(qty) || 0) } }),
      resetBag: () => set({ bagInventory: {} }),
      setResourceUse: (m) => set({ resourceUse: m }),
      setOwned: (owned) => set({ citadel: { ...get().citadel, owned }, ownedAt: Object.keys(owned).length ? Date.now() : 0 }),
      setCitadel: (c) => set({ citadel: { ...get().citadel, ...c, ...('from' in c ? { levelSet: true } : {}) } }),
      saveCalc: (key, values) => set({ savedCalcs: { ...get().savedCalcs, [key]: values } }),
      importState: (data) => {
        const keep: Record<string, unknown> = {};
        for (const k of PROFILE_META) keep[k] = get()[k];
        set({ ...defaultState, myCodes: get().myCodes, ...data, ...keep, onboarded: true }); // Older backups have no added codes: keep this device's.
      },
      addProfile: (name) => {
        if (get().profiles.length >= MAX_PROFILES) return get().activeProfile;
        const id = `p${Date.now().toString(36)}`;
        set({ profiles: [...get().profiles, { id, name: name.trim() || `Profile ${get().profiles.length + 1}` }], profileData: { ...get().profileData, [id]: freshProfile() } });
        return id;
      },
      restoreAsNewProfile: (name, data) => {
        const st = get();
        if (st.profiles.length >= MAX_PROFILES) return null;
        let id = `p${Date.now().toString(36)}`;
        while (st.profiles.some((p) => p.id === id) || id in st.profileData) id += 'x';
        set({ profiles: [...st.profiles, { id, name: name.trim() || `Profile ${st.profiles.length + 1}` }], profileData: { ...st.profileData, [id]: { ...freshProfile(), ...pickProfile(data) } } });
        get().switchProfile(id);
        return get().activeProfile === id ? id : null;
      },
      renameProfile: (id, name) => set({ profiles: get().profiles.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name } : p)) }),
      switchProfile: (id) => {
        const st = get();
        if (id === st.activeProfile || !st.profiles.some((p) => p.id === id)) return;
        const data: Record<string, Record<string, unknown>> = { ...st.profileData, [st.activeProfile]: pickProfile(st as unknown as PersistedState) };
        const next = { ...freshProfile(), ...data[id] };
        delete data[id];
        set({ ...next, activeProfile: id, profileData: data });
      },
      removeProfile: (id) => {
        const st = get();
        if (st.profiles.length < 2) return;
        if (id === st.activeProfile) get().switchProfile(st.profiles.find((p) => p.id !== id)!.id);
        const data = { ...get().profileData };
        delete data[id];
        set({ profiles: get().profiles.filter((p) => p.id !== id), profileData: data });
      },
      dismissUpdate: (dismissedUpdate) => set({ dismissedUpdate }),
      setRosterEntry: (heroId, entry) => set({ roster: { ...get().roster, [heroId]: entry } }),
      mergeRoster: (entries) => set({ roster: { ...get().roster, ...entries } }),
      setShowPortraits: (showPortraits) => set({ showPortraits }),
      setHapticsOn: (hapticsOn) => set({ hapticsOn }),
      toggleFavouriteTool: (label) => { const f = get().favouriteTools; set({ favouritesSet: true, favouriteTools: f.includes(label) ? f.filter((x) => x !== label) : [...f, label].slice(-MAX_FAVOURITES) }); },
      setOnboarded: (onboarded) => set({ onboarded }),
      setSeenWhatsNew: (seenWhatsNew) => set({ seenWhatsNew }),
      setTourDone: (tourDone) => set({ tourDone }),
      saveReminder: (r) => set({ reminders: [...get().reminders.filter((x) => x.id !== r.id), r] }),
      removeReminder: (id) => set({ reminders: get().reminders.filter((x) => x.id !== id) }),
      saveHive: (h) => set({ hives: get().hives.some((x) => x.id === h.id) ? get().hives.map((x) => (x.id === h.id ? h : x)) : [...get().hives, h] }),
      removeHive: (id) => { const r = { ...get().relocated }; delete r[id]; set({ hives: get().hives.filter((x) => x.id !== id), relocated: r }); },
      setAllianceTime: (eventId, at) => {
        const next = { ...get().allianceTimes };
        if (at) next[eventId] = at; else delete next[eventId];
        set({ allianceTimes: next });
      },
      removeFromRoster: (heroId) => {
        const next = { ...get().roster };
        delete next[heroId];
        set({ roster: next });
      },
    }),
    {
      name: 'frozen-codex-profile',
      version: STORE_VERSION,
      // v2: the "Game Guides" tool became "The Codex Library". v3: tools renamed for the Royal Workshop (kept in step with RENAMED in toolCatalog). v4: shorter Home.
      migrate: (persisted, from) => {
        const st = (persisted ?? {}) as Partial<PersistedState>;
        const v3: Record<string, string> = { 'Game Guides': 'The Codex Library', Equipment: 'Royal Armoury', 'My bonuses': 'Time calculator', 'Items explained': 'Item Codex', 'Items that expire': 'Expiring items', 'Where items score': 'Event scoring' };
        if (from < 3 && Array.isArray(st.favouriteTools)) st.favouriteTools = [...new Set(st.favouriteTools.map((l) => v3[l] ?? l))];
        // v4: the shorter Home (sections stay available in Customise Home).
        if (from < 4) {
          st.homeLayout = simplifyLayout(st.homeLayout);
          // The other profiles keep their own copy of the layout: bring those up to date too.
          if (st.profileData) st.profileData = Object.fromEntries(Object.entries(st.profileData).map(([id, d]) => [id, d && typeof d === 'object' && 'homeLayout' in d ? { ...d, homeLayout: simplifyLayout((d as { homeLayout?: HomeLayout }).homeLayout) } : d])) as typeof st.profileData;
        }
        return st as AppState;
      },
      storage: createJSONStorage(() => guardedStorage),
      onRehydrateStorage: () => (_state, error) => { if (error) void openWithoutSaved(); },
      partialize: (s) => {
        const out: Record<string, unknown> = {};
        for (const k of Object.keys(defaultState) as (keyof PersistedState)[]) out[k] = s[k];
        return out as PersistedState;
      },
    },
  ),
);

// Website: a change made in another tab is loaded here, so an older copy in this tab never replaces it.
onOtherTabChange('frozen-codex-profile', (v) => {
  if (!v) return;
  // Saved by a newer version of the site in another tab: load that version here instead of saving in the old format.
  if (Number(/"version":(\d+)\}$/.exec(v)?.[1] ?? 0) > STORE_VERSION) { reloadOnce(); return; }
  void useAppStore.persist.rehydrate();
});
function reloadOnce() {
  try {
    if (Date.now() - Number(sessionStorage.getItem('fc-newer-reload') ?? 0) < 60_000) return;
    sessionStorage.setItem('fc-newer-reload', String(Date.now()));
  } catch { return; }
  window.location.reload();
}

// Website and Android: when the device blocks saved data, or the saved copy is damaged, the app still opens instead of loading
// forever. A damaged copy is set aside first, so the next change doesn't replace the only one.
let savedUnreadable: () => void = () => undefined;
/** Resolves if the saved profile can't be read (website and Android). */
export const profileUnreadable = new Promise<void>((resolve) => { savedUnreadable = resolve; });
async function openWithoutSaved() {
  try {
    // A read that fails only once (a busy device) must not lose the profile: try again before opening without it.
    let raw: string | null = null;
    for (let i = 0; i < 3; i++) {
      try { raw = await AsyncStorage.getItem('frozen-codex-profile'); break; } catch { await new Promise((r) => setTimeout(r, 300)); }
    }
    if (raw) {
      // Never replace an earlier damaged copy: a second, different incident gets its own key, and an identical one adds nothing.
      const first = await AsyncStorage.getItem('frozen-codex-profile-damaged');
      if (first !== raw) await AsyncStorage.setItem(first ? `frozen-codex-profile-damaged-${Date.now()}` : 'frozen-codex-profile-damaged', raw);
    }
  } catch { /* saved data is blocked: nothing to set aside */ }
  savedUnreadable();
}

/** What a backup holds: this profile's data plus the device settings, without the other profiles. */
export function selectPersisted(s: AppState): PersistedState {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(defaultState) as (keyof PersistedState)[]) if (!(PROFILE_META as readonly string[]).includes(k)) out[k] = s[k];
  return out as PersistedState;
}
