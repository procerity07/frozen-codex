/** One search over everything in the app (pure, testable in Node). */
import type { GameEvent, Hero, Shop, SophiaQuestion } from '@/types/game';
import { heroCurios, heroes, shops, sophiaQuestions } from '@/data/seed';
import { AUTHOR_HREF, GUIDE_HREF, SUBJECT_HREF, TOPIC_HREF, catalogue, subjectCollections } from '@/lib/library';

export type ResultKind = 'Tool' | 'Hero' | 'Event' | 'Curio' | 'Guide' | 'Author' | 'Topic' | 'Shop item' | "Sophia's Test";
export interface SearchResult { kind: ResultKind; title: string; detail: string; href: string; score: number }

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Common short forms players type, searched as the full words too. */
const ALIASES: Record<string, string> = { rss: 'resources', res: 'resources', xp: 'experience', exp: 'experience', gear: 'equipment', speedup: 'speed', speedups: 'speed', hq: 'citadel', vip: 'vip', calc: 'calculator', calculator: 'planner' };

/** True when a and b differ by at most one letter (added, removed, changed or two swapped). */
function nearly(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) // one letter changed
    || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) // one letter added or missing
    || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)); // two letters swapped
}

function score(q: string, title: string, body: string): number {
  const t = norm(title), b = norm(body);
  if (t === q) return 100;
  if (t.startsWith(q)) return 80;
  if (t.includes(q)) return 60;
  const words = q.split(/\s+/).filter(Boolean);
  const has = (w: string, s: string) => s.includes(w) || (ALIASES[w] !== undefined && s.includes(ALIASES[w]!));
  if (words.length && words.every((w) => has(w, t) || has(w, b))) return words.every((w) => has(w, t)) ? 50 : 30;
  // Small typos: every word is within one letter of a word in the title.
  const tw = t.split(/[^a-z0-9]+/).filter(Boolean);
  if (words.length && words.every((w) => tw.some((x) => nearly(w, x)))) return 20;
  return 0;
}

/** Current records for the parts that can be updated without an app update. Anything not passed falls back to
 *  the bundled data. Curios and guides only ship with the app. */
export interface SearchSources { tools?: { label: string; sub: string; href: string; keys?: string }[]; heroes?: Pick<Hero, 'id' | 'name' | 'rarity' | 'element' | 'unitType' | 'title' | 'role'>[]; shops?: Shop[]; sophia?: SophiaQuestion[] }

/** `events` is the current event list (live data, including downloaded updates). */
export function searchEverything(query: string, events: GameEvent[], limit = 40, live: SearchSources = {}): SearchResult[] {
  const heroList = live.heroes ?? heroes;
  const shopList = live.shops ?? shops;
  const sophiaList = live.sophia ?? sophiaQuestions;
  const q = norm(query.trim());
  if (q.length < 2) return [];
  const out: SearchResult[] = [];
  const add = (r: Omit<SearchResult, 'score'>, body: string) => { const s = score(q, r.title, body); if (s) out.push({ ...r, score: s }); };
  for (const t of live.tools ?? []) add({ kind: 'Tool', title: t.label, detail: t.sub, href: t.href }, `${t.sub} ${t.keys ?? ''}`);
  for (const h of heroList) add({ kind: 'Hero', title: h.name, detail: `${h.rarity}★ ${h.element} ${h.unitType}`, href: `/hero/${h.id}` }, `${h.title} ${h.role}`);
  for (const e of events) add({ kind: 'Event', title: e.name, detail: e.cadence, href: `/event/${e.id}` }, `${e.summary} ${e.category}`);
  for (const c of heroCurios) add({ kind: 'Curio', title: c.name, detail: `${c.heroName}'s curio`, href: heroList.some((h) => h.id === c.heroId) ? `/hero/${c.heroId}` : '/heroes' }, `${c.heroName} ${c.exclusive.map((a) => a.name).join(' ')}`);
  // The Codex Library: every guide (with its author and all of its text), authors, topics and collections.
  const lib = catalogue();
  for (const e of lib.entries) add({ kind: 'Guide', title: e.guide.title, detail: `${e.author.name} · ${e.guide.summary}`, href: GUIDE_HREF(e.guide.id) }, e.hay);
  for (const a of lib.authors) add({ kind: 'Author', title: a.name, detail: a.kind === 'house' ? 'Frozen Codex guides' : `Community author · ${lib.entries.filter((e) => e.author.id === a.id).length} guides`, href: AUTHOR_HREF(a.id) }, (a.aliases ?? []).join(' '));
  for (const t of lib.topics) add({ kind: 'Topic', title: t.title, detail: `Topic · ${lib.entries.filter((e) => e.topics.some((x) => x.id === t.id)).length} guides`, href: TOPIC_HREF(t.id) }, t.blurb);
  for (const c of subjectCollections(lib)) add({ kind: 'Topic', title: c.subject.title, detail: `Collection · ${c.entries.length} guides by ${c.byAuthor.length} authors`, href: SUBJECT_HREF(c.subject.id) }, c.byAuthor.map((g) => g.author.name).join(' '));
  for (const sh of shopList) for (const it of sh.items) add({ kind: 'Shop item', title: it.name, detail: `${sh.name} · ${it.price}`, href: `/tools/guides?view=Shops&shop=${encodeURIComponent(sh.id)}` }, sh.name);
  for (const s of sophiaList) add({ kind: "Sophia's Test", title: s.answer, detail: s.question, href: `/tools/sophia?q=${encodeURIComponent(query.trim())}` }, `${s.question} ${s.keywords.join(' ')}`);
  const kindRank: Record<ResultKind, number> = { Tool: -1, Hero: 0, Event: 1, Curio: 2, Topic: 3, Author: 3, Guide: 3, 'Shop item': 4, "Sophia's Test": 5 };
  return out.sort((a, b) => b.score - a.score || kindRank[a.kind] - kindRank[b.kind] || a.title.localeCompare(b.title)).slice(0, limit);
}
