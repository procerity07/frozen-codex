/**
 * Plain-English summaries of Personal Strategy for My Castle, the Overview and the Home briefing, plus the pure
 * helpers the simpler setup uses. Everything here is worked out from the strategy view and settings; nothing is
 * stored and nothing is guessed.
 */
import { CATEGORY_LABEL, CATEGORIES, strategyItems, type CategoryId, type StrategyItem } from './catalog';
import { CYCLE_NAME, ruleFor, type ItemVerdict, type StrategyView } from './engine';
import type { Briefing } from './briefing';
import type { ReadyDay, Readiness } from './readiness';
import { normaliseStrategy, RULE_LABEL, type ItemRule, type ItemRuleKind, type Preset, type StrategySettings } from './types';

/** Rules that hold an item back from ordinary spending advice. */
const HOLDING: ItemRuleKind[] = ['protected', 'never', 'ace-lord', 'arms-race', 'event', 'day', 'overlap'];

/** Items held back by an item or category rule. */
export function protectedItems(settings: Partial<StrategySettings> | StrategySettings, items: StrategyItem[] = strategyItems()): StrategyItem[] {
  const s = normaliseStrategy(settings);
  return items.filter((it) => HOLDING.includes(ruleFor(s, it).rule.kind));
}

/** "Saving for Ace Lord", "Spending in Ace Lord", "Saving everything"… from the current mode. */
export function headline(view: StrategyView): string {
  const nextName = view.next ? CYCLE_NAME[view.next.cycle] : null;
  switch (view.mode) {
    case 'spending': return `Spending in ${CYCLE_NAME[view.week.cycle]}`;
    case 'preparing': return nextName ? `Preparing for ${nextName}` : 'Preparing';
    case 'saving': return nextName ? `Saving for ${nextName}` : 'Saving';
    case 'protected': return view.settings.preset === 'save-all' ? 'Saving everything' : 'Items protected';
    default: return 'Custom plan';
  }
}

/** "Ace Lord · starts in 3 days" style line for the next selected event. */
export function nextLine(view: StrategyView, now: number): string | null {
  if (!view.next) return null;
  const name = CYCLE_NAME[view.next.cycle];
  const ms = view.next.running ? view.next.end - now : view.next.start - now;
  const h = Math.max(0, Math.round(ms / 3_600_000));
  const when = h < 24 ? `${h} h` : `${Math.floor(h / 24)} day${Math.floor(h / 24) === 1 ? '' : 's'}`;
  return view.next.running ? `${name} · ends in ${when}` : `${name} · starts in ${when}`;
}

/** Category names (in catalogue order) for a list of verdicts: "Hero shards, Speedups and Bond Gifts". */
export function categoryList(list: ItemVerdict[], max = 3): string | null {
  const cats = CATEGORIES.filter((c) => list.some((v) => v.item.category === c)).map((c) => CATEGORY_LABEL[c]);
  if (!cats.length) return null;
  const shown = cats.slice(0, max);
  const more = cats.length - shown.length;
  if (more > 0) return `${shown.join(', ')} and ${more} more`;
  return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} and ${shown[shown.length - 1]}` : shown[0]!;
}

/** Items owned or not entered (a confirmed zero isn't worth listing). */
const held = (v: ItemVerdict) => v.owned === null || v.owned > 0;

export interface PlanSummary {
  /** What to use today: firm advice, then "check first" items. Null when nothing. */
  use: string | null;
  useCheck: boolean;
  save: string | null;
  prepare: string | null;
  urgent: number;
  protectedCount: number;
}

/** The four answers: what to use, what to save, what to prepare, and how many urgent items. */
export function planSummary(view: StrategyView, briefing?: Briefing): PlanSummary {
  const use = view.items.filter((v) => v.verdict === 'use' && !v.expiresAt && held(v));
  const check = view.items.filter((v) => v.verdict === 'check' && held(v));
  const save = view.items.filter((v) => (v.verdict === 'save' || v.verdict === 'reserve') && held(v));
  const prepItem = briefing?.sections.tomorrow[0];
  return {
    use: categoryList(use) ?? (check.length ? categoryList(check) : null),
    useCheck: !use.length && check.length > 0,
    save: categoryList(save),
    prepare: prepItem ? prepItem.title : view.tomorrow.selected && view.tomorrow.key ? `Tomorrow: ${view.tomorrow.label}` : null,
    urgent: briefing ? briefing.sections.urgent.length + view.conflicts.length : view.conflicts.length,
    protectedCount: protectedItems(view.settings).length,
  };
}

/* ------------------------------------------------------------------ readiness labels */

export type ReadyState = 'ready' | 'partial' | 'more' | 'unknown';
export const READY_LABEL: Record<ReadyState, string> = { ready: 'Ready', partial: 'Partially ready', more: 'More resources needed', unknown: 'Not enough information' };

/** A label only when the data supports it: a target and every quantity it needs must be known. */
export function dayState(d: ReadyDay): ReadyState {
  if (d.ratio === null) return 'unknown';
  if (d.ratio >= 1) return 'ready';
  return d.ratio >= 0.5 ? 'partial' : 'more';
}
/** The overall state across days that have a target; unknown when any of them can't be worked out. */
export function overallState(r: Readiness): { state: ReadyState; days: number } {
  const withTarget = r.days.filter((d) => d.target);
  if (!withTarget.length) return { state: 'unknown', days: 0 };
  const states = withTarget.map(dayState);
  if (states.includes('unknown')) return { state: 'unknown', days: withTarget.length };
  const state: ReadyState = states.includes('more') ? 'more' : states.includes('partial') ? 'partial' : 'ready';
  return { state, days: withTarget.length };
}

/* ------------------------------------------------------------------ setup helpers */

/** Play-style choices in the simple setup, each an existing preset. */
export const PLAY_STYLES: { preset: Preset; label: string; help: string }[] = [
  { preset: 'ace-lord', label: 'Focus on Ace Lord', help: 'Save during Arms Race weeks; spend on the matching Ace Lord days.' },
  { preset: 'arms-race', label: 'Focus on Arms Race', help: 'Save during Ace Lord weeks; spend on the matching Arms Race days.' },
  { preset: 'both', label: 'Take part in both', help: 'Spend on the best day of whichever event is running.' },
  { preset: 'save-all', label: 'Save until I choose to spend', help: 'No spending advice at all. Warnings about expiring items still show.' },
  { preset: 'custom', label: 'Custom strategy', help: 'Your own event and item rules decide. Set them up in My plan.' },
];
export const MORE_STYLES: { preset: Preset; label: string; help: string }[] = [
  { preset: 'max-score', label: 'Highest scores', help: 'Like taking part in both, but always waits for the day an item scores most (looks two weeks ahead).' },
  { preset: 'milestones', label: 'Just my targets', help: 'Only uses what reaches the points targets you set per day in Readiness.' },
];

/** What "protect" means for a category under each play style. */
export function protectRule(preset: Preset): ItemRule {
  return preset === 'ace-lord' ? { kind: 'ace-lord' } : preset === 'arms-race' ? { kind: 'arms-race' } : { kind: 'protected' };
}
export function protectMeaning(preset: Preset): string {
  return preset === 'ace-lord' ? 'Protected items are only recommended on Ace Lord scoring days.'
    : preset === 'arms-race' ? 'Protected items are only recommended on Arms Race scoring days.'
      : preset === 'save-all' ? 'You are saving everything already; protection keeps these items held if you change your plan later.'
        : 'Protected items are never recommended for spending until you unprotect them.';
}

/** Categories the setup offers (event items expire, so they are handled by expiry warnings instead). */
export const SETUP_CATEGORIES: CategoryId[] = CATEGORIES.filter((c) => c !== 'event-items');

/** Whether a category counts as protected in the setup (any holding category rule). */
export const isCategoryProtected = (s: StrategySettings, c: CategoryId) => HOLDING.includes(s.categoryRules[c]?.kind ?? 'global');

/**
 * Turns a category's protection on or off. Turning it on over a different category rule is reported in `replaces`
 * so the screen can ask first; nothing is overwritten without `force`. Turning it off only removes a holding rule.
 * Individual item rules are never touched (they come first anyway).
 */
export function setCategoryProtection(s: StrategySettings, c: CategoryId, on: boolean, preset: Preset, force = false): { next: StrategySettings | null; replaces: string | null } {
  const cur = s.categoryRules[c];
  const want = protectRule(preset);
  const rules = { ...s.categoryRules };
  if (!on) {
    if (cur && HOLDING.includes(cur.kind)) delete rules[c];
    return { next: { ...s, categoryRules: rules }, replaces: null };
  }
  const replaces = cur && cur.kind !== 'global' && cur.kind !== want.kind ? RULE_LABEL[cur.kind] : null;
  if (replaces && !force) return { next: null, replaces };
  rules[c] = want;
  return { next: { ...s, categoryRules: rules }, replaces };
}

/** Item rules a bulk category change would override. */
export function itemRulesIn(s: StrategySettings, c: CategoryId, items: StrategyItem[] = strategyItems()): StrategyItem[] {
  return items.filter((it) => it.category === c && s.itemRules[it.id] && s.itemRules[it.id]!.kind !== 'global');
}

/** One line for a category in My plan: "3 protected · 1 custom reserve" or "Following my strategy". */
export function categorySummary(s: StrategySettings, c: CategoryId, items: StrategyItem[] = strategyItems()): string {
  const list = items.filter((it) => it.category === c);
  const prot = list.filter((it) => HOLDING.includes(ruleFor(s, it).rule.kind)).length;
  const never = list.filter((it) => ruleFor(s, it).rule.kind === 'never').length;
  const reserves = list.filter((it) => (s.reserves[it.id]?.qty ?? 0) > 0).length;
  const parts = [
    never ? `${never} never spent` : '',
    prot - never ? `${prot - never} protected` : '',
    reserves ? `${reserves} with an amount to keep` : '',
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Following my strategy';
}

/** Profile facts the quick setup can use. Only what the player has already entered. */
export interface ProfileFacts { troop: string; cycleConfirmed: boolean; trackedItems: string[]; goals: number }

/**
 * Recommended settings for the quick setup, on top of the play style the player chose. It never changes the event
 * strategy and never replaces existing protection or reserves: it only adds protection for categories the player
 * already tracks amounts for, and only when they have no protection rules yet.
 */
export function recommended(s: StrategySettings, facts: ProfileFacts, items: StrategyItem[] = strategyItems()): { patch: Partial<StrategySettings>; lines: string[] } {
  const lines: string[] = [];
  const patch: Partial<StrategySettings> = {};
  lines.push(facts.troop && facts.troop !== 'All' ? `Troop type: ${facts.troop} (from your profile)` : 'Troop type: no preference (you haven\'t picked one)');
  const hasRules = Object.values(s.categoryRules).some((r) => r && r.kind !== 'global') || Object.values(s.itemRules).some((r) => r && r.kind !== 'global');
  const tracked = SETUP_CATEGORIES.filter((c) => items.some((it) => it.category === c && facts.trackedItems.includes(it.id)));
  if (!hasRules && tracked.length && s.preset !== 'custom') {
    const rule = protectRule(s.preset);
    patch.categoryRules = Object.fromEntries(tracked.map((c) => [c, rule]));
    lines.push(`Protect what you track: ${tracked.map((c) => CATEGORY_LABEL[c]).join(', ')}. ${protectMeaning(s.preset)}`);
  } else if (hasRules) lines.push('Your existing protection rules and reserves stay as they are.');
  else lines.push('No items protected yet (you can add them later in My plan).');
  patch.briefing = { ...s.briefing, detail: s.briefing.detail ?? 'standard' };
  lines.push('Daily briefing: Standard. Notifications stay off until you turn them on.');
  if (!facts.cycleConfirmed) lines.push('Your Ace Lord / Arms Race week isn\'t confirmed, so advice is a prediction until you confirm it on the Ace Lord event page.');
  return { patch, lines };
}

/* ------------------------------------------------------------------ navigation */

export type MainTab = 'overview' | 'plan' | 'settings';
/** Old tab names (deep links, saved links) map to the new three sections. */
export function tabFor(param: string | undefined): { tab: MainTab; open?: 'events' | 'troops' | 'improve' | 'resources' | 'readiness' | 'briefing' | 'automatic' } {
  switch (param) {
    case 'plan': case 'strategy': return { tab: 'plan', open: param === 'strategy' ? 'events' : undefined };
    case 'items': return { tab: 'plan', open: 'resources' };
    case 'readiness': return { tab: 'overview', open: 'readiness' };
    case 'settings': return { tab: 'settings' };
    case 'briefing': return { tab: 'settings', open: 'briefing' };
    case 'rules': return { tab: 'settings', open: 'automatic' };
    default: return { tab: 'overview' };
  }
}

/** The play style's name as the setup shows it. */
export const styleLabel = (p: Preset): string => [...PLAY_STYLES, ...MORE_STYLES].find((x) => x.preset === p)?.label ?? p;
