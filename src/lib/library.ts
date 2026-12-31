/**
 * The Codex Library: joins guides with their library metadata and provides search, filters, series,
 * recommendations and recognition. Pure (no React Native imports) so scripts/test-library.ts can run it in Node.
 * Guide content is only read, never changed.
 */
import type { Guide, GuideBlock } from '@/types/game';
import type { GuideAuthor, GuideMeta, GuideSeries, GuideSubject, GuideTopic, RecognitionTitle, ToolLink } from '@/types/library';
import { guides } from '@/data/seed/guides';
import { authors } from '@/data/library/authors';
import { guideMeta } from '@/data/library/meta';
import { featuredExclude, featuredPins, series, subjects, topics } from '@/data/library/topics';
import { normalize } from '@/lib/fuzzy';

// ---------------------------------------------------------------- personal library (saved per profile)

export interface LibraryProgress {
  /** Section index last on screen. */
  s: number;
  /** Percent of the guide scrolled through (0–100). */
  p: number;
  /** Last opened (ms). */
  t: number;
  /** Marked as read. */
  done?: boolean;
  /** Content version seen when last opened, for the Updated badge. */
  v?: number;
}
export interface PersonalCollection { name: string; ids: string[]; t: number }
export interface GuideNote { g: string; s?: number; text: string; t: number }
export type Appreciation = 'thanks' | 'learnt' | 'improved' | 'later';
export const APPRECIATIONS: { id: Appreciation; label: string }[] = [
  { id: 'thanks', label: 'Thank the author' },
  { id: 'learnt', label: 'I learnt something' },
  { id: 'improved', label: 'Helped me improve' },
  { id: 'later', label: 'Saved for later' },
];

export interface LibraryState {
  bookmarks: Record<string, number>;
  progress: Record<string, LibraryProgress>;
  /** Bookmarked sections: "<guideId>#<sectionIndex>" → time saved. */
  sections: Record<string, number>;
  authors: Record<string, number>;
  collections: Record<string, PersonalCollection>;
  notes: Record<string, GuideNote>;
  /** Appreciation kept on this profile (not sent anywhere). */
  thanks: Record<string, Appreciation[]>;
  /** Recommendations the player dismissed: guide id → time. */
  dismissed: Record<string, number>;
}
export const EMPTY_LIBRARY: LibraryState = { bookmarks: {}, progress: {}, sections: {}, authors: {}, collections: {}, notes: {}, thanks: {}, dismissed: {} };
/** Device-only display choices. */
export interface LibraryPrefs { view: 'shelf' | 'list'; textScale: number }
export const DEFAULT_LIBRARY_PREFS: LibraryPrefs = { view: 'shelf', textScale: 1 };

/** Storage limits so the saved profile never grows without bound. */
export const LIBRARY_LIMITS = { progress: 300, notes: 500, noteText: 2000, collections: 50, collectionName: 60, collectionSize: 200, sections: 500, dismissed: 300 } as const;

/** Keeps the newest `max` entries of a map by their time. */
export function pruneByTime<T>(m: Record<string, T>, max: number, time: (v: T) => number): Record<string, T> {
  const keys = Object.keys(m);
  if (keys.length <= max) return m;
  const keep = keys.sort((a, b) => time(m[b]!) - time(m[a]!)).slice(0, max);
  return Object.fromEntries(keep.map((k) => [k, m[k]!]));
}

/** Fills missing parts of saved library data (older saves and backups have none). */
export function withLibraryDefaults(v: Partial<LibraryState> | undefined | null): LibraryState {
  return { ...EMPTY_LIBRARY, ...(v ?? {}) };
}

// ---------------------------------------------------------------- catalogue

export interface LibEntry {
  guide: Guide;
  meta: GuideMeta;
  author: GuideAuthor;
  topics: GuideTopic[];
  subjects: GuideSubject[];
  series?: GuideSeries;
  /** 1-based part number in its series. */
  part?: number;
  words: number;
  minutes: number;
  community: boolean;
  /** Lower-cased search text: title, summary, author, topics, keywords and the guide's own words. */
  hay: string;
  /** Title-only search text. */
  titleHay: string;
}

/** Every bit of readable text in a block, in order. */
export function blockText(b: GuideBlock): string {
  if ('p' in b) return b.p;
  if ('h' in b) return b.h;
  if ('label' in b) return b.label;
  if ('formula' in b) return b.formula;
  if ('note' in b) return `${b.title ?? ''} ${b.note}`;
  if ('img' in b) return b.caption;
  if ('ol' in b) return b.ol.join(' ');
  if ('ul' in b) return b.ul.join(' ');
  if ('table' in b) return b.table.map((r) => r.join(' ')).join(' ');
  return '';
}

/** All of a guide's own text (headings, points and blocks). */
export function guideText(g: Guide): string {
  return g.sections.map((s) => [s.heading, ...s.points, ...(s.blocks ?? []).map(blockText)].join(' ')).join(' ');
}

/** Reading time at 220 words a minute, at least 1. Pictures add a little time each. */
export function readingMinutes(words: number, images: number): number {
  return Math.max(1, Math.round(words / 220 + images * 0.1));
}

export function countImages(g: Guide): number {
  return g.sections.reduce((n, s) => n + (s.blocks ?? []).filter((b) => 'img' in b).length, 0);
}

export interface Catalogue {
  entries: LibEntry[];
  byId: Map<string, LibEntry>;
  authors: GuideAuthor[];
  authorById: Map<string, GuideAuthor>;
  topics: GuideTopic[];
  subjects: GuideSubject[];
  series: GuideSeries[];
  /** Guides with no metadata record (shown under Game Mechanics and flagged by the tests). */
  unlisted: string[];
}

const FALLBACK_TOPIC = 'mechanics';

export function buildCatalogue(src: { guides: Guide[]; meta: GuideMeta[]; authors: GuideAuthor[]; topics: GuideTopic[]; subjects: GuideSubject[]; series: GuideSeries[] }): Catalogue {
  const metaById = new Map(src.meta.map((m) => [m.id, m]));
  const authorById = new Map(src.authors.map((a) => [a.id, a]));
  const topicById = new Map(src.topics.map((t) => [t.id, t]));
  const subjectById = new Map(src.subjects.map((s) => [s.id, s]));
  const house = src.authors.find((a) => a.kind === 'house')!;
  const unlisted: string[] = [];
  const entries = src.guides.map((g): LibEntry => {
    let meta = metaById.get(g.id);
    if (!meta) { unlisted.push(g.id); meta = { id: g.id, authorId: g.doc ? '' : house.id, topics: [FALLBACK_TOPIC], added: '' }; }
    // A guide whose author has no record still shows its own credited name.
    const author = authorById.get(meta.authorId) ?? (g.doc ? { id: `unknown-${g.id}`, name: g.doc.author, kind: 'community' as const, source: 'Guide credits.' } : house);
    const ts = meta.topics.map((t) => topicById.get(t)).filter((t): t is GuideTopic => !!t);
    const ser = meta.series ? src.series.find((s) => s.id === meta!.series) : undefined;
    const text = guideText(g);
    const words = text.split(/\s+/).filter(Boolean).length;
    const tsFinal = ts.length ? ts : [topicById.get(FALLBACK_TOPIC)!];
    const subs = (meta.subjects ?? []).map((s) => subjectById.get(s)).filter((s): s is GuideSubject => !!s);
    return {
      guide: g, meta, author, topics: tsFinal, subjects: subs, series: ser,
      part: ser ? ser.parts.indexOf(g.id) + 1 || undefined : undefined,
      words, minutes: readingMinutes(words, countImages(g)), community: author.kind === 'community',
      titleHay: normalize(`${g.title} ${g.doc?.subtitle ?? ''}`),
      hay: normalize([g.title, g.summary, g.doc?.subtitle, g.doc?.tagline, author.name, ...(author.aliases ?? []), ...tsFinal.map((t) => t.title), ...subs.map((s) => s.title), ser?.title, ...(meta.keywords ?? []), text].filter(Boolean).join(' ')),
    };
  });
  const used = new Set(entries.flatMap((e) => e.topics.map((t) => t.id)));
  const usedAuthors = new Set(entries.map((e) => e.author.id));
  return {
    entries, byId: new Map(entries.map((e) => [e.guide.id, e])),
    authors: src.authors.filter((a) => usedAuthors.has(a.id)), authorById,
    topics: src.topics.filter((t) => used.has(t.id)), subjects: src.subjects, series: src.series, unlisted,
  };
}

let cached: Catalogue | null = null;
/** The app's library, built once. */
export function catalogue(): Catalogue {
  return (cached ??= buildCatalogue({ guides, meta: guideMeta, authors, topics, subjects, series }));
}

// ---------------------------------------------------------------- search, filters, sorting

const SEARCH_ALIASES: Record<string, string> = { rss: 'resources', exp: 'experience', xp: 'experience', gear: 'equipment', ac: 'alliance', sd: 'showdown', ars: 'arms race', rar: 'royal arms race', r4: 'r4', r5: 'r5' };

function near(a: string, b: string): boolean {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

/** 0 = no match; higher = better. Every word must match (exactly, as a prefix, or within one letter). */
export function scoreEntry(e: LibEntry, query: string): number {
  const q = normalize(query);
  if (!q) return 1;
  const words = q.split(' ').map((w) => SEARCH_ALIASES[w] ?? w);
  if (e.titleHay === q) return 100;
  if (e.titleHay.startsWith(q)) return 85;
  if (e.titleHay.includes(q)) return 70;
  const author = normalize(e.author.name);
  if (author.includes(q)) return 65;
  let sc = 0;
  const hayWords = new Set(e.hay.split(' '));
  for (const w of words) {
    if (e.titleHay.includes(w)) sc += 12;
    else if (e.hay.includes(w)) sc += 6;
    else if (w.length >= 4 && [...hayWords].some((x) => near(w, x.slice(0, w.length + 1)) || near(w, x))) sc += 3;
    else return 0;
  }
  return Math.min(60, sc);
}

export interface LibraryFilters {
  topic?: string;
  author?: string;
  subject?: string;
  audience?: string;
  playstyle?: string;
  series?: boolean;
  community?: boolean;
  /** Personal states. */
  state?: 'bookmarked' | 'unread' | 'reading' | 'completed' | 'updated';
}
export type LibrarySort = 'relevance' | 'title' | 'updated' | 'added' | 'author';
export const SORT_LABELS: Record<LibrarySort, string> = { relevance: 'Relevance', title: 'Title A–Z', updated: 'Recently updated', added: 'Recently added', author: 'Author' };

/** Date of the last genuine content change, or the day it was added. */
export const updatedDate = (e: LibEntry): string => e.meta.contentUpdated ?? e.meta.added;
export const contentVersion = (e: LibEntry): number => e.meta.contentVersion ?? 1;

/** Reading state of one guide for this profile. */
export function readState(e: LibEntry, lib: LibraryState): 'unread' | 'reading' | 'completed' {
  const p = lib.progress[e.guide.id];
  if (!p) return 'unread';
  return p.done ? 'completed' : 'reading';
}

/** True when the author changed the guide after this profile last opened it. */
export function isUpdatedSince(e: LibEntry, lib: LibraryState): boolean {
  const p = lib.progress[e.guide.id];
  const known = p?.v ?? (lib.bookmarks[e.guide.id] ? 1 : undefined);
  return known !== undefined && contentVersion(e) > known;
}

export function filterEntries(list: LibEntry[], f: LibraryFilters, lib: LibraryState): LibEntry[] {
  return list.filter((e) => {
    if (f.topic && !e.topics.some((t) => t.id === f.topic)) return false;
    if (f.author && e.author.id !== f.author) return false;
    if (f.subject && !e.subjects.some((s) => s.id === f.subject)) return false;
    if (f.audience && e.meta.audience !== f.audience) return false;
    if (f.playstyle && e.meta.playstyle !== f.playstyle) return false;
    if (f.series && !e.series) return false;
    if (f.community && !e.community) return false;
    if (f.state === 'bookmarked' && !lib.bookmarks[e.guide.id]) return false;
    if (f.state === 'updated' && !isUpdatedSince(e, lib)) return false;
    if (f.state && ['unread', 'reading', 'completed'].includes(f.state) && readState(e, lib) !== f.state) return false;
    return true;
  });
}

export function searchLibrary(list: LibEntry[], query: string, f: LibraryFilters, sort: LibrarySort, lib: LibraryState): LibEntry[] {
  const scored = filterEntries(list, f, lib).map((e) => ({ e, s: scoreEntry(e, query) })).filter((x) => x.s > 0);
  const byTitle = (a: LibEntry, b: LibEntry) => a.guide.title.localeCompare(b.guide.title);
  const cmp: Record<LibrarySort, (a: { e: LibEntry; s: number }, b: { e: LibEntry; s: number }) => number> = {
    relevance: (a, b) => b.s - a.s || byTitle(a.e, b.e),
    title: (a, b) => byTitle(a.e, b.e),
    updated: (a, b) => updatedDate(b.e).localeCompare(updatedDate(a.e)) || byTitle(a.e, b.e),
    added: (a, b) => b.e.meta.added.localeCompare(a.e.meta.added) || byTitle(a.e, b.e),
    author: (a, b) => a.e.author.name.localeCompare(b.e.author.name) || (a.e.part ?? 0) - (b.e.part ?? 0) || byTitle(a.e, b.e),
  };
  return scored.sort(cmp[sort]).map((x) => x.e);
}

/** Filters that actually have guides behind them, so no empty filter is ever offered. */
export function availableFilters(list: LibEntry[]) {
  return {
    audience: [...new Set(list.map((e) => e.meta.audience).filter(Boolean))] as string[],
    playstyle: [...new Set(list.map((e) => e.meta.playstyle).filter(Boolean))] as string[],
    series: list.some((e) => e.series),
  };
}
export const AUDIENCE_LABELS: Record<string, string> = { beginner: 'Beginner-friendly' };
export const PLAYSTYLE_LABELS: Record<string, string> = { 'low-spend': 'Low-spend friendly' };

// ---------------------------------------------------------------- collections, authors and series

export interface SubjectCollection { subject: GuideSubject; entries: LibEntry[]; byAuthor: { author: GuideAuthor; entries: LibEntry[] }[] }

/** Groups guides by author, keeping series order inside each author and authors alphabetical. */
export function groupByAuthor(list: LibEntry[]): { author: GuideAuthor; entries: LibEntry[] }[] {
  const m = new Map<string, { author: GuideAuthor; entries: LibEntry[] }>();
  for (const e of list) (m.get(e.author.id) ?? m.set(e.author.id, { author: e.author, entries: [] }).get(e.author.id)!).entries.push(e);
  return [...m.values()]
    .map((g) => ({ ...g, entries: [...g.entries].sort((a, b) => (a.series?.id ?? '').localeCompare(b.series?.id ?? '') || (a.part ?? 0) - (b.part ?? 0) || a.guide.title.localeCompare(b.guide.title)) }))
    .sort((a, b) => Number(b.author.kind === 'community') - Number(a.author.kind === 'community') || a.author.name.localeCompare(b.author.name));
}

/** Subjects with two or more independent guides. */
export function subjectCollections(c: Catalogue = catalogue()): SubjectCollection[] {
  return c.subjects.map((subject) => {
    const entries = c.entries.filter((e) => e.subjects.some((s) => s.id === subject.id));
    return { subject, entries, byAuthor: groupByAuthor(entries) };
  }).filter((x) => x.entries.length >= 2);
}

export function authorEntries(authorId: string, c: Catalogue = catalogue()): LibEntry[] {
  return c.entries.filter((e) => e.author.id === authorId);
}

export interface SeriesProgress { series: GuideSeries; entries: LibEntry[]; done: number; current?: LibEntry; next?: LibEntry }
export function seriesProgress(s: GuideSeries, lib: LibraryState, c: Catalogue = catalogue()): SeriesProgress {
  const entries = s.parts.map((id) => c.byId.get(id)).filter((e): e is LibEntry => !!e);
  const done = entries.filter((e) => lib.progress[e.guide.id]?.done).length;
  const current = entries.find((e) => lib.progress[e.guide.id] && !lib.progress[e.guide.id]!.done);
  const next = current ?? entries.find((e) => !lib.progress[e.guide.id]?.done);
  return { series: s, entries, done, current, next };
}

export function seriesNeighbours(e: LibEntry, c: Catalogue = catalogue()): { prev?: LibEntry; next?: LibEntry } {
  if (!e.series || !e.part) return {};
  const at = (i: number) => (e.series!.parts[i] ? c.byId.get(e.series!.parts[i]!) : undefined);
  return { prev: at(e.part - 2), next: at(e.part) };
}

/** Other authors' guides on the same subjects (or main topic when there is no subject). Never the same author. */
export function otherPerspectives(e: LibEntry, c: Catalogue = catalogue(), max = 4): LibEntry[] {
  const subs = new Set(e.subjects.map((s) => s.id));
  const pool = c.entries.filter((x) => x.author.id !== e.author.id && x.guide.id !== e.guide.id);
  const bySubject = pool.filter((x) => x.subjects.some((s) => subs.has(s.id)));
  return fairPick(bySubject, max);
}

/** Up to `max` guides, taking one per author in turn so no author dominates. */
export function fairPick(list: LibEntry[], max: number): LibEntry[] {
  const groups = groupByAuthor(list).map((g) => [...g.entries]);
  const out: LibEntry[] = [];
  while (out.length < max && groups.some((g) => g.length)) for (const g of groups) { const x = g.shift(); if (x && out.length < max) out.push(x); }
  return out;
}

// ---------------------------------------------------------------- Discover

/** Day number (UTC) used for fair daily rotation. */
export const dayNumber = (d: Date) => Math.floor(d.getTime() / 86_400_000);

/** Featured guides: editorial pins first, then a daily rotation that cycles through community authors in turn,
 *  and through each author's guides, so every author and guide gets the same time on Discover. */
export function featured(d: Date, count = 3, c: Catalogue = catalogue()): LibEntry[] {
  const pinned = featuredPins.map((id) => c.byId.get(id)).filter((e): e is LibEntry => !!e);
  const pool = c.entries.filter((e) => e.community && !featuredExclude.includes(e.guide.id) && !featuredPins.includes(e.guide.id));
  const groups = groupByAuthor(pool);
  if (!groups.length) return pinned.slice(0, count);
  const day = dayNumber(d);
  const out = [...pinned];
  for (let i = 0; out.length < count && i < groups.length; i++) {
    const g = groups[(day + i) % groups.length]!;
    const turn = Math.floor((day + i) / groups.length);
    out.push(g.entries[turn % g.entries.length]!);
  }
  return out.slice(0, count);
}

/** Community authors in a daily rotating order (no ranking). */
export function rotatedAuthors(d: Date, c: Catalogue = catalogue()): GuideAuthor[] {
  const list = c.authors.filter((a) => a.kind === 'community').sort((a, b) => a.name.localeCompare(b.name));
  if (!list.length) return [];
  const k = dayNumber(d) % list.length;
  return [...list.slice(k), ...list.slice(0, k)];
}

export function continueReading(lib: LibraryState, c: Catalogue = catalogue()): { entry: LibEntry; progress: LibraryProgress }[] {
  return Object.entries(lib.progress)
    .filter(([, p]) => !p.done)
    .sort((a, b) => b[1].t - a[1].t)
    .map(([id, progress]) => ({ entry: c.byId.get(id)!, progress }))
    .filter((x) => !!x.entry);
}

/** Guides added on the most recent day(s) with additions, newest first. Empty when no dates are known. */
export function recentlyAdded(c: Catalogue = catalogue(), max = 8): LibEntry[] {
  return c.entries.filter((e) => e.meta.added).sort((a, b) => b.meta.added.localeCompare(a.meta.added) || a.guide.title.localeCompare(b.guide.title)).slice(0, max);
}

/** Only guides whose author content genuinely changed after it was added. */
export function recentlyUpdated(c: Catalogue = catalogue(), max = 8): LibEntry[] {
  return c.entries.filter((e) => e.meta.contentUpdated && e.meta.contentUpdated > e.meta.added).sort((a, b) => b.meta.contentUpdated!.localeCompare(a.meta.contentUpdated!)).slice(0, max);
}

// ---------------------------------------------------------------- recommendations

export interface Recommendation { entry: LibEntry; why: string; rule: string }
export interface RecommendInput {
  lib: LibraryState;
  /** Event ids running now or starting soon, with a short phrase ("starts in 2 days"). */
  upcoming: { id: string; name: string; when: string }[];
  citadelFrom?: number;
  citadelLevelSet?: boolean;
  citadelGoal?: boolean;
  realmAgeWeeks?: number;
  troopFocus?: string;
  equipGoals?: number;
  farmCastles?: number;
  hives?: number;
  rosterSize?: number;
}

/** Rule-based suggestions with a reason each. Skips completed (unless updated since) and dismissed guides;
 *  authors are taken in turn so the list is shared fairly. Nothing is assumed about data the player hasn't entered. */
export function recommend(inp: RecommendInput, max = 6, c: Catalogue = catalogue()): Recommendation[] {
  const { lib } = inp;
  const ok = (e: LibEntry) => !lib.dismissed[e.guide.id] && (readState(e, lib) !== 'completed' || isUpdatedSince(e, lib)) && e.guide.id !== 'bag-items';
  const out: Recommendation[] = [];
  const seen = new Set<string>();
  const push = (list: LibEntry[], why: string, rule: string) => {
    for (const e of list) if (ok(e) && !seen.has(e.guide.id)) { seen.add(e.guide.id); out.push({ entry: e, why, rule }); }
  };
  for (const ev of inp.upcoming) push(c.entries.filter((e) => e.meta.events?.includes(ev.id)), `Because ${ev.name} ${ev.when}`, 'event');
  const newAccount = (inp.citadelLevelSet && (inp.citadelFrom ?? 99) < 20) || (inp.realmAgeWeeks !== undefined && inp.realmAgeWeeks > 0 && inp.realmAgeWeeks <= 8);
  if (newAccount) push(c.entries.filter((e) => e.meta.audience === 'beginner' || e.topics[0]?.id === 'getting-started'), inp.citadelLevelSet && (inp.citadelFrom ?? 99) < 20 ? `Suggested for Citadel ${inp.citadelFrom}` : 'Suggested for a newer realm', 'new');
  if (inp.troopFocus && inp.troopFocus !== 'All') push(c.entries.filter((e) => e.subjects.some((s) => s.id === 'heroes-and-teams') || e.meta.tools?.includes('march')), `Based on your ${inp.troopFocus} focus`, 'focus');
  if ((inp.equipGoals ?? 0) > 0) push(c.entries.filter((e) => e.topics.some((t) => t.id === 'equipment')), 'Relevant to your equipment goals', 'equipment');
  if (inp.citadelGoal) push(c.entries.filter((e) => e.topics.some((t) => t.id === 'castle')), 'Relevant to your Citadel upgrade goal', 'citadel');
  if ((inp.farmCastles ?? 0) > 0) push(c.entries.filter((e) => e.topics.some((t) => t.id === 'farming')), 'You have farm castles saved', 'farm');
  if ((inp.hives ?? 0) > 0) push(c.entries.filter((e) => e.topics.some((t) => t.id === 'hive')), 'You have a hive plan saved', 'hive');
  for (const aid of Object.keys(lib.authors)) { const a = c.authorById.get(aid); if (a) push(c.entries.filter((e) => e.author.id === aid && readState(e, lib) === 'unread'), `More from ${a.name}, an author you saved`, 'author'); }
  const readTopics = Object.keys(lib.progress).map((id) => c.byId.get(id)).filter((e): e is LibEntry => !!e);
  for (const r of readTopics.slice(0, 5)) push(c.entries.filter((e) => e.guide.id !== r.guide.id && readState(e, lib) === 'unread' && e.subjects.some((s) => r.subjects.some((x) => x.id === s.id))), `Because you read ${r.guide.title}`, 'read');
  // Fair share: one per author in turn, keeping each author's best reason first.
  const byAuthor = new Map<string, Recommendation[]>();
  for (const r of out) (byAuthor.get(r.entry.author.id) ?? byAuthor.set(r.entry.author.id, []).get(r.entry.author.id)!).push(r);
  const lanes = [...byAuthor.values()];
  const fair: Recommendation[] = [];
  while (fair.length < max && lanes.some((l) => l.length)) for (const l of lanes) { const x = l.shift(); if (x && fair.length < max) fair.push(x); }
  return fair;
}

// ---------------------------------------------------------------- Hall of Scribes

export interface Recognition { title: RecognitionTitle; why: string }

/** Titles worked out from the guides in the library, plus any given by hand. No rankings. */
export function recognition(a: GuideAuthor, c: Catalogue = catalogue(), libraryOpened = '2026-12-16'): Recognition[] {
  if (a.kind !== 'community' || a.hideRecognition) return [];
  const list = authorEntries(a.id, c);
  if (!list.length) return [];
  const out: Recognition[] = [{ title: 'Community Scribe', why: `${list.length} guide${list.length === 1 ? '' : 's'} published in Frozen Codex` }];
  const days = new Set(list.map((e) => e.meta.added).filter(Boolean));
  if (days.size >= 2) out.push({ title: 'Returning Author', why: `Guides added on ${days.size} different days` });
  const ser = c.series.filter((s) => s.authorId === a.id);
  if (ser.length) out.push({ title: 'Series Author', why: `Wrote the ${ser.map((s) => s.title).join(', ')} series` });
  if (list.some((e) => e.meta.added && e.meta.added <= libraryOpened)) out.push({ title: 'Founding Contributor', why: 'Published before The Codex Library opened' });
  for (const t of a.extraTitles ?? []) if (!out.some((x) => x.title === t)) out.push({ title: t, why: 'Recognised by Frozen Codex' });
  return out;
}

export function authorTopics(authorId: string, c: Catalogue = catalogue()): GuideTopic[] {
  const ids = new Set(authorEntries(authorId, c).flatMap((e) => e.topics.map((t) => t.id)));
  return c.topics.filter((t) => ids.has(t.id));
}

// ---------------------------------------------------------------- links

export const GUIDE_HREF = (id: string, extra = '') => `/tools/guides?view=Guides&guide=${encodeURIComponent(id)}${extra}`;
export const AUTHOR_HREF = (id: string) => `/tools/guides?view=Guides&author=${encodeURIComponent(id)}`;
export const TOPIC_HREF = (id: string) => `/tools/guides?view=Guides&topic=${encodeURIComponent(id)}`;
export const SUBJECT_HREF = (id: string) => `/tools/guides?view=Guides&collection=${encodeURIComponent(id)}`;
export const SERIES_HREF = (id: string) => `/tools/guides?view=Guides&series=${encodeURIComponent(id)}`;
export const WEBSITE = 'https://frozen-codex.pages.dev';

/** Frozen Codex tools a guide can link to. Every href is an existing screen. */
export const TOOL_LINKS: Record<ToolLink, { label: string; sub: string; href: string }> = {
  events: { label: 'Event calendar', sub: 'Upcoming event dates', href: '/events' },
  itemScoring: { label: 'Where items score', sub: 'Which event days give points for an item', href: '/tools/item-scoring' },
  showdown: { label: 'Showdown Helper', sub: 'What your quest needs, and your points', href: '/tools/showdown' },
  itemExpiry: { label: 'Items that expire', sub: 'Event currencies to spend or keep', href: '/tools/item-expiry' },
  march: { label: 'March planner', sub: 'Recommended march from your heroes', href: '/tools/march' },
  compare: { label: 'Compare heroes', sub: 'Two heroes side by side', href: '/tools/compare' },
  heroes: { label: 'My Heroes', sub: 'The heroes you own', href: '/tools/roster-setup' },
  equipment: { label: 'Equipment', sub: 'Gear, runes, totems and holystones', href: '/progression?view=Equipment' },
  citadel: { label: 'Citadel Planner', sub: 'What your next level needs', href: '/tools/citadel' },
  buildings: { label: 'Buildings', sub: 'Levels and what to build next', href: '/tools/buildings' },
  training: { label: 'Troop training', sub: 'Cost and time to train troops', href: '/tools/training' },
  hive: { label: 'Hive Planner', sub: 'Plan your alliance hive', href: '/tools/hive' },
  allianceMail: { label: 'Alliance mail', sub: 'Ready-made messages', href: '/tools/alliance-mail' },
  bonuses: { label: 'Time calculator', sub: 'Times with your speed bonuses', href: '/tools/bonuses' },
  settings: { label: 'Settings', sub: 'Backup and restore', href: '/tools/settings' },
  'shop:alliance': { label: 'Alliance Shop', sub: 'Shop advisor', href: '/tools/guides?view=Shops&shop=alliance' },
  gifts: { label: 'Gift Codes', sub: 'Copy and redeem codes', href: '/tools/gift-codes' },
};

/** Guides about an event (for event pages). */
export function guidesForEvent(eventId: string, c: Catalogue = catalogue()): LibEntry[] {
  return c.entries.filter((e) => e.meta.events?.includes(eventId));
}
/** Guides that link to a tool (for tool screens). */
export function guidesForTool(tool: ToolLink, c: Catalogue = catalogue()): LibEntry[] {
  return c.entries.filter((e) => e.meta.tools?.includes(tool));
}

/** Short date for display: "16 Dec 2026". Empty for unknown dates. */
export function shortDate(iso: string | undefined): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m! - 1]} ${y}`;
}

/** Initials for an author emblem: "K302 [EGM] XA" → "XA", "PixelKing" → "PK". */
export function initials(name: string): string {
  const words = name.replace(/\[[^\]]*\]/g, ' ').split(/\s+/).filter((w) => w && !/^K\d+$/i.test(w));
  const w = words.length ? words : [name];
  if (w.length === 1) { const caps = w[0]!.match(/[A-Z]/g); return (caps && caps.length >= 2 ? caps.slice(0, 2).join('') : w[0]!.slice(0, 2)).toUpperCase(); }
  return (w[0]![0]! + w[w.length - 1]![0]!).toUpperCase();
}
