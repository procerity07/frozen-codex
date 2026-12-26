import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, useWindowDimensions } from 'react-native';
import { router, type Href } from 'expo-router';
import { BookOpen, Bookmark, BookmarkCheck, Check, ChevronDown, ChevronLeft, ChevronRight, Eye, EyeOff, FolderPlus, Lightbulb, ListTree, Minus, Pencil, Plus, Share2, StickyNote, TriangleAlert, Wrench } from 'lucide-react-native';
import { palette, radius, space, tint, type } from '@/theme';
import { BottomSheet, Button, Card, Chip, Screen, haptic, type Scroller } from '@/components/ui';
import { Block, DocFooter, DocHeader, PointsSection, ZoomView } from '@/components/domain/DocGuide';
import { useWebLayout } from '@/lib/layout';
import { useAppStore } from '@/store/useAppStore';
import { useEvents } from '@/store/useLiveData';
import {
  APPRECIATIONS, SUBJECT_HREF, TOOL_LINKS, TOPIC_HREF, GUIDE_HREF, SERIES_HREF, contentVersion, isUpdatedSince, otherPerspectives, seriesNeighbours,
  seriesProgress, shortDate, subjectCollections, type LibEntry, type LibraryState,
} from '@/lib/library';
import { createCollection, saveNote, saveProgress, setDone, toggleAppreciation, toggleBookmark, toggleInCollection, toggleSection } from '@/lib/libraryOps';
import { AuthorLink, EntryBadges, GuideCover, GuideListRow, MetaLine, Ornament, go } from './Cards';
import { shareGuide, useLib, useLibOp, useLibPrefs } from './useLibrary';

const SCALES = [0.9, 1, 1.15, 1.3, 1.45];
type Zoom = { img: string; aspect: number; caption: string };

function back() {
  if (router.canGoBack()) router.back(); else router.replace('/tools/guides?view=Guides' as Href);
}

/**
 * Reading page for one guide. The author's document (cover, sections, blocks, footer and support link) is drawn
 * exactly as before; everything Frozen Codex adds (toolbar, contents, notes, tools, other guides) sits around it
 * and is labelled as separate from the original.
 */
export function GuideReader({ e, resume, section }: { e: LibEntry; resume?: boolean; section?: number }) {
  const id = e.guide.id;
  const lib = useLib();
  const op = useLibOp();
  const [prefs, setPrefs] = useLibPrefs();
  const layout = useWebLayout();
  const sideToc = layout === 'wide' || layout === 'compact';
  // Small phones: the arrow alone, so every button fits.
  const small = useWindowDimensions().width < 390;
  const scale = prefs.textScale;
  const version = contentVersion(e);
  const progress = lib.progress[id];
  const [focus, setFocus] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [zoom, setZoom] = useState<Zoom | null>(null);
  const [collOpen, setCollOpen] = useState(false);
  const [editing, setEditing] = useState<{ id: string | null; s?: number; text: string } | null>(null);
  const [pct, setPct] = useState(progress?.done ? 100 : progress?.p ?? 0);
  const [cur, setCur] = useState(progress?.s ?? 0);
  const scrollRef = useRef<Scroller | null>(null);
  const top = useRef(0);
  const ys = useRef<number[]>([]);
  const pos = useRef({ s: progress?.s ?? 0, p: progress?.p ?? 0, dirty: false });
  const jumped = useRef(false);
  const wasUpdated = useRef(isUpdatedSince(e, lib)).current;
  const startedAt = useRef(progress?.s ?? 0).current;

  // Opening a guide records it as recently read (and the content version seen). Progress is then saved every few
  // seconds while it changes and once more on leaving, never on each scroll event.
  useEffect(() => {
    op(saveProgress(id, pos.current.s, pos.current.p, version));
    const flush = () => {
      if (!pos.current.dirty) return;
      pos.current.dirty = false;
      op(saveProgress(id, pos.current.s, pos.current.p, version));
      if (pos.current.p >= 98 && !useAppStore.getState().library?.progress?.[id]?.done) op(setDone(id, true, version));
    };
    const t = setInterval(flush, 3000);
    return () => { clearInterval(t); flush(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const scrollToSection = useCallback((i: number) => {
    const y = ys.current[i];
    if (y === undefined) return;
    scrollRef.current?.scrollTo({ y: Math.max(0, top.current + y - 8), animated: true });
    setTocOpen(false);
  }, []);

  const onScroll = useCallback((ev: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = ev.nativeEvent;
    const max = Math.max(1, contentSize.height - layoutMeasurement.height);
    const p = Math.min(100, Math.max(0, Math.round((contentOffset.y / max) * 100)));
    let s = 0;
    ys.current.forEach((y, i) => { if (top.current + y <= contentOffset.y + 120) s = i; });
    if (p !== pos.current.p || s !== pos.current.s) { pos.current = { s, p, dirty: true }; setPct(p); setCur(s); }
  }, []);

  const target = section !== undefined ? section : resume ? progress?.s : undefined;
  const onSectionLayout = useCallback((i: number, y: number) => {
    ys.current[i] = y;
    if (target !== undefined && i === target && !jumped.current) { jumped.current = true; setTimeout(() => scrollToSection(i), 350); }
  }, [target, scrollToSection]);

  const notes = useMemo(() => Object.entries(lib.notes).filter(([, n]) => n.g === id).sort((a, b) => a[1].t - b[1].t), [lib.notes, id]);
  const bookmarked = !!lib.bookmarks[id];
  const headings = e.guide.sections.map((s) => s.heading);

  const toolbar = (
    <View style={{ backgroundColor: palette.bg, borderBottomWidth: 1, borderBottomColor: palette.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, paddingVertical: 4, gap: 2 }}>
        <Pressable onPress={back} accessibilityRole="button" accessibilityLabel="Back to the library" hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingRight: 8 }}>
          <ChevronLeft size={18} color={palette.cyan} /><Text style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>{small ? '' : 'Library'}</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <ToolButton label="Smaller text" onPress={() => setPrefs({ textScale: SCALES[Math.max(0, SCALES.indexOf(scale) - 1)] ?? 1 })} disabled={scale <= SCALES[0]!}><Minus size={16} color={palette.text} /></ToolButton>
        <Text style={[type.caption, { width: 22, textAlign: 'center' }]} accessibilityLabel={`Text size ${Math.round(scale * 100)}%`}>Aa</Text>
        <ToolButton label="Larger text" onPress={() => setPrefs({ textScale: SCALES[Math.min(SCALES.length - 1, SCALES.indexOf(scale) + 1)] ?? 1 })} disabled={scale >= SCALES[SCALES.length - 1]!}><Plus size={16} color={palette.text} /></ToolButton>
        {!sideToc ? <ToolButton label="Contents" onPress={() => setTocOpen((x) => !x)} active={tocOpen}><ListTree size={18} color={tocOpen ? palette.gold : palette.text} /></ToolButton> : null}
        <ToolButton label={focus ? 'Leave reading mode' : 'Distraction-free reading'} onPress={() => setFocus((x) => !x)} active={focus}>{focus ? <EyeOff size={18} color={palette.gold} /> : <Eye size={18} color={palette.text} />}</ToolButton>
        <ToolButton label={bookmarked ? 'Remove bookmark' : 'Bookmark guide'} onPress={() => op(toggleBookmark(id))} active={bookmarked}>{bookmarked ? <BookmarkCheck size={18} color={palette.gold} /> : <Bookmark size={18} color={palette.text} />}</ToolButton>
        <ToolButton label="Add to a collection" onPress={() => setCollOpen(true)}><FolderPlus size={18} color={palette.text} /></ToolButton>
        <ToolButton label="Share guide" onPress={() => { void shareGuide(e); }}><Share2 size={18} color={palette.text} /></ToolButton>
      </View>
      <View style={{ height: 3, backgroundColor: palette.surface }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }}>
        <View style={{ width: `${pct}%`, height: 3, backgroundColor: progress?.done ? palette.success : palette.gold }} />
      </View>
      {tocOpen && !sideToc ? <View style={{ maxHeight: 320, borderTopWidth: 1, borderTopColor: palette.border }}><ScrollView><Toc headings={headings} cur={cur} onPick={scrollToSection} lib={lib} id={id} /></ScrollView></View> : null}
    </View>
  );

  const body = useMemo(() => (
    <Sections e={e} scale={scale} lib={lib} editing={editing} setEditing={setEditing} onZoom={setZoom} onLayoutSection={onSectionLayout}
      onToggleSection={(i) => op(toggleSection(id, i))} onSaveNote={(nid, s, text) => { op((l) => saveNote(l, nid, id, s, text).lib); setEditing(null); }} />
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ), [e, scale, lib.sections, lib.notes, editing, onSectionLayout]);

  const page = (
    <Screen scrollTop scrollRef={scrollRef} onScroll={onScroll} sticky={toolbar}>
      {!focus ? <LibraryHeader e={e} lib={lib} updated={wasUpdated} /> : null}
      {e.guide.doc ? <DocHeader g={e.guide} /> : (
        <View style={{ marginBottom: space.md }}>
          <Text style={[type.title, { color: palette.gold, marginTop: space.xs }]}>{e.guide.title}</Text>
          <Text style={[type.bodySecondary, { marginTop: 4 }]}>{e.guide.summary}</Text>
        </View>
      )}
      {!focus && progress && startedAt > 0 && !resume && section === undefined && headings[startedAt] ? (
        <Pressable onPress={() => scrollToSection(startedAt)} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: palette.cyanLine, backgroundColor: palette.cyanDim, marginBottom: space.md }}>
          <BookOpen size={16} color={palette.cyan} />
          <Text style={[type.caption, { flex: 1, color: palette.text }]}>Continue where you left off: <Text style={{ fontWeight: '700' }}>{headings[startedAt]}</Text></Text>
          <ChevronRight size={16} color={palette.cyan} />
        </Pressable>
      ) : null}
      {!focus && !sideToc && headings.length > 2 ? <TocCard headings={headings} cur={cur} onPick={scrollToSection} lib={lib} id={id} /> : null}
      <View onLayout={(ev: LayoutChangeEvent) => { top.current = ev.nativeEvent.layout.y; }}>{body}</View>
      <Ornament label="END OF ORIGINAL GUIDE" />
      {e.guide.doc ? <DocFooter g={e.guide} /> : <Text style={[type.caption, { textAlign: 'center' }]}>Written for Frozen Codex.</Text>}
      <EndMatter e={e} lib={lib} focus={focus} notes={notes} onEdit={setEditing} onAddNote={() => setEditing({ id: null, text: '' })} editing={editing} onJump={scrollToSection} />
      {zoom ? <ZoomView {...zoom} onClose={() => setZoom(null)} /> : null}
      <CollectionSheet visible={collOpen} onClose={() => setCollOpen(false)} guideId={id} lib={lib} />
    </Screen>
  );

  if (!sideToc || focus) return page;
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: palette.bg }}>
      <View style={{ width: 250, borderRightWidth: 1, borderRightColor: palette.border, paddingTop: space.md }}>
        <Text style={[type.caption, { color: palette.gold, letterSpacing: 1.5, fontFamily: 'Cinzel_700Bold', paddingHorizontal: space.md, marginBottom: space.sm }]}>CONTENTS</Text>
        <ScrollView><Toc headings={headings} cur={cur} onPick={scrollToSection} lib={lib} id={id} /></ScrollView>
      </View>
      <View style={{ flex: 1 }}>{page}</View>
    </View>
  );
}

function ToolButton({ children, onPress, label, active, disabled }: { children: React.ReactNode; onPress: () => void; label: string; active?: boolean; disabled?: boolean }) {
  return (
    <Pressable onPress={() => { haptic(); onPress(); }} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!active, disabled: !!disabled }} hitSlop={4}
      style={({ pressed }) => ({ width: 36, height: 36, borderRadius: 18, flexShrink: 1, minWidth: 28, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.35 : pressed ? 0.6 : 1, backgroundColor: active ? palette.goldDim : 'transparent' })}>
      {children}
    </Pressable>
  );
}

function Toc({ headings, cur, onPick, lib, id }: { headings: string[]; cur: number; onPick: (i: number) => void; lib: LibraryState; id: string }) {
  return (
    <View style={{ paddingVertical: 4 }}>
      {headings.map((h, i) => (
        <Pressable key={i} onPress={() => onPick(i)} accessibilityRole="button" accessibilityState={{ selected: i === cur }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: space.md, borderLeftWidth: 3, borderLeftColor: i === cur ? palette.gold : 'transparent', backgroundColor: i === cur ? palette.goldDim : 'transparent' }}>
          <Text style={[type.caption, { flex: 1, color: i === cur ? palette.text : palette.textSecondary, fontWeight: i === cur ? '700' : '500' }]} numberOfLines={2}>{h}</Text>
          {lib.sections[`${id}#${i}`] ? <BookmarkCheck size={12} color={palette.gold} /> : null}
        </Pressable>
      ))}
    </View>
  );
}

function TocCard(p: { headings: string[]; cur: number; onPick: (i: number) => void; lib: LibraryState; id: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, marginBottom: space.md, backgroundColor: palette.surface }}>
      <Pressable onPress={() => setOpen((x) => !x)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: space.sm }}>
        <ListTree size={16} color={palette.gold} />
        <Text style={[type.caption, { flex: 1, color: palette.text, fontWeight: '700' }]}>Contents · {p.headings.length} sections</Text>
        <ChevronDown size={16} color={palette.textSecondary} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
      </Pressable>
      {open ? <Toc {...p} /> : null}
    </View>
  );
}

/** Frozen Codex's own card above the guide: who wrote it, topics, reading time and dates. */
function LibraryHeader({ e, lib, updated }: { e: LibEntry; lib: LibraryState; updated: boolean }) {
  const p = lib.progress[e.guide.id];
  return (
    <View style={{ flexDirection: 'row', gap: space.md, marginBottom: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.goldLine }}>
      <View style={{ width: 64 }}><GuideCover e={e} compact /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[type.caption, { fontSize: 11, color: palette.textMuted, letterSpacing: 1 }]}>{e.community ? 'COMMUNITY GUIDE · THE CODEX LIBRARY' : 'FROZEN CODEX GUIDE'}</Text>
        <Text style={[type.caption, { marginTop: 2 }]}>By <AuthorLink a={e.author} /></Text>
        <MetaLine e={e} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
          {e.topics.map((t) => <Text key={t.id} onPress={() => go(TOPIC_HREF(t.id))} accessibilityRole="link" style={[type.caption, { fontSize: 12, color: palette.cyan }]}>{t.title}</Text>).reduce<React.ReactNode[]>((acc, x, i) => (i ? [...acc, <Text key={`d${i}`} style={[type.caption, { fontSize: 12 }]}>·</Text>, x] : [x]), [])}
        </View>
        <EntryBadges e={e} updated={updated} />
        {e.meta.added ? <Text style={[type.caption, { fontSize: 12, color: palette.textMuted, marginTop: 2 }]}>Added to Frozen Codex {shortDate(e.meta.added)}{e.meta.contentUpdated ? ` · Author update ${shortDate(e.meta.contentUpdated)}` : ''}{p?.done ? ' · You have read this' : p ? ` · ${p.p}% read` : ''}</Text> : null}
        {updated && e.meta.changes?.length ? <Text style={[type.caption, { fontSize: 12, color: palette.success, marginTop: 2 }]}>What changed: {e.meta.changes[0]!.note}</Text> : null}
        {e.meta.outdated ? (
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, padding: 6, borderRadius: radius.sm, backgroundColor: tint(palette.warning, 0.12) }}>
            <TriangleAlert size={14} color={palette.warning} />
            <Text style={[type.caption, { flex: 1, fontSize: 12 }]}>Frozen Codex note (not part of the guide): {e.meta.outdated}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** The guide's sections, each with section bookmark and private-note buttons. */
const Sections = memo(function Sections({ e, scale, lib, editing, setEditing, onZoom, onLayoutSection, onToggleSection, onSaveNote }: {
  e: LibEntry; scale: number; lib: LibraryState; editing: { id: string | null; s?: number; text: string } | null;
  setEditing: (x: { id: string | null; s?: number; text: string } | null) => void; onZoom: (z: Zoom) => void;
  onLayoutSection: (i: number, y: number) => void; onToggleSection: (i: number) => void; onSaveNote: (id: string | null, s: number | undefined, text: string) => void;
}) {
  const doc = !!e.guide.doc;
  return (
    <>
      {e.guide.sections.map((s, i) => {
        const marked = !!lib.sections[`${e.guide.id}#${i}`];
        const secNotes = Object.entries(lib.notes).filter(([, n]) => n.g === e.guide.id && n.s === i);
        const isTips = !doc && /tip/i.test(s.heading);
        return (
          <View key={`${i}-${s.heading}`} onLayout={(ev) => onLayoutSection(i, ev.nativeEvent.layout.y)} style={{ marginBottom: doc ? space.lg : space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: space.sm }}>
              {!doc ? (isTips ? <Lightbulb size={16} color={palette.gold} style={{ marginTop: 3 }} /> : <BookOpen size={16} color={palette.cyan} style={{ marginTop: 3 }} />) : null}
              <Text accessibilityRole="header" style={doc ? [type.title, { color: palette.gold, fontSize: 20 * scale, lineHeight: 28 * scale, flex: 1 }] : [type.heading, { color: isTips ? palette.gold : palette.cyan, flex: 1, fontSize: 16 * scale, lineHeight: 22 * scale }]}>{s.heading}</Text>
              <Pressable onPress={() => onToggleSection(i)} hitSlop={8} accessibilityRole="button" accessibilityLabel={marked ? `Remove bookmark from ${s.heading}` : `Bookmark section ${s.heading}`} style={{ padding: 4 }}>
                {marked ? <BookmarkCheck size={16} color={palette.gold} /> : <Bookmark size={16} color={palette.textMuted} />}
              </Pressable>
              <Pressable onPress={() => setEditing({ id: null, s: i, text: '' })} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Add a private note to ${s.heading}`} style={{ padding: 4 }}>
                <StickyNote size={16} color={palette.textMuted} />
              </Pressable>
            </View>
            {s.blocks ? s.blocks.map((b, k) => <Block key={k} b={b} onZoom={onZoom} scale={scale} />)
              : doc ? s.points.map((p, k) => <Block key={k} b={{ p }} onZoom={onZoom} scale={scale} />)
              : <PointsSection s={s} scale={scale} />}
            {secNotes.map(([nid, n]) => editing?.id === nid ? null : <PrivateNote key={nid} text={n.text} onEdit={() => setEditing({ id: nid, s: i, text: n.text })} />)}
            {editing && editing.s === i ? <NoteEditor key={editing.id ?? 'new'} initial={editing.text} onCancel={() => setEditing(null)} onSave={(t) => onSaveNote(editing.id, i, t)} /> : null}
          </View>
        );
      })}
    </>
  );
});

function PrivateNote({ text, onEdit, where }: { text: string; onEdit: () => void; where?: string }) {
  return (
    <View style={{ borderWidth: 1, borderStyle: 'dashed', borderColor: palette.cyanLine, borderRadius: radius.sm, padding: space.sm, marginBottom: space.sm, backgroundColor: tint(palette.cyan, 0.05) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
        <StickyNote size={12} color={palette.cyan} />
        <Text style={[type.caption, { fontSize: 11, color: palette.cyan, flex: 1, letterSpacing: 0.5 }]}>YOUR PRIVATE NOTE{where ? ` · ${where}` : ''} · NOT PART OF THE GUIDE</Text>
        <Pressable onPress={onEdit} hitSlop={8} accessibilityRole="button" accessibilityLabel="Edit note"><Pencil size={14} color={palette.cyan} /></Pressable>
      </View>
      <Text style={[type.body, { color: palette.textSecondary }]}>{text}</Text>
    </View>
  );
}

function NoteEditor({ initial, onSave, onCancel }: { initial: string; onSave: (t: string) => void; onCancel: () => void }) {
  const [t, setT] = useState(initial);
  return (
    <View style={{ borderWidth: 1, borderColor: palette.cyan, borderRadius: radius.sm, padding: space.sm, marginBottom: space.sm, gap: space.sm, backgroundColor: palette.surface }}>
      <Text style={[type.caption, { fontSize: 12 }]}>Private note. Kept with this profile (and in your backups and linked devices); never added to the guide.</Text>
      <TextInput value={t} onChangeText={setT} multiline autoFocus maxLength={2000} placeholder="Your note" placeholderTextColor={palette.textMuted} accessibilityLabel="Note text"
        style={[type.body, { minHeight: 70, textAlignVertical: 'top', borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, padding: space.sm, backgroundColor: palette.bg }]} />
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}><Button compact label={initial && !t.trim() ? 'Delete note' : 'Save note'} onPress={() => onSave(t)} /></View>
        <View style={{ flex: 1 }}><Button compact variant="secondary" label="Cancel" onPress={onCancel} /></View>
      </View>
    </View>
  );
}

/** Everything after the original guide: read status, appreciation, series, tools, other authors and notes. */
function EndMatter({ e, lib, focus, notes, onEdit, onAddNote, editing, onJump }: { onJump: (i: number) => void; e: LibEntry; lib: LibraryState; focus: boolean; notes: [string, LibraryState['notes'][string]][]; onEdit: (x: { id: string | null; s?: number; text: string } | null) => void; onAddNote: () => void; editing: { id: string | null; s?: number; text: string } | null }) {
  const op = useLibOp();
  const events = useEvents();
  const id = e.guide.id;
  const done = !!lib.progress[id]?.done;
  const { prev, next } = seriesNeighbours(e);
  const sp = e.series ? seriesProgress(e.series, lib) : null;
  const others = useMemo(() => otherPerspectives(e), [e]);
  const cols = useMemo(() => subjectCollections().filter((c) => e.subjects.some((s) => s.id === c.subject.id)), [e]);
  const tools = (e.meta.tools ?? []).map((t) => TOOL_LINKS[t]);
  const eventLinks = (e.meta.events ?? []).map((eid) => events.find((x) => x.id === eid)).filter((x): x is NonNullable<typeof x> => !!x);
  const thanks = lib.thanks[id] ?? [];
  const general = notes.filter(([, n]) => n.s === undefined);
  const sectionNotes = notes.filter(([, n]) => n.s !== undefined);
  return (
    <View style={{ marginTop: space.lg }}>
      <Button icon={done ? Check : BookOpen} variant={done ? 'secondary' : 'gold'} label={done ? 'Read · mark as unread' : 'Mark as read'} onPress={() => op(setDone(id, !done, contentVersion(e)))} />
      {sp ? (
        <Card style={{ marginTop: space.md }} accent={palette.gold}>
          <Text style={[type.caption, { fontSize: 11, letterSpacing: 1, color: palette.textMuted }]}>SERIES BY <Text noTranslate>{e.author.name.toUpperCase()}</Text></Text>
          <Text onPress={() => go(SERIES_HREF(sp.series.id))} style={[type.heading, { color: palette.gold }]}>{sp.series.title}</Text>
          <Text style={[type.caption, { marginBottom: space.sm }]}>{sp.done} of {sp.entries.length} parts read</Text>
          {sp.entries.map((x, i) => (
            <Pressable key={x.guide.id} onPress={() => x.guide.id !== id && go(GUIDE_HREF(x.guide.id))} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
              {lib.progress[x.guide.id]?.done ? <Check size={16} color={palette.success} /> : <Text style={[type.caption, { width: 16, textAlign: 'center' }]}>{i + 1}</Text>}
              <Text style={[type.body, { flex: 1, fontWeight: x.guide.id === id ? '700' : '400', color: x.guide.id === id ? palette.gold : palette.text }]}>{x.guide.doc?.subtitle ?? x.guide.title}</Text>
              {x.guide.id === id ? <Text style={[type.caption, { fontSize: 11 }]}>Reading</Text> : null}
            </Pressable>
          ))}
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
            {prev ? <View style={{ flex: 1 }}><Button compact variant="secondary" label={`‹ Part ${prev.part}`} onPress={() => router.replace(GUIDE_HREF(prev.guide.id) as Href)} /></View> : null}
            {next ? <View style={{ flex: 1 }}><Button compact label={`Part ${next.part} ›`} onPress={() => router.replace(GUIDE_HREF(next.guide.id) as Href)} /></View> : null}
          </View>
        </Card>
      ) : null}
      {e.community && !focus ? (
        <Card style={{ marginTop: space.md }}>
          <Text style={[type.heading, { color: palette.gold }]}>Appreciate this guide</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
            {APPRECIATIONS.map((a) => <Chip key={a.id} label={a.label} active={thanks.includes(a.id)} color={palette.gold} onPress={() => op(toggleAppreciation(id, a.id))} />)}
          </View>
          <Text style={[type.caption, { fontSize: 12, marginTop: space.sm }]}>Saved on this device only. Frozen Codex does not collect or send these, so <Text noTranslate>{e.author.name}</Text> does not see them.{e.author.discord ? ` To thank the author directly, their guide credits give Discord: ` : ''}{e.author.discord ? <Text noTranslate style={{ color: palette.text, fontWeight: '700' }}>{e.author.discord}</Text> : null}{e.author.discord ? '.' : ''}</Text>
        </Card>
      ) : null}
      {!focus && (tools.length || eventLinks.length) ? (
        <>
          <Ornament label="FROZEN CODEX TOOLS" />
          <Text style={[type.caption, { fontSize: 12, marginBottom: space.sm }]}>Tools in this app related to the guide. Not part of the author's work.</Text>
          {eventLinks.map((ev) => <LinkRow key={ev.id} label={ev.name} sub="Event dates, rules and rewards" onPress={() => go(`/event/${ev.id}`)} />)}
          {tools.map((t) => <LinkRow key={t.href} label={t.label} sub={t.sub} onPress={() => go(t.href)} />)}
        </>
      ) : null}
      {!focus && (others.length || cols.length) ? (
        <>
          <Ornament label="OTHER COMMUNITY PERSPECTIVES" />
          <Text style={[type.caption, { fontSize: 12, marginBottom: space.sm }]}>Separate guides by other authors on the same subject, each in their own words.</Text>
          {others.map((o) => <GuideListRow key={o.guide.id} e={o} bookmarked={!!lib.bookmarks[o.guide.id]} progress={lib.progress[o.guide.id]} onBookmark={() => op(toggleBookmark(o.guide.id))} />)}
          {cols.map((c) => <LinkRow key={c.subject.id} label={`All ${c.subject.title} guides`} sub={`${c.entries.length} guides · ${c.byAuthor.length} authors`} onPress={() => go(SUBJECT_HREF(c.subject.id))} />)}
        </>
      ) : null}
      <Ornament label="YOUR NOTES" />
      <Text style={[type.caption, { fontSize: 12, marginBottom: space.sm }]}>Private to this profile. Notes never change the guide.</Text>
      {general.map(([nid, n]) => editing?.id === nid ? null : <PrivateNote key={nid} text={n.text} onEdit={() => onEdit({ id: nid, text: n.text })} />)}
      {sectionNotes.map(([nid, n]) => <PrivateNote key={nid} where={e.guide.sections[n.s!]?.heading} text={n.text} onEdit={() => { onEdit({ id: nid, s: n.s, text: n.text }); onJump(n.s!); }} />)}
      {editing && editing.s === undefined ? (
        <NoteEditor initial={editing.text} onCancel={() => onEdit(null)} onSave={(t) => { op((l) => saveNote(l, editing.id, id, undefined, t).lib); onEdit(null); }} />
      ) : <Button compact variant="secondary" icon={StickyNote} label="Add a note" onPress={onAddNote} />}
      {!focus ? <View style={{ marginTop: space.lg }}><LinkRow icon={Wrench} label="Report a problem or suggest a correction" sub="Goes to the Contribute page" onPress={() => go('/tools/guides?view=Guides&tab=contribute')} /></View> : null}
    </View>
  );
}

function LinkRow({ label, sub, onPress, icon: Icon = ChevronRight }: { label: string; sub?: string; onPress: () => void; icon?: typeof ChevronRight }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, marginBottom: space.sm, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ flex: 1 }}>
        <Text style={[type.body, { fontWeight: '700' }]}>{label}</Text>
        {sub ? <Text style={[type.caption, { fontSize: 12 }]}>{sub}</Text> : null}
      </View>
      <Icon size={16} color={palette.cyan} />
    </Pressable>
  );
}

/** Add the guide to any number of the player's own collections, or start a new one. */
export function CollectionSheet({ visible, onClose, guideId, lib }: { visible: boolean; onClose: () => void; guideId: string; lib: LibraryState }) {
  const op = useLibOp();
  const [name, setName] = useState('');
  const list = Object.entries(lib.collections).sort((a, b) => a[1].name.localeCompare(b[1].name));
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Add to a collection" subtitle="Your own collections. A guide can be in several." heightRatio={0.6}>
      {list.map(([cid, c]) => {
        const on = c.ids.includes(guideId);
        return (
          <Pressable key={cid} onPress={() => op(toggleInCollection(cid, guideId))} accessibilityRole="checkbox" accessibilityState={{ checked: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: palette.border }}>
            <View style={{ width: 20, height: 20, borderRadius: 4, borderWidth: 1.5, borderColor: on ? palette.gold : palette.textMuted, backgroundColor: on ? palette.gold : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Check size={14} color={palette.bg} /> : null}</View>
            <Text style={[type.body, { flex: 1 }]}>{c.name}</Text>
            <Text style={type.caption}>{c.ids.length}</Text>
          </Pressable>
        );
      })}
      {!list.length ? <Text style={[type.caption, { marginBottom: space.sm }]}>No collections yet. Name your first one below, for example “Upcoming Events”.</Text> : null}
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md, alignItems: 'center' }}>
        <TextInput value={name} onChangeText={setName} placeholder="New collection name" placeholderTextColor={palette.textMuted} maxLength={60} accessibilityLabel="New collection name"
          style={[type.body, { flex: 1, borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, padding: space.sm, backgroundColor: palette.bg }]} />
        <Button compact label="Create" disabled={!name.trim()} onPress={() => { op((l) => createCollection(l, name, guideId).lib); setName(''); }} />
      </View>
    </BottomSheet>
  );
}
