import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { TroopFocus } from '@/types/game';
import type { RosterEntry } from '@/lib/roster';
import type { Reminder } from '@/lib/reminders';
import type { Hive } from '@/lib/hive';
import type { AllianceTime } from '@/lib/allianceTimes';
import { weekIndex } from '@/lib/time';
import type { BuildBonuses, ResourceKey } from '@/lib/calculators';
import type { CurioQuality } from '@/types/game';

export interface CurioChoice { kind: 'exclusive' | 'light'; quality: CurioQuality; stars: number; enhancement: number; /** Owned and equipped on this hero (needs hero Lv. 211+). */ equipped?: boolean }

export interface Castle { id: string; name: string; kind: 'main' | 'farm' }

export interface AppState {
  troopFocus: TroopFocus;
  realm: { number: string; ageWeeks: number; server: string; lordName: string };
  castles: Castle[];
  checklist: { dateKey: string; done: Record<string, boolean> };
  cooldowns: Record<string, number>;
  claimedCodes: string[];
  aceLordAnchorWeek: number;
  rotationAnchorWeek: number;
  alarms: Record<string, boolean>;
  alarmLeadMinutes: number;
  manifestUrl: string;
  bagInventory: Record<string, number>;
  citadel: { from: number; to: number; owned: Partial<Record<ResourceKey, number>>; bonuses: BuildBonuses; buildingLevels?: Record<string, number>; equipLevels?: Record<string, number>; equipGoals?: Record<string, number>; pieceLevels?: Record<string, number>; pieceStars?: Record<string, number>; skipBuildings?: boolean };
  savedCalcs: Record<string, Record<string, number>>;
  /** App version whose update banner the user dismissed with "Later". */
  dismissedUpdate: string;
  /** My Heroes: owned heroes by id. Entries are re-validated against game rules wherever they are read. */
  roster: Record<string, RosterEntry>;
  /** Load hero portraits from the community wiki (off = letter badges, no image downloads). */
  showPortraits: boolean;
  hapticsOn: boolean;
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
  /** Start times your alliance chose, by event id. */
  allianceTimes: Record<string, AllianceTime>;
  /** 'auto' = follow the phone's language, 'off' = English, or a language code. */
  translateMode: string;
  /** Totals the player copied from the in-game Lord Details screen (passive stats). */
  myStats: Record<string, number>;
  /** Curio set up per hero: exclusive or Code of Light, quality, ascension stars and enhancement. */
  curioChoice: Record<string, CurioChoice>;
  /** Soulfice equipped per hero. */
  soulficeChoice: Record<string, { quality: string; kind: string; enhancement: number; equipped?: boolean }>;
  /** Speedups the player owns, by size in minutes. */
  speedups: Record<string, number>;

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
  setAlarm: (eventId: string, on: boolean) => void;
  setAlarmLead: (m: number) => void;
  setManifestUrl: (u: string) => void;
  setBagQty: (id: string, qty: number) => void;
  resetBag: () => void;
  setCitadel: (c: Partial<AppState['citadel']>) => void;
  saveCalc: (key: string, values: Record<string, number>) => void;
  importState: (data: Partial<PersistedState>) => void;
  dismissUpdate: (version: string) => void;
  setRosterEntry: (heroId: string, entry: RosterEntry) => void;
  removeFromRoster: (heroId: string) => void;
  mergeRoster: (entries: Record<string, RosterEntry>) => void;
  setShowPortraits: (on: boolean) => void;
  setHapticsOn: (on: boolean) => void;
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
  setCurioChoice: (heroId: string, c: CurioChoice) => void;
  setSpeedup: (minutes: string, qty: number) => void;
  setSoulficeChoice: (heroId: string, c: AppState['soulficeChoice'][string]) => void;
}

export type PersistedState = Omit<AppState, { [K in keyof AppState]: AppState[K] extends (...a: never[]) => unknown ? K : never }[keyof AppState]>;

const now = new Date();

export const defaultState: PersistedState = {
  troopFocus: 'All',
  realm: { number: '', ageWeeks: 0, server: '', lordName: '' },
  castles: [{ id: 'main', name: 'Main Castle', kind: 'main' }],
  checklist: { dateKey: '', done: {} },
  cooldowns: {},
  claimedCodes: [],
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
  onboarded: false,
  seenWhatsNew: '',
  tourDone: false,
  setupHidden: false,
  reminders: [],
  hives: [],
  allianceTimes: {},
  translateMode: 'auto',
  myStats: {},
  curioChoice: {},
  speedups: {},
  soulficeChoice: {},
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...defaultState,
      setTroopFocus: (troopFocus) => set({ troopFocus }),
      setTranslateMode: (translateMode) => set({ translateMode }),
      setCurioChoice: (heroId, c) => set({ curioChoice: { ...get().curioChoice, [heroId]: c } }),
      setSoulficeChoice: (heroId, c) => set({ soulficeChoice: { ...get().soulficeChoice, [heroId]: c } }),
      setSpeedup: (m, qty) => set({ speedups: { ...get().speedups, [m]: Math.max(0, Math.floor(qty) || 0) } }),
      setMyStat: (key, value) => set({ myStats: { ...get().myStats, [key]: value } }),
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
      setCycleWeek: (d, week) => { const w = weekIndex(d); set({ rotationAnchorWeek: w - (week - 1), aceLordAnchorWeek: week % 2 === 1 ? w : w + 1 }); },
      setAlarm: (eventId, on) => set({ alarms: { ...get().alarms, [eventId]: on } }),
      setAlarmLead: (alarmLeadMinutes) => set({ alarmLeadMinutes }),
      setManifestUrl: (manifestUrl) => set({ manifestUrl }),
      setBagQty: (id, qty) => set({ bagInventory: { ...get().bagInventory, [id]: Math.max(0, Math.floor(qty) || 0) } }),
      resetBag: () => set({ bagInventory: {} }),
      setCitadel: (c) => set({ citadel: { ...get().citadel, ...c } }),
      saveCalc: (key, values) => set({ savedCalcs: { ...get().savedCalcs, [key]: values } }),
      importState: (data) => set({ ...defaultState, ...data, onboarded: true }),
      dismissUpdate: (dismissedUpdate) => set({ dismissedUpdate }),
      setRosterEntry: (heroId, entry) => set({ roster: { ...get().roster, [heroId]: entry } }),
      mergeRoster: (entries) => set({ roster: { ...get().roster, ...entries } }),
      setShowPortraits: (showPortraits) => set({ showPortraits }),
      setHapticsOn: (hapticsOn) => set({ hapticsOn }),
      setOnboarded: (onboarded) => set({ onboarded }),
      setSeenWhatsNew: (seenWhatsNew) => set({ seenWhatsNew }),
      setTourDone: (tourDone) => set({ tourDone }),
      saveReminder: (r) => set({ reminders: [...get().reminders.filter((x) => x.id !== r.id), r] }),
      removeReminder: (id) => set({ reminders: get().reminders.filter((x) => x.id !== id) }),
      saveHive: (h) => set({ hives: get().hives.some((x) => x.id === h.id) ? get().hives.map((x) => (x.id === h.id ? h : x)) : [...get().hives, h] }),
      removeHive: (id) => set({ hives: get().hives.filter((x) => x.id !== id) }),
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
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => {
        const out: Record<string, unknown> = {};
        for (const k of Object.keys(defaultState) as (keyof PersistedState)[]) out[k] = s[k];
        return out as PersistedState;
      },
    },
  ),
);

export function selectPersisted(s: AppState): PersistedState {
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(defaultState) as (keyof PersistedState)[]) out[k] = s[k];
  return out as PersistedState;
}
