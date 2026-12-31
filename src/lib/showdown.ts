/**
 * Showdown Helper (pure logic, testable in Node). Quests, points and phase needs are read from the Alliance Showdown
 * reward table, so they are written down once. Progress is saved as plain numbers in savedCalcs (`showdown` and
 * `showdownHave`), which backups and linked devices already carry.
 */
import { EVENT_REWARD_TABLES } from '@/data/seed/eventRewardTables';
import { TIER_POWER } from '@/lib/training';

export type QuestGroup = 'Activities' | 'Materials and shards' | 'Power and speedups' | 'Spend' | 'Gather' | 'Transport' | 'Packs and mystery';
/** values: items that each count for an amount · count: one running total · trips: a total carried by marches · dens: rallies and stamina. */
export type QuestKind = 'values' | 'count' | 'trips' | 'dens' | 'mystery';
export interface QuestSize { need: number; pts: number; personal: boolean; /** Time limit in hours, from in-game screenshots in the player guides. */ hours?: number; /** The time limit is from Puzzles & Survival, see SISTER_HOURS. */ sister?: boolean; /** Only listed in a player guide, not on the wiki or a screenshot. */ guide?: boolean; /** Only listed for Puzzles & Survival. */ sisterQuest?: boolean; /** Typed in by the player from their card. */ own?: boolean }
export interface ValueItem { key: string; label: string; value: number }
export interface QuestInfo {
  /** Saved with a player's progress, so a code never changes or moves to another quest. */
  code: number; id: string; name: string; short: string; group: QuestGroup; kind: QuestKind;
  items?: ValueItem[]; /** Items shown before "More". */ first?: number;
  /** What one unit is called, e.g. "rallies". */ unit?: string; /** Heading and hint above the boxes. */ ask: string; hint?: string; note?: string; /** From the player guides credited under GUIDE. */ tips?: string[];
}
export interface Quest extends QuestInfo { sizes: QuestSize[] }

const essence = (name: string): ValueItem[] => [[1, 100], [2, 500], [3, 2000], [4, 5000], [5, 20000]].map(([s, value]) => ({ key: `e${s}`, label: `${s}★ ${name} Essence`, value: value! }));
/** What each material counts for: the same in every event the wiki lists it for (Ace Lord, Arms Race, Royal Arms Race, Alliance Duel). */
const materials = (name: string, made: string, stars: [number, number, number], core?: string): ValueItem[] => {
  const e = essence(name);
  return [e[0]!, { key: 'spinel', label: `${name} Energy Spinel`, value: 1000 }, { key: 'crystal', label: `${name} Energy Crystal`, value: 5000 }, ...e.slice(1),
    ...(core ? [{ key: 'core', label: core, value: 50000 }] : []),
    ...stars.map((value, i) => ({ key: `s${i + 3}`, label: `${i + 3}★ ${made}`, value }))];
};
/** Points per hero shard. Puzzles & Survival lists these, and 50 5★ or 125 4★ shards for 1,000,000 (Part 1 guide) gives the same values. */
const SHARDS: [number, number][] = [[5, 20000], [4, 8000], [3, 2000], [2, 500]];
const GET = { group: 'Materials and shards', ask: 'What you can collect', hint: "Count what you'll open or claim after accepting the quest." } as const;
const MATERIAL_NOTE = "Item values are the ones the wiki lists in every other event. Its Showdown page doesn't repeat them, so tap ⓘ on the quest in-game if you want to check.";
const DONE = 'Done so far';

export const GUIDE = { id: 'alliance-showdown-part3-xa', author: 'K302 [EGM] XA' } as const;
const GET_TIP = 'Accept the quest first, then claim or open. Materials already in your bag may not count.';
const GATHER_TIP = 'Send your marches out first and accept the quest when they are about to return.';
const SAVED_TIP = 'It comes back slowly, so this suits a big saved stock.';

export const QUEST_INFO: QuestInfo[] = [
  { code: 1, id: 'arena', name: 'Arena Challenge', short: 'Arena Challenge', group: 'Activities', kind: 'count', unit: 'challenges', ask: DONE, tips: ['Every kind of challenge counts, win or lose.'] },
  { code: 2, id: 'dens', name: 'Rally on Monster dens', short: 'Monster Dens', group: 'Activities', kind: 'dens', unit: 'rallies', ask: DONE, tips: ['Joining a rally counts, even one you joined before you accepted the quest.'] },
  { code: 3, id: 'help', name: 'Help Allies', short: 'Help Allies', group: 'Activities', kind: 'count', unit: 'helps', ask: DONE, note: 'Leaders: keep Help Allies quests on the board, unless they give fewer than 113 points.', tips: ['Ask a teammate with a healing quest to heal 2 or 3 troops at a time, so there are always requests to answer.'] },
  { code: 4, id: 'market', name: 'Black Market', short: 'Black Market', group: 'Activities', kind: 'count', unit: 'purchases', ask: DONE },
  { code: 5, id: 'heal', name: 'Heal Units', short: 'Heal Units', group: 'Activities', kind: 'count', unit: 'units', ask: DONE, tips: ['Heal 2 or 3 troops at a time to give a teammate requests for a Help Allies quest.'] },
  { code: 6, id: 'gear', name: 'Get Gear Materials', short: 'Gear Materials', kind: 'values', first: 3, ...GET, items: materials('Gear', 'Combat Gear', [30000, 150000, 500000], 'Gear Arcane Core'), tips: [GET_TIP], note: MATERIAL_NOTE },
  { code: 7, id: 'rune', name: 'Get Rune Materials', short: 'Rune Materials', kind: 'values', first: 3, ...GET, items: [...materials('Rune', 'Rune', [5000, 50000, 200000], 'Runic Arcane Core'), { key: 'troopCrystal', label: 'Troop Rune Energy Crystal', value: 3000 }], tips: [GET_TIP], note: MATERIAL_NOTE },
  { code: 8, id: 'totem', name: 'Get Totem Materials', short: 'Totem Materials', kind: 'values', first: 3, ...GET, items: materials('Totem', 'Totem', [15000, 60000, 300000]), tips: [GET_TIP], note: MATERIAL_NOTE },
  { code: 9, id: 'holystone', name: 'Get Holystone Materials', short: 'Holystone Materials', kind: 'values', first: 3, ...GET, items: materials('Holystone', 'Holystone', [20000, 100000, 500000]), tips: [GET_TIP], note: MATERIAL_NOTE },
  { code: 10, id: 'shards', name: 'Get Hero Shard', short: 'Hero Shards', group: 'Materials and shards', kind: 'values', first: 3, ask: 'What you can collect', hint: "Count the shards you'll get after accepting the quest.", items: SHARDS.map(([s, value]) => ({ key: `h${s}`, label: `${s}★ hero shard`, value })), tips: ['Accept the quest first, then claim your hero shard rewards.', 'For the 1,000,000 quest you need 50 5★ shards or 125 4★ shards.'], note: 'Shard values are from Puzzles & Survival, and they match the amounts in the player guide. Tap ⓘ on the quest in-game if you want to check.' },
  { code: 11, id: 'troops', name: 'Improve Troop Power', short: 'Troop Power', group: 'Power and speedups', kind: 'values', first: 5, ask: "Troops you'll train", hint: 'Every troop type gives the same power at the same tier.', items: TIER_POWER.map((value, i) => ({ key: `t${i + 1}`, label: `T${i + 1} troops`, value })).reverse(), note: 'Counts newly trained troops at their full power.', tips: ['Some players train a lower tier early and promote it during the quest. It is not confirmed how much that counts, so try a small batch first.'] },
  { code: 12, id: 'research-power', name: 'Improve Research Power', short: 'Research Power', group: 'Power and speedups', kind: 'count', unit: 'power', ask: DONE, tips: ["Compare the power it needs with the speedups it costs. A big project can finish it in one go."] },
  { code: 13, id: 'building-power', name: 'Improve Building Power', short: 'Building Power', group: 'Power and speedups', kind: 'count', unit: 'power', ask: DONE, tips: ['Match it to an upgrade you already planned.'] },
  { code: 14, id: 'research', name: 'Research', short: 'Research', group: 'Power and speedups', kind: 'count', ask: DONE },
  { code: 15, id: 'speedup', name: 'Speedup (Build/Tech/Training/Healing)', short: 'Speedups', group: 'Power and speedups', kind: 'values', first: 4, ask: 'Your speedups', hint: 'Build, Tech, Training and Healing speedups.', items: [['24-hour', 1440], ['3-hour', 180], ['60-minute', 60], ['5-minute', 5], ['30-minute', 30], ['10-minute', 10], ['1-minute', 1]].map(([label, value]) => ({ key: `m${value}`, label: String(label), value: Number(value) })), note: "Whether Universal Speedups count isn't recorded yet." },
  { code: 16, id: 'stamina', name: 'Consume Stamina', short: 'Stamina', group: 'Spend', kind: 'count', unit: 'stamina', ask: DONE, tips: [SAVED_TIP] },
  { code: 17, id: 'ap', name: 'Consume AP', short: 'AP', group: 'Spend', kind: 'count', unit: 'AP', ask: DONE, tips: [SAVED_TIP] },
  { code: 18, id: 'coins', name: 'Consume Alliance Coins', short: 'Alliance Coins', group: 'Spend', kind: 'count', unit: 'coins', ask: DONE },
  { code: 19, id: 'diamonds', name: 'Consume Diamond', short: 'Diamonds', group: 'Spend', kind: 'count', unit: 'Diamonds', ask: DONE },
  ...(['Food', 'Wood', 'Stone', 'Iron'] as const).map((r, i): QuestInfo => ({ code: 20 + i, id: `gather-${r.toLowerCase()}`, name: `Gather ${r}`, short: r, group: 'Gather', kind: 'trips', unit: r.toLowerCase(), ask: DONE, tips: [GATHER_TIP, 'High-level tiles run out during the event, so check you can finish in time.'] })),
  ...(['Food', 'Wood', 'Stone', 'Iron'] as const).map((r, i): QuestInfo => ({ code: 24 + i, id: `transport-${r.toLowerCase()}`, name: `Transport ${r} among allies`, short: r, group: 'Transport', kind: 'trips', unit: r.toLowerCase(), ask: DONE })),
  { code: 28, id: 'transport-any', name: 'Transport any resources among allies', short: 'Any resource', group: 'Transport', kind: 'trips', unit: 'resources', ask: DONE },
  { code: 29, id: 'packs', name: 'Buy Packs', short: 'Buy Packs', group: 'Packs and mystery', kind: 'count', unit: 'packs', ask: DONE },
  { code: 30, id: 'pack-diamonds', name: 'Gain Diamonds via Packs', short: 'Pack Diamonds', group: 'Packs and mystery', kind: 'count', unit: 'Diamonds', ask: DONE },
  { code: 31, id: 'mystery', name: 'Random Quest', short: 'Random Quest', group: 'Packs and mystery', kind: 'mystery', ask: '', note: 'It only shows what it asks for after you accept it.' },
];
export const GROUP_ORDER: QuestGroup[] = ['Activities', 'Materials and shards', 'Power and speedups', 'Spend', 'Gather', 'Transport', 'Packs and mystery'];

/** Time limits seen on in-game quest cards (screenshots in the Showdown guides), as `id:need:points`. */
export const QUEST_HOURS: Record<string, number> = {
  'gear:200000:120': 12, 'gear:800000:176': 30, 'rune:400000:113': 24, 'rune:200000:80': 18, 'speedup:480:240': 96,
  'dens:1:76': 12, 'market:12:100': 72, 'arena:2:60': 12, 'stamina:1000:136': 96, 'diamonds:50000:169': 4,
};

/**
 * Time limits from the sister game Puzzles & Survival, only where its amount and points are the same as here. Nine of the
 * ten limits seen on in-game cards here are in its list too, all with the same time. Kept apart and labelled in the app.
 */
export const SISTER_HOURS: Record<string, number> = {
  'help:35:85': 48, 'help:35:127': 24, 'help:35:150': 24, 'help:50:180': 48, 'help:75:210': 72, 'help:100:164': 96,
  'market:8:122': 24, 'market:32:175': 96, 'market:10:150': 24, 'market:12:180': 48, 'market:15:210': 72,
  ...Object.fromEntries(['gear', 'rune', 'totem', 'holystone'].flatMap((q) => [[`${q}:200000:80`, 18], [`${q}:200000:120`, 12], [`${q}:400000:113`, 24], [`${q}:800000:176`, 30]])),
  'shards:120000:120': 12, 'shards:240000:113': 24, 'shards:480000:176': 30, 'shards:1000000:240': 96,
  ...Object.fromEntries(([['food', 1], ['wood', 1], ['stone', 5], ['iron', 20]] as const).flatMap(([r, d]) => ([[1200000, 89, 6], [2400000, 106, 11], [4800000, 138, 22], [7200000, 143, 72], [7200000, 172, 33]] as const).map(([n, p, h]) => [`gather-${r}:${n / d}:${p}`, h]))),
  'transport-any:12000000:63': 6, 'transport-any:36000000:110': 12, 'speedup:60:78': 24, 'speedup:200:121': 36, 'speedup:320:157': 48,
  'ap:450:73': 48, 'ap:900:100': 72, 'ap:1500:134': 96, 'arena:5:78': 24, 'arena:12:133': 48, 'dens:2:97': 24, 'dens:4:140': 36, 'dens:6:184': 48,
  'diamonds:12000:114': 2, 'diamonds:25000:132': 3, 'diamonds:100000:240': 96,
};
/** Sizes only Puzzles & Survival lists, for the two quests a Puzzles & Chaos player list also names at 180 points and up: [quest id, amount, points]. */
export const SISTER_SIZES: [string, number, number][] = [['help', 35, 150], ['help', 50, 180], ['help', 75, 210], ['market', 10, 150], ['market', 12, 180], ['market', 15, 210]];

/** The guide's "Hidden 240-point quests" that the wiki doesn't list, or lists with another amount: [quest id, amount]. */
export const GUIDE_240: [string, number][] = [['gear', 800000], ['rune', 800000], ['totem', 800000], ['holystone', 800000], ['building-power', 300000], ['troops', 3150000], ['pack-diamonds', 15000]];

const digits = (t: string) => Number(t.replace(/[^\d]/g, ''));
const TABLE = EVENT_REWARD_TABLES['alliance-showdown'] ?? [];

const timeLimit = (id: string, need: number, pts: number): { hours?: number; sister?: boolean } => {
  const k = `${id}:${need}:${pts}`;
  return QUEST_HOURS[k] ? { hours: QUEST_HOURS[k] } : SISTER_HOURS[k] ? { hours: SISTER_HOURS[k], sister: true } : {};
};
export function readQuests(lines: string[]): { quests: Quest[]; unknown: string[] } {
  const quests: Quest[] = QUEST_INFO.map((q) => ({ ...q, sizes: [] }));
  const unknown: string[] = [];
  const add = (name: string, need: number, pts: number, personal: boolean) => {
    const q = quests.find((x) => x.name === name);
    if (!q || !(pts > 0)) { unknown.push(name); return; }
    q.sizes.push({ need, pts, personal, ...timeLimit(q.id, need, pts) });
  };
  for (const line of lines) {
    const personal = /^Personal quests \((\d+) points each\): (.*)$/.exec(line);
    if (personal) {
      for (const part of personal[2]!.split(' · ')) {
        const m = /^(.*) ([\d,]+)h?$/.exec(part);
        if (m) add(m[1]!, digits(m[2]!), Number(personal[1]), true); else unknown.push(part);
      }
      continue;
    }
    const m = /^(.*?): (.*)$/.exec(line);
    if (!m) { unknown.push(line); continue; }
    for (const part of m[2]!.split(' · ')) {
      const s = /^([\d,?]+)h? for (\d+) pts$/.exec(part);
      if (s) add(m[1]!, digits(s[1]!), Number(s[2]), false); else unknown.push(`${m[1]}: ${part}`);
    }
  }
  for (const [id, need] of GUIDE_240) quests.find((q) => q.id === id)?.sizes.push({ need, pts: 240, personal: true, guide: true });
  for (const [id, need, pts] of SISTER_SIZES) quests.find((q) => q.id === id)?.sizes.push({ need, pts, personal: false, sisterQuest: true, ...timeLimit(id, need, pts) });
  for (const q of quests) q.sizes.sort((a, b) => a.need - b.need || a.pts - b.pts);
  return { quests: quests.filter((q) => q.sizes.length), unknown };
}
export const QUESTS = readQuests(TABLE.find((g) => g.title === 'Quest list')?.lines ?? []).quests;
export const questById = (id: unknown): Quest | undefined => QUESTS.find((q) => q.id === id);
export const questByCode = (code: unknown): Quest | undefined => QUESTS.find((q) => q.code === code);

export const LEAGUES = [
  { name: 'Novice', quests: 8, phases: 15 }, { name: 'Adept', quests: 9, phases: 20 },
  { name: 'Master', quests: 10, phases: 25 }, { name: 'Legend', quests: 11, phases: 30 },
] as const;
/** Personal points each phase needs, phase 1 first. */
export const PHASE_PERSONAL: number[] = TABLE.filter((g) => /^Phases \d+/.test(g.title))
  .flatMap((g) => g.lines.flatMap((l) => [...l.matchAll(/needs ([\d,]+) personal/g)].map((m) => digits(m[1]!))));

/** Average points per quest still to go for the top phase of your league. Undefined once you have it or have no quests left. */
export function averageNeeded(points: number, used: number, league: number): { phase: number; left: number; average: number } | undefined {
  const l = LEAGUES[league] ?? LEAGUES[0];
  const need = (PHASE_PERSONAL[l.phases - 1] ?? 0) - points;
  const left = l.quests - used;
  return need > 0 && left > 0 ? { phase: l.phases, left, average: Math.ceil(need / left) } : undefined;
}

/** The highest phase your points are enough for, and the next one up in your league. */
export function phaseFor(points: number, league: number): { phase: number; next?: { phase: number; need: number; left: number } } {
  const top = PHASE_PERSONAL.slice(0, (LEAGUES[league] ?? LEAGUES[0]).phases);
  const phase = top.filter((p) => points >= p).length;
  const need = top[phase];
  return need === undefined ? { phase } : { phase, next: { phase: phase + 1, need, left: need - points } };
}

export const MAX_OWN_POINTS = 500;
/** A quest size the list doesn't have, typed in from the card. A listed one is returned when it matches. */
export function ownSize(q: Quest, need: number | undefined, pts: number | undefined): QuestSize | undefined {
  const n = Math.round(need ?? 0); const p = Math.round(pts ?? 0);
  if (q.kind === 'mystery' || !(n > 0 && n <= 1e9) || !(p > 0 && p <= MAX_OWN_POINTS)) return undefined;
  return q.sizes.find((s) => s.need === n && s.pts === p) ?? { need: n, pts: p, personal: false, own: true };
}

const amount = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : 0);
/** Speedup quests ask for hours; the items are in minutes. */
export const needOf = (q: QuestInfo, need: number) => (q.id === 'speedup' ? need * 60 : need);

/** Total from the items typed in, what is left, and how many of any single item would finish it. */
export function valueProgress(q: QuestInfo, need: number, have: (key: string) => number | undefined): { total: number; left: number; finish: (ValueItem & { count: number })[] } {
  const total = (q.items ?? []).reduce((t, i) => t + amount(have(i.key)) * i.value, 0);
  const left = Math.max(0, needOf(q, need) - total);
  return { total, left, finish: left ? (q.items ?? []).map((i) => ({ ...i, count: Math.ceil(left / i.value) })) : [] };
}
export const tripsLeft = (left: number, load: number | undefined) => (amount(load) ? Math.ceil(left / amount(load)) : undefined);

/** Stamina for one Monster Den rally, by den level (community wiki, no stamina heroes). */
export const DEN_STAMINA = [
  { levels: '29–50', cost: 40 }, { levels: '22–28', cost: 35 }, { levels: '15–21', cost: 30 }, { levels: '8–14', cost: 25 }, { levels: '1–7', cost: 20 },
] as const;

// ---- Saved progress ----
type Saved = Record<string, number>;
export interface Finished { slot: number; quest?: Quest; pts: number; ok: boolean }
export interface Progress {
  league: number; done: Finished[]; points: number;
  active?: { quest: Quest; size: QuestSize; at: number; ends?: number };
}
const HOUR = 3_600_000;
/** The event lasts a week and comes back every fourth week, so progress older than this is from an earlier one. */
const STALE = 10 * 24 * HOUR;
export const MAX_DONE = 30;

/** Everything except the league is dropped once it belongs to an earlier Showdown. */
export const freshProgress = (s: Saved | undefined, now: number): Saved => {
  const v = s ?? {};
  if (!v.start || (now - v.start < STALE && v.start - now < 24 * HOUR)) return v;
  return v.league === undefined ? {} : { league: v.league };
};
export function readProgress(saved: Saved | undefined, now: number): Progress {
  const s = freshProgress(saved, now);
  const league = LEAGUES[s.league ?? 0] ? Math.round(s.league ?? 0) : 0;
  const done: Finished[] = [];
  for (let slot = 0; slot < MAX_DONE; slot++) {
    const v = s[`r${slot}`];
    if (v === undefined) continue;
    // code * 1000 + points; a quest that was not finished is saved with 0 points.
    const pts = Math.abs(v) % 1000;
    done.push({ slot, quest: questByCode(Math.floor(Math.abs(v) / 1000)), pts, ok: pts > 0 });
  }
  const quest = questByCode(s.q);
  const size = quest && (quest.sizes.find((x) => x.need === s.need && x.pts === s.pts) ?? ownSize(quest, s.need, s.pts));
  return {
    league, done, points: done.reduce((t, d) => t + d.pts, 0),
    ...(quest && size && s.at ? { active: { quest, size, at: s.at, ...(size.hours ? { ends: s.at + size.hours * HOUR } : {}) } } : {}),
  };
}
const without = (s: Saved, keys: string[]) => Object.fromEntries(Object.entries(s).filter(([k]) => !keys.includes(k)));
export const setLeague = (s: Saved | undefined, league: number, now: number): Saved => ({ ...freshProgress(s, now), league });
export const takeQuest = (s: Saved | undefined, q: Quest, size: QuestSize, now: number): Saved => {
  const v = freshProgress(s, now);
  return { ...v, start: v.start ?? now, q: q.code, need: size.need, pts: size.pts, at: now };
};
/** Ends the quest you are on: finished adds its points, not finished still uses up the attempt. */
export function endQuest(s: Saved | undefined, finished: boolean, now: number): Saved {
  const v = freshProgress(s, now);
  const a = readProgress(v, now).active;
  if (!a) return v;
  let slot = 0;
  while (slot < MAX_DONE - 1 && v[`r${slot}`] !== undefined) slot++;
  return { ...without(v, ['q', 'need', 'pts', 'at']), [`r${slot}`]: a.quest.code * 1000 + (finished ? a.size.pts : 0) };
}
/** For a quest marked by mistake: it is taken off without using an attempt. */
export const dropActive = (s: Saved | undefined, now: number): Saved => without(freshProgress(s, now), ['q', 'need', 'pts', 'at']);
export const removeDone = (s: Saved | undefined, slot: number, now: number): Saved => without(freshProgress(s, now), [`r${slot}`]);
export const startOver = (s: Saved | undefined): Saved => (s?.league === undefined ? {} : { league: s.league });
/** The amounts typed for one quest, saved as `questId.key`. */
export const clearHave = (have: Saved | undefined, id: string): Saved => Object.fromEntries(Object.entries(have ?? {}).filter(([k]) => !k.startsWith(`${id}.`)));
