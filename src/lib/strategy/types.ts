/**
 * Personal Strategy: the settings a player chooses once, per profile. Everything the app recommends is worked
 * out from these settings and the existing schedule and item data each time it is needed; no generated advice is
 * ever stored. Pure (no React Native imports) so the engine can be tested in Node.
 */
import type { BagDayKey } from '@/types/game';

/** Event strategy presets. */
export type Preset = 'ace-lord' | 'arms-race' | 'both' | 'max-score' | 'milestones' | 'save-all' | 'custom';

/**
 * How the player takes part in one event.
 * normal: spend when it scores · save-for: save for this event and spend in it · free-only: collect free rewards,
 * no spending advice · no-spend: no spending advice at all · hidden: left out of personal recommendations (the
 * event stays in the calendar) · global: follow the preset.
 */
export type Participation = 'normal' | 'save-for' | 'free-only' | 'no-spend' | 'hidden' | 'global';

/**
 * Spending rule for one item or a whole category, applied to recommendations inside Frozen Codex only.
 * global: follow the event and preset rules · always: may be recommended whenever it scores · ace-lord / arms-race:
 * only on that cycle's scoring days · event: only while `event` is running · day: only on scoring day `day` ·
 * overlap: only on a confirmed scoring overlap · never: never recommend spending · protected: manually protected.
 */
export type ItemRuleKind = 'global' | 'always' | 'ace-lord' | 'arms-race' | 'event' | 'day' | 'overlap' | 'never' | 'protected';
export interface ItemRule { kind: ItemRuleKind; event?: string; day?: BagDayKey }

export type ReserveUnit = 'count' | 'minutes' | 'hours' | 'days';
export interface Reserve { qty: number; unit: ReserveUnit }

export type Mode = 'saving' | 'preparing' | 'spending' | 'protected' | 'custom';

/**
 * A temporary override. It ends at `until` (ms) or at the next boundary named by `end`, worked out when it is set,
 * so it always has a fixed end time. It never changes the player's permanent settings.
 */
export interface Override {
  id: string;
  /** Force a mode for the whole app (null = no mode change). */
  mode?: Mode | null;
  /** Allow (true) or block (false) spending advice for one item, within reserves and never-spend rules. */
  item?: string;
  allow?: boolean;
  until: number;
  end: 'time' | 'reset' | 'event-start' | 'event-end';
  set: number;
}

export type TroopPick = 'Infantry' | 'Cavalry' | 'Archer';
/** The main troop type lives in the existing profile setting (troopFocus); this adds what it cannot hold. */
export interface TroopPrefs { style: 'mixed' | 'none' | 'single'; second: TroopPick | null; order: TroopPick[] }

export type NotifyKey = 'briefing' | 'mode' | 'scoring' | 'upcoming' | 'expiry' | 'target' | 'tomorrow' | 'evening' | 'tasks';

export interface BriefingPrefs {
  /** Normal login times, local "HH:MM" (first = first login of the day). */
  logins: string[];
  /** Usual bedtime, local "HH:MM". */
  bedtime: string;
  /** No notifications between these local times. */
  quiet: { on: boolean; from: string; to: string };
  /** Local time of the daily briefing notification. */
  briefingAt: string;
  notify: Record<NotifyKey, boolean>;
  /** Most strategy notifications on one day. */
  maxPerDay: number;
  /** How much the Home briefing shows. Older saves have none: 'standard'. */
  detail: BriefingDetail;
}
export type BriefingDetail = 'compact' | 'standard' | 'detailed';
export const DETAIL_LABEL: Record<BriefingDetail, string> = { compact: 'Compact', standard: 'Standard', detailed: 'Detailed' };
export const DETAIL_HELP: Record<BriefingDetail, string> = { compact: 'Essential priorities only.', standard: 'Recommendations with short explanations.', detailed: 'Everything your strategy knows, with every section open.' };

export type ProgressPriority = 'heroes' | 'buildings' | 'research' | 'equipment' | 'troops' | 'dragon';

export interface AutomationRule { id: string; template: string; on: boolean; params?: Record<string, string | number> }

export interface StrategySettings {
  v: 1;
  /** False until the player finishes or saves the setup: the app then behaves exactly as before. */
  configured: boolean;
  preset: Preset;
  troop: TroopPrefs;
  /** Per-event participation, by event id. Missing = 'global'. */
  events: Record<string, Participation>;
  /** Recommend free rewards (dailies, free claims) even in events you don't spend in. */
  freeRewards: boolean;
  /** Category and item rules. Missing = 'global'. */
  categoryRules: Record<string, ItemRule>;
  itemRules: Record<string, ItemRule>;
  /** Minimum quantities to keep, by strategy item id. */
  reserves: Record<string, Reserve>;
  overrides: Override[];
  priorities: ProgressPriority[];
  briefing: BriefingPrefs;
  automations: AutomationRule[];
  /** Player-entered point targets per scoring day (shown as player-entered). */
  targets: Partial<Record<BagDayKey, number>>;
  /** Player-entered task durations in minutes, by briefing task kind. */
  durations: Record<string, number>;
  /** When the setup was finished (ms). */
  setAt: number;
}

/** Completed, dismissed and snoozed briefing items (per profile). `sig` brings an item back when its facts change. */
export type BriefingState = Record<string, { s: 'done' | 'dismissed' | 'snoozed'; exp: number; sig?: string }>;

export const DEFAULT_BRIEFING: BriefingPrefs = {
  logins: ['08:00', '19:00'], bedtime: '23:00', quiet: { on: true, from: '23:00', to: '07:00' }, briefingAt: '08:00',
  notify: { briefing: false, mode: false, scoring: false, upcoming: false, expiry: false, target: false, tomorrow: false, evening: false, tasks: false },
  maxPerDay: 3, detail: 'standard',
};

export const DEFAULT_STRATEGY: StrategySettings = {
  v: 1, configured: false, preset: 'both', troop: { style: 'single', second: null, order: [] }, events: {}, freeRewards: true,
  categoryRules: {}, itemRules: {}, reserves: {}, overrides: [], priorities: [], briefing: DEFAULT_BRIEFING, automations: [], targets: {}, durations: {}, setAt: 0,
};

export const PRESET_LABEL: Record<Preset, string> = {
  'ace-lord': 'Ace Lord only', 'arms-race': 'Arms Race only', both: 'Both event cycles', 'max-score': 'Maximum scoring efficiency',
  milestones: 'Minimum reward milestones', 'save-all': 'Save everything', custom: 'Custom strategy',
};
export const PRESET_HELP: Record<Preset, string> = {
  'ace-lord': 'Save during Arms Race weeks and spend on the matching Ace Lord days.',
  'arms-race': 'Save during Ace Lord weeks and spend on the matching Arms Race days.',
  both: 'Spend on the best day of whichever cycle is running.',
  'max-score': 'Like both cycles, and always points you to the highest-scoring day for each item.',
  milestones: 'Spend only what reaches your own day targets; keep the rest.',
  'save-all': 'No spending advice anywhere. Expiry warnings still show.',
  custom: 'Your own per-event and per-item rules decide.',
};
export const PARTICIPATION_LABEL: Record<Participation, string> = {
  normal: 'I play it normally', 'save-for': 'I save for this event', 'free-only': 'Free rewards only',
  'no-spend': 'No spending advice', hidden: 'Hide from my advice', global: 'Follow my strategy',
};
export const RULE_LABEL: Record<ItemRuleKind, string> = {
  global: 'Follow my strategy', always: 'Always available', 'ace-lord': 'Ace Lord only', 'arms-race': 'Arms Race only', event: 'One event only',
  day: 'One scoring day only', overlap: 'Only on confirmed overlaps', never: 'Never recommend spending', protected: 'Protect this item',
};
export const MODE_LABEL: Record<Mode, string> = { saving: 'Saving mode', preparing: 'Preparation mode', spending: 'Spending mode', protected: 'Protected mode', custom: 'Custom strategy mode' };
export const MODES: Mode[] = ['saving', 'preparing', 'spending', 'protected', 'custom'];
export const PRESETS: Preset[] = ['ace-lord', 'arms-race', 'both', 'max-score', 'milestones', 'save-all', 'custom'];
export const PARTICIPATIONS: Participation[] = ['global', 'normal', 'save-for', 'free-only', 'no-spend', 'hidden'];
export const RULE_KINDS: ItemRuleKind[] = ['global', 'always', 'ace-lord', 'arms-race', 'event', 'day', 'overlap', 'never', 'protected'];
export const NOTIFY_LABEL: Record<NotifyKey, string> = {
  briefing: 'Daily personal briefing', mode: 'When you switch between saving and spending', scoring: 'Scoring day changes in your events', upcoming: 'Your selected events starting',
  expiry: 'Protected items about to expire', target: 'Readiness targets reached', tomorrow: "Tomorrow's preparation", evening: 'Evening summary', tasks: 'Important unfinished tasks',
};
export const PRIORITY_LABEL: Record<ProgressPriority, string> = { heroes: 'Heroes', buildings: 'Buildings', research: 'Research', equipment: 'Equipment', troops: 'Troops', dragon: 'Dragon' };
export const TROOP_PICKS: TroopPick[] = ['Infantry', 'Cavalry', 'Archer'];

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isHHMM = (s: unknown): s is string => typeof s === 'string' && HHMM.test(s);

/** Fills missing fields of an older or partial save with defaults, so every reader sees a complete object. */
export function normaliseStrategy(s: Partial<StrategySettings> | null | undefined): StrategySettings {
  const b = { ...DEFAULT_STRATEGY, ...(s ?? {}) };
  const br = { ...DEFAULT_BRIEFING, ...(b.briefing ?? {}) };
  return {
    ...b, v: 1,
    troop: { ...DEFAULT_STRATEGY.troop, ...(b.troop ?? {}) },
    briefing: { ...br, quiet: { ...DEFAULT_BRIEFING.quiet, ...(br.quiet ?? {}) }, notify: { ...DEFAULT_BRIEFING.notify, ...(br.notify ?? {}) }, logins: (br.logins ?? []).filter(isHHMM).slice(0, 4) },
    events: { ...(b.events ?? {}) }, categoryRules: { ...(b.categoryRules ?? {}) }, itemRules: { ...(b.itemRules ?? {}) }, reserves: { ...(b.reserves ?? {}) },
    overrides: [...(b.overrides ?? [])], priorities: [...(b.priorities ?? [])], automations: [...(b.automations ?? [])], targets: { ...(b.targets ?? {}) }, durations: { ...(b.durations ?? {}) },
  };
}
