import { memo, useState, type ReactNode } from 'react';
import { Image, PixelRatio, Pressable, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { router, type Href } from 'expo-router';
import { Bookmark, BookmarkCheck, ChevronRight, Clock, Layers } from 'lucide-react-native';
import { palette, radius, space, tint, type } from '@/theme';
import { haptic } from '@/components/ui';
import { IMAGES } from '@/components/domain/guideImages';
import { AUDIENCE_LABELS, AUTHOR_HREF, GUIDE_HREF, PLAYSTYLE_LABELS, initials, type LibEntry, type LibraryProgress } from '@/lib/library';
import type { GuideAuthor, GuideTopic } from '@/types/library';
import { iconFor } from './icons';

export const go = (href: string) => router.push(href as Href);

/** The cover picture for a guide: the author's own cover art when there is one, otherwise a book cover drawn
 *  from the guide's topic colour and subject motif. Never a remote image. */
export const GuideCover = memo(function GuideCover({ e, height, compact }: { e: LibEntry; height?: number; compact?: boolean }) {
  const art = e.meta.cover ?? e.guide.doc?.cover;
  const tone = e.topics[0]?.tone ?? '#34497A';
  const Motif = iconFor(e.subjects[0]?.motif ?? e.topics[0]?.icon);
  const label = (e.series?.title ?? e.subjects[0]?.title ?? e.topics[0]?.title ?? '').toUpperCase();
  const box = { width: '100%' as const, height: height ?? undefined, aspectRatio: height ? undefined : 3 / 4, borderRadius: radius.sm, overflow: 'hidden' as const, backgroundColor: palette.surface };
  if (art && IMAGES[art]) {
    return (
      <View style={box}>
        <Image source={IMAGES[art]} accessibilityLabel={`${e.guide.title} cover`} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} resizeMode="cover" />
        <View pointerEvents="none" style={{ position: 'absolute', top: 4, left: 4, right: 4, bottom: 4, borderWidth: 1, borderColor: palette.goldLine, borderRadius: radius.sm - 2 }} />
      </View>
    );
  }
  const gid = `g${e.guide.id.replace(/[^a-z0-9]/gi, '')}`;
  return (
    <View style={box} accessible accessibilityLabel={`${e.guide.title} cover`}>
      <Svg width="100%" height="100%" viewBox="0 0 120 160" preserveAspectRatio="none" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0" stopColor={tone} stopOpacity="1" />
            <Stop offset="1" stopColor="#0A0F1C" stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="120" height="160" fill={`url(#${gid})`} />
        {/* spine */}
        <Rect x="0" y="0" width="9" height="160" fill="#000" opacity="0.28" />
        <Rect x="9" y="0" width="0.8" height="160" fill={palette.gold} opacity="0.55" />
        {/* double gold frame with corner ornaments */}
        <Rect x="15" y="7" width="98" height="146" rx="3" fill="none" stroke={palette.gold} strokeOpacity="0.7" strokeWidth="0.9" />
        <Rect x="18.5" y="10.5" width="91" height="139" rx="2" fill="none" stroke={palette.gold} strokeOpacity="0.35" strokeWidth="0.5" />
        {[[18.5, 10.5], [109.5, 10.5], [18.5, 149.5], [109.5, 149.5]].map(([x, y], i) => <Path key={i} d={`M${x} ${y! - 3} L${x! + 3} ${y} L${x} ${y! + 3} L${x! - 3} ${y} Z`} fill={palette.gold} opacity="0.8" />)}
        {/* arch behind the motif */}
        <Path d="M38 96 L38 62 Q64 30 90 62 L90 96" fill="#000" fillOpacity="0.18" stroke={palette.gold} strokeOpacity="0.4" strokeWidth="0.6" />
        <Path d="M40 118 L88 118" stroke={palette.gold} strokeOpacity="0.5" strokeWidth="0.6" />
        <Path d="M64 114 L67 118 L64 122 L61 118 Z" fill={palette.gold} opacity="0.7" />
      </Svg>
      <View style={{ position: 'absolute', left: '12.5%', right: '6%', top: '10%', alignItems: 'center' }}>
        <Text numberOfLines={2} style={{ width: '100%', paddingHorizontal: 4, color: palette.gold, fontFamily: 'Cinzel_700Bold', fontSize: compact ? 7 : 9, letterSpacing: 1, textAlign: 'center', opacity: 0.9 }}>{label}</Text>
      </View>
      <View style={{ position: 'absolute', left: '12.5%', right: '6%', top: '30%', alignItems: 'center' }}>
        <Motif size={compact ? 22 : 34} color={palette.gold} strokeWidth={1.4} />
      </View>
      {e.part ? (
        <View style={{ position: 'absolute', left: '12.5%', right: '6%', bottom: '9%', alignItems: 'center' }}>
          <Text style={{ color: palette.text, fontFamily: 'Cinzel_700Bold', fontSize: compact ? 7 : 9, letterSpacing: 1.2, opacity: 0.85 }}>PART {e.part}</Text>
        </View>
      ) : null}
    </View>
  );
});

/** Author emblem: their avatar when they gave one, otherwise initials in a gold seal. */
export function AuthorEmblem({ a, size = 40 }: { a: GuideAuthor; size?: number }) {
  if (a.avatar && IMAGES[a.avatar]) return <Image source={IMAGES[a.avatar]} accessibilityLabel={a.name} style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: palette.gold }} />;
  const house = a.kind === 'house';
  return (
    <View accessible accessibilityLabel={a.name} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: house ? palette.cyanDim : palette.goldDim, borderWidth: 1.5, borderColor: house ? palette.cyan : palette.gold, alignItems: 'center', justifyContent: 'center' }}>
      <Text noTranslate style={{ color: house ? palette.cyan : palette.gold, fontFamily: 'Cinzel_700Bold', fontSize: size * 0.36 }}>{house ? 'FC' : initials(a.name)}</Text>
    </View>
  );
}

/** Author name that opens their page. */
export function AuthorLink({ a, style }: { a: GuideAuthor; style?: object }) {
  return (
    <Text noTranslate onPress={() => go(AUTHOR_HREF(a.id))} accessibilityRole="link" style={[type.caption, { color: a.kind === 'house' ? palette.cyan : palette.gold, fontWeight: '700' }, style]}>{a.name}</Text>
  );
}

export function ProgressStrip({ p, height = 3 }: { p?: LibraryProgress; height?: number }) {
  if (!p) return null;
  const pct = p.done ? 100 : Math.max(4, p.p);
  return (
    <View style={{ height, backgroundColor: tint('#000000', 0.4), borderRadius: height }} accessibilityLabel={p.done ? 'Read' : `${p.p}% read`}>
      <View style={{ width: `${pct}%`, height, backgroundColor: p.done ? palette.success : palette.cyan, borderRadius: height }} />
    </View>
  );
}

export function BookmarkButton({ on, onPress, size = 18 }: { on: boolean; onPress: () => void; size?: number }) {
  const Icon = on ? BookmarkCheck : Bookmark;
  return (
    <Pressable onPress={() => { haptic(); onPress(); }} hitSlop={10} accessibilityRole="button" accessibilityLabel={on ? 'Remove bookmark' : 'Bookmark guide'} accessibilityState={{ selected: on }}
      style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(10,15,28,0.72)', alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={size} color={on ? palette.gold : palette.text} />
    </Pressable>
  );
}

/** Small factual labels: series part, audience, playstyle and Updated. */
export function EntryBadges({ e, updated, center }: { e: LibEntry; updated?: boolean; center?: boolean }) {
  const items: { label: string; color: string }[] = [];
  if (updated) items.push({ label: 'Updated', color: palette.success });
  if (e.series && e.part) items.push({ label: `Part ${e.part} of ${e.series.parts.length}`, color: palette.gold });
  if (e.meta.audience) items.push({ label: AUDIENCE_LABELS[e.meta.audience] ?? e.meta.audience, color: palette.cyan });
  if (e.meta.playstyle) items.push({ label: PLAYSTYLE_LABELS[e.meta.playstyle] ?? e.meta.playstyle, color: palette.cyan });
  if (!items.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4, justifyContent: center ? 'center' : 'flex-start' }}>
      {items.map((b) => <Text key={b.label} style={{ fontSize: 11, lineHeight: 15, fontWeight: '700', color: b.color, borderWidth: 1, borderColor: tint(b.color, 0.5), borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 }}>{b.label}</Text>)}
    </View>
  );
}

/** A book on the shelf: cover, title, author, topic and reading time. */
export const GuideCard = memo(function GuideCard({ e, bookmarked, progress, updated, onBookmark, why, footer }: { e: LibEntry; bookmarked: boolean; progress?: LibraryProgress; updated?: boolean; onBookmark: () => void; why?: string; footer?: ReactNode }) {
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <View>
      <Pressable onPress={() => go(GUIDE_HREF(e.guide.id))} accessibilityRole="button" accessibilityLabel={`${e.guide.title} by ${e.author.name}`}
        style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, borderRadius: radius.sm, shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 4 })}>
        <GuideCover e={e} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 4 }}><ProgressStrip p={progress} /></View>
      </Pressable>
      <View style={{ position: 'absolute', bottom: 12, right: 6 }}><BookmarkButton on={bookmarked} onPress={onBookmark} size={16} /></View>
      </View>
      <View style={{ alignItems: 'center', paddingHorizontal: 4 }}>
      <Text onPress={() => go(GUIDE_HREF(e.guide.id))} style={[type.body, { fontWeight: '700', marginTop: 8, lineHeight: 19, textAlign: 'center' }]} numberOfLines={3}>{e.guide.title}</Text>
      <AuthorLink a={e.author} />
      <Text style={[type.caption, { fontSize: 12, color: palette.textMuted, textAlign: 'center' }]} numberOfLines={1}>{e.topics[0]?.title} · {e.minutes} min</Text>
      <EntryBadges e={e} updated={updated} center />
      {why ? <Text style={[type.caption, { fontSize: 12, color: palette.cyan, marginTop: 2, textAlign: 'center' }]}>{why}</Text> : null}
      </View>
      {footer}
    </View>
  );
});

/** Compact list row for the same guide. */
export const GuideListRow = memo(function GuideListRow({ e, bookmarked, progress, updated, onBookmark, why, right }: { e: LibEntry; bookmarked: boolean; progress?: LibraryProgress; updated?: boolean; onBookmark: () => void; why?: string; right?: ReactNode }) {
  return (
    <Pressable onPress={() => go(GUIDE_HREF(e.guide.id))} accessibilityRole="button" accessibilityLabel={`${e.guide.title} by ${e.author.name}`}
      style={({ pressed }) => ({ flexDirection: 'row', gap: space.md, alignItems: 'center', backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: space.sm, marginBottom: space.sm, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ width: 46 }}><GuideCover e={e} compact /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[type.body, { fontWeight: '700' }]} numberOfLines={2}>{e.guide.title}</Text>
        <Text style={[type.caption, { fontSize: 12 }]} numberOfLines={1}><AuthorLink a={e.author} style={{ fontSize: 12 }} /> · {e.topics[0]?.title} · {e.minutes} min</Text>
        <Text style={[type.caption, { fontSize: 12, color: palette.textMuted }]} numberOfLines={2}>{e.guide.summary}</Text>
        <EntryBadges e={e} updated={updated} />
        {why ? <Text style={[type.caption, { fontSize: 12, color: palette.cyan, marginTop: 2 }]}>{why}</Text> : null}
        {progress ? <View style={{ marginTop: 4 }}><ProgressStrip p={progress} /></View> : null}
      </View>
      {right ?? <BookmarkButton on={bookmarked} onPress={onBookmark} />}
    </Pressable>
  );
});

/** Lays children out as a bookshelf: 2 columns on phones (1 on very narrow screens or large text), 3–5 on desktop. */
export function Shelf({ children, min = 150 }: { children: ReactNode[]; min?: number }) {
  const [w, setW] = useState(0);
  const big = PixelRatio.getFontScale() >= 1.35;
  const cols = !w ? 2 : Math.max(1, Math.min(5, Math.floor(w / (big ? min * 1.6 : min))));
  const rows: ReactNode[][] = [];
  children.forEach((c, i) => { (rows[Math.floor(i / cols)] ??= []).push(c); });
  return (
    <View onLayout={(ev: LayoutChangeEvent) => setW(ev.nativeEvent.layout.width)} style={{ gap: space.lg }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: space.md }}>
          {r}
          {Array.from({ length: cols - r.length }, (_, k) => <View key={`pad${k}`} style={{ flex: 1 }} />)}
        </View>
      ))}
    </View>
  );
}

/** A horizontally scrolling shelf for Discover rows. */
export function ShelfRow({ children }: { children: ReactNode[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'nowrap' }}>
      <ScrollRow>{children.map((c, i) => <View key={i} style={{ width: 140, marginRight: space.md }}>{c}</View>)}</ScrollRow>
    </View>
  );
}
function ScrollRow({ children }: { children: ReactNode }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: space.lg }}>{children}</ScrollView>;
}

/** A thin gold rule with a diamond, used between library sections. */
export function Ornament({ label }: { label?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: space.md }} accessible={!!label} accessibilityRole={label ? 'header' : undefined}>
      <View style={{ flex: 1, height: 1, backgroundColor: palette.goldLine }} />
      <View style={{ width: 7, height: 7, backgroundColor: palette.gold, transform: [{ rotate: '45deg' }] }} />
      {label ? <Text style={[type.caption, { color: palette.gold, letterSpacing: 1.5, fontFamily: 'Cinzel_700Bold', fontSize: 12 }]}>{label}</Text> : null}
      {label ? <View style={{ width: 7, height: 7, backgroundColor: palette.gold, transform: [{ rotate: '45deg' }] }} /> : null}
      <View style={{ flex: 1, height: 1, backgroundColor: palette.goldLine }} />
    </View>
  );
}

/** Library section heading with an optional "View all" action. */
export function ShelfTitle({ title, sub, onAll, allLabel = 'View all' }: { title: string; sub?: string; onAll?: () => void; allLabel?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: space.lg, marginBottom: space.sm, gap: space.sm }}>
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" style={[type.heading, { color: palette.gold }]}>{title}</Text>
        {sub ? <Text style={[type.caption, { marginTop: 1 }]}>{sub}</Text> : null}
      </View>
      {onAll ? (
        <Pressable onPress={onAll} hitSlop={8} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>{allLabel}</Text><ChevronRight size={14} color={palette.cyan} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function TopicCard({ t, count, authors, onPress }: { t: GuideTopic; count: number; authors: number; onPress: () => void }) {
  const Icon = iconFor(t.icon);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${t.title}, ${count} guides`}
      style={({ pressed }) => ({ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: tint(t.tone, 0.22), borderWidth: 1, borderColor: tint(t.tone, 0.7), opacity: pressed ? 0.85 : 1 })}>
      <View style={{ width: 38, height: 38, borderRadius: 8, borderWidth: 1, borderColor: palette.goldLine, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)' }}><Icon size={20} color={palette.gold} /></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[type.body, { fontWeight: '700' }]} numberOfLines={2}>{t.title}</Text>
        <Text style={[type.caption, { fontSize: 12 }]}>{count} guide{count === 1 ? '' : 's'} · {authors} author{authors === 1 ? '' : 's'}</Text>
      </View>
    </Pressable>
  );
}

export function AuthorCard({ a, count, saved, onPress, titles }: { a: GuideAuthor; count: number; saved?: boolean; onPress: () => void; titles?: string[] }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${a.name}, ${count} guides`}
      style={({ pressed }) => ({ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: palette.surface, borderWidth: 1, borderColor: a.kind === 'house' ? palette.cyanLine : palette.goldLine, opacity: pressed ? 0.85 : 1 })}>
      <AuthorEmblem a={a} size={44} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text noTranslate style={[type.heading, { color: a.kind === 'house' ? palette.cyan : palette.gold }]} numberOfLines={2}>{a.name}</Text>
        <Text style={[type.caption, { fontSize: 12 }]}>{count} guide{count === 1 ? '' : 's'}{a.kind === 'house' ? ' · Frozen Codex' : ' · Community author'}{saved ? ' · Saved' : ''}</Text>
        {titles?.length ? <Text style={[type.caption, { fontSize: 12, color: palette.textMuted }]} numberOfLines={2}>{titles.join(' · ')}</Text> : null}
      </View>
      <ChevronRight size={18} color={palette.textMuted} />
    </Pressable>
  );
}

export function MetaLine({ e }: { e: LibEntry }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
      <Clock size={12} color={palette.textMuted} /><Text style={[type.caption, { fontSize: 12 }]}>{e.minutes} min read</Text>
      {e.series ? <><Layers size={12} color={palette.textMuted} /><Text style={[type.caption, { fontSize: 12 }]}>{e.series.title} series</Text></> : null}
    </View>
  );
}
