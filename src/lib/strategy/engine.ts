/**
 * The Personal Strategy engine: the one place that decides, for the active profile, which mode the player is in
 * and whether each item may be recommended for spending today. Home, the War Council, event advice, the daily
 * briefing, readiness and notifications all read this, so no two places disagree.
 *
 * Inputs are the player's settings plus the existing schedule (weekly cycle anchor, event list) and the bag item
 * point data. Nothing is stored: the result is recalculated whenever an input changes.
 *
 * Rule priority (highest first), used for every item:
 *   1. Explicit never-spend or manual protection, and minimum reserves (a reserve is never spent).
 *   2. Temporary player overrides (within 1: an override can't spend a never-spend item or a reserve).
 *   3. The item's own rule.
 *   4. Its category rule.
 *   5. Event participation for the event that scores it today.
 *   6. The global preset.
 *   7. Troop preference (ordering only: it never makes an item spendable).
 *   8. General optimisation: a later day this cycle (or, for maximum scoring, a selected cycle in the next two
 *      weeks) scores the same item higher, so it is saved for that day.
 * Expiry warnings are separate from spending advice and never unlock a protected item; a protected item that
 * expires first is reported as a conflict for the player to resolve.
 */
import type { BagDayKey, GameEvent, TroopFocus } from '@/types/game';
import { bagDayLabels } from '@/data/seed';
import { isEventOn, scheduleCertainty, type Anchors } from '@/lib/schedule';
import { cycleForDate, utcDayOfWeek, utcWeekStart } from '@/lib/time';
import { keyFor } from '@/lib/eventPrep';
import { KNOWN_OVERLAPS, formatQty, reserveInUnits, strategyItems, type CategoryId, type StrategyItem } from './catalog';
import { normaliseStrategy, type ItemRule, type Mode, type Override, type Participation, type Preset, type StrategySettings } from './types';

const DAY = 86_400_000;
export const CYCLE_IDS = ['ace-lord', 'arms-race'] as const;
export type CycleId = (typeof CYCLE_IDS)[number];
export const CYCLE_NAME: Record<CycleId, string> = { 'ace-lord': 'Ace Lord', 'arms-race': 'Arms Race' };
export const ROYAL_ID = 'royal-arms-race';

export interface StrategyInput {
  now: Date;
  anchors: Anchors;
  /** The player confirmed their Ace Lord / Arms Race week in the app. */
  cycleConfirmed: boolean;
  events: GameEvent[];
  settings: StrategySettings | Partial<StrategySettings> | null | undefined;
  troopFocus: TroopFocus;
  /** Owned quantities by item id. A missing id is unknown, never zero. */
  inventory: Record<string, number>;
  /** Live events and when they end (ms), for expiry warnings. */
  liveEnds?: { eventId: string; end: number }[];
  items?: StrategyItem[];
}

export type Verdict = 'use' | 'save' | 'protected' | 'reserve' | 'check' | 'idle';
/** Which priority level decided the verdict (see the list above). */
export type RuleLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface ScoringDay { key: BagDayKey; cycle: CycleId; date: number; label: string }
export interface ItemVerdict {
  item: StrategyItem;
  verdict: Verdict;
  /** Plain explanation shown with a lock or tick. */
  reason: string;
  level: RuleLevel;
  /** Owned quantity, or null when the player hasn't entered it. */
  owned: number | null;
  reserve: number;
  /** Owned minus reserve (never below 0), or null when owned is unknown. */
  available: number | null;
  /** How much to use today, or null when it can't be worked out (unknown quantity). Only set for 'use'. */
  recommend: number | null;
  remaining: number | null;
  /** Points per unit today, when it scores today. */
  pointsToday?: number;
  /** The next day it may be recommended, under the player's rules. */
  next?: ScoringDay;
  /** The point value behind the advice is an estimate. */
  estimate?: boolean;
  /** Ends with an event that runs out before the next chance to spend it. */
  expiresAt?: number;
}

export interface Conflict { id: string; title: string; detail: string; itemId?: string; fix: { label: string; href: string } }

export interface StrategyView {
  configured: boolean;
  settings: StrategySettings;
  mode: Mode;
  modeReason: string;
  /** False while the event week is unconfirmed: spending advice is held back. */
  certain: boolean;
  week: { cycle: CycleId; day: number; key: BagDayKey | null; label: string; participation: Participation };
  /** The selected cycles (spend or save-for). */
  selected: CycleId[];
  /** The next start of a selected cycle (or this one's end, while it runs). */
  next: { cycle: CycleId; start: number; end: number; running: boolean } | null;
  tomorrow: { key: BagDayKey | null; cycle: CycleId; label: string; selected: boolean };
  items: ItemVerdict[];
  overlaps: { today: OverlapInfo[]; tomorrow: OverlapInfo[] };
  conflicts: Conflict[];
  override: Override | null;
}
export interface OverlapInfo { eventId: string; eventName: string; day: BagDayKey; categories: CategoryId[]; confirmed: boolean; rule: string }

const dayStart = (t: number) => Math.floor(t / DAY) * DAY;
const cycleOf = (d: Date, a: Anchors): CycleId => (cycleForDate(d, a.aceLordAnchorWeek) === 'Ace Lord' ? 'ace-lord' : 'arms-race');
export const dayKeyFor = (d: Date, a: Anchors): BagDayKey | null => keyFor(cycleOf(d, a) === 'ace-lord' ? 'AL' : 'AR', utcDayOfWeek(d));
export const dayLabel = (key: BagDayKey | null) => (key ? bagDayLabels[key] ?? key : '');
const shortDay = (key: BagDayKey) => (bagDayLabels[key] ?? key).replace(' D', ' Day ');

/** The preset's participation for one event when the player left it on "Follow my strategy". */
export function presetParticipation(preset: Preset, eventId: string): Participation {
  if (preset === 'save-all') return 'no-spend';
  if (preset === 'ace-lord') return eventId === 'ace-lord' ? 'save-for' : eventId === 'arms-race' || eventId === ROYAL_ID ? 'free-only' : 'normal';
  if (preset === 'arms-race') return eventId === 'arms-race' ? 'save-for' : eventId === 'ace-lord' ? 'free-only' : 'normal';
  return 'normal';
}
export function participation(s: StrategySettings, eventId: string): Participation {
  const p = s.events[eventId];
  return p && p !== 'global' ? p : presetParticipation(s.preset, eventId);
}
const spends = (p: Participation) => p === 'normal' || p === 'save-for';

export function automationOn(s: StrategySettings, template: string): boolean {
  const r = s.automations.find((x) => x.template === template);
  return r ? r.on : true;
}

/** The active override, if any (the newest one that has not ended). */
export function activeOverride(s: StrategySettings, now: number): Override | null {
  return [...s.overrides].filter((o) => o.until > now).sort((a, b) => b.set - a.set)[0] ?? null;
}
export const liveOverrides = (s: StrategySettings, now: number) => s.overrides.filter((o) => o.until > now);

/** Start (ms) of the next week (from `from`, inclusive of the current week when `includeThis`) whose cycle is in `cycles`. */
function nextCycleStart(from: Date, a: Anchors, cycles: CycleId[], includeThis: boolean): number | null {
  const w0 = utcWeekStart(from).getTime();
  for (let i = includeThis ? 0 : 1; i <= 4; i++) {
    const t = w0 + i * 7 * DAY;
    if (cycles.includes(cycleOf(new Date(t), a))) return t;
  }
  return null;
}

export function ruleFor(s: StrategySettings, item: StrategyItem): { rule: ItemRule; level: 3 | 4 | 6 } {
  const own = s.itemRules[item.id];
  if (own && own.kind !== 'global') return { rule: own, level: 3 };
  const cat = s.categoryRules[item.category];
  if (cat && cat.kind !== 'global') return { rule: cat, level: 4 };
  return { rule: { kind: 'global' }, level: 6 };
}

function overlapsOn(d: Date, key: BagDayKey | null, inp: StrategyInput): OverlapInfo[] {
  if (!key) return [];
  const out: OverlapInfo[] = [];
  for (const o of KNOWN_OVERLAPS) {
    if (o.day !== key) continue;
    const e = inp.events.find((x) => x.id === o.eventId);
    if (!e || !isEventOn(e, d, inp.anchors)) continue;
    // Confirmed only when the event week is confirmed, the event's schedule is fixed and its data is verified in-game.
    const confirmed = inp.cycleConfirmed && scheduleCertainty(e, inp.cycleConfirmed) === 'confirmed' && e.confidence === 'verified';
    out.push({ eventId: e.id, eventName: e.name, day: key, categories: o.categories, confirmed, rule: o.rule });
  }
  return out;
}

/** Whether the player's rules allow spending advice for `item` on date `d` (ignoring reserves and point values). */
function allowedOn(item: StrategyItem, d: Date, inp: StrategyInput, s: StrategySettings, ov: Override | null): { ok: boolean; why: string; level: RuleLevel } {
  const key = dayKeyFor(d, inp.anchors);
  const cyc = cycleOf(d, inp.anchors);
  const { rule, level } = ruleFor(s, item);
  if (rule.kind === 'never') return { ok: false, why: 'You chose never to spend this.', level: 1 };
  if (rule.kind === 'protected') return { ok: false, why: 'Protected by your plan.', level: 1 };
  if (ov?.item === item.id && ov.until > d.getTime()) {
    return ov.allow ? { ok: true, why: 'Allowed by your temporary override.', level: 2 } : { ok: false, why: 'Held by your temporary override.', level: 2 };
  }
  if (ov?.mode === 'protected' && !ov.item && ov.until > d.getTime()) return { ok: false, why: 'Protected mode is on (temporary override).', level: 2 };
  switch (rule.kind) {
    case 'always': return { ok: true, why: 'Your rule: always available.', level };
    case 'ace-lord': return cyc === 'ace-lord' ? { ok: true, why: 'Your rule: Ace Lord only.', level } : { ok: false, why: 'Kept for Ace Lord (your rule).', level };
    case 'arms-race': return cyc === 'arms-race' ? { ok: true, why: 'Your rule: Arms Race only.', level } : { ok: false, why: 'Kept for Arms Race (your rule).', level };
    case 'day': return key && rule.day === key ? { ok: true, why: `Your rule: ${shortDay(rule.day)} only.`, level } : { ok: false, why: `Reserved for ${rule.day ? shortDay(rule.day) : 'your chosen day'} (your rule).`, level };
    case 'event': {
      const e = inp.events.find((x) => x.id === rule.event);
      const on = !!e && isEventOn(e, d, inp.anchors);
      return on ? { ok: true, why: `Your rule: only during ${e!.name}.`, level } : { ok: false, why: `Reserved for ${e?.name ?? 'your selected event'} (your rule).`, level };
    }
    case 'overlap': {
      const ok = overlapsOn(d, key, inp).some((o) => o.confirmed && o.categories.includes(item.category));
      return ok ? { ok: true, why: 'Your rule: confirmed overlap today.', level } : { ok: false, why: 'Kept for a confirmed scoring overlap (your rule).', level };
    }
    default: break;
  }
  // Level 5/6: event participation (which already includes the preset for events left on "Follow my strategy").
  if (s.preset === 'save-all' && !s.events[cyc]) return { ok: false, why: 'Save everything is on.', level: 6 };
  const p = participation(s, cyc);
  const lvl: RuleLevel = s.events[cyc] && s.events[cyc] !== 'global' ? 5 : 6;
  if (spends(p)) return { ok: true, why: '', level: lvl };
  const name = CYCLE_NAME[cyc];
  const why = p === 'free-only' ? `${name} is set to free rewards only.` : p === 'hidden' ? `${name} is hidden from your recommendations.` : `Spending advice is off for ${name}.`;
  return { ok: false, why, level: lvl };
}

/** The next scoring day (from tomorrow, up to 28 days) on which the rules allow spending `item`, and its points. */
function nextChance(item: StrategyItem, from: Date, inp: StrategyInput, s: StrategySettings): (ScoringDay & { points: number }) | undefined {
  const d0 = dayStart(from.getTime());
  for (let i = 1; i <= 28; i++) {
    const d = new Date(d0 + i * DAY + 60_000);
    const key = dayKeyFor(d, inp.anchors);
    const pts = key ? item.points[key] ?? 0 : 0;
    if (!pts) continue;
    if (!allowedOn(item, d, inp, s, null).ok) continue;
    return { key: key!, cycle: cycleOf(d, inp.anchors), date: d0 + i * DAY, label: shortDay(key!), points: pts };
  }
  return undefined;
}

function fmtDate(t: number) { const d = new Date(t); return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()]} ${d.getUTCDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()]}`; }

export function evaluateItem(item: StrategyItem, inp: StrategyInput, s: StrategySettings, ctx: { key: BagDayKey | null; certain: boolean; ov: Override | null; mode: Mode }): ItemVerdict {
  const now = inp.now;
  const ownedRaw = inp.inventory[item.id];
  const owned = typeof ownedRaw === 'number' && Number.isFinite(ownedRaw) ? Math.max(0, ownedRaw) : null;
  const reserve = reserveInUnits(item, s.reserves[item.id]);
  const available = owned === null ? null : Math.max(0, owned - reserve);
  const base = { item, owned, reserve, available, recommend: null, remaining: owned };
  const reserveNote = reserve > 0 ? ` Keeping your reserve of ${formatQty(item, reserve)}.` : '';

  // Expiring event items: spend before the event ends unless the player protected them (then it's a conflict).
  if (item.expiresWith) {
    const live = inp.liveEnds?.find((x) => x.eventId === item.expiresWith);
    const { rule } = ruleFor(s, item);
    const held = rule.kind === 'never' || rule.kind === 'protected';
    if (!live) return { ...base, verdict: held ? 'protected' : 'idle', reason: held ? 'Protected by your plan.' : 'Its event is not running now.', level: held ? 1 : 8 };
    if (held) return { ...base, verdict: 'protected', reason: `Protected by your plan, but it is lost when the event ends (${fmtDate(live.end)}).`, level: 1, expiresAt: live.end };
    return { ...base, verdict: 'use', reason: 'Lost when its event ends, so use it before then.', level: 8, expiresAt: live.end, recommend: available, remaining: available === null ? null : owned! - available };
  }
  if (item.scoresOnObtain) return { ...base, verdict: 'idle', reason: 'Scores when you obtain it, not when you use it: nothing to save.', level: 8 };
  if (!Object.keys(item.points).length) {
    const { rule } = ruleFor(s, item);
    const held = rule.kind === 'never' || rule.kind === 'protected';
    return { ...base, verdict: held ? 'protected' : reserve > 0 ? 'reserve' : 'idle', reason: held ? 'Protected by your plan.' : reserve > 0 ? `Keeping your reserve of ${formatQty(item, reserve)}. Frozen Codex has no point values for it.` : 'Frozen Codex has no point values for this item, so it gives no spending advice.', level: held ? 1 : 8 };
  }

  const today = allowedOn(item, now, inp, s, ctx.ov);
  const pts = ctx.key ? item.points[ctx.key] ?? 0 : 0;
  const next = nextChance(item, now, inp, s);
  const nextInfo = next ? { key: next.key, cycle: next.cycle, date: next.date, label: next.label } : undefined;

  if (!today.ok) {
    if (today.level === 1) return { ...base, verdict: 'protected', reason: today.why, level: 1, next: nextInfo };
    const until = next ? ` Protected until ${next.label} (${fmtDate(next.date)}).` : ' No selected event scores it in the next four weeks.';
    return { ...base, verdict: next ? 'save' : 'protected', reason: `${today.why}${until}${reserveNote}`.trim(), level: today.level, next: nextInfo };
  }
  if (!pts) {
    if (!next) return { ...base, verdict: 'idle', reason: 'Doesn\'t score in your selected events in the next four weeks.', level: 8 };
    return { ...base, verdict: 'save', reason: `Protected until ${next.label} (${fmtDate(next.date)}).${reserveNote}`, level: 8, next: nextInfo };
  }
  // It scores today and the rules allow it. Optimisation: a later chance worth more per unit means save it.
  const horizon = s.preset === 'max-score' ? 14 : 7 - utcDayOfWeek(now);
  const better = next && next.points > pts && next.date - dayStart(now.getTime()) <= horizon * DAY ? next : undefined;
  if (better) return { ...base, verdict: 'save', reason: `Scores ${pts.toLocaleString('en-US')} per ${item.unit} today but ${better.points.toLocaleString('en-US')} on ${better.label} (${fmtDate(better.date)}).${reserveNote}`, level: 8, next: nextInfo, pointsToday: pts };
  const estimate = item.confidence === 'estimate' && !(ctx.key && item.verifiedDays.includes(ctx.key));
  const spare = available === null ? '' : available > 0 ? ` You can spare up to ${formatQty(item, available)} above your reserve.` : reserve > 0 ? ` You are at your minimum reserve of ${formatQty(item, reserve)}.` : '';
  if (estimate) return { ...base, verdict: 'check', reason: `Today's point value for this item is an estimate, so there is no firm advice. Check in-game first.${spare}${reserveNote}`, level: 8, pointsToday: pts, estimate: true, next: nextInfo };
  if (!ctx.certain) return { ...base, verdict: 'check', reason: `Your event week isn't confirmed yet. Check in-game that today really scores it before using any.${spare}${reserveNote}`, level: 8, pointsToday: pts, next: nextInfo };
  if (available !== null && available <= 0) {
    return { ...base, verdict: owned === 0 ? 'idle' : 'reserve', reason: owned === 0 ? 'You have none.' : `Spending would take you below your minimum reserve of ${formatQty(item, reserve)}.`, level: 1, pointsToday: pts };
  }
  const recommend = available;
  const extra = today.why ? ` ${today.why}` : '';
  return {
    ...base, verdict: 'use', level: today.level === 2 ? 2 : 8, pointsToday: pts, recommend, remaining: recommend === null ? null : owned! - recommend,
    reason: `Scores ${pts.toLocaleString('en-US')} per ${item.unit} today and no later chance this cycle scores more.${extra}${owned === null ? ' Enter how many you have to see exact amounts.' : ''}${reserveNote}`,
  };
}

/** Builds the full strategy view for the active profile. */
export function evaluateStrategy(inp: StrategyInput): StrategyView {
  const s = normaliseStrategy(inp.settings);
  const now = inp.now;
  const t = now.getTime();
  const cycle = cycleOf(now, inp.anchors);
  const day = utcDayOfWeek(now);
  const key = dayKeyFor(now, inp.anchors);
  const selected = CYCLE_IDS.filter((c) => spends(participation(s, c)));
  const p = participation(s, cycle);
  const ov = activeOverride(s, t);
  const modeOv = ov && ov.mode && !ov.item ? ov : null;
  const certain = inp.cycleConfirmed;

  // Selected cycle running now, or the next one.
  const running = selected.includes(cycle);
  const ws = utcWeekStart(now).getTime();
  const nextStart = running ? ws : nextCycleStart(now, inp.anchors, selected, false);
  const next = nextStart === null ? null : { cycle: cycleOf(new Date(nextStart), inp.anchors), start: nextStart, end: nextStart + 7 * DAY, running };

  let mode: Mode; let modeReason: string;
  const unsure = certain ? '' : ' Your event week isn\'t confirmed, so this is a prediction.';
  if (modeOv) { mode = modeOv.mode!; modeReason = `Temporary override until ${fmtDate(modeOv.until)} ${new Date(modeOv.until).toISOString().slice(11, 16)} UTC.`; }
  else if (!s.configured) { mode = running ? 'spending' : 'saving'; modeReason = 'Personal Strategy is not set up, so the app gives its usual advice.'; }
  else if (s.preset === 'save-all') { mode = 'protected'; modeReason = 'Save everything is on: no spending advice. Expiry warnings still show.'; }
  else if (running) {
    if (automationOn(s, 'spend-on-start')) { mode = 'spending'; modeReason = `${CYCLE_NAME[cycle]} week: one of your selected events is running.${unsure}`; }
    else { mode = 'custom'; modeReason = `${CYCLE_NAME[cycle]} is running, but automatic spending mode is off. Set a mode yourself.`; }
  } else if (!selected.length) { mode = 'protected'; modeReason = 'None of the weekly cycles is set to spend, so items stay protected.'; }
  else if (next && next.start - t <= DAY && automationOn(s, 'prep-day-before')) { mode = 'preparing'; modeReason = `${CYCLE_NAME[next.cycle]} starts at the next reset.${unsure}`; }
  else if (!automationOn(s, 'save-after-end')) { mode = 'custom'; modeReason = 'Automatic saving mode is off. Set a mode yourself.'; }
  else { mode = 'saving'; modeReason = `${CYCLE_NAME[cycle]} week isn't one you spend in, so items are saved for ${next ? CYCLE_NAME[next.cycle] : 'your next event'}.${unsure}`; }

  const ctx = { key, certain, ov, mode };
  const items = applyMilestones((inp.items ?? strategyItems()).map((it) => evaluateItem(it, inp, s, ctx)), s, key);
  // Custom mode for a custom preset: the week isn't one you spend in, but your own rules allow something today.
  if (s.configured && !modeOv && s.preset === 'custom' && mode === 'saving' && items.some((x) => x.verdict === 'use' && x.level <= 4)) {
    mode = 'custom'; modeReason = 'Your own item rules allow some spending this week.';
  }

  const tomorrowD = new Date(dayStart(t) + DAY + 60_000);
  const tKey = dayKeyFor(tomorrowD, inp.anchors);
  const tCycle = cycleOf(tomorrowD, inp.anchors);
  const conflicts = findConflicts(s, items, inp);
  return {
    configured: s.configured, settings: s, mode, modeReason, certain,
    week: { cycle, day, key, label: dayLabel(key), participation: p }, selected, next,
    tomorrow: { key: tKey, cycle: tCycle, label: dayLabel(tKey), selected: selected.includes(tCycle) },
    items, overlaps: { today: overlapsOn(now, key, inp), tomorrow: overlapsOn(tomorrowD, tKey, inp) }, conflicts, override: ov,
  };
}

/**
 * Minimum reward milestones: only what is needed to reach the player's own points target for today, best points
 * per unit first. Without a target (or with an unknown quantity) there is no amount to give, so it says so.
 */
export function applyMilestones(items: ItemVerdict[], s: StrategySettings, key: BagDayKey | null): ItemVerdict[] {
  if (s.preset !== 'milestones' || !key) return items;
  const target = s.targets[key];
  let need = target && target > 0 ? target : null;
  const order = items.filter((v) => v.verdict === 'use' && !v.expiresAt && v.level !== 2).sort((a, b) => (b.pointsToday ?? 0) - (a.pointsToday ?? 0));
  const out = new Map<string, ItemVerdict>();
  for (const v of order) {
    const pts = v.pointsToday ?? 0;
    if (need === null) { out.set(v.item.id, { ...v, verdict: 'check', recommend: null, remaining: v.owned, reason: `Minimum milestones: set a points target for ${shortDay(key)} in Readiness to see how much to use.` }); continue; }
    if (need <= 0) { out.set(v.item.id, { ...v, verdict: 'save', recommend: null, remaining: v.owned, reason: 'Your target for today is already covered by other items, so keep this.' }); continue; }
    if (v.available === null) { out.set(v.item.id, { ...v, verdict: 'check', recommend: null, remaining: null, reason: 'Enter how many you have to see whether it is needed for your target today.' }); need = null; continue; }
    const n = Math.min(v.available, Math.ceil(need / pts));
    need -= n * pts;
    out.set(v.item.id, { ...v, recommend: n, remaining: (v.owned ?? 0) - n, reason: `Use ${formatQty(v.item, n)} towards your target of ${target!.toLocaleString('en-US')} points today. ${v.reserve ? `Keeping your reserve of ${formatQty(v.item, v.reserve)}.` : ''}`.trim() });
  }
  return items.map((v) => out.get(v.item.id) ?? v);
}

/** Rule clashes the player should resolve. Nothing is changed automatically. */
export function findConflicts(s: StrategySettings, items: ItemVerdict[], inp: StrategyInput): Conflict[] {
  const out: Conflict[] = [];
  for (const v of items) {
    if (v.expiresAt && v.verdict === 'protected') {
      out.push({ id: `expire:${v.item.id}`, itemId: v.item.id, title: `${v.item.name} expires while protected`, detail: 'This item expires before your next selected event. You have chosen to protect it. Review your options.', fix: { label: 'Review rule', href: `/tools/strategy?tab=items&item=${encodeURIComponent(v.item.id)}` } });
    }
    const r = s.itemRules[v.item.id];
    if (r?.kind === 'event' && r.event && participation(s, r.event) === 'hidden') {
      out.push({ id: `hidden:${v.item.id}`, itemId: v.item.id, title: `${v.item.name} is reserved for a hidden event`, detail: 'You reserved it for an event you also hid from your recommendations, so it will never be recommended.', fix: { label: 'Review rule', href: `/tools/strategy?tab=items&item=${encodeURIComponent(v.item.id)}` } });
    }
  }
  for (const o of liveOverrides(s, inp.now.getTime())) {
    if (!o.item || !o.allow) continue;
    const it = items.find((x) => x.item.id === o.item);
    const r = it ? ruleFor(s, it.item).rule : undefined;
    if (r && (r.kind === 'never' || r.kind === 'protected')) {
      out.push({ id: `ovr:${o.id}`, itemId: o.item, title: `Override can't spend ${it!.item.name}`, detail: 'Your never-spend or protection rule comes first, so the temporary override has no effect. Change the rule if you want to spend it.', fix: { label: 'Review rule', href: `/tools/strategy?tab=items&item=${encodeURIComponent(o.item)}` } });
    }
  }
  return out;
}

/** When an override with an automatic end should finish, worked out once when it is set. */
export function overrideEnd(end: Override['end'], now: Date, a: Anchors, s: StrategySettings, hours = 24): number {
  const t = now.getTime();
  if (end === 'reset') return dayStart(t) + DAY;
  const selected = CYCLE_IDS.filter((c) => spends(participation(normaliseStrategy(s), c)));
  const cycles = selected.length ? selected : [...CYCLE_IDS];
  if (end === 'event-start') return nextCycleStart(now, a, cycles, false) ?? dayStart(t) + DAY;
  if (end === 'event-end') { const running = cycles.includes(cycleOf(now, a)); return running ? utcWeekStart(now).getTime() + 7 * DAY : (nextCycleStart(now, a, cycles, false) ?? t) + 7 * DAY; }
  return t + Math.max(1, hours) * 3_600_000;
}

/** Sort key from the player's troop order (level 7): items for their main troop type first. Never changes a verdict. */
export function troopRank(focus: TroopFocus, order: string[], troop?: string): number {
  if (!troop) return 1;
  const list = [focus !== 'All' ? focus : '', ...order].filter(Boolean);
  const i = list.indexOf(troop);
  return i < 0 ? list.length + 1 : i;
}

export const VERDICT_LABEL: Record<Verdict, string> = { use: 'Use today', save: 'Save', protected: 'Protected', reserve: 'Reserve', check: 'Check first', idle: 'No advice' };
