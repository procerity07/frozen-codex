/**
 * "Ask the Codex": answers typed questions from the app's own data. No AI and no network: it recognises what is being
 * asked, looks it up, and says so when it has no answer. Pure, testable in Node.
 */
import type { GameEvent, GiftCode, Hero, SophiaQuestion, Weekday } from '@/types/game';
import {
  ascendCosts, buildingCosts, citadelLevels, cycleDays, elementWheel, heroCurios, heroes as seedHeroes, research as researchData, sophiaQuestions, troopTriangle,
} from '@/data/seed';
import { BUILDING_ID, RESOURCE_KEYS, fmt, fmtFull, planCitadel, type ResourceKey } from '@/lib/calculators';
import { ALL_PIECES, dataTop, materialName, pathCost, starStep, type EquipKind } from '@/lib/armoury';
import { pastExpiry } from '@/lib/giftCodes';
import { normalize } from '@/lib/fuzzy';
import { itemScoring, SCORE_ITEMS } from '@/lib/itemScoring';
import { GUIDE_HREF, blockText, catalogue } from '@/lib/library';
import { scheduleCertainty, upcomingEventStarts, type Anchors } from '@/lib/schedule';
import { cycleForDate, formatDurationShort, msUntilUtcMidnight, utcDayOfWeek, utcWeekday, WEEKDAYS } from '@/lib/time';
import { cleanSourceNotes } from '@/lib/text';
import { todayEventRows } from '@/lib/todayEvents';
import { TIER_CAMP_LEVEL, TIER_POWER, TROOP_TIERS, type TroopType } from '@/lib/training';
import { isAllianceTimed, upcomingStarts, type AllianceTime } from '@/lib/allianceTimes';

export interface HelperLink { label: string; href: string }
export interface HelperAnswer {
  title: string;
  lines: string[];
  /** Small print: what the numbers leave out, or who wrote it. */
  note?: string;
  links: HelperLink[];
  /** Questions to try next. */
  chips?: string[];
  /** False when nothing in the app answers the question. */
  found: boolean;
  /** Remembered so "and day 4?" or "what are the rewards?" can follow on. */
  topic?: HelperTopic;
}
export interface HelperTopic { eventId?: string; heroId?: string }
export interface HelperContext {
  now: Date;
  events: GameEvent[];
  codes: GiftCode[];
  anchors: Anchors;
  cycleConfirmed: boolean;
  allianceTimes?: Record<string, AllianceTime>;
  claimedCodes?: string[];
  heroes?: Hero[];
  sophia?: SophiaQuestion[];
  tools?: { label: string; sub: string; href: string; keys?: string }[];
  /** The player's own Citadel level, only when they have entered it. */
  citadel?: number;
  topic?: HelperTopic;
}

/** A question typed in Search, handed to the helper screen in memory so it never appears in a web address. */
export const handoff = { q: '' };

export const STARTERS = ["What's on today?", 'Arms Race Day 3 points', 'Citadel 25 cost', 'Any gift codes?', 'When is Conquest of Lords?', 'What beats Cavalry?'];

const DAY = 86_400_000;
const RES_NAME: Record<ResourceKey, string> = {
  food: 'Food', wood: 'Wood', stone: 'Stone', iron: 'Iron', ancientTome: 'Ancient Tomes', astronomyTome: 'Astronomy Tomes', gloryCodex: 'Glory Codex',
  goldStatue: 'Gold Statues', silverStatue: 'Silver Statues', apocalypseCodex: 'Apocalypse Codex',
};
const bill = (c: Partial<Record<ResourceKey, number>>) => RESOURCE_KEYS.filter((k) => c[k]).map((k) => `${RES_NAME[k]}: ${fmt(c[k]!)}`);
const has = (q: string, re: RegExp) => re.test(q);
/** Data lines without their source notes (where and when something was seen). */
const tidy = (l: string[]) => l.map((x) => cleanSourceNotes(x)).filter((x) => x.length > 3 && !/^In-game Event Center/i.test(x));
const eventLink = (e: GameEvent): HelperLink => ({ label: `Open ${e.name}`, href: `/event/${e.id}` });

/** Words that carry no meaning of their own when matching guides. */
const STOP = new Set('a an and any are as at be best by can could do does for from get give good had has have help how i if in into is it its just make many me more most much my need of off on or our out over please should so some tell that the their them then there these they this to up use us want was we what when where which who why will with would you your about work works mean means tips tip guide guides explain strategy faster quickly'.split(' '));

/** Levenshtein distance of at most one (one letter wrong, missing, added or swapped). */
export function oneOff(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)
    || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}
const same = (typed: string, word: string) => typed === word || (word.length >= 5 && typed.length >= 5 && oneOff(typed, word)) || (word.length >= 4 && (typed === `${word}s` || word === `${typed}s`));

/** Finds `name` in the question as whole words in order, allowing one wrong letter in longer words. */
function mentions(tokens: string[], name: string, exact = false): boolean {
  const w = normalize(name.replace(/'/g, '')).split(' ').filter(Boolean);
  if (!w.length) return false;
  for (let i = 0; i + w.length <= tokens.length; i++) if (w.every((x, j) => (exact ? tokens[i + j] === x : same(tokens[i + j]!, x)))) return true;
  return false;
}

/** Short forms players use, turned into the full name before anything is looked up. */
const SHORT: [RegExp, string][] = [
  [/\bc\s?o\s?l\b/g, 'conquest of lords'], [/\big\b/g, 'infernal gate'], [/\brar\b/g, 'royal arms race'], [/\bsf\b/g, 'scorching front'], [/\bre\b(?= (start|event|when|time))/g, 'realm expedition'],
  [/\bkhq\b|\bhq\b|\bcastle\b(?= (level|lvl|lv|cost|upgrade|to|\d))/g, 'citadel'], [/\blvl?\b/g, 'level'], [/\blv(?=\d)/g, 'level '], [/\brss\b/g, 'resources'],
  [/\binf\b/g, 'infantry'], [/\bcav\b/g, 'cavalry'], [/\barch\b|\barchers\b|\bmarksmen\b|\bshooters?\b/g, 'archer'], [/\btmr\b|\btomorow\b|\btommorow\b/g, 'tomorrow'], [/\barmor\b/g, 'armour'],
  [/\bace lords\b/g, 'ace lord'], [/\bwhens\b/g, 'when is'], [/\bwhats\b/g, 'what is'], [/\bcost of upgrading\b/g, 'cost'], [/\bback up\b/g, 'backup'],
];
export function cleanQuestion(raw: string): string {
  let q = raw.slice(0, 300).toLowerCase().replace(/[’`']/g, '').replace(/(\d)\s*(?:→|->|–|—|-)\s*(\d)/g, '$1 to $2').replace(/(\d)\s*(?:★|\*|⭐)/g, '$1 star');
  q = normalize(q);
  for (const [re, to] of SHORT) q = q.replace(re, to);
  return q.replace(/\s+/g, ' ').trim();
}

const DAY_NAMES: Record<string, Weekday> = {
  monday: 'Mon', mon: 'Mon', tuesday: 'Tue', tue: 'Tue', tues: 'Tue', wednesday: 'Wed', wed: 'Wed', thursday: 'Thu', thu: 'Thu', thurs: 'Thu', friday: 'Fri', fri: 'Fri', saturday: 'Sat', sat: 'Sat', sunday: 'Sun', sun: 'Sun',
};
function dayIn(q: string, now: Date): { date?: Date; day?: number; word?: string } {
  const n = /\b(?:day|d) ?([1-7])\b/.exec(q);
  if (n) return { day: Number(n[1]) };
  if (has(q, /\b(today|tonight|right now|now|currently)\b/)) return { date: now, day: utcDayOfWeek(now), word: 'today' };
  if (has(q, /\btomorrow\b/)) { const d = new Date(now.getTime() + DAY); return { date: d, day: utcDayOfWeek(d), word: 'tomorrow' }; }
  for (const t of q.split(' ')) {
    const w = t === 'weekend' ? 'Sat' : DAY_NAMES[t]; if (!w) continue;
    for (let i = 0; i < 7; i++) { const d = new Date(now.getTime() + i * DAY); if (utcWeekday(d) === w) return { date: d, day: utcDayOfWeek(d), word: `on ${WD_FULL[w]}` }; }
  }
  return {};
}
const WD_FULL: Record<Weekday, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = (n: number) => String(n).padStart(2, '0');
const utcLabel = (d: Date) => `${utcWeekday(d)} ${d.getUTCDate()} ${MONTH[d.getUTCMonth()]}, ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())} UTC`;
const dayLabel = (d: Date) => `${utcWeekday(d)} ${d.getUTCDate()} ${MONTH[d.getUTCMonth()]}`;
const localTime = (d: Date) => `${WEEKDAYS[(d.getDay() + 6) % 7]} ${p2(d.getHours())}:${p2(d.getMinutes())} your time`;
const inTime = (ms: number) => formatDurationShort(Math.max(60, Math.floor(ms / 1000)));

function levelsIn(q: string): { from?: number; to: number } | null {
  const s = q.replace(/\b(\d+) star\w*/g, ' ').replace(/\bt ?\d+\b/g, ' ');
  const r = /\b(\d{1,3}) (?:to|until|till|through) (?:level )?(\d{1,3})\b/.exec(s);
  if (r) { const a = Number(r[1]), b = Number(r[2]); return a < b ? { from: a, to: b } : { from: b, to: a }; }
  const m = /\b(\d{1,3})\b/.exec(s);
  return m ? { to: Number(m[1]) } : null;
}
const COST = /\b(cost|costs|price|much|many|need|needs|needed|require|requires|requirement|requirements|upgrade|upgrading|resources|materials?|essence|take|long|time|level|unlock|unlocks|enhance|reach|from|get to)\b/;

// ------------------------------------------------------------------ one function per kind of question

function giftCodes(c: HelperContext): HelperAnswer {
  const claimed = new Set(c.claimedCodes ?? []);
  const open = c.codes.filter((x) => x.status !== 'expired' && !pastExpiry(x.rewards, x.addedOn, c.now) && !claimed.has(x.code)
    && (x.status === 'active' || c.now.getTime() - Date.parse(x.addedOn) < 30 * DAY)).sort((a, b) => b.addedOn.localeCompare(a.addedOn));
  const links = [{ label: 'Open Gift Codes', href: '/tools/gift-codes' }];
  if (!open.length) return { title: 'No new gift codes right now', lines: ['You have claimed the recent ones, or they have expired. New codes are added as they are found.'], links, found: true };
  return {
    title: open.length === 1 ? '1 gift code to try' : `${open.length} gift codes to try`,
    lines: open.slice(0, 8).map((x) => x.code),
    note: 'Found in the last 30 days and not marked as claimed. Codes can expire without notice.', links, found: true,
  };
}

function dailyReset(c: HelperContext): HelperAnswer {
  const left = msUntilUtcMidnight(c.now); const at = new Date(Math.round((c.now.getTime() + left) / 60_000) * 60_000);
  return { title: `Daily reset in ${inTime(left)}`, lines: ['The game day resets at 00:00 UTC.', `That is ${localTime(at)}.`], links: [{ label: 'Event calendar', href: '/events?view=All%20Events' }], chips: ["What's on today?", "What's on tomorrow?"], found: true };
}

function dayEvents(c: HelperContext, d: Date, word: string): HelperAnswer {
  const today = word === 'today'; const said = word.replace(/^on /, '');
  const at = today ? c.now : new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const rows = todayEventRows(c.events, at, c.anchors, c.allianceTimes ?? {}).filter((r) => r.status !== 'ended');
  const cyc = cycleForDate(d, c.anchors.aceLordAnchorWeek);
  const theme = cycleDays.find((x) => x.eventId === (cyc === 'Ace Lord' ? 'ace-lord' : 'arms-race'))?.days.find((x) => x.day === utcDayOfWeek(d));
  const lines = theme ? [`${cyc} Day ${theme.day}: ${theme.theme}`] : [];
  for (const r of rows.slice(0, 9)) {
    const alliance = isAllianceTimed(r.ev.id) && !r.allianceTime;
    lines.push(`${r.ev.name}${alliance ? ' (your alliance picks the time)' : !today ? '' : r.status === 'live' ? `, ends in ${inTime(r.end.getTime() - c.now.getTime())}` : `, starts in ${inTime(r.start.getTime() - c.now.getTime())}`}`);
  }
  if (rows.length > 9) lines.push(`And ${rows.length - 9} more in the calendar.`);
  return {
    title: `What's on ${said}`, lines: lines.length ? lines : ['Nothing is scheduled.'],
    note: c.cycleConfirmed ? undefined : 'This follows your event week, which you have not confirmed yet. Check it against the game.',
    links: [{ label: 'Event calendar', href: '/events?view=All%20Events' }], chips: [`What scores ${word}?`, today ? "What's on tomorrow?" : "What's on today?"], found: true,
    topic: { eventId: cyc === 'Ace Lord' ? 'ace-lord' : 'arms-race' },
  };
}

function scoringDay(c: HelperContext, eventId: string, day: number): HelperAnswer | null {
  const ev = c.events.find((e) => e.id === eventId); const d = cycleDays.find((x) => x.eventId === eventId)?.days.find((x) => x.day === day);
  if (!ev || !d) return null;
  return {
    title: `${ev.name} Day ${day}: ${d.theme}`, lines: tidy(d.scoring), note: `Day ${day} is ${WD_FULL[d.weekday]}.`,
    links: [eventLink(ev), { label: 'Event scoring', href: '/tools/items?view=scoring' }],
    chips: day < 7 ? [`${ev.name} Day ${day + 1} points`] : undefined, topic: { eventId }, found: true,
  };
}

function whenIs(c: HelperContext, ev: GameEvent): string[] {
  const lines = [ev.cadence];
  if (ev.window) {
    const from = new Date(`${ev.window.from}T00:00:00Z`), until = new Date(`${ev.window.until}T00:00:00Z`);
    lines.push(c.now >= until ? `It ended on ${dayLabel(until)}.` : c.now >= from ? `On now, ends in ${inTime(until.getTime() - c.now.getTime())}.` : `Starts ${utcLabel(from)}.`);
    return lines;
  }
  const own = isAllianceTimed(ev.id) ? c.allianceTimes?.[ev.id] : undefined;
  const live = todayEventRows([ev], c.now, c.anchors, c.allianceTimes ?? {}).find((r) => r.status === 'live');
  const certainty = scheduleCertainty(ev, c.cycleConfirmed);
  if (certainty === 'unconfirmed') { lines.push('Its next date is not confirmed. Check the Event Center in the game.'); return lines; }
  if (isAllianceTimed(ev.id) && !own) lines.push('Your alliance picks the start time. You can save it on the event page.');
  else if (live) lines.push(`On now, ends in ${inTime(live.end.getTime() - c.now.getTime())}.`);
  const after = live ? live.end : c.now;
  const next = (own ? upcomingStarts(ev, own, c.now, c.anchors, 42).sort((a, b) => +a - +b) : upcomingEventStarts(ev, c.now, c.anchors)).find((d) => d > c.now && d >= after);
  if (next) {
    if (isAllianceTimed(ev.id) && !own) lines.push(`Next day it can run: ${dayLabel(next)}.`);
    else lines.push(`${live ? 'Next after that' : 'Next start'}: ${utcLabel(next)} (${localTime(next)}).`);
  }
  if (certainty === 'expected') lines.push('Expected date: it follows your event week, which you have not confirmed yet.');
  return lines;
}

function aboutEvent(c: HelperContext, ev: GameEvent, q: string): HelperAnswer {
  const base = { links: [eventLink(ev)], topic: { eventId: ev.id }, found: true };
  const guide = catalogue().entries.find((e) => (e.meta.events ?? []).includes(ev.id));
  if (guide) base.links.push({ label: `Guide: ${guide.guide.title}`, href: GUIDE_HREF(guide.guide.id) });
  const others = (skip: string) => [`When is ${ev.name}?`, `${ev.name} rewards`, `${ev.name} rules`].filter((x) => !x.includes(skip));
  if (has(q, /\b(when|start|starts|starting|next|time|date|schedule|how long|end|ends)\b/)) return { ...base, title: `When is ${ev.name}?`, lines: whenIs(c, ev), chips: others('When') };
  if (has(q, /\b(reward|rewards|prize|prizes|win|loot)\b/)) {
    const groups = ev.rewardGroups?.map((g) => (g.summary ? `${g.title}: ${g.summary}` : g.title)) ?? [];
    const lines = ev.rewards.length ? tidy(ev.rewards).slice(0, 6) : groups.slice(0, 8);
    return { ...base, title: `${ev.name}: rewards`, lines: lines.length ? lines : ['The app has no reward list for this event yet.'], note: lines.length && (ev.rewards.length > 6 || groups.length) ? 'Full tables are on the event page.' : undefined, chips: others('rewards') };
  }
  if (has(q, /\b(rule|rules|how|what do i do|what to do|play|points?|score|scores|scoring|earn|works?)\b/)) {
    const cyc = cycleDays.find((x) => x.eventId === ev.id);
    if (cyc && has(q, /\b(points?|score|scores|scoring|earn)\b/)) return { ...base, title: `${ev.name}: what scores each day`, lines: cyc.days.map((d) => `Day ${d.day} (${d.weekday}): ${d.theme}`), note: 'Ask about one day for its points.', chips: [`${ev.name} Day 1 points`, `${ev.name} Day 5 points`] };
    return { ...base, title: `${ev.name}: how it works`, lines: ev.rules.length ? tidy(ev.rules).slice(0, 6) : [ev.summary], note: ev.rules.length > 6 ? 'More rules are on the event page.' : undefined, chips: others('rules') };
  }
  return { ...base, title: ev.name, lines: [ev.summary, ...whenIs(c, ev).slice(0, 3)], chips: others('none') };
}

function buildingAnswer(c: HelperContext, q: string): HelperAnswer | null {
  const link = { label: 'Kingdom Development', href: '/tools/citadel' };
  const names = Object.keys(BUILDING_ID).sort((a, b) => b.length - a.length);
  const t = q.split(' ');
  const isCitadel = t.some((x) => same(x, 'citadel'));
  const name = isCitadel ? 'Citadel' : names.find((n) => mentions(t, n));
  if (!name) return null;
  const lv = levelsIn(q);
  if (!lv) {
    if (!has(q, COST) || !isCitadel) return null;
    return { title: 'Which Citadel level?', lines: ['Add the level you want, for example "Citadel 25 cost" or "Citadel 20 to 25".'], links: [link], chips: c.citadel && c.citadel < 45 ? [`Citadel ${c.citadel + 1} cost`, `Citadel ${c.citadel} to ${Math.min(45, c.citadel + 3)}`] : ['Citadel 25 cost', 'Citadel 20 to 25'], found: true };
  }
  const from = lv.from ?? lv.to - 1;
  const title = lv.from === undefined ? `${name} level ${lv.to}` : `${name} ${from} to ${lv.to}`;
  const zero = { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 };
  const note = 'Before your own cost and speed bonuses.';
  if (isCitadel) {
    const plan = planCitadel(citadelLevels, from, lv.to, {}, zero);
    if (!plan.levels.length) return { title, lines: [`The app has no costs for that. It covers Citadel levels up to ${Math.max(...citadelLevels.map((l) => l.level))}.`], links: [link], found: true };
    const last = plan.levels[plan.levels.length - 1]!;
    const lines = [...bill(plan.totals), ...(plan.baseSeconds ? [`Build time: ${formatDurationShort(plan.baseSeconds)}`] : [])];
    if (plan.unknownTimeLevels.length) lines.push(`Build time not known for level ${plan.unknownTimeLevels.join(', ')}.`);
    if (plan.missingLevels.length) lines.push(`Costs not known for level ${plan.missingLevels.join(', ')}, so the real total is higher.`);
    if (last.requires.length) lines.push(`Level ${last.level} needs: ${last.requires.map((r) => `${r.building} ${r.level}`).join(', ')}`);
    if (last.unlocks.length) lines.push(`Unlocks: ${last.unlocks.join(', ')}`);
    if (has(q, /\bunlocks?\b/)) lines.sort((a, b) => Number(b.startsWith('Unlocks')) - Number(a.startsWith('Unlocks')));
    return { title, lines, note: `${note} Other buildings cost extra.`, links: [{ label: 'Plan it in the Citadel Planner', href: '/tools/citadel' }], chips: c.citadel && lv.from === undefined && c.citadel < lv.to - 1 ? [`Citadel ${c.citadel} to ${lv.to}`] : lv.to < 45 ? [`Citadel ${lv.to + 1} cost`] : undefined, found: true };
  }
  const rows = (buildingCosts[BUILDING_ID[name]!] ?? []).filter((r) => r.level > from && r.level <= lv.to);
  const tot: Partial<Record<ResourceKey, number>> = {}; let secs = 0; const gaps: number[] = [];
  for (let l = from + 1; l <= lv.to; l++) {
    const r = rows.find((x) => x.level === l);
    if (!r || !Object.keys(r.cost).length) { gaps.push(l); continue; }
    for (const k of RESOURCE_KEYS) if (r.cost[k]) tot[k] = (tot[k] ?? 0) + r.cost[k]!;
    if (r.seconds === null) gaps.push(l); else secs += r.seconds;
  }
  const lines = bill(tot);
  if (!lines.length) return { title, lines: ['The app has no costs for that level yet.'], links: [{ label: 'Building reference', href: '/progression?view=Citadel%20%26%20Buildings' }], found: true };
  if (secs) lines.push(`Build time: ${formatDurationShort(secs)}`);
  if (gaps.length) lines.push(`Some numbers are missing for level ${gaps.slice(0, 8).join(', ')}, so the real total is higher.`);
  return { title, lines, note, links: [{ label: 'Buildings', href: '/tools/buildings' }, { label: 'Building reference', href: '/progression?view=Citadel%20%26%20Buildings' }], found: true };
}

const KIND_WORDS: [EquipKind, RegExp, string][] = [
  ['holystone', /\b(holystones?|holy stones?)\b/, 'Holystone'], ['rune', /\b(runes?|runic)\b/, 'Rune'], ['totem', /\b(totems?)\b/, 'Totem'],
  ['gear', /\b(gear|equipment|weapon|shield|armour|helm|helmet|boots|ring|sword)\b/, 'Gear'],
];
function equipAnswer(q: string): HelperAnswer | null {
  const k = KIND_WORDS.find(([, re]) => re.test(q)); if (!k) return null;
  const [kind, , name] = k;
  const piece = ALL_PIECES.find((p) => p.kind === kind && (kind !== 'rune' || !/\btroop\b/.test(q) || p.short === 'Troop'))!;
  const links = [{ label: 'Open the Royal Armoury', href: `/progression?view=Equipment&armoury=${kind}` }];
  const mats = (b: Record<string, number>) => Object.entries(b).map(([id, n]) => `${materialName(id)}: ${fmtFull(n)}`);
  const st = /\b(\d) (?:star\w* )?to (\d) star/.exec(q) ?? /\bto (\d) star/.exec(q) ?? /\b(\d) star/.exec(q);
  if (st && has(q, /\b(cost|costs|much|many|need|ascend|ascending|upgrade|to|promote|materials?)\b/)) {
    const to = Number(st[2] ?? st[1]); const from = st[2] ? Number(st[1]) : to - 1;
    const lines: string[] = []; const sum: Record<string, number> = {}; const unknown: number[] = [];
    for (let s = from; s < to; s++) {
      const step = starStep(piece, s); const other = ascendCosts[kind]?.steps[s]?.item;
      if (step.known) for (const [id, n] of Object.entries(step.bill)) sum[id] = (sum[id] ?? 0) + n; else unknown.push(s);
      if (other) lines.push(`${s}★ to ${s + 1}★ is paid with a ${other}.`);
    }
    lines.unshift(...mats(sum));
    if (unknown.length && !lines.length) lines.push('The app has no cost for that star step yet.');
    return { title: `${name} ${from}★ to ${to}★`, lines, note: 'Per piece.', links, found: true };
  }
  const lv = levelsIn(q); if (!lv || !has(q, COST) && lv.from === undefined && !/\+ ?\d|enhance/.test(q)) return null;
  const from = lv.from ?? lv.to - 1; const top = dataTop(kind);
  if (lv.to > top) return { title: `${name} +${lv.to}`, lines: [`The app has ${name} costs up to +${top}.`], links, found: true };
  const cost = pathCost(piece, from, lv.to);
  const lines = mats(cost.bill);
  if (cost.unknownLevels.length) lines.push(`Not known for +${cost.unknownLevels.join(', +')}, so the real total is higher.`);
  return { title: lv.from === undefined ? `${name}: +${from} to +${lv.to}` : `${name} +${from} to +${lv.to}`, lines, note: `Per piece.${cost.estimate ? ' Some of these numbers are estimates.' : ''}`, links, chips: lv.from === undefined ? [`${name} 0 to ${lv.to}`] : undefined, found: true };
}

const ROMAN: Record<string, string> = { 1: 'i', 2: 'ii', 3: 'iii', 4: 'iv', 5: 'v', 6: 'vi' };
function researchAnswer(q: string): HelperAnswer | null {
  const t = q.split(' '); const asked = has(q, /\b(research|institute)\b/);
  const named = [...researchData.items].sort((a, b) => b.name.length - a.name.length).find((i) => {
    const n = normalize(i.name); const words = n.split(' ');
    if (mentions(t, i.name, true)) return words.length > 1 || asked;
    const last = words[words.length - 1]!; const num = Object.entries(ROMAN).find(([, r]) => r === last)?.[0];
    return !!num && mentions(t, [...words.slice(0, -1), num].join(' '), true);
  });
  if (!named) return null;
  const cat = researchData.categories.find((x) => x.id === named.category)?.name;
  const rest = q.replace(normalize(named.name), ' ').replace(normalize(named.name).replace(/ (i{1,3}|iv|vi?)$/, (_, r: string) => ` ${Object.entries(ROMAN).find(([, x]) => x === r)?.[0]}`), ' ');
  const lv = levelsIn(rest); const top = named.levels[named.levels.length - 1]!.level;
  const from = lv ? lv.from ?? lv.to - 1 : 0; const to = lv ? Math.min(lv.to, top) : top;
  const rows = named.levels.filter((l) => l.level > from && l.level <= to);
  if (!rows.length) return { title: named.name, lines: [`This research has ${top} levels.`], links: [{ label: 'Research', href: '/tools/research' }], found: true };
  const tot: Partial<Record<ResourceKey, number>> = {}; let secs = 0; let power = 0;
  for (const r of rows) { for (const k of RESOURCE_KEYS) { const v = (r.cost as Record<string, number>)[k]; if (v) tot[k] = (tot[k] ?? 0) + v; } secs += r.seconds ?? 0; power += r.power ?? 0; }
  const inst = rows[rows.length - 1]!.institute;
  return {
    title: `${named.name} ${lv ? (lv.from === undefined ? `level ${to}` : `${from} to ${to}`) : `(all ${top} levels)`}`,
    lines: [...bill(tot), ...(secs ? [`Research time: ${formatDurationShort(secs)}`] : []), ...(power ? [`Power: +${fmtFull(power)}`] : []), ...(inst ? [`Needs Institute ${inst}`] : [])],
    note: `${cat ? `${cat} tree. ` : ''}Before your own bonuses.`, links: [{ label: 'Plan it in Research', href: '/tools/research' }], found: true,
  };
}

const ITEM_WORDS: [string, RegExp][] = [
  ['lucky-star', /\blucky (star )?coins?\b/], ['hero-shards', /\b(shards?|omni)\b/], ['bond-gifts', /\bbond( gifts?)?\b/], ['recruit', /\b(scrolls?|recruit\w*|tickets?)\b/], ['speedups', /\bspeed ?ups?\b/],
  ['stamina', /\bstamina\b/], ['ap', /\bap\b|\baction points?\b/], ['draconic', /\bdraconic\b/], ['rune', /\b(runes?|holystones?|holy stones?)\b/], ['totem', /\btotems?\b/], ['dragon', /\bdragon (exp|xp|language)\b/],
  ['diamonds', /\bdiamonds?\b/], ['glory', /\bmarks? of glory\b/], ['gear', /\b(gear|essence|spinels?)\b/],
];
function itemAnswer(c: HelperContext, q: string): HelperAnswer | null {
  const id = ITEM_WORDS.find(([, re]) => re.test(q))?.[0]; const item = SCORE_ITEMS.find((s) => s.id === id);
  if (!item) return null;
  const r = itemScoring(item, c.events, c.now, c.anchors);
  const lines = r.days.slice(0, 5).map((d) => `${d.event}, ${WD_FULL[d.weekday]}${d.next ? (dayLabel(d.next) === dayLabel(c.now) ? ' (today)' : ` (next ${dayLabel(d.next)})`) : ''}: ${tidy(d.lines)[0] ?? d.theme}`);
  if (r.royal.length) lines.push(`Royal Arms Race: ${[...new Set(r.royal.map((x) => x.theme))].join(', ')}`);
  if (!lines.length) return null;
  return {
    title: `${item.name}: when they score`, lines, note: `${c.cycleConfirmed ? '' : 'Dates follow your event week, which you have not confirmed yet. '}Check the event in-game before you use anything.`,
    links: [{ label: 'Event scoring', href: '/tools/items?view=scoring' }], found: true,
  };
}

function heroAnswer(c: HelperContext, h: Hero, q: string): HelperAnswer {
  const links = [{ label: `Open ${h.name}`, href: `/hero/${h.id}` }, ...(h.id === 'sophia' ? [{ label: "Sophia's Test answers", href: '/tools/sophia' }] : [])];
  const base = { links, topic: { heroId: h.id }, found: true };
  const curio = heroCurios.find((x) => x.heroId === h.id);
  const chips = [`How do I get ${h.name}?`, `${h.name} skills`, ...(curio ? [`${h.name} curio`] : [])];
  if (has(q, /\bcurios?\b/)) {
    return { ...base, title: curio ? `${h.name}'s curio: ${curio.name}` : `${h.name}'s curio`, lines: curio ? curio.exclusive.map((e) => { const v = [...e.values].reverse().find((x) => x !== null); return `${e.name}${v !== undefined && v !== null ? `: up to ${v}${e.unit === '%' ? '%' : ''}` : ''} (hero +${e.heroEnhancement})`; }) : ['The app has no curio listed for this hero.'], chips: chips.slice(0, 2) };
  }
  if (has(q, /\b(get|obtain|unlock|find|where|source|sources|recruit|shards?)\b/)) return { ...base, title: `Where to get ${h.name}`, lines: h.sources.length ? h.sources.map(String) : ['The app has no source listed for this hero yet.'], chips: chips.slice(1) };
  const facts = [`${h.rarity}★ ${h.element} hero`, `Type: ${h.unitType}`, ...(h.combatRole ? [`Combat role: ${h.combatRole}`] : [])];
  if (has(q, /\b(skills?|do|does|ability|abilities)\b/)) {
    const cut = (s: string) => (s.length > 220 ? `${s.slice(0, 217).trimEnd()}...` : s);
    const lines = [...h.marchSkills.map((s) => `${s.name}: ${cut(s.description)}`), ...h.civilSkills.map((s) => s.name), ...(h.match3Skill?.name ? [`Match-3: ${h.match3Skill.name}${h.match3Skill.description ? `. ${cut(h.match3Skill.description)}` : ''}`] : [])].slice(0, 7);
    return { ...base, title: `${h.name}'s skills`, lines: lines.length ? lines : facts, chips: [chips[0]!, ...chips.slice(2)] };
  }
  return { ...base, title: h.name, lines: [...facts, ...(h.sources.length ? [`From: ${h.sources.slice(0, 3).join(', ')}`] : [])], chips };
}

function counterAnswer(q: string): HelperAnswer | null {
  if (!has(q, /\b(counter|counters|beat|beats|beaten|strong|weak|against|vs|advantage)\b/) && !/^(infantry|archer|cavalry|fire|ice|nature)$/.test(q)) return null;
  const links = [{ label: 'Matchups', href: '/heroes?view=Reference' }];
  const troop = has(q, /\b(infantry|archer|cavalry|troops?)\b/); const el = has(q, /\b(fire|ice|nature|light|dark|elements?)\b/);
  if (!troop && !el) return null;
  const cyc: readonly string[] = troop ? troopTriangle.cycle : elementWheel.cycle;
  const named = cyc.filter((x) => q.includes(x.toLowerCase()));
  const lines = named.length === 1 ? (() => { const i = cyc.indexOf(named[0]!); return [`${cyc[(i + 2) % 3]} beats ${named[0]}.`, `${named[0]} beats ${cyc[(i + 1) % 3]}.`]; })() : [];
  return { title: troop ? 'Troop matchups' : 'Element matchups', lines: lines.length ? lines : [troop ? troopTriangle.description : elementWheel.description], links, chips: [troop ? 'What beats Fire?' : 'What beats Cavalry?'], found: true };
}

const words = (q: string) => q.split(' ').filter((w) => w.length > 1 && !STOP.has(w));

function sophiaAnswer(c: HelperContext, q: string): HelperAnswer | null {
  const w = words(q); if (w.length < 3) return null;
  let best: { s: SophiaQuestion; n: number } | undefined;
  for (const s of c.sophia ?? sophiaQuestions) {
    const sw = new Set(words(cleanQuestion(s.question))); if (sw.size < 2) continue;
    const hit = w.filter((x) => [...sw].some((y) => same(x, y))).length;
    const n = Math.min(hit / w.length, (hit / sw.size) * 1.25);
    if (n > (best?.n ?? 0)) best = { s, n };
  }
  if (!best || best.n < 0.8) return null;
  return { title: best.s.answer, lines: [`Question: ${best.s.question}`], note: "From the Sophia's Test answers.", links: [{ label: "Sophia's Test", href: '/tools/sophia' }], found: true };
}

const trim = (s: string, n = 260) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 3).replace(/\s+\S*$/, '')}...` : t; };
let index: { guide: string; id: string; author: string; community: boolean; heading: string; lines: string[]; head: Set<string>; all: Set<string> }[] | undefined;
let idf: Map<string, number> | undefined;
function sections() {
  if (index) return index;
  index = catalogue().entries.flatMap((e) => e.guide.sections.map((s) => {
    const lines = s.blocks ? s.blocks.flatMap((b) => ('p' in b ? [b.p] : 'ul' in b ? b.ul : 'ol' in b ? b.ol : 'note' in b ? [b.note] : [])) : s.points;
    const text = [s.heading, ...s.points, ...(s.blocks ?? []).map(blockText)].join(' ');
    return { guide: e.guide.title, id: e.guide.id, author: e.author.name, community: e.community, heading: s.heading, lines: lines.filter((l) => l.trim().length > 12), head: new Set(cleanQuestion(`${e.guide.title} ${s.heading}`).split(' ')), all: new Set(normalize(text).split(' ')) };
  })).filter((s) => s.lines.length && s.heading !== 'About this data');
  idf = new Map();
  for (const s of index) for (const w of new Set([...s.all, ...s.head])) idf.set(w, (idf.get(w) ?? 0) + 1);
  for (const [w, n] of idf) idf.set(w, Math.log(1 + index.length / n));
  return index;
}
function guideAnswer(q: string): HelperAnswer | null {
  const all = sections(); const w = [...new Set(words(q))].filter((x) => !/^\d+$/.test(x)); if (!w.length) return null;
  const forms = (x: string) => [x, `${x}s`, x.replace(/s$/, ''), x.replace(/ing$/, ''), x.replace(/ing$/, 'e')];
  const weight = (x: string) => Math.max(...forms(x).map((f) => idf!.get(f) ?? 0)) || Math.log(1 + all.length);
  const total = w.reduce((s, x) => s + weight(x), 0);
  const ranked = all.map((s) => {
    let got = 0, head = 0;
    for (const x of w) { const f = forms(x); if (f.some((y) => s.head.has(y))) { got += weight(x); head += weight(x); } else if (f.some((y) => s.all.has(y))) got += weight(x); }
    return { s, cover: got / total, score: got / total + (head / total) * 0.8 - (s.lines.length < 2 ? 0.3 : 0) };
  }).filter((x) => x.cover >= 0.7).sort((a, b) => b.score - a.score);
  const top = ranked[0]; if (!top) return null;
  // The lines that answer the question first, kept in the guide's own order.
  const hits = top.s.lines.map((l, i) => { const t = new Set(normalize(l).split(' ')); return { l, i, n: w.filter((x) => forms(x).some((y) => t.has(y))).length }; });
  const pick = [...hits].sort((a, b) => b.n - a.n || a.i - b.i).slice(0, 4).sort((a, b) => a.i - b.i);
  // Words scattered around a long section are not an answer: one heading or line has to cover most of the question.
  const headHits = w.filter((x) => forms(x).some((y) => top.s.head.has(y))).length;
  if (Math.max(headHits, ...hits.map((h) => h.n)) < Math.max(1, Math.ceil(w.length * 0.6)) || (w.length === 1 && !headHits)) return null;
  const more = ranked.find((x) => x.s.id !== top.s.id);
  return {
    title: cleanSourceNotes(top.s.heading) || top.s.guide, lines: pick.map((x) => trim(cleanSourceNotes(x.l))), note: `From the guide "${top.s.guide}"${top.s.community ? ` by ${top.s.author}` : ''}.`,
    links: [{ label: 'Read the guide', href: GUIDE_HREF(top.s.id) }, ...(more ? [{ label: `Also: ${more.s.guide}`, href: GUIDE_HREF(more.s.id) }] : [])], found: true,
  };
}

function toolAnswer(c: HelperContext, q: string, strict: boolean): HelperAnswer | null {
  const w = words(q.replace(/\bgear\b/g, 'equipment')).filter((x) => !/^(open|app|website|page|tool|calculator|show|go)$/.test(x)); if (!w.length || !c.tools) return null;
  const hit = c.tools.map((t) => {
    const name = normalize(t.label.replace(/'/g, '')).split(' '), rest = normalize(`${t.sub} ${t.keys ?? ''}`).split(' ');
    const n = w.filter((x) => name.some((y) => same(x, y))).length, r = w.filter((x) => rest.some((y) => same(x, y))).length;
    return { t, s: (n * 2 + r) / (w.length * 2), n };
  }).filter((x) => x.s >= (strict ? 0.75 : 0.6) && (x.n || !strict)).sort((a, b) => b.s - a.s);
  if (!hit.length) return null;
  const seen = new Set<string>(); const list = hit.filter((x) => x.s >= hit[0]!.s * 0.8).filter((x) => !seen.has(x.t.href) && !!seen.add(x.t.href)).slice(0, 3);
  return { title: list.length === 1 ? list[0]!.t.label : 'These tools can help', lines: list.map((x) => `${x.t.label}: ${x.t.sub}`), links: list.map((x) => ({ label: `Open ${x.t.label}`, href: x.t.href })), found: true };
}

/** Guides that at least mention the question, offered as links when nothing answers it. */
function related(q: string): HelperLink[] {
  const w = words(q).filter((x) => x.length > 3); if (!w.length) return [];
  const all = sections(); const out = new Map<string, { t: string; n: number }>();
  for (const s of all) { const n = w.filter((x) => s.head.has(x) || s.head.has(`${x}s`) || s.head.has(x.replace(/s$/, ''))).length; if (n && n > (out.get(s.id)?.n ?? 0)) out.set(s.id, { t: s.guide, n }); }
  return [...out].sort((a, b) => b[1].n - a[1].n).slice(0, 2).map(([id, x]) => ({ label: `Might help: ${x.t}`, href: GUIDE_HREF(id) }));
}

function tierAnswer(q: string): HelperAnswer | null {
  const m = /\b(?:t|tier) ?(\d{1,2})\b/.exec(q); if (!m) return null;
  const tier = Number(m[1]); const camp = TIER_CAMP_LEVEL[tier - 1]; const links = [{ label: 'Troop training', href: '/tools/training' }];
  if (!camp) return { title: `Tier ${tier}`, lines: [`Troop tiers go from T1 to T${TIER_CAMP_LEVEL.length}.`], links, found: true };
  return {
    title: `T${tier} troops`, lines: [`Unlocked by a level ${camp} camp`, `Power: ${TIER_POWER[tier - 1]} each`, ...(Object.keys(TROOP_TIERS) as TroopType[]).map((k) => `${k}: ${TROOP_TIERS[k][tier - 1]}`)],
    note: 'From the community wiki.', links, chips: tier < TIER_CAMP_LEVEL.length ? [`T${tier + 1} troops`] : undefined, found: true,
  };
}

const NOT_FOUND: HelperAnswer = {
  title: "I don't have an answer for that", lines: ["I only know what's in Frozen Codex, and I won't guess. Try fewer words or the name of an event, hero or building."],
  links: [{ label: 'Search everything', href: '/tools/search' }], chips: STARTERS.slice(0, 3), found: false,
};

export function ask(raw: string, c: HelperContext): HelperAnswer {
  const q = cleanQuestion(raw); const t = q.split(' ').filter(Boolean);
  if (!t.length) return NOT_FOUND;
  if (/^(hi|hello|hey|yo|hiya|help|help me|what can you do|what can i ask|who are you|are you (an )?ai)( there)?$/.test(q)) {
    return { title: 'Ask me about the game', lines: ['Events: when they run, what scores and the rewards', 'Costs: Citadel, buildings, research and equipment', 'Heroes: skills, curios and where to get them', "Gift codes, Sophia's Test answers and the guides"], note: "I look things up in Frozen Codex. I'm not an AI, so short questions work best.", links: [], chips: STARTERS, found: true };
  }
  if (/^(thanks|thank you|thx|ty|cheers|ok|okay|great|nice|cool)( .{0,12})?$/.test(q)) return { title: 'Happy to help', lines: ['Ask me another any time.'], links: [], chips: STARTERS.slice(0, 3), found: true };

  const sophia = t.length >= 5 ? sophiaAnswer(c, q) : null; if (sophia) return sophia;

  const heroList = c.heroes?.length ? c.heroes : seedHeroes;
  const longest = <T extends { name: string }>(list: T[]) => [...list].sort((a, b) => b.name.length - a.name.length);
  const clean = (n: string) => n.replace(/\s*\(event\)$/i, '').replace(/\s*\/.*$/, '');
  const evs = longest(c.events.map((e) => ({ name: clean(e.name), e })));
  let ev = (evs.find((x) => mentions(t, x.name, true)) ?? evs.find((x) => mentions(t, x.name)))?.e;
  // "enhance gear 17 to 20" is about gear, not the event with that name.
  if (ev && /\d+ to \d+/.test(q) && /gear|rune|totem|holystone|hero upgrade/i.test(ev.name)) ev = undefined;
  const heroNames = longest(heroList); const heroNamed = heroNames.find((h) => mentions(t, h.name, true)) ?? heroNames.find((h) => mentions(t, h.name));
  // "Curio" and "Development" are everyday words as well as events.
  if (ev && ['curio-event', 'development-event'].includes(ev.id) && !has(q, /\bevent\b/)) ev = undefined;
  const hero = ev ? undefined : heroNamed;
  const day = dayIn(q, c.now);

  // "What is my best march for dens?" is worked out from the player's own heroes, so it isn't an opinion.
  if (!heroNamed && !ev && has(q, /\b(march|marches|team|lineup|formation)\b/) && has(q, /\bdens?\b/)) {
    return {
      title: 'Your best march for dens', lines: ['Upload screenshots of your hero list, or tick the heroes you own, and the app shows your best march for each troop type with tips to make it stronger.'],
      links: [{ label: 'Best march for dens', href: '/tools/den-march' }, { label: 'March planner', href: '/tools/march' }], found: true,
    };
  }
  // Opinions are left to players: no rankings or picks.
  if (has(q, /\btier ?list\b/) || (has(q, /\b(best|strongest|better|worth|meta|overpowered|op|recommend|should i (use|pick|get|build|upgrade|level))\b/) && (heroNamed || has(q, /\b(hero|heroes|lineup|formation|march|team|troop type|infantry|cavalry|archer)\b/)))) {
    return {
      title: "I don't rank or pick heroes", lines: ['Frozen Codex sticks to facts, so you can decide. These help you compare for yourself.'],
      links: [...(heroNamed ? [{ label: `Open ${heroNamed.name}`, href: `/hero/${heroNamed.id}` }] : []), { label: 'Compare heroes', href: '/tools/compare' }, { label: 'March planner', href: '/tools/march' }, { label: 'Team building guide', href: GUIDE_HREF('team-building-fundamentals-lakotadm') }],
      topic: heroNamed ? { heroId: heroNamed.id } : undefined, found: true,
    };
  }
  if (has(q, /\b(refund|refunds|banned|hacked|customer (service|support)|maintenance)\b|\bgame (is )?down\b|\blost (my )?account\b/)) {
    return { title: "That's one for the game's support", lines: ["Frozen Codex is an unofficial fan app, so it can't help with purchases, accounts or outages. Please contact the game's own support."], links: [], found: true };
  }
  if (has(q, /\b(gift ?codes?|codes?|redeem)\b/) && !ev) return giftCodes(c);
  if (has(q, /\b(daily reset|server reset|reset time|server time)\b/) || (has(q, /\breset\b/) && has(q, /\b(when|time|long|game|server|day)\b/) && !ev)) return dailyReset(c);

  // Follow-ups about the last event or hero: "and day 4?", "what are the rewards?", "when is it?"
  if (!ev && !hero && c.topic && t.length <= 6) {
    const e = c.events.find((x) => x.id === c.topic!.eventId); const h = heroList.find((x) => x.id === c.topic!.heroId);
    const cyc = e && cycleDays.some((x) => x.eventId === e.id);
    if (cyc && /\b(?:day|d) ?[1-7]\b/.test(q)) return scoringDay(c, e.id, day.day!) ?? NOT_FOUND;
    const vague = words(q).every((x) => /^(rewards?|rules?|start|starts|next|time|skills?|curio|end|ends|play|points?|long|date|score|scores|when|prizes?|him|her|obtain|sources?)$/.test(x));
    if (vague && e && has(q, /\b(when|rewards?|rules?|start|starts|next|end|ends|play|long|prizes?|points?|score|scores)\b/)) return aboutEvent(c, e, q);
    if (vague && h && has(q, /\b(skills?|curio|get|obtain|sources?|where)\b/)) return heroAnswer(c, h, q);
  }

  const scoreWords = has(q, /\b(points?|score|scores|scoring|earn|count|counts|do)\b/);
  if (ev && cycleDays.some((x) => x.eventId === ev!.id) && day.day && !has(q, /\bwhen\b/)) return scoringDay(c, ev.id, day.day) ?? NOT_FOUND;
  if (ev) return aboutEvent(c, ev, q);
  if (day.day && scoreWords && !ITEM_WORDS.some(([, re]) => re.test(q))) {
    const d = day.date ?? c.now; const r = scoringDay(c, cycleForDate(d, c.anchors.aceLordAnchorWeek) === 'Ace Lord' ? 'ace-lord' : 'arms-race', day.day);
    if (r) return { ...r, note: `${r.note}${c.cycleConfirmed ? '' : ' This follows your event week, which you have not confirmed yet.'}` };
  }
  if (hero) return heroAnswer(c, hero, q);

  const tier = tierAnswer(q); if (tier && !has(q, /\bhow (do|to|long|much)\b|\bcost\b/)) return tier;
  const research = researchAnswer(q); if (research) return research;
  const counter = counterAnswer(q); if (counter) return counter;
  const itemUse = has(q, /\b(when|which day|what day|which event|save|spend|use|points?|score|scores|scoring)\b/);
  if (itemUse && !/\d/.test(q)) { const r = itemAnswer(c, q); if (r) return r; }
  if (t.length <= 3) { const w = words(q); if (w.length && !/^(gear|runes?|totems?|holystones?)$/.test(q) && w.every((x) => ITEM_WORDS.some(([, re]) => re.test(x)) || /^(hero|bond|gift|gifts|star|lucky|exp|marks?|glory)$/.test(x))) { const r = itemAnswer(c, q); if (r) return r; } }
  const equip = /\d/.test(q) ? equipAnswer(q) : null; if (equip) return equip;
  const build = buildingAnswer(c, q); if (build) return build;

  if (day.date && (has(q, /\b(events?|on|happening|running|live|schedule|calendar|what)\b/) || t.length <= 2)) return dayEvents(c, day.date, day.word!);
  if (has(q, /\b(events?|happening)\b/) && words(q).every((x) => /^(events?|happening|current|live|running|list|calendar)$/.test(x))) return dayEvents(c, c.now, 'today');

  const where = has(q, /^(where|how do i|how can i|open|show me|find)\b/);
  const tool = toolAnswer(c, q, true); if (tool && (where || t.length <= 3)) return tool;
  const guide = guideAnswer(q);
  if (guide) return tool ? { ...guide, links: [...guide.links, ...tool.links.slice(0, 1)] } : guide;
  return tool ?? toolAnswer(c, q, false) ?? { ...NOT_FOUND, links: [...related(q), ...NOT_FOUND.links] };
}
