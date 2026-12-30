/**
 * The daily personal briefing and "I only have N minutes" sessions, built from the strategy view, the daily
 * checklist and Today's Focus. Pure: everything is recalculated from current data, so it updates at reset, when
 * events change and when the player edits anything. Only done / dismissed / snoozed marks are stored.
 */
import type { ChecklistTemplateItem } from '@/types/game';
import type { FocusItem } from '@/lib/homeFocus';
import { CATEGORY_LABEL, formatQty, type CategoryId } from './catalog';
import { CYCLE_NAME, ruleFor, type ItemVerdict, type StrategyView } from './engine';
import { MODE_LABEL, RULE_LABEL, type BriefingPrefs, type BriefingState } from './types';

export type BriefSection = 'urgent' | 'today' | 'save' | 'tomorrow' | 'progress' | 'alliance' | 'done';
export const SECTION_LABEL: Record<BriefSection, string> = {
  urgent: 'Urgent', today: 'Recommended today', save: 'Save for later', tomorrow: 'Prepare for tomorrow', progress: 'Progression', alliance: 'Alliance', done: 'Completed today',
};
export const SECTIONS: BriefSection[] = ['urgent', 'today', 'save', 'tomorrow', 'progress', 'alliance', 'done'];

export interface BriefItem {
  id: string;
  section: BriefSection;
  title: string;
  why: string;
  /** Lower is more important. */
  rank: number;
  action?: { label: string; href: string };
  /** Rough minutes to do it (the player can change these), for timed sessions. */
  minutes: number;
  /** Item advice that spends something: left out of sessions in saving or protected mode. */
  spends: boolean;
  /** Changes when the facts behind it change, so a dismissed item comes back if it's different now. */
  sig: string;
  /** When a done or dismissed mark for it should run out (ms). */
  boundary: number;
  confidence: 'verified' | 'community' | 'estimate' | 'player' | 'unknown';
  /** The player's rule that applies to the item, in plain words (item advice only). */
  rule?: string;
}

export type DayPart = 'first' | 'later' | 'evening' | 'night';
export interface Briefing {
  part: DayPart;
  headline: string;
  mode: StrategyView['mode'];
  modeLabel: string;
  modeReason: string;
  next: string | null;
  top: BriefItem[];
  sections: Record<BriefSection, BriefItem[]>;
  conflicts: StrategyView['conflicts'];
  hidden: number;
}

export interface BriefingInput {
  view: StrategyView;
  now: Date;
  /** Minutes after local midnight, worked out from the device clock (so time zones and daylight saving follow the device). */
  localMinutes: number;
  prefs: BriefingPrefs;
  state: BriefingState;
  checklist: { template: ChecklistTemplateItem[]; done: Record<string, boolean>; castleId: string };
  /** Today's Focus items, already filtered by the strategy. */
  focus: FocusItem[];
  troopFocus: string;
  /** Player-entered minutes per task id. */
  durations: Record<string, number>;
}

const DAY = 86_400_000;
const nextReset = (t: number) => Math.floor(t / DAY) * DAY + DAY;
const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return (h ?? 0) * 60 + (m ?? 0); };
/** Rough minutes per checklist task; the player can change any of them. */
export const TASK_MINUTES: Record<string, number> = {
  'essence-trick': 1, greenhouse: 2, 'instant-output': 1, dragon: 2, 'trial-turret': 4, mesdi: 5, 'alliance-help': 2, 'alliance-party': 4, 'black-market': 2, gather: 2,
};
const ALLIANCE_TASKS = new Set(['alliance-help', 'alliance-party']);
const USE_MINUTES = 2;

export function dayPart(localMinutes: number, prefs: BriefingPrefs): DayPart {
  const bed = toMin(prefs.bedtime);
  const first = prefs.logins[0] ? toMin(prefs.logins[0]) : 8 * 60;
  const untilBed = (bed - localMinutes + 1440) % 1440;
  if (untilBed <= 60) return 'night';
  if (untilBed <= 180) return 'evening';
  const second = prefs.logins[1] ? toMin(prefs.logins[1]) : 13 * 60;
  // Before the first login counts as the first look of the day (e.g. waking early).
  return localMinutes >= second && second > first ? 'later' : 'first';
}

function fmtDays(ms: number) {
  if (ms <= 0) return 'now';
  const h = Math.round(ms / 3_600_000);
  if (h < 24) return `in ${h} h`;
  const d = Math.floor(h / 24);
  return `in ${d} day${d === 1 ? '' : 's'}${h % 24 ? ` ${h % 24} h` : ''}`;
}

const conf = (v: ItemVerdict, key: string | null): BriefItem['confidence'] => (v.estimate ? 'estimate' : v.item.confidence === 'verified' || (key && v.item.verifiedDays.includes(key as never)) ? 'verified' : v.item.confidence === 'estimate' ? 'estimate' : 'community');

function ruleText(view: StrategyView, v: ItemVerdict): string {
  const { rule, level } = ruleFor(view.settings, v.item);
  const parts = [level === 6 ? 'Follows your strategy' : `${level === 3 ? 'Item' : 'Category'} rule: ${RULE_LABEL[rule.kind]}`];
  if (v.reserve) parts.push(`always keep ${formatQty(v.item, v.reserve)}`);
  return parts.join(' · ');
}

/** Items in a short list: a type with several items is named once ("Hero shards (5★, 4★, 3★)"), up to four entries. */
export function groupNames(list: ItemVerdict[], max = 4): string {
  const order: string[] = []; const by = new Map<string, ItemVerdict[]>();
  for (const v of list) { const c = v.item.category; if (!by.has(c)) { by.set(c, []); order.push(c); } by.get(c)!.push(v); }
  const parts = order.map((c) => {
    const vs = by.get(c)!;
    if (vs.length === 1) return vs[0]!.item.name;
    const stars = vs.map((v) => /^(\d★)/.exec(v.item.name)?.[1]).filter(Boolean);
    return stars.length === vs.length ? `${CATEGORY_LABEL[c as CategoryId]} (${stars.join(', ')})` : CATEGORY_LABEL[c as CategoryId];
  });
  return `${parts.slice(0, max).join(', ')}${parts.length > max ? ` and ${parts.length - max} more` : ''}`;
}

export function buildBriefing(inp: BriefingInput): Briefing {
  const { view, now } = inp;
  const t = now.getTime();
  const reset = nextReset(t);
  const items: BriefItem[] = [];
  const v2 = view.items;

  // Urgent: expiring event items, rule conflicts, and Today's Focus expiry warnings.
  for (const v of v2) {
    if (!v.expiresAt) continue;
    const left = v.expiresAt - t;
    if (left > 2 * DAY || left <= 0) continue;
    if (v.verdict === 'use') items.push({ id: `exp:${v.item.id}`, section: 'urgent', title: `Use ${v.item.name} before it expires`, why: `Its event ends ${fmtDays(left)}. ${v.reason}`, rank: 0, action: { label: 'Open event', href: `/event/${v.item.expiresWith}` }, minutes: 3, spends: false, sig: `${v.expiresAt}`, boundary: v.expiresAt, confidence: 'community' });
  }
  // The strategy item for an expiring event item already says it: don't repeat it as Today's Focus "Spend your …".
  const expiring = v2.filter((v) => v.expiresAt && v.verdict === 'use' && v.expiresAt - t > 0 && v.expiresAt - t <= 2 * DAY).map((v) => v.item.name.toLowerCase());
  for (const f of inp.focus) {
    if (f.priority !== 1) continue;
    if (f.id.startsWith('expire:') && expiring.some((n) => f.title.toLowerCase().includes(n))) continue;
    items.push({ id: `focus:${f.id}`, section: 'urgent', title: f.title, why: f.why, rank: 1, action: f.action, minutes: 3, spends: false, sig: f.deadline ? String(f.deadline) : '', boundary: f.boundary, confidence: f.confidence === 'player' ? 'player' : f.confidence === 'verified' ? 'verified' : 'community' });
  }

  // Recommended today: what the strategy says to use (most points first; main troop type first on ties).
  const use = v2.filter((v) => v.verdict === 'use' && !v.expiresAt)
    .sort((a, b) => (b.pointsToday ?? 0) * (b.recommend ?? 1) - (a.pointsToday ?? 0) * (a.recommend ?? 1) || 0);
  use.forEach((v, i) => items.push({
    id: `use:${v.item.id}:${view.week.key}`, section: 'today', rank: 10 + i,
    title: v.recommend !== null ? `Use ${formatQty(v.item, v.recommend)} of ${v.item.name}` : `Use your ${v.item.name}`,
    why: v.reason, action: { label: 'Points planner', href: `/event/${view.week.cycle}` }, minutes: USE_MINUTES, spends: true,
    sig: `${v.recommend ?? '?'}:${v.reserve}`, boundary: reset, confidence: conf(v, view.week.key), rule: ruleText(view, v),
  }));
  v2.filter((v) => v.verdict === 'check').forEach((v, i) => items.push({
    id: `check:${v.item.id}:${view.week.key}`, section: 'today', rank: 40 + i, title: `Check in-game before using ${v.item.name}`, why: v.reason,
    action: { label: 'Points planner', href: `/event/${view.week.cycle}` }, minutes: USE_MINUTES, spends: true, sig: `${v.available ?? '?'}`, boundary: reset, confidence: v.estimate ? 'estimate' : 'unknown', rule: ruleText(view, v),
  }));
  for (const f of inp.focus) {
    if (f.priority === 1) continue;
    const section: BriefSection = f.priority <= 2 ? 'today' : f.priority === 3 ? 'progress' : 'tomorrow';
    items.push({ id: `focus:${f.id}`, section, title: f.title, why: f.why, rank: 20 + f.priority, action: f.action, minutes: 3, spends: false, sig: '', boundary: f.boundary, confidence: f.confidence === 'player' ? 'player' : f.confidence === 'verified' ? 'verified' : 'community' });
  }

  // Save for later: one line per target day, so the list stays short.
  const groups = new Map<string, ItemVerdict[]>();
  for (const v of v2) if (v.verdict === 'save' && v.next && (v.owned ?? 1) > 0) { const k = v.next.key; groups.set(k, [...(groups.get(k) ?? []), v]); }
  [...groups.entries()].sort((a, b) => a[1][0]!.next!.date - b[1][0]!.next!.date).forEach(([k, list], i) => {
    const n = list[0]!.next!;
    items.push({
      id: `save:${k}`, section: 'save', rank: 50 + i, title: `Save for ${n.label}`,
      why: `${groupNames(list)}. ${fmtDays(n.date - t).replace(/^in /, 'Starts in ')}.`,
      action: { label: 'See rules', href: '/tools/strategy?tab=items' }, minutes: 0, spends: false, sig: list.map((v) => v.item.id).join(','), boundary: reset, confidence: 'community',
    });
  });
  const reserves = v2.filter((v) => v.verdict === 'reserve');
  if (reserves.length) items.push({ id: 'reserves', section: 'save', rank: 70, title: 'At your minimum reserves', why: reserves.map((v) => `${v.item.name} (${formatQty(v.item, v.reserve)})`).join(', '), action: { label: 'Reserves', href: '/tools/strategy?tab=items' }, minutes: 0, spends: false, sig: reserves.map((v) => v.item.id).join(','), boundary: reset, confidence: 'player' });

  // Prepare for tomorrow.
  if (view.tomorrow.key && view.tomorrow.selected) {
    const tk = view.tomorrow.key;
    const tomorrowItems = v2.filter((v) => (v.item.points[tk] ?? 0) > 0 && v.next?.key === tk);
    items.push({
      id: `tomorrow:${tk}`, section: 'tomorrow', rank: 80, title: `Tomorrow: ${view.tomorrow.label}`,
      why: tomorrowItems.length ? `Keep ${tomorrowItems.slice(0, 4).map((v) => v.item.name).join(', ')} for tomorrow.` : 'Tomorrow scores actions rather than saved items: plan your queues for after reset.',
      action: { label: 'See day', href: `/event/${view.tomorrow.cycle}` }, minutes: 1, spends: false, sig: tk, boundary: reset, confidence: 'community',
    });
  }
  for (const o of view.overlaps.tomorrow) items.push({ id: `ovl:${o.eventId}:${o.day}`, section: 'tomorrow', rank: 81, title: `${o.confirmed ? 'Confirmed' : 'Possible'} overlap tomorrow: ${o.eventName}`, why: o.rule + (o.confirmed ? '' : ' Not confirmed in-game for your server yet, so check before saving extra for it.'), action: { label: 'Open event', href: `/event/${o.eventId}` }, minutes: 1, spends: false, sig: String(o.confirmed), boundary: reset, confidence: o.confirmed ? 'verified' : 'unknown' });
  for (const o of view.overlaps.today) items.push({ id: `ovl:${o.eventId}:${o.day}`, section: 'today', rank: 9, title: `${o.confirmed ? 'Confirmed' : 'Possible'} overlap today: ${o.eventName}`, why: o.rule + (o.confirmed ? ' The same action scores in both.' : ' Not confirmed in-game, so it is shown as possible only.'), action: { label: 'Open event', href: `/event/${o.eventId}` }, minutes: 1, spends: false, sig: String(o.confirmed), boundary: reset, confidence: o.confirmed ? 'verified' : 'unknown' });

  // Daily tasks: alliance tasks in Alliance, the rest in Progression.
  inp.checklist.template.forEach((task, i) => {
    const done = !!inp.checklist.done[`${inp.checklist.castleId}:${task.id}`];
    items.push({
      id: `task:${task.id}`, section: done ? 'done' : ALLIANCE_TASKS.has(task.id) ? 'alliance' : 'progress', rank: 100 + i, title: task.label, why: task.detail,
      action: { label: 'Checklist', href: '/' }, minutes: inp.durations[task.id] ?? TASK_MINUTES[task.id] ?? 2, spends: false, sig: '', boundary: reset, confidence: inp.durations[task.id] ? 'player' : 'community',
    });
  });

  // Dedupe by id (first wins), then apply done / dismissed / snoozed marks that still apply.
  const seen = new Set<string>();
  const out: Record<BriefSection, BriefItem[]> = { urgent: [], today: [], save: [], tomorrow: [], progress: [], alliance: [], done: [] };
  let hidden = 0;
  for (const it of items.sort((a, b) => a.rank - b.rank)) {
    if (seen.has(it.id)) continue;
    seen.add(it.id);
    const st = inp.state[it.id];
    const live = st && st.exp > t && (st.sig === undefined || st.sig === it.sig);
    if (live && st!.s === 'done') { out.done.push({ ...it, section: 'done' }); continue; }
    if (live) { hidden++; continue; }
    // A saving or protected day never shows spending advice, even if something upstream produced it.
    if (it.spends && (view.mode === 'saving' || view.mode === 'protected')) continue;
    out[it.section].push(it);
  }

  const part = dayPart(inp.localMinutes, inp.prefs);
  // Evening and night: tomorrow's preparation moves above the long-term sections.
  const top = [...out.urgent, ...out.today, ...(part === 'evening' || part === 'night' ? out.tomorrow : []), ...out.alliance, ...out.progress].slice(0, 3);
  const next = view.next ? (view.next.running ? `${CYCLE_NAME[view.next.cycle]} ends ${fmtDays(view.next.end - t)}` : `${CYCLE_NAME[view.next.cycle]} starts ${fmtDays(view.next.start - t)}`) : null;
  const headline = part === 'night' ? 'Before bed' : part === 'evening' ? 'This evening' : part === 'later' ? 'Since your last check' : 'Your briefing';
  return { part, headline, mode: view.mode, modeLabel: MODE_LABEL[view.mode], modeReason: view.modeReason, next, top, sections: out, conflicts: view.conflicts, hidden };
}

/** Quiet hours: true when `localMinutes` falls inside them (handles ranges past midnight). */
export function inQuiet(localMinutes: number, prefs: BriefingPrefs): boolean {
  if (!prefs.quiet.on) return false;
  const a = toMin(prefs.quiet.from), b = toMin(prefs.quiet.to);
  return a === b ? false : a < b ? localMinutes >= a && localMinutes < b : localMinutes >= a || localMinutes < b;
}

export interface Session { minutes: number; picked: BriefItem[]; used: number; left: BriefItem[]; note: string }

/**
 * "I only have N minutes": the most important open items that fit. Urgent first, then today's strategy advice,
 * alliance, then progression. In saving or protected mode spending items never appear.
 */
export function planSession(b: Briefing, minutes: number): Session {
  const pool = [...b.sections.urgent, ...b.sections.today, ...b.sections.alliance, ...b.sections.tomorrow, ...b.sections.progress]
    .filter((it) => it.minutes > 0 && !(it.spends && (b.mode === 'saving' || b.mode === 'protected')));
  const picked: BriefItem[] = []; const left: BriefItem[] = [];
  let used = 0;
  for (const it of pool) {
    if (used + it.minutes <= minutes) { picked.push(it); used += it.minutes; } else left.push(it);
  }
  const note = !pool.length ? 'Nothing left to do today.' : picked.length === pool.length ? 'That covers everything open today.' : `${left.length} more item${left.length === 1 ? '' : 's'} left for later.`;
  return { minutes, picked, used, left, note };
}
