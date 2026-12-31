/**
 * The Codex Library: author protection, content integrity, metadata, search, filters, series, collections,
 * personal library, profiles, backups and sync.
 *
 * Content integrity: scripts/guide-integrity.json holds a fingerprint of every guide's content. A guide that
 * disappears, or whose content changes without its contentVersion going up in src/data/library/meta.ts, fails
 * this test. After a genuine author update: bump contentVersion (and contentUpdated), then run
 *   npx tsx scripts/test-library.ts --update
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { guides, events, shops } from '../src/data/seed';
import { authors } from '../src/data/library/authors';
import { guideMeta } from '../src/data/library/meta';
import { featuredExclude, featuredPins, series, subjects, topics } from '../src/data/library/topics';
import {
  EMPTY_LIBRARY, GUIDE_HREF, LIBRARY_LIMITS, TOOL_LINKS, authorEntries, availableFilters, buildCatalogue, catalogue, continueReading, contentVersion, dayNumber, featured,
  filterEntries, groupByAuthor, initials, isUpdatedSince, otherPerspectives, readState, recentlyUpdated, recognition, recommend, rotatedAuthors, scoreEntry, searchLibrary,
  seriesNeighbours, seriesProgress, subjectCollections, withLibraryDefaults, type LibraryState,
} from '../src/lib/library';
import * as ops from '../src/lib/libraryOps';
import { DEVICE_KEYS, PROFILE_KEYS, defaultState, useAppStore } from '../src/store/useAppStore';
import { validateBackup } from '../src/lib/backupSchema';
import { joinUnits, splitUnits } from '../src/lib/syncCore';
import { searchEverything } from '../src/lib/globalSearch';
import type { Guide } from '../src/types/game';

// The store saves through AsyncStorage, which uses window.localStorage outside the app: give Node a memory one.
const mem = new Map<string, string>();
(globalThis as { window?: unknown }).window ??= { localStorage: { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear(), key: (i: number) => [...mem.keys()][i] ?? null, get length() { return mem.size; } } };

let n = 0;
const t = (name: string, f: () => void) => { f(); n++; console.log(`ok ${name}`); };
const c = catalogue();
const ROOT = join(__dirname, '..');
const SNAP = join(__dirname, 'guide-integrity.json');
const hash = (g: Guide) => createHash('sha256').update(JSON.stringify(g)).digest('hex');
const metaById = new Map(guideMeta.map((m) => [m.id, m]));

// ---------------------------------------------------------------- integrity snapshot
if (process.argv.includes('--update')) {
  const snap = Object.fromEntries(guides.map((g) => [g.id, { hash: hash(g), version: metaById.get(g.id)?.contentVersion ?? 1, author: g.doc?.author ?? 'Frozen Codex', footer: g.doc?.footer ?? null, supportUrl: g.doc?.supportUrl ?? null }]));
  writeFileSync(SNAP, JSON.stringify(snap, null, 1) + '\n');
  console.log(`snapshot written for ${guides.length} guides`);
}
type Snap = Record<string, { hash: string; version: number; author: string; footer: string | null; supportUrl: string | null }>;
const snap: Snap = JSON.parse(readFileSync(SNAP, 'utf8'));

t('every guide in the snapshot still exists with the same id (none removed or renamed)', () => {
  const ids = new Set(guides.map((g) => g.id));
  for (const id of Object.keys(snap)) assert.ok(ids.has(id), `guide ${id} is missing`);
});
t('authored content is unchanged unless its contentVersion was raised', () => {
  for (const g of guides) {
    const s = snap[g.id];
    if (!s) continue; // a new guide: add it with --update
    if (hash(g) !== s.hash) assert.ok((metaById.get(g.id)?.contentVersion ?? 1) > s.version, `content of ${g.id} changed without a contentVersion bump`);
  }
});
t('author credits, footers and support links are intact', () => {
  for (const g of guides) {
    const s = snap[g.id]; if (!s) continue;
    assert.equal(g.doc?.author ?? 'Frozen Codex', s.author, `credit changed on ${g.id}`);
    assert.equal(g.doc?.footer ?? null, s.footer, `footer changed on ${g.id}`);
    assert.equal(g.doc?.supportUrl ?? null, s.supportUrl, `support link changed on ${g.id}`);
  }
});
t('new guides are flagged until added to the snapshot', () => {
  const missing = guides.filter((g) => !snap[g.id]).map((g) => g.id);
  assert.deepEqual(missing, [], `run with --update after adding: ${missing.join(', ')}`);
});

// ---------------------------------------------------------------- catalogue and metadata
t('one library entry per guide: nothing merged, nothing duplicated', () => {
  assert.equal(c.entries.length, guides.length);
  assert.equal(new Set(c.entries.map((e) => e.guide.id)).size, guides.length);
  for (const g of guides) assert.equal(c.byId.get(g.id)!.guide, g, `${g.id} must reference its own guide record`);
});
t('every guide has metadata (no uncategorised guides) and no metadata for missing guides', () => {
  assert.deepEqual(c.unlisted, [], `add these to src/data/library/meta.ts: ${c.unlisted.join(', ')}`);
  const ids = new Set(guides.map((g) => g.id));
  for (const m of guideMeta) assert.ok(ids.has(m.id), `meta for unknown guide ${m.id}`);
  assert.equal(new Set(guideMeta.map((m) => m.id)).size, guideMeta.length, 'duplicate meta');
});
t('metadata references real authors, topics, subjects, series, events and tools', () => {
  const ev = new Set(events.map((e) => e.id));
  for (const m of guideMeta) {
    assert.ok(authors.some((a) => a.id === m.authorId), `${m.id}: author ${m.authorId}`);
    assert.ok(m.topics.length, `${m.id}: no topic`);
    for (const x of m.topics) assert.ok(topics.some((tp) => tp.id === x), `${m.id}: topic ${x}`);
    for (const x of m.subjects ?? []) assert.ok(subjects.some((s) => s.id === x), `${m.id}: subject ${x}`);
    if (m.series) assert.ok(series.some((s) => s.id === m.series && s.parts.includes(m.id)), `${m.id}: series ${m.series}`);
    for (const x of m.events ?? []) assert.ok(ev.has(x), `${m.id}: event ${x}`);
    for (const x of m.tools ?? []) assert.ok(TOOL_LINKS[x], `${m.id}: tool ${x}`);
  }
  for (const s of subjects) for (const x of s.events ?? []) assert.ok(ev.has(x), `subject ${s.id}: event ${x}`);
  for (const id of [...featuredPins, ...featuredExclude]) assert.ok(c.byId.has(id), `featured list: ${id}`);
});
t('every credited author is matched to the right author record', () => {
  for (const e of c.entries) {
    if (e.guide.doc) assert.ok([e.author.name, ...(e.author.aliases ?? [])].includes(e.guide.doc.author), `${e.guide.id}: credited ${e.guide.doc.author}, linked to ${e.author.name}`);
    else assert.equal(e.author.kind, 'house', `${e.guide.id}: guides without a credit are Frozen Codex's`);
  }
  // Different people are never grouped together.
  assert.equal(new Set(authors.map((a) => a.name.toLowerCase())).size, authors.length);
});
t('author details are only those printed in their own credits (nothing invented)', () => {
  for (const a of authors.filter((x) => x.kind === 'community')) {
    const credits = authorEntries(a.id).map((e) => `${e.guide.summary} ${e.guide.doc?.tagline} ${e.guide.doc?.footer}`).join(' ');
    for (const v of [a.kingdom, a.alliance, a.discord]) if (v) assert.ok(credits.includes(v), `${a.id}: "${v}" is not in their credits`);
    if (a.supportUrl) assert.ok(authorEntries(a.id).some((e) => e.guide.doc?.supportUrl === a.supportUrl), `${a.id}: support link not from their guide`);
    assert.equal(a.bio, undefined, `${a.id}: bios must come from the author`);
  }
});
t('dates are real: added comes from the repository, no future or made-up updates', () => {
  const today = new Date().toISOString().slice(0, 10);
  for (const m of guideMeta) {
    assert.match(m.added, /^\d{4}-\d{2}-\d{2}$/, m.id);
    assert.ok(m.added <= today, `${m.id}: added in the future`);
    if (m.contentUpdated) assert.ok(m.contentUpdated >= m.added && m.contentUpdated <= today, `${m.id}: bad update date`);
    if (m.contentVersion && m.contentVersion > 1) assert.ok(m.contentUpdated, `${m.id}: a new version needs its update date`);
  }
  // App-written guides may be revised as the app changes; community guides stay as their authors wrote them.
  // Wiki guides are re-imported from the wiki itself (scripts/wiki-import.py), so their updates are the wiki's own.
  assert.deepEqual(recentlyUpdated().filter((e) => e.author.id !== 'frozen-codex' && e.author.id !== 'puzzles-chaos-wiki').map((e) => e.guide.id), [], 'no community author has updated a guide yet');
});
t('audience and playstyle labels quote the guide itself', () => {
  for (const e of c.entries) {
    const text = `${e.guide.title} ${e.guide.doc?.kicker ?? ''} ${e.guide.doc?.subtitle ?? ''}`;
    const quoted = (src?: string) => /“([^”]+)”/.exec(src ?? '')?.[1];
    if (e.meta.audience) { const q = quoted(e.meta.audienceSource); assert.ok(q && text.includes(q), `${e.guide.id}: audience source`); }
    if (e.meta.playstyle) { const q = quoted(e.meta.playstyleSource); assert.ok(q && text.includes(q), `${e.guide.id}: playstyle source`); }
  }
});
t('every image a guide, cover or author uses is bundled', () => {
  const src = readFileSync(join(ROOT, 'src/components/domain/guideImages.ts'), 'utf8');
  const keys = new Set([...src.matchAll(/'([a-z0-9-]+\/[a-z0-9-]+)':/gi)].map((m) => m[1]!));
  for (const m of src.matchAll(/\[`([a-z0-9]+)\/([a-z]+)\$\{n\}`/gi)) { const range = /\[([\d, ]+)\]\.map\(\(n\) => \[`/.exec(src.slice(Math.max(0, (m.index ?? 0) - 200), m.index! + 5)); for (const k of (range?.[1] ?? '').split(',').map((x) => x.trim()).filter(Boolean)) keys.add(`${m[1]}/${m[2]}${k}`); }
  for (const r of src.matchAll(/require\('\.\.\/\.\.\/\.\.\/(assets\/[^']+)'\)/g)) assert.ok(existsSync(join(ROOT, r[1]!)), `missing file ${r[1]}`);
  const used: string[] = [];
  for (const g of guides) {
    if (g.doc?.cover) used.push(g.doc.cover);
    for (const s of g.sections) for (const b of s.blocks ?? []) { if ('img' in b) used.push(b.img); if ('banner' in b) used.push(b.banner); }
  }
  for (const m of guideMeta) if (m.cover) used.push(m.cover);
  for (const a of authors) for (const k of [a.avatar, a.banner]) if (k) used.push(k);
  for (const k of used) assert.ok(keys.has(k), `image ${k} is not in guideImages.ts`);
});

// ---------------------------------------------------------------- topics, collections, series, authors
t('guides appear in every topic they belong to, as the same guide', () => {
  for (const e of c.entries) for (const tp of e.topics) assert.ok(filterEntries(c.entries, { topic: tp.id }, EMPTY_LIBRARY).includes(e));
  assert.ok(!c.topics.some((tp) => !c.entries.some((e) => e.topics.includes(tp))), 'empty topics are hidden');
  const farm = c.byId.get('gathering-pixelking')!;
  assert.deepEqual(farm.topics.map((x) => x.id), ['resources', 'farming']);
});
t('Alliance Showdown collection lists all five guides independently, grouped by author', () => {
  const col = subjectCollections().find((x) => x.subject.id === 'alliance-showdown')!;
  assert.equal(col.entries.length, 5);
  assert.deepEqual(col.byAuthor.map((g) => g.author.name), ['K302 [EGM] XA', 'LakotaDM']);
  assert.deepEqual(col.byAuthor[0]!.entries.map((e) => e.guide.id), ['alliance-showdown-xa', 'alliance-showdown-part2-xa', 'alliance-showdown-part3-xa']);
  assert.deepEqual(col.byAuthor[1]!.entries.map((e) => e.guide.id).sort(), ['alliance-showdown-no-hoarding-lakotadm', 'alliance-showdown-optimization-lakotadm']);
  for (const x of subjectCollections()) assert.ok(x.entries.length >= 2);
});
t('series are ordered, single-author and navigable', () => {
  for (const s of series) for (const id of s.parts) assert.equal(c.byId.get(id)!.author.id, s.authorId, `${s.id}: ${id} is by another author`);
  const p1 = c.byId.get('alliance-showdown-xa')!, p2 = c.byId.get('alliance-showdown-part2-xa')!;
  assert.equal(p1.part, 1); assert.equal(p2.part, 2);
  assert.equal(seriesNeighbours(p1).next, p2); assert.equal(seriesNeighbours(p1).prev, undefined); assert.equal(seriesNeighbours(p2).prev, p1);
  let lib = ops.setDone('alliance-showdown-xa', true, 1)(EMPTY_LIBRARY);
  let sp = seriesProgress(series[0]!, lib); assert.equal(sp.done, 1); assert.equal(sp.next, p2);
  lib = ops.saveProgress('alliance-showdown-part2-xa', 3, 40, 1)(lib);
  sp = seriesProgress(series[0]!, lib); assert.equal(sp.current, p2);
});
t('author pages hold exactly their own guides', () => {
  assert.equal(authorEntries('lakotadm').length, 3);
  assert.equal(authorEntries('k302-egm-xa').length, 5);
  assert.equal(authorEntries('pixelking').length, 2);
  assert.equal(authorEntries('bestsmoky').length, guides.filter((g) => g.doc?.author === 'Bestsmoky').length);
  for (const a of authors) for (const e of authorEntries(a.id)) assert.equal(e.author.id, a.id);
  assert.equal(initials('K302 [EGM] XA'), 'XA'); assert.equal(initials('PixelKing'), 'PK');
});
t('other perspectives are always by other authors', () => {
  for (const e of c.entries) for (const o of otherPerspectives(e)) assert.notEqual(o.author.id, e.author.id);
  assert.ok(otherPerspectives(c.byId.get('alliance-showdown-xa')!).every((o) => o.author.id === 'lakotadm'));
});
t('recognition is earned from the data, with no rankings', () => {
  const xa = authors.find((a) => a.id === 'k302-egm-xa')!;
  assert.deepEqual(recognition(xa).map((r) => r.title), ['Community Scribe', 'Returning Author', 'Series Author', 'Founding Contributor']);
  assert.ok(!recognition(authors.find((a) => a.id === 'lakotadm')!).some((r) => r.title === 'Series Author'));
  assert.deepEqual(recognition(authors.find((a) => a.id === 'frozen-codex')!), []);
  // Rotation gives every community author the first place in turn.
  const firsts = new Set(Array.from({ length: 10 }, (_, i) => rotatedAuthors(new Date(Date.UTC(2026, 11, 1 + i)))[0]!.id));
  assert.equal(firsts.size, authors.filter((a) => a.kind === 'community').length);
});
t('featured guides rotate fairly across authors and every community guide gets a turn', () => {
  const seen = new Set<string>(); const perAuthor = new Map<string, number>();
  for (let d = 0; d < 200; d++) for (const e of featured(new Date(Date.UTC(2026, 0, 1) + d * 86_400_000), 3)) {
    seen.add(e.guide.id); perAuthor.set(e.author.id, (perAuthor.get(e.author.id) ?? 0) + 1);
    assert.ok(e.community, 'only community guides are featured');
    assert.ok(!featuredExclude.includes(e.guide.id));
  }
  const counts = [...perAuthor.values()];
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `uneven author share ${counts}`);
  for (const e of c.entries.filter((x) => x.community)) assert.ok(seen.has(e.guide.id), `${e.guide.id} never featured`);
  const day = featured(new Date(), 3); assert.equal(new Set(day.map((e) => e.author.id)).size, day.length, 'one guide per author per day');
  assert.equal(typeof dayNumber(new Date()), 'number');
});

// ---------------------------------------------------------------- search and filters
t('search: titles, authors, topics, events, game terms, partial words and small typos', () => {
  const ids = (q: string) => searchLibrary(c.entries, q, {}, 'relevance', EMPTY_LIBRARY).map((e) => e.guide.id);
  const sd = ids('showdown');
  for (const id of ['alliance-showdown-xa', 'alliance-showdown-part2-xa', 'alliance-showdown-optimization-lakotadm', 'alliance-showdown-no-hoarding-lakotadm']) assert.ok(sd.includes(id), id);
  assert.ok(ids('LAKOTA').includes('team-building-fundamentals-lakotadm'));
  assert.ok(ids('showdwn').includes('alliance-showdown-xa'), 'one-letter typo');
  assert.ok(ids('greenh')[0] === 'greenhouse-pixelking', 'partial word');
  assert.ok(ids('lylia').includes('double-dip-lylia-bestsmoky'), 'event name');
  assert.ok(ids('r4').includes('alliance-showdown-part2-xa'), 'game term inside guide text');
  assert.ok(ids('migration').includes('realm-migration-bestsmoky'));
  assert.deepEqual(ids('zzqxv'), []);
  assert.ok(scoreEntry(c.byId.get('alliance-showdown-xa')!, 'Alliance Showdown') > scoreEntry(c.byId.get('alliance-showdown-optimization-lakotadm')!, 'Alliance Showdown') - 30);
});
t('filters and sorting', () => {
  const f = availableFilters(c.entries);
  assert.deepEqual(f.audience, ['beginner']); assert.deepEqual(f.playstyle, ['low-spend']); assert.equal(f.series, true);
  assert.ok(filterEntries(c.entries, { audience: 'beginner' }, EMPTY_LIBRARY).every((e) => e.meta.audience === 'beginner'));
  assert.ok(filterEntries(c.entries, { community: true }, EMPTY_LIBRARY).every((e) => e.community));
  assert.deepEqual(filterEntries(c.entries, { series: true }, EMPTY_LIBRARY).map((e) => e.guide.id).sort(), ['alliance-showdown-part2-xa', 'alliance-showdown-part3-xa', 'alliance-showdown-xa']);
  const lib = ops.toggleBookmark('vip')(ops.saveProgress('dragon', 2, 30, 1)(ops.setDone('arena', true, 1)(EMPTY_LIBRARY)));
  assert.deepEqual(filterEntries(c.entries, { state: 'bookmarked' }, lib).map((e) => e.guide.id), ['vip']);
  assert.deepEqual(filterEntries(c.entries, { state: 'reading' }, lib).map((e) => e.guide.id), ['dragon']);
  assert.deepEqual(filterEntries(c.entries, { state: 'completed' }, lib).map((e) => e.guide.id), ['arena']);
  assert.equal(filterEntries(c.entries, { state: 'unread' }, lib).length, c.entries.length - 2);
  const az = searchLibrary(c.entries, '', {}, 'title', EMPTY_LIBRARY).map((e) => e.guide.title);
  assert.deepEqual(az, [...az].sort((a, b) => a.localeCompare(b)));
  const added = searchLibrary(c.entries, '', {}, 'added', EMPTY_LIBRARY);
  assert.ok(added[0]!.meta.added >= added[added.length - 1]!.meta.added);
  const byAuthor = searchLibrary(c.entries, '', {}, 'author', EMPTY_LIBRARY).map((e) => e.author.name);
  assert.deepEqual(byAuthor, [...byAuthor].sort((a, b) => a.localeCompare(b)));
});
t('global search finds guides by text, authors and collections, with the old guide links', () => {
  const r = searchEverything('lakotadm', events);
  assert.ok(r.some((x) => x.kind === 'Author' && x.href.includes('author=lakotadm')));
  assert.ok(searchEverything('alliance showdown', events).some((x) => x.kind === 'Topic' && x.href.includes('collection=alliance-showdown')));
  const g = searchEverything('No-Hoarding', events).find((x) => x.kind === 'Guide')!;
  assert.equal(g.href, '/tools/guides?view=Guides&guide=alliance-showdown-no-hoarding-lakotadm');
  assert.equal(GUIDE_HREF('vip'), '/tools/guides?view=Guides&guide=vip');
});

// ---------------------------------------------------------------- personal library
t('bookmarks, progress, read marks and history', () => {
  let l = ops.toggleBookmark('vip', 1)(EMPTY_LIBRARY); assert.ok(l.bookmarks.vip);
  l = ops.toggleBookmark('vip')(l); assert.ok(!l.bookmarks.vip);
  l = ops.saveProgress('dragon', 3, 42.4, 1, 5)(l); assert.deepEqual(l.progress.dragon, { s: 3, p: 42, t: 5, v: 1 });
  assert.equal(readState(c.byId.get('dragon')!, l), 'reading');
  assert.deepEqual(continueReading(l).map((x) => x.entry.guide.id), ['dragon']);
  l = ops.setDone('dragon', true, 1)(l); assert.equal(readState(c.byId.get('dragon')!, l), 'completed');
  l = ops.saveProgress('dragon', 1, 10, 1)(l); assert.ok(l.progress.dragon!.done && l.progress.dragon!.p === 100, 'reopening keeps it read');
  l = ops.setDone('dragon', false, 1)(l); assert.equal(readState(c.byId.get('dragon')!, l), 'unread');
  l = ops.toggleBookmark('vip')(ops.saveProgress('arena', 1, 5, 1)(l));
  l = ops.clearHistory(l); assert.deepEqual(l.progress, {}); assert.ok(l.bookmarks.vip, 'bookmarks survive clearing history');
});
t('progress storage is capped', () => {
  let l: LibraryState = EMPTY_LIBRARY;
  for (let i = 0; i < LIBRARY_LIMITS.progress + 50; i++) l = ops.saveProgress(`g${i}`, 0, 1, 1, i)(l);
  assert.equal(Object.keys(l.progress).length, LIBRARY_LIMITS.progress);
  assert.ok(l.progress[`g${LIBRARY_LIMITS.progress + 49}`] && !l.progress.g0, 'oldest dropped first');
});
t('updated guides are flagged for readers, without fake updates', () => {
  const e = c.byId.get('vip')!;
  const l = ops.saveProgress('vip', 0, 10, 1)(EMPTY_LIBRARY);
  assert.equal(isUpdatedSince(e, l), false);
  const bumped = buildCatalogue({ guides, meta: guideMeta.map((m) => (m.id === 'vip' ? { ...m, contentVersion: 2, contentUpdated: m.added } : m)), authors, topics, subjects, series });
  assert.equal(isUpdatedSince(bumped.byId.get('vip')!, l), true);
  assert.equal(contentVersion(e), 1);
});
t('collections: create, rename, multiple collections per guide, remove, delete', () => {
  let r = ops.createCollection(EMPTY_LIBRARY, '  Alliance   Leadership ', 'vip'); const a = r.id!;
  assert.deepEqual(r.lib.collections[a], { name: 'Alliance Leadership', ids: ['vip'], t: r.lib.collections[a]!.t });
  r = ops.createCollection(r.lib, 'Upcoming Events'); const b = r.id!;
  let l = ops.toggleInCollection(b, 'vip')(r.lib);
  assert.ok(l.collections[a]!.ids.includes('vip') && l.collections[b]!.ids.includes('vip'));
  l = ops.toggleInCollection(a, 'vip')(l); assert.deepEqual(l.collections[a]!.ids, []);
  l = ops.renameCollection(b, 'Events')(l); assert.equal(l.collections[b]!.name, 'Events');
  l = ops.renameCollection(b, '   ')(l); assert.equal(l.collections[b]!.name, 'Events', 'blank names ignored');
  l = ops.deleteCollection(b)(l); assert.ok(!l.collections[b]);
  assert.equal(ops.createCollection(l, '').id, null);
});
t('private notes and saved sections never touch the guide', () => {
  const before = hash(c.byId.get('dragon')!.guide);
  let r = ops.saveNote(EMPTY_LIBRARY, null, 'dragon', 2, ' Max Troop HP first ');
  assert.deepEqual({ ...r.lib.notes[r.id!], t: 0 }, { g: 'dragon', s: 2, text: 'Max Troop HP first', t: 0 });
  r = ops.saveNote(r.lib, r.id, 'dragon', 2, 'Edited'); assert.equal(Object.keys(r.lib.notes).length, 1);
  const gone = ops.saveNote(r.lib, r.id, 'dragon', 2, '   '); assert.equal(Object.keys(gone.lib.notes).length, 0, 'empty text deletes');
  const long = ops.saveNote(EMPTY_LIBRARY, null, 'dragon', undefined, 'x'.repeat(5000)); assert.equal(long.lib.notes[long.id!]!.text.length, LIBRARY_LIMITS.noteText);
  let l = ops.toggleSection('dragon', 4)(EMPTY_LIBRARY); assert.ok(l.sections['dragon#4']);
  l = ops.toggleSection('dragon', 4)(l); assert.ok(!l.sections['dragon#4']);
  assert.equal(hash(c.byId.get('dragon')!.guide), before);
});
t('appreciation is local and toggles', () => {
  let l = ops.toggleAppreciation('vip', 'thanks')(EMPTY_LIBRARY); assert.deepEqual(l.thanks.vip, ['thanks']);
  l = ops.toggleAppreciation('vip', 'learnt')(l); l = ops.toggleAppreciation('vip', 'thanks')(l); assert.deepEqual(l.thanks.vip, ['learnt']);
  l = ops.toggleAppreciation('vip', 'learnt')(l); assert.ok(!('vip' in l.thanks));
});

// ---------------------------------------------------------------- recommendations
t('recommendations: valid guides, reasons, fairness, completed and dismissed skipped', () => {
  const up = [{ id: 'alliance-showdown', name: 'Alliance Showdown', when: 'starts in 2 days' }];
  const r = recommend({ lib: EMPTY_LIBRARY, upcoming: up }, 6);
  assert.ok(r.length >= 4);
  for (const x of r) assert.ok(c.byId.get(x.entry.guide.id) === x.entry);
  const sd = r.filter((x) => x.rule === 'event');
  assert.equal(sd.length, 5); assert.ok(sd.every((x) => x.why === 'Because Alliance Showdown starts in 2 days'));
  assert.notEqual(r[0]!.entry.author.id, r[1]!.entry.author.id, 'authors take turns');
  const done = ops.setDone('alliance-showdown-xa', true, 1)(ops.dismissRecommendation('alliance-showdown-optimization-lakotadm')(EMPTY_LIBRARY));
  const r2 = recommend({ lib: done, upcoming: up }, 6).map((x) => x.entry.guide.id);
  assert.ok(!r2.includes('alliance-showdown-xa') && !r2.includes('alliance-showdown-optimization-lakotadm'));
  assert.deepEqual(recommend({ lib: EMPTY_LIBRARY, upcoming: [] }), [], 'no data, no assumptions');
  const fresh = recommend({ lib: EMPTY_LIBRARY, upcoming: [], citadelLevelSet: true, citadelFrom: 12 });
  assert.ok(fresh.some((x) => x.entry.guide.id === 'new-lord-mistakes-bestsmoky' && x.why === 'Suggested for Citadel 12'));
  const saved = recommend({ lib: ops.toggleAuthor('pixelking')(EMPTY_LIBRARY), upcoming: [] });
  assert.ok(saved.every((x) => x.why === 'More from PixelKing, an author you saved') && saved.length === 2);
  assert.ok(recommend({ lib: EMPTY_LIBRARY, upcoming: [], troopFocus: 'Cavalry' }).some((x) => x.why === 'Based on your Cavalry focus'));
});

// ---------------------------------------------------------------- profiles, backups and sync
t('library belongs to each profile; display choices to the device', () => {
  assert.ok((PROFILE_KEYS as readonly string[]).includes('library'));
  assert.ok((DEVICE_KEYS as readonly string[]).includes('libraryPrefs'));
  assert.ok(!(PROFILE_KEYS as readonly string[]).includes('libraryPrefs'));
});
t('profiles stay isolated', () => {
  const st = useAppStore.getState();
  st.updateLibrary(ops.toggleBookmark('vip'));
  st.updateLibrary((l) => ops.saveNote(l, null, 'vip', undefined, 'secret plan').lib);
  const first = st.activeProfile;
  const second = useAppStore.getState().addProfile('Farm');
  useAppStore.getState().switchProfile(second);
  assert.deepEqual(withLibraryDefaults(useAppStore.getState().library), EMPTY_LIBRARY, 'new profile starts empty');
  useAppStore.getState().updateLibrary(ops.toggleBookmark('arena'));
  useAppStore.getState().switchProfile(first);
  const back = useAppStore.getState().library;
  assert.ok(back.bookmarks.vip && !back.bookmarks.arena && Object.values(back.notes)[0]!.text === 'secret plan');
  useAppStore.getState().switchProfile(second);
  assert.ok(useAppStore.getState().library.bookmarks.arena && !useAppStore.getState().library.bookmarks.vip && !Object.keys(useAppStore.getState().library.notes).length);
});
t('older backups (no library) still restore; library data round-trips and is cleaned', () => {
  const heroes = [{ id: 'khaos', rarity: 5 as const }];
  const old = { app: 'frozen-codex', schema: 1, profile: { troopFocus: 'Cavalry', realm: { number: '1', ageWeeks: 3, server: '', lordName: '' }, castles: [{ id: 'main', name: 'Main', kind: 'main' }], claimedCodes: [], roster: {}, citadel: { from: 20, to: 21, owned: {}, bonuses: { civilSpeedPct: 0, builderGearPct: 0, vipPct: 0, institutePct: 0, costReductionPct: 0 } } } };
  const r = validateBackup(old, heroes);
  assert.equal((r.data as Record<string, unknown>).library, undefined, 'missing library keeps the default');
  const lib = ops.saveNote(ops.toggleBookmark('vip')(EMPTY_LIBRARY), null, 'vip', 1, 'note').lib;
  const withLib = { ...old, profile: { ...old.profile, library: { ...lib, notes: { ...lib.notes, bad: { g: 'vip' } }, thanks: { vip: ['thanks', 'downvote'] } }, libraryPrefs: { view: 'list', textScale: 9 } } };
  const r2 = validateBackup<typeof defaultState>(withLib, heroes).data;
  assert.ok(r2.library!.bookmarks.vip);
  assert.equal(Object.keys(r2.library!.notes).length, 1, 'malformed note dropped');
  assert.deepEqual(r2.library!.thanks.vip, ['thanks'], 'unknown reactions dropped');
  assert.equal(r2.libraryPrefs!.textScale, 1.6, 'text size clamped');
});
t('device linking carries the library with the profile', () => {
  const lib = ops.toggleBookmark('vip')(EMPTY_LIBRARY);
  const units = splitUnits({ library: lib, libraryPrefs: { view: 'list', textScale: 1 } }, PROFILE_KEYS);
  assert.ok('library' in units && !('libraryPrefs' in units));
  assert.deepEqual((joinUnits(units, PROFILE_KEYS) as { library: LibraryState }).library, lib);
});

// ---------------------------------------------------------------- unrelated features still present
t('Shops and Items explained data are still there', () => {
  assert.ok(shops.length > 5 && shops.some((s) => s.id === 'alliance'));
  assert.ok(guides.some((g) => g.id === 'bag-items'), 'Items explained reads the bag-items guide');
  assert.equal(groupByAuthor([]).length, 0);
});

console.log(`\n${n} library tests passed`);
