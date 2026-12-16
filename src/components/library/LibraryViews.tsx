import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, Linking, Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { create } from 'zustand';
import { BookOpen, Check, ChevronRight, Heart, LayoutGrid, List, Pencil, Search, SlidersHorizontal, Trash2, UserCheck, UserPlus, X } from 'lucide-react-native';
import { palette, radius, space, tint, type } from '@/theme';
import { Button, Chip, ChipRow, EmptyState } from '@/components/ui';
import { useDesktop } from '@/lib/layout';
import {
  AUDIENCE_LABELS, AUTHOR_HREF, GUIDE_HREF, PLAYSTYLE_LABELS, SERIES_HREF, SORT_LABELS, SUBJECT_HREF, TOPIC_HREF, authorEntries, authorTopics, availableFilters,
  catalogue, continueReading, featured, groupByAuthor, isUpdatedSince, recentlyAdded, recentlyUpdated, recognition, rotatedAuthors, searchLibrary, seriesProgress,
  shortDate, subjectCollections, type LibEntry, type LibraryFilters, type LibrarySort, type LibraryState,
} from '@/lib/library';
import { clearHistory, createCollection, deleteCollection, dismissRecommendation, renameCollection, restoreRecommendations, setDone, toggleAuthor, toggleBookmark, toggleInCollection, toggleSection } from '@/lib/libraryOps';
import type { GuideAuthor } from '@/types/library';
import { AuthorCard, AuthorEmblem, AuthorLink, BookmarkButton, EntryBadges, GuideCard, GuideCover, GuideListRow, Ornament, ProgressStrip, Shelf, ShelfRow, ShelfTitle, TopicCard, go } from './Cards';
import { iconFor } from './icons';
import { CommunityPromise } from './Contribute';
import { useLib, useLibOp, useLibPrefs, useRecommendations } from './useLibrary';

export type LibraryTab = 'discover' | 'topics' | 'authors' | 'mine' | 'contribute' | 'browse';
const tabHref = (tab: LibraryTab, extra = '') => `/tools/guides?view=Guides&tab=${tab}${extra}`;

/** Props every guide card needs from this profile's library. */
export function useCardProps() {
  const lib = useLib();
  const op = useLibOp();
  return (e: LibEntry) => ({ bookmarked: !!lib.bookmarks[e.guide.id], progress: lib.progress[e.guide.id], updated: isUpdatedSince(e, lib), onBookmark: () => op(toggleBookmark(e.guide.id)) });
}

/** Shelf / list switch. The choice is remembered on this device. */
export function ViewToggle() {
  const [prefs, setPrefs] = useLibPrefs();
  const b = (v: 'shelf' | 'list', Icon: typeof List, label: string) => (
    <Pressable onPress={() => setPrefs({ view: v })} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: prefs.view === v }} hitSlop={6}
      style={{ padding: 6, borderRadius: 6, backgroundColor: prefs.view === v ? palette.goldDim : 'transparent' }}>
      <Icon size={18} color={prefs.view === v ? palette.gold : palette.textMuted} />
    </Pressable>
  );
  return <View style={{ flexDirection: 'row', gap: 2 }}>{b('shelf', LayoutGrid, 'Bookshelf view')}{b('list', List, 'List view')}</View>;
}

export function EntryList({ list, whys, extra }: { list: LibEntry[]; whys?: Record<string, string>; extra?: (e: LibEntry) => ReactNode }) {
  const [prefs] = useLibPrefs();
  const card = useCardProps();
  if (prefs.view === 'list') return <View>{list.map((e) => <GuideListRow key={e.guide.id} e={e} {...card(e)} why={whys?.[e.guide.id]} right={extra?.(e)} />)}</View>;
  return <Shelf>{list.map((e) => <GuideCard key={e.guide.id} e={e} {...card(e)} why={whys?.[e.guide.id]} footer={extra?.(e)} />)}</Shelf>;
}

// ---------------------------------------------------------------- Discover

function LibraryBanner() {
  const c = catalogue();
  const community = c.authors.filter((a) => a.kind === 'community').length;
  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: palette.goldLine, marginBottom: space.md }}>
      <Svg width="100%" height="100%" viewBox="0 0 400 140" preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="libbg" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#1B2845" /><Stop offset="1" stopColor="#0A0F1C" /></LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="140" fill="url(#libbg)" />
        {/* arched library windows and a row of book spines: original drawing */}
        {[60, 200, 340].map((x) => <Path key={x} d={`M${x - 26} 120 L${x - 26} 52 Q${x} 18 ${x + 26} 52 L${x + 26} 120`} fill="none" stroke={palette.gold} strokeOpacity="0.16" strokeWidth="1.5" />)}
        {Array.from({ length: 40 }, (_, i) => { const h = 18 + ((i * 37) % 17); const w = 6 + ((i * 13) % 5); return <Rect key={i} x={i * 10} y={140 - h} width={w} height={h} fill={i % 3 ? palette.gold : palette.cyan} opacity={0.08 + ((i * 7) % 5) / 60} />; })}
        <Rect x="0" y="136" width="400" height="4" fill={palette.gold} opacity="0.25" />
      </Svg>
      <View style={{ padding: space.lg, paddingBottom: space.xl }}>
        <Text accessibilityRole="header" style={[type.display, { color: palette.gold }]}>The Codex Library</Text>
        <Text style={[type.bodySecondary, { fontStyle: 'italic', marginTop: 2 }]}>Written by players. Preserved by Frozen Codex.</Text>
        <Text style={[type.caption, { marginTop: space.sm, color: palette.text }]}>{c.entries.length} guides · {community} community author{community === 1 ? '' : 's'} · plus Frozen Codex guides</Text>
      </View>
    </View>
  );
}

function SearchLauncher() {
  return (
    <Pressable onPress={() => go(tabHref('browse', '&focus=1'))} accessibilityRole="search" accessibilityLabel="Search the library"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, marginBottom: space.sm }}>
      <Search size={18} color={palette.textMuted} />
      <Text style={[type.bodySecondary, { flex: 1 }]}>Search titles, authors, events, topics…</Text>
      <SlidersHorizontal size={16} color={palette.textMuted} />
    </Pressable>
  );
}

function FeaturedCard({ e }: { e: LibEntry }) {
  const lib = useLib();
  const op = useLibOp();
  return (
    <View style={{ flexDirection: 'row', gap: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.goldLine, flex: 1, minWidth: 0 }}>
      <Pressable onPress={() => go(GUIDE_HREF(e.guide.id))} style={{ width: 92 }} accessibilityRole="button" accessibilityLabel={`Read ${e.guide.title}`}><GuideCover e={e} /></Pressable>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[type.caption, { fontSize: 11, color: palette.textMuted, letterSpacing: 1 }]}>{e.topics[0]?.title.toUpperCase()}</Text>
        <Text style={[type.heading, { color: palette.text }]} numberOfLines={3}>{e.guide.title}</Text>
        <AuthorLink a={e.author} />
        <Text style={[type.caption, { fontSize: 12, marginTop: 2 }]} numberOfLines={3}>{e.guide.summary}</Text>
        <EntryBadges e={e} />
        {e.meta.added ? <Text style={[type.caption, { fontSize: 11, color: palette.textMuted, marginTop: 2 }]}>Added {shortDate(e.meta.added)}{e.meta.contentUpdated ? ` · Updated ${shortDate(e.meta.contentUpdated)}` : ''}</Text> : null}
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm, alignItems: 'center' }}>
          <View style={{ flex: 1 }}><Button compact icon={BookOpen} label="Read guide" onPress={() => go(GUIDE_HREF(e.guide.id))} /></View>
          <BookmarkButton on={!!lib.bookmarks[e.guide.id]} onPress={() => op(toggleBookmark(e.guide.id))} />
        </View>
      </View>
    </View>
  );
}

export function Discover() {
  const c = catalogue();
  const lib = useLib();
  const op = useLibOp();
  const desktop = useDesktop();
  const card = useCardProps();
  const today = useMemo(() => new Date(), []);
  const feat = useMemo(() => featured(today, desktop ? 3 : 2), [today, desktop]);
  const reading = continueReading(lib).slice(0, 4);
  const recs = useRecommendations(6);
  const added = recentlyAdded(c, 10);
  const updated = recentlyUpdated(c, 10);
  const authors = rotatedAuthors(today).slice(0, 4);
  const topicCounts = (id: string) => { const l = c.entries.filter((e) => e.topics.some((t) => t.id === id)); return { n: l.length, a: new Set(l.map((e) => e.author.id)).size }; };
  return (
    <View>
      <LibraryBanner />
      <SearchLauncher />
      <ShelfTitle title="Featured guides" sub="A different selection every day, shared fairly between authors" />
      <View style={{ flexDirection: desktop ? 'row' : 'column', gap: space.md }}>{feat.map((e) => <FeaturedCard key={e.guide.id} e={e} />)}</View>

      {reading.length ? (
        <>
          <ShelfTitle title="Continue reading" onAll={() => go(tabHref('mine', '&shelf=reading'))} />
          {reading.map(({ entry: e, progress: p }) => (
            <Pressable key={e.guide.id} onPress={() => go(GUIDE_HREF(e.guide.id, '&resume=1'))} accessibilityRole="button" accessibilityLabel={`Resume ${e.guide.title}`}
              style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, marginBottom: space.sm }}>
              <View style={{ width: 40 }}><GuideCover e={e} compact /></View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[type.body, { fontWeight: '700' }]} numberOfLines={1}>{e.guide.title}</Text>
                <Text style={[type.caption, { fontSize: 12 }]} numberOfLines={1}><AuthorLink a={e.author} style={{ fontSize: 12 }} />{e.guide.sections[p.s] ? ` · ${e.guide.sections[p.s]!.heading}` : ''}</Text>
                <View style={{ marginTop: 4 }}><ProgressStrip p={p} /></View>
              </View>
              <Text style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>Resume</Text>
            </Pressable>
          ))}
        </>
      ) : null}

      {recs.length ? (
        <>
          <ShelfTitle title="Recommended for you" sub="From your schedule, Citadel, goals and reading" />
          {recs.map((r) => <GuideListRow key={r.entry.guide.id} e={r.entry} {...card(r.entry)} why={r.why} right={(
            <Pressable onPress={() => op(dismissRecommendation(r.entry.guide.id))} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Hide recommendation ${r.entry.guide.title}`} style={{ padding: 6 }}><X size={16} color={palette.textMuted} /></Pressable>
          )} />)}
        </>
      ) : null}
      {Object.keys(lib.dismissed).length ? <Text onPress={() => op(restoreRecommendations)} accessibilityRole="button" style={[type.caption, { color: palette.cyan, marginTop: 4 }]}>Show hidden recommendations again ({Object.keys(lib.dismissed).length})</Text> : null}

      <ShelfTitle title="Explore topics" onAll={() => go(tabHref('topics'))} />
      <TopicGrid ids={c.topics.slice(0, desktop ? 9 : 6).map((t) => t.id)} counts={topicCounts} />

      {added.length ? (
        <>
          <ShelfTitle title="Recently added" onAll={() => { useBrowse.setState({ sort: 'added' }); go(tabHref('browse')); }} />
          <ShelfRow>{added.map((e) => <GuideCard key={e.guide.id} e={e} {...card(e)} />)}</ShelfRow>
        </>
      ) : null}
      {updated.length ? (
        <>
          <ShelfTitle title="Recently updated by their authors" onAll={() => { useBrowse.setState({ sort: 'updated' }); go(tabHref('browse')); }} />
          <ShelfRow>{updated.map((e) => <GuideCard key={e.guide.id} e={e} {...card(e)} />)}</ShelfRow>
        </>
      ) : null}

      <ShelfTitle title="Community authors" sub="The Hall of Scribes" onAll={() => go(tabHref('authors'))} />
      <TwoUp>{authors.map((a) => <AuthorCard key={a.id} a={a} count={authorEntries(a.id).length} saved={!!lib.authors[a.id]} onPress={() => go(AUTHOR_HREF(a.id))} titles={recognition(a).map((r) => r.title)} />)}</TwoUp>
    </View>
  );
}

/** Two cards per row on phones, three on desktop. */
function TwoUp({ children }: { children: ReactNode[] }) {
  const desktop = useDesktop();
  const n = desktop ? 3 : 1;
  const rows: ReactNode[][] = [];
  children.forEach((c, i) => (rows[Math.floor(i / n)] ??= []).push(c));
  return <View style={{ gap: space.sm }}>{rows.map((r, i) => <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>{r}{Array.from({ length: n - r.length }, (_, k) => <View key={k} style={{ flex: 1 }} />)}</View>)}</View>;
}

function TopicGrid({ ids, counts }: { ids: string[]; counts: (id: string) => { n: number; a: number } }) {
  const c = catalogue();
  const desktop = useDesktop();
  const n = desktop ? 3 : 2;
  const list = ids.map((id) => c.topics.find((t) => t.id === id)!).filter(Boolean);
  const rows: typeof list[] = [];
  list.forEach((t, i) => (rows[Math.floor(i / n)] ??= []).push(t));
  return (
    <View style={{ gap: space.sm }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
          {r.map((t) => { const k = counts(t.id); return <TopicCard key={t.id} t={t} count={k.n} authors={k.a} onPress={() => go(TOPIC_HREF(t.id))} />; })}
          {Array.from({ length: n - r.length }, (_, k) => <View key={k} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
}

// ---------------------------------------------------------------- Browse (search + filters)

interface BrowseState { q: string; f: LibraryFilters; sort: LibrarySort; showFilters: boolean }
/** Kept while the app is open, so returning from a guide restores the search, filters and sort. */
export const useBrowse = create<BrowseState>(() => ({ q: '', f: {}, sort: 'relevance', showFilters: false }));

export function Browse({ autoFocus }: { autoFocus?: boolean }) {
  const c = catalogue();
  const lib = useLib();
  const { q, f, sort, showFilters } = useBrowse();
  const set = useBrowse.setState;
  const [text, setText] = useState(q);
  useEffect(() => { const t = setTimeout(() => set({ q: text }), 200); return () => clearTimeout(t); }, [text, set]);
  const results = useMemo(() => searchLibrary(c.entries, q, f, q.trim() ? sort : sort === 'relevance' ? 'title' : sort, lib), [c, q, f, sort, lib]);
  const avail = availableFilters(c.entries);
  const active = Object.entries(f).filter(([, v]) => v !== undefined && v !== false);
  const setF = (k: keyof LibraryFilters, v: LibraryFilters[keyof LibraryFilters]) => set({ f: { ...f, [k]: f[k] === v ? undefined : v } });
  const label = (k: string, v: unknown): string => {
    if (k === 'topic') return c.topics.find((t) => t.id === v)?.title ?? String(v);
    if (k === 'author') return c.authorById.get(String(v))?.name ?? String(v);
    if (k === 'audience') return AUDIENCE_LABELS[String(v)] ?? String(v);
    if (k === 'playstyle') return PLAYSTYLE_LABELS[String(v)] ?? String(v);
    if (k === 'series') return 'Series';
    if (k === 'community') return 'Community guides';
    return STATE_LABELS[v as keyof typeof STATE_LABELS] ?? String(v);
  };
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: palette.gold, backgroundColor: palette.surface }}>
        <Search size={18} color={palette.gold} />
        <TextInput value={text} onChangeText={setText} autoFocus={autoFocus} placeholder="Title, author, event, topic, game term…" placeholderTextColor={palette.textMuted} autoCapitalize="none" autoCorrect={false} returnKeyType="search"
          accessibilityLabel="Search the library" style={[type.body, { flex: 1, paddingVertical: space.md }]} />
        {text ? <Pressable onPress={() => setText('')} hitSlop={8} accessibilityLabel="Clear search"><X size={16} color={palette.textMuted} /></Pressable> : null}
        <Pressable onPress={() => set({ showFilters: !showFilters })} hitSlop={8} accessibilityRole="button" accessibilityLabel="Filters" accessibilityState={{ expanded: showFilters }}>
          <SlidersHorizontal size={18} color={showFilters || active.length ? palette.gold : palette.textMuted} />
        </Pressable>
      </View>
      {showFilters ? (
        <View style={{ marginTop: space.sm }}>
          <FilterRow title="Topic">{c.topics.map((t) => <Chip key={t.id} label={t.title} active={f.topic === t.id} onPress={() => setF('topic', t.id)} />)}</FilterRow>
          <FilterRow title="Author">{c.authors.map((a) => <Chip key={a.id} label={a.name} active={f.author === a.id} color={palette.gold} onPress={() => setF('author', a.id)} />)}</FilterRow>
          <FilterRow title="Guide">
            <Chip label="Community guides" active={!!f.community} onPress={() => setF('community', true)} />
            {avail.series ? <Chip label="Series" active={!!f.series} onPress={() => setF('series', true)} /> : null}
            {avail.audience.map((v) => <Chip key={v} label={AUDIENCE_LABELS[v] ?? v} active={f.audience === v} onPress={() => setF('audience', v)} />)}
            {avail.playstyle.map((v) => <Chip key={v} label={PLAYSTYLE_LABELS[v] ?? v} active={f.playstyle === v} onPress={() => setF('playstyle', v)} />)}
          </FilterRow>
          <FilterRow title="Your reading">{(Object.keys(STATE_LABELS) as (keyof typeof STATE_LABELS)[]).map((k) => <Chip key={k} label={STATE_LABELS[k]} active={f.state === k} onPress={() => setF('state', k)} />)}</FilterRow>
          <FilterRow title="Sort">{(Object.keys(SORT_LABELS) as LibrarySort[]).filter((k) => k !== 'updated' || recentlyUpdated().length).map((k) => <Chip key={k} label={SORT_LABELS[k]} active={sort === k} color={palette.gold} onPress={() => set({ sort: k })} />)}</FilterRow>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
        <Text style={[type.caption, { color: palette.text, fontWeight: '700' }]}>{results.length} guide{results.length === 1 ? '' : 's'}</Text>
        {active.map(([k, v]) => (
          <Pressable key={k} onPress={() => set({ f: { ...f, [k]: undefined } })} accessibilityRole="button" accessibilityLabel={`Remove filter ${label(k, v)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, backgroundColor: palette.goldDim, borderWidth: 1, borderColor: palette.goldLine }}>
            <Text style={[type.caption, { fontSize: 12, color: palette.text }]}>{label(k, v)}</Text><X size={12} color={palette.text} />
          </Pressable>
        ))}
        {active.length || q ? <Text onPress={() => { setText(''); set({ q: '', f: {} }); }} accessibilityRole="button" style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>Clear all</Text> : null}
        <View style={{ flex: 1 }} />
        {sort !== 'relevance' || q ? <Text style={[type.caption, { fontSize: 12 }]}>{SORT_LABELS[q.trim() ? sort : sort === 'relevance' ? 'title' : sort]}</Text> : null}
        <ViewToggle />
      </View>
      <View style={{ marginTop: space.md }}>
        {results.length ? <EntryList list={results} /> : (
          <View style={{ alignItems: 'center', padding: space.xl, gap: space.sm }}>
            <EmptyState title="No guides match" body={q ? `Nothing found for “${q}” with these filters. Try fewer words or a broader topic.` : 'No guides match these filters.'} />
            <Button compact variant="secondary" label="Clear search and filters" onPress={() => { setText(''); set({ q: '', f: {} }); }} />
          </View>
        )}
      </View>
    </View>
  );
}
const STATE_LABELS = { bookmarked: 'Bookmarked', unread: 'Unread', reading: 'Partly read', completed: 'Completed', updated: 'Updated since read' } as const;

function FilterRow({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginBottom: 4 }}>
      <Text style={[type.label, { marginLeft: 2 }]}>{title}</Text>
      <ChipRow>{children}</ChipRow>
    </View>
  );
}

// ---------------------------------------------------------------- Topics, collections and series

export function Topics() {
  const c = catalogue();
  const counts = (id: string) => { const l = c.entries.filter((e) => e.topics.some((t) => t.id === id)); return { n: l.length, a: new Set(l.map((e) => e.author.id)).size }; };
  const cols = subjectCollections();
  return (
    <View>
      <ShelfTitle title="Topics" sub="A guide can appear under several topics; it is always the same guide" />
      <TopicGrid ids={c.topics.map((t) => t.id)} counts={counts} />
      <ShelfTitle title="Collections" sub="Independent guides on one subject, side by side" />
      {cols.map((col) => <CollectionCard key={col.subject.id} id={col.subject.id} title={col.subject.title} motif={col.subject.motif} guides={col.entries.length} authors={col.byAuthor.map((g) => g.author.name)} />)}
      {c.series.length ? (
        <>
          <ShelfTitle title="Series" sub="Multi-part guides by one author" />
          {c.series.map((s) => <SeriesCard key={s.id} id={s.id} />)}
        </>
      ) : null}
      <View style={{ marginTop: space.lg }}><Button compact variant="secondary" icon={Search} label="Browse all guides" onPress={() => go(tabHref('browse'))} /></View>
    </View>
  );
}

function CollectionCard({ id, title, motif, guides, authors }: { id: string; title: string; motif: string; guides: number; authors: string[] }) {
  const Icon = iconFor(motif);
  return (
    <Pressable onPress={() => go(SUBJECT_HREF(id))} accessibilityRole="button" accessibilityLabel={`${title}: ${guides} guides by ${authors.length} authors`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, marginBottom: space.sm, opacity: pressed ? 0.85 : 1 })}>
      <Icon size={22} color={palette.gold} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[type.heading]}>{title}</Text>
        <Text style={[type.caption, { fontSize: 12 }]}>{guides} guides · {authors.length} author{authors.length === 1 ? '' : 's'}</Text>
        <Text noTranslate style={[type.caption, { fontSize: 12, color: palette.gold }]} numberOfLines={2}>{authors.join(' · ')}</Text>
      </View>
      <ChevronRight size={18} color={palette.textMuted} />
    </Pressable>
  );
}

function SeriesCard({ id }: { id: string }) {
  const lib = useLib();
  const s = catalogue().series.find((x) => x.id === id)!;
  const sp = seriesProgress(s, lib);
  const a = catalogue().authorById.get(s.authorId);
  return (
    <Pressable onPress={() => go(SERIES_HREF(id))} accessibilityRole="button" style={({ pressed }) => ({ padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: palette.goldLine, backgroundColor: palette.surface, marginBottom: space.sm, opacity: pressed ? 0.85 : 1 })}>
      <Text style={type.heading}>{s.title}</Text>
      <Text style={[type.caption, { fontSize: 12 }]}>By {a ? <AuthorLink a={a} style={{ fontSize: 12 }} /> : null} · {sp.entries.length} parts · {sp.done} read</Text>
      <View style={{ marginTop: 6 }}><ProgressStrip p={{ s: 0, p: Math.round((sp.done / Math.max(1, sp.entries.length)) * 100), t: 0, done: sp.done === sp.entries.length && sp.done > 0 }} /></View>
    </Pressable>
  );
}

type GroupMode = 'author' | 'all' | 'added';
function GroupedGuides({ list }: { list: LibEntry[] }) {
  const [mode, setMode] = useState<GroupMode>('author');
  const avail = availableFilters(list);
  const [aud, setAud] = useState<string | undefined>();
  const [play, setPlay] = useState<string | undefined>();
  const filtered = list.filter((e) => (!aud || e.meta.audience === aud) && (!play || e.meta.playstyle === play));
  const sorted = mode === 'added' ? [...filtered].sort((a, b) => b.meta.added.localeCompare(a.meta.added) || a.guide.title.localeCompare(b.guide.title)) : [...filtered].sort((a, b) => a.guide.title.localeCompare(b.guide.title));
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <ChipRow>
            <Chip label="By author" active={mode === 'author'} onPress={() => setMode('author')} />
            <Chip label="All guides" active={mode === 'all'} onPress={() => setMode('all')} />
            <Chip label="Recently added" active={mode === 'added'} onPress={() => setMode('added')} />
            {avail.audience.map((v) => <Chip key={v} label={AUDIENCE_LABELS[v] ?? v} active={aud === v} color={palette.gold} onPress={() => setAud(aud === v ? undefined : v)} />)}
            {avail.playstyle.map((v) => <Chip key={v} label={PLAYSTYLE_LABELS[v] ?? v} active={play === v} color={palette.gold} onPress={() => setPlay(play === v ? undefined : v)} />)}
          </ChipRow>
        </View>
        <ViewToggle />
      </View>
      {mode === 'author' ? groupByAuthor(filtered).map((g) => (
        <View key={g.author.id} style={{ marginTop: space.md }}>
          <Pressable onPress={() => go(AUTHOR_HREF(g.author.id))} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm }}>
            <AuthorEmblem a={g.author} size={30} />
            <Text noTranslate style={[type.heading, { color: g.author.kind === 'house' ? palette.cyan : palette.gold, flex: 1 }]}>{g.author.name}</Text>
            <Text style={type.caption}>{g.entries.length}</Text>
          </Pressable>
          <EntryList list={g.entries} />
        </View>
      )) : <View style={{ marginTop: space.md }}><EntryList list={sorted} /></View>}
      {!filtered.length ? <EmptyState title="No guides with these filters" /> : null}
    </View>
  );
}

function PageHead({ icon, title, sub, note }: { icon?: string; title: string; sub: string; note?: string }) {
  const Icon = iconFor(icon);
  return (
    <View style={{ marginBottom: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        {icon ? <Icon size={24} color={palette.gold} /> : null}
        <Text accessibilityRole="header" style={[type.display, { color: palette.gold, flex: 1 }]}>{title}</Text>
      </View>
      <Text style={[type.caption, { marginTop: 2, color: palette.text }]}>{sub}</Text>
      {note ? <Text style={[type.caption, { fontSize: 12, marginTop: 4 }]}>{note}</Text> : null}
      <Ornament />
    </View>
  );
}

export function TopicPage({ id }: { id: string }) {
  const c = catalogue();
  const t = c.topics.find((x) => x.id === id);
  if (!t) return <EmptyState title="Topic not found" body="It may have been renamed. Browse all topics instead." />;
  const list = c.entries.filter((e) => e.topics.some((x) => x.id === id));
  const authors = new Set(list.map((e) => e.author.id)).size;
  return (
    <View>
      <PageHead icon={t.icon} title={t.title} sub={`${list.length} guide${list.length === 1 ? '' : 's'} · ${authors} author${authors === 1 ? '' : 's'}`} note={t.blurb} />
      <GroupedGuides list={list} />
    </View>
  );
}

export function CollectionPage({ id }: { id: string }) {
  const col = subjectCollections().find((x) => x.subject.id === id);
  if (!col) return <EmptyState title="Collection not found" />;
  return (
    <View>
      <PageHead icon={col.subject.motif} title={col.subject.title.toUpperCase()} sub={`${col.entries.length} Guides • ${col.byAuthor.length} Authors`}
        note="Independent guides by different authors. Each one is its author's own work, with its own page and link; they are listed side by side and never combined." />
      <GroupedGuides list={col.entries} />
    </View>
  );
}

export function SeriesPage({ id }: { id: string }) {
  const lib = useLib();
  const c = catalogue();
  const s = c.series.find((x) => x.id === id);
  if (!s) return <EmptyState title="Series not found" />;
  const sp = seriesProgress(s, lib);
  const a = c.authorById.get(s.authorId);
  return (
    <View>
      <PageHead icon="BookOpen" title={s.title} sub={`Series by ${a?.name ?? ''} · ${sp.entries.length} parts · ${sp.done} read`} note="Each part is a separate publication; read them in order or on their own." />
      {sp.entries.map((e, i) => {
        const p = lib.progress[e.guide.id];
        return (
          <Pressable key={e.guide.id} onPress={() => go(GUIDE_HREF(e.guide.id, p && !p.done ? '&resume=1' : ''))} accessibilityRole="button"
            style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: e === sp.next ? palette.gold : palette.border, backgroundColor: palette.surface, marginBottom: space.sm }}>
            <View style={{ width: 54 }}><GuideCover e={e} compact /></View>
            <View style={{ flex: 1 }}>
              <Text style={[type.caption, { fontSize: 11, letterSpacing: 1, color: palette.textMuted }]}>PART {i + 1}</Text>
              <Text style={[type.body, { fontWeight: '700' }]}>{e.guide.doc?.subtitle ?? e.guide.title}</Text>
              <Text style={[type.caption, { fontSize: 12 }]}>{p?.done ? 'Read' : p ? `${p.p}% read` : 'Not started'} · {e.minutes} min</Text>
            </View>
            {p?.done ? <Check size={18} color={palette.success} /> : <ChevronRight size={18} color={palette.textMuted} />}
          </Pressable>
        );
      })}
      {sp.next ? <Button icon={BookOpen} label={sp.current ? `Continue Part ${sp.entries.indexOf(sp.current) + 1}` : `Start Part ${sp.entries.indexOf(sp.next) + 1}`} onPress={() => go(GUIDE_HREF(sp.next!.guide.id, sp.current ? '&resume=1' : ''))} /> : <Text style={[type.caption, { color: palette.success, textAlign: 'center' }]}>You have read every part.</Text>}
    </View>
  );
}

// ---------------------------------------------------------------- Authors and the Hall of Scribes

export function Authors() {
  const c = catalogue();
  const lib = useLib();
  const today = useMemo(() => new Date(), []);
  const community = rotatedAuthors(today);
  const house = c.authors.filter((a) => a.kind === 'house');
  const [promise, setPromise] = useState(false);
  return (
    <View>
      <PageHead title="The Hall of Scribes" sub={`${community.length} community author${community.length === 1 ? '' : 's'} · ${c.entries.filter((e) => e.community).length} community guides`} note="The players whose knowledge fills this library. Listed in a daily rotating order, never ranked." />
      <View style={{ gap: space.sm }}>
        {community.map((a) => <AuthorCard key={a.id} a={a} count={authorEntries(a.id).length} saved={!!lib.authors[a.id]} onPress={() => go(AUTHOR_HREF(a.id))} titles={recognition(a).map((r) => r.title)} />)}
      </View>
      <ShelfTitle title="Frozen Codex guides" sub="Written by the app team, kept separate from community work" />
      <View style={{ gap: space.sm }}>{house.map((a) => <AuthorCard key={a.id} a={a} count={authorEntries(a.id).length} onPress={() => go(AUTHOR_HREF(a.id))} />)}</View>
      <View style={{ marginTop: space.lg }}>
        <Button compact variant="secondary" label={promise ? 'Hide our commitment' : 'Our commitment to community authors'} onPress={() => setPromise((x) => !x)} />
        {promise ? <CommunityPromise /> : null}
      </View>
      <View style={{ marginTop: space.sm }}><Button compact variant="ghost" label="Write for the library" onPress={() => go(tabHref('contribute'))} /></View>
    </View>
  );
}

function AuthorBanner({ a }: { a: GuideAuthor }) {
  const house = a.kind === 'house';
  const col = house ? palette.cyan : palette.gold;
  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: house ? palette.cyanLine : palette.goldLine, marginBottom: space.md }}>
      <Svg width="100%" height="100%" viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute' }}>
        <Defs><LinearGradient id={`ab${a.id.replace(/[^a-z0-9]/gi, '')}`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#1B2845" /><Stop offset="1" stopColor="#0A0F1C" /></LinearGradient></Defs>
        <Rect x="0" y="0" width="400" height="120" fill={`url(#ab${a.id.replace(/[^a-z0-9]/gi, '')})`} />
        <Path d="M0 96 Q100 70 200 96 T400 96" stroke={col} strokeOpacity="0.25" strokeWidth="1.2" fill="none" />
        <Path d="M0 104 Q100 78 200 104 T400 104" stroke={col} strokeOpacity="0.12" strokeWidth="1" fill="none" />
      </Svg>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg }}>
        <AuthorEmblem a={a} size={64} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text noTranslate accessibilityRole="header" style={[type.display, { color: col }]}>{a.name}</Text>
          <Text style={[type.caption, { color: palette.text }]}>{house ? 'Frozen Codex' : 'Community author'}</Text>
        </View>
      </View>
    </View>
  );
}

export function AuthorPage({ id }: { id: string }) {
  const c = catalogue();
  const lib = useLib();
  const op = useLibOp();
  const a = c.authorById.get(id);
  if (!a) return <EmptyState title="Author not found" body="This author may have changed their name. Browse the Hall of Scribes instead." />;
  const list = authorEntries(id);
  const rec = recognition(a);
  const ts = authorTopics(id);
  const ser = c.series.filter((s) => s.authorId === id);
  const saved = !!lib.authors[id];
  const facts = [['Kingdom', a.kingdom], ['Alliance', a.alliance], ['Discord', a.discord]].filter((x): x is [string, string] => !!x[1]);
  return (
    <View>
      <AuthorBanner a={a} />
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        <View style={{ flex: 1, minWidth: 140 }}><Button compact variant={saved ? 'secondary' : 'gold'} icon={saved ? UserCheck : UserPlus} label={saved ? 'Saved author' : 'Save author'} onPress={() => op(toggleAuthor(id))} /></View>
        {a.supportUrl ? <View style={{ flex: 1, minWidth: 140 }}><Button compact icon={Heart} label={`Support ${a.name}`} onPress={() => { Linking.openURL(a.supportUrl!).catch(() => undefined); }} /></View> : null}
      </View>
      {a.bio ? <Text style={[type.body, { marginTop: space.md }]}>{a.bio}</Text> : null}
      {facts.length ? (
        <View style={{ marginTop: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border }}>
          {facts.map(([k, v]) => <View key={k} style={{ flexDirection: 'row', paddingVertical: 3 }}><Text style={[type.caption, { width: 90 }]}>{k}</Text><Text noTranslate style={[type.body, { flex: 1, fontWeight: '700' }]} selectable>{v}</Text></View>)}
        </View>
      ) : null}
      <Text style={[type.caption, { fontSize: 11, color: palette.textMuted, marginTop: 6 }]}>Details from: {a.source}</Text>
      {rec.length ? (
        <>
          <ShelfTitle title="Recognition" sub="Earned from guides in the library. No rankings." />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {rec.map((r) => (
              <View key={r.title} style={{ paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: palette.goldLine, backgroundColor: palette.goldDim }}>
                <Text style={[type.caption, { color: palette.gold, fontWeight: '700' }]}>{r.title}</Text>
                <Text style={[type.caption, { fontSize: 11 }]}>{r.why}</Text>
              </View>
            ))}
          </View>
        </>
      ) : null}
      <ShelfTitle title={`${list.length} guide${list.length === 1 ? '' : 's'}`} sub={ts.length ? `Topics: ${ts.map((t) => t.title).join(', ')}` : undefined} />
      {ser.map((s) => <SeriesCard key={s.id} id={s.id} />)}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}><ViewToggle /></View>
      <EntryList list={[...list].sort((x, y) => (x.series?.id ?? '~').localeCompare(y.series?.id ?? '~') || (x.part ?? 0) - (y.part ?? 0) || x.guide.title.localeCompare(y.guide.title))} />
    </View>
  );
}

// ---------------------------------------------------------------- My Library

type Shelf = 'bookmarks' | 'reading' | 'completed' | 'collections' | 'authors' | 'sections' | 'notes';
const SHELVES: { id: Shelf; label: string }[] = [
  { id: 'bookmarks', label: 'Bookmarks' }, { id: 'reading', label: 'Reading' }, { id: 'completed', label: 'Completed' }, { id: 'collections', label: 'Collections' },
  { id: 'authors', label: 'Saved authors' }, { id: 'sections', label: 'Saved sections' }, { id: 'notes', label: 'Notes' },
];

export function MyLibrary({ initial }: { initial?: string }) {
  const c = catalogue();
  const lib = useLib();
  const op = useLibOp();
  const [shelf, setShelf] = useState<Shelf>(SHELVES.some((s) => s.id === initial) ? (initial as Shelf) : 'bookmarks');
  const updatedSince = c.entries.filter((e) => isUpdatedSince(e, lib));
  const count: Record<Shelf, number> = {
    bookmarks: Object.keys(lib.bookmarks).filter((id) => c.byId.has(id)).length,
    reading: continueReading(lib).length,
    completed: Object.values(lib.progress).filter((p) => p.done).length,
    collections: Object.keys(lib.collections).length,
    authors: Object.keys(lib.authors).length,
    sections: Object.keys(lib.sections).length,
    notes: Object.keys(lib.notes).length,
  };
  const byIds = (ids: string[]) => ids.map((id) => c.byId.get(id)).filter((e): e is LibEntry => !!e);
  return (
    <View>
      <PageHead title="My Library" sub="Your bookmarks, reading and notes for this profile" note="Kept with this profile, in your backups and on linked devices. Nothing here changes a guide." />
      {updatedSince.length ? (
        <View style={{ padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: tint(palette.success, 0.5), backgroundColor: palette.successDim, marginBottom: space.md }}>
          <Text style={[type.body, { fontWeight: '700' }]}>Updated by their authors since you read them</Text>
          {updatedSince.map((e) => <Text key={e.guide.id} onPress={() => go(GUIDE_HREF(e.guide.id))} style={[type.caption, { color: palette.cyan, marginTop: 2 }]}>{e.guide.title}{e.meta.changes?.[0] ? ` – ${e.meta.changes[0].note}` : ''}</Text>)}
        </View>
      ) : null}
      <ChipRow>{SHELVES.map((s) => <Chip key={s.id} label={`${s.label}${count[s.id] ? ` (${count[s.id]})` : ''}`} active={shelf === s.id} onPress={() => setShelf(s.id)} />)}</ChipRow>
      <View style={{ marginTop: space.md }}>
        {shelf === 'bookmarks' ? (count.bookmarks ? <><View style={{ alignItems: 'flex-end' }}><ViewToggle /></View><EntryList list={byIds(Object.entries(lib.bookmarks).sort((a, b) => b[1] - a[1]).map(([id]) => id))} /></> : <EmptyState title="No bookmarks yet" body="Tap the bookmark on any guide to keep it here." />) : null}
        {shelf === 'reading' ? (count.reading ? (
          <>
            {continueReading(lib).map(({ entry: e, progress: p }) => <GuideListRow key={e.guide.id} e={e} bookmarked={!!lib.bookmarks[e.guide.id]} progress={p} onBookmark={() => op(toggleBookmark(e.guide.id))}
              why={`Last read ${new Date(p.t).toLocaleDateString()}${e.guide.sections[p.s] ? ` · ${e.guide.sections[p.s]!.heading}` : ''}`}
              right={<Pressable onPress={() => go(GUIDE_HREF(e.guide.id, '&resume=1'))} accessibilityRole="button" style={{ padding: 6 }}><Text style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>Resume</Text></Pressable>} />)}
            <Button compact variant="ghost" icon={Trash2} label="Clear reading history" onPress={() => Alert.alert('Clear reading history?', 'Reading progress and read marks for this profile are removed. Bookmarks, notes and collections stay.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: () => op(clearHistory) }])} />
          </>
        ) : <EmptyState title="Nothing in progress" body="Guides you start reading appear here so you can resume them." />) : null}
        {shelf === 'completed' ? (count.completed ? <EntryList list={byIds(Object.entries(lib.progress).filter(([, p]) => p.done).sort((a, b) => b[1].t - a[1].t).map(([id]) => id))} extra={(e) => (
          <Text onPress={() => op(setDone(e.guide.id, false, 1))} accessibilityRole="button" style={[type.caption, { color: palette.cyan, fontSize: 12, marginTop: 2 }]}>Mark unread</Text>
        )} /> : <EmptyState title="No completed guides" body="Guides are marked as read when you reach the end, or with “Mark as read”." />) : null}
        {shelf === 'collections' ? <Collections /> : null}
        {shelf === 'authors' ? (count.authors ? <View style={{ gap: space.sm }}>{Object.keys(lib.authors).map((id) => c.authorById.get(id)).filter((a): a is GuideAuthor => !!a).map((a) => <AuthorCard key={a.id} a={a} count={authorEntries(a.id).length} saved onPress={() => go(AUTHOR_HREF(a.id))} />)}</View> : <EmptyState title="No saved authors" body="Open an author's page and tap Save author." />) : null}
        {shelf === 'sections' ? (count.sections ? Object.entries(lib.sections).sort((a, b) => b[1] - a[1]).map(([k]) => {
          const [gid, si] = k.split('#'); const e = c.byId.get(gid!); const sec = e?.guide.sections[Number(si)];
          if (!e || !sec) return null;
          return (
            <Pressable key={k} onPress={() => go(GUIDE_HREF(e.guide.id, `&section=${si}`))} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, marginBottom: space.sm }}>
              <View style={{ flex: 1 }}><Text style={[type.body, { fontWeight: '700' }]}>{sec.heading}</Text><Text style={[type.caption, { fontSize: 12 }]}>{e.guide.title} · <AuthorLink a={e.author} style={{ fontSize: 12 }} /></Text></View>
              <Pressable onPress={() => op(toggleSection(e.guide.id, Number(si)))} hitSlop={8} accessibilityLabel="Remove saved section"><X size={16} color={palette.textMuted} /></Pressable>
            </Pressable>
          );
        }) : <EmptyState title="No saved sections" body="Use the bookmark beside any section heading in a guide." />) : null}
        {shelf === 'notes' ? (count.notes ? Object.entries(lib.notes).sort((a, b) => b[1].t - a[1].t).map(([nid, n]) => {
          const e = c.byId.get(n.g);
          return (
            <Pressable key={nid} onPress={() => go(GUIDE_HREF(n.g, n.s !== undefined ? `&section=${n.s}` : ''))} accessibilityRole="button" style={{ padding: space.md, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: palette.cyanLine, marginBottom: space.sm }}>
              <Text style={[type.caption, { fontSize: 12, color: palette.cyan }]}>{e?.guide.title ?? 'Guide no longer in the library'}{e && n.s !== undefined && e.guide.sections[n.s] ? ` · ${e.guide.sections[n.s]!.heading}` : ''}</Text>
              <Text style={[type.body, { color: palette.textSecondary, marginTop: 2 }]}>{n.text}</Text>
            </Pressable>
          );
        }) : <EmptyState title="No notes yet" body="Add private notes from the note button beside a section, or at the end of a guide." />) : null}
      </View>
    </View>
  );
}

function Collections() {
  const c = catalogue();
  const lib = useLib();
  const op = useLibOp();
  const [open, setOpen] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [rename, setRename] = useState('');
  const list = Object.entries(lib.collections).sort((a, b) => a[1].name.localeCompare(b[1].name));
  const cur = open ? lib.collections[open] : undefined;
  const input = { borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, padding: space.sm, backgroundColor: palette.bg, flex: 1 } as const;
  if (open && cur) {
    const entries = cur.ids.map((id) => c.byId.get(id)).filter((e): e is LibEntry => !!e);
    return (
      <View>
        <Pressable onPress={() => setOpen(null)} accessibilityRole="button" style={{ marginBottom: space.sm }}><Text style={[type.caption, { color: palette.cyan }]}>‹ All collections</Text></Pressable>
        {renaming === open ? (
          <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
            <TextInput value={rename} onChangeText={setRename} maxLength={60} autoFocus accessibilityLabel="Collection name" style={[type.body, input]} />
            <Button compact label="Save" onPress={() => { op(renameCollection(open, rename)); setRenaming(null); }} />
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Text style={[type.title, { color: palette.gold, flex: 1 }]}>{cur.name}</Text>
            <Pressable onPress={() => { setRenaming(open); setRename(cur.name); }} hitSlop={8} accessibilityLabel="Rename collection"><Pencil size={18} color={palette.textSecondary} /></Pressable>
            <Pressable onPress={() => Alert.alert(`Delete “${cur.name}”?`, 'The collection is removed. The guides in it are not affected.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { op(deleteCollection(open)); setOpen(null); } }])} hitSlop={8} accessibilityLabel="Delete collection"><Trash2 size={18} color={palette.danger} /></Pressable>
          </View>
        )}
        <Text style={[type.caption, { marginBottom: space.md }]}>{entries.length} guide{entries.length === 1 ? '' : 's'}</Text>
        {entries.length ? entries.map((e) => <GuideListRow key={e.guide.id} e={e} bookmarked={!!lib.bookmarks[e.guide.id]} progress={lib.progress[e.guide.id]} onBookmark={() => op(toggleBookmark(e.guide.id))}
          right={<Pressable onPress={() => op(toggleInCollection(open, e.guide.id))} hitSlop={8} accessibilityLabel={`Remove ${e.guide.title} from collection`} style={{ padding: 6 }}><X size={16} color={palette.textMuted} /></Pressable>} />)
          : <EmptyState title="Empty collection" body="Open a guide and use “Add to a collection” in its toolbar." />}
      </View>
    );
  }
  return (
    <View>
      {list.map(([cid, col]) => (
        <Pressable key={cid} onPress={() => setOpen(cid)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, marginBottom: space.sm }}>
          <Text style={[type.body, { fontWeight: '700', flex: 1 }]}>{col.name}</Text>
          <Text style={type.caption}>{col.ids.length}</Text>
          <ChevronRight size={16} color={palette.textMuted} />
        </Pressable>
      ))}
      {!list.length ? <Text style={[type.caption, { marginBottom: space.sm }]}>Make your own collections, for example “Alliance Leadership” or “Upcoming Events”.</Text> : null}
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
        <TextInput value={name} onChangeText={setName} placeholder="New collection name" placeholderTextColor={palette.textMuted} maxLength={60} accessibilityLabel="New collection name" style={[type.body, input]} />
        <Button compact label="Create" disabled={!name.trim()} onPress={() => { op((l: LibraryState) => createCollection(l, name).lib); setName(''); }} />
      </View>
    </View>
  );
}
