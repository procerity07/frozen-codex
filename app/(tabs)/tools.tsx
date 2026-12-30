import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { ChevronDown, ChevronRight, Search, Star } from 'lucide-react-native';
import { ALL_TOOLS, DEFAULT_FAVOURITES, GROUPS, findTool, type Tool, type ToolGroup } from '@/lib/toolCatalog';
import { useAppStore } from '@/store/useAppStore';
import { useRecentTools } from '@/store/useRecentTools';
import { WORKSHOP_ART } from '@/components/workshop/art';
import { Field, Screen, haptic } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';

const matches = (t: Tool, term: string) => `${t.label} ${t.sub} ${t.keys ?? ''}`.toLowerCase().includes(term);

const listed = (g: ToolGroup) => g.tools.filter((t) => !t.inside);

/** The Royal Workshop: find a tool, your pinned and recent tools, then illustrated categories. */
export default function ToolsHub() {
  const [q, setQ] = useState('');
  const width = useWindowDimensions().width;
  const wide = width >= 900;
  const favs = useAppStore((s) => s.favouriteTools);
  const favsSet = useAppStore((s) => s.favouritesSet);
  const recentList = useRecentTools((s) => s.list);
  const [allPinned, setAllPinned] = useState(false);
  const [browseAll, setBrowseAll] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const term = q.trim().toLowerCase();
  const pinned = [...new Map((favsSet || favs.length ? favs : DEFAULT_FAVOURITES).map((l) => findTool(l)).filter((t): t is Tool => !!t).map((t) => [t.label, t])).values()];
  const pinnedSet = new Set(pinned.map((t) => t.label));
  const [everyday, ...cats] = GROUPS;
  // Each tool shows once above the categories: a pinned one isn't repeated under Everyday.
  const everydayTools = everyday!.tools.filter((t) => !pinnedSet.has(t.label));
  const recent = recentList.map((r) => findTool(r.label)).filter((t): t is Tool => !!t && !pinnedSet.has(t.label) && !everyday!.tools.includes(t)).slice(0, 4);
  const limit = wide ? 6 : 4;
  const shownPinned = allPinned ? pinned : pinned.slice(0, limit);
  // Two entries for the same screen (a tool and the page it sits in) show once.
  const results = term ? ALL_TOOLS.filter((t) => matches(t, term)).filter((t, i, all) => all.findIndex((x) => x.href === t.href) === i) : [];

  return (
    <Screen wide>
      <Text style={[type.title, { marginBottom: 2 }]}>The Royal Workshop</Text>
      <Text style={[type.caption, { marginBottom: space.sm }]}>Every tool in one place. Star a tool to pin it here, on Home and in the sidebar.</Text>
      <Field placeholder="Find a tool…" value={q} onChangeText={setQ} autoCorrect={false} accessibilityLabel="Find a tool" />

      {term ? (
        <View style={{ marginTop: space.sm }}>
          {results.length ? <Grid tools={results} wide={wide} /> : (
            <View style={{ gap: space.sm }}>
              <Text style={type.bodySecondary}>No tool matches “{q}”.</Text>
              <Pressable onPress={() => router.push('/tools/search')} accessibilityRole="button" style={st.textBtn}><Search size={16} color={palette.cyan} /><Text style={[type.body, { color: palette.cyan }]}>Search heroes, events, guides and items instead</Text></Pressable>
            </View>
          )}
        </View>
      ) : (<>
        <Heading title="Pinned" />
        {shownPinned.length ? <Grid tools={shownPinned} wide={wide} /> : <Text style={type.caption}>Tap a star to pin a tool.</Text>}
        {pinned.length > limit ? <Pressable onPress={() => setAllPinned(!allPinned)} accessibilityRole="button" style={st.textBtn}><Text style={[type.body, { color: palette.cyan }]}>{allPinned ? 'Show fewer' : `Show all ${pinned.length}`}</Text></Pressable> : null}

        {recent.length ? (<><Heading title="Recent" /><Grid tools={recent} wide={wide} /></>) : null}

        {everydayTools.length ? (<><Heading title={everyday!.title} /><Grid tools={everydayTools} wide={wide} /></>) : null}

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.lg, marginBottom: space.sm }}>
          <Text style={[type.caption, { color: palette.gold, fontSize: 14 }]}>Categories</Text>
          {wide ? null : <Pressable onPress={() => setBrowseAll(!browseAll)} accessibilityRole="button" hitSlop={8}><Text style={[type.body, { color: palette.cyan }]}>{browseAll ? 'Collapse all' : 'Browse all'}</Text></Pressable>}
        </View>
        {wide ? (
          <View style={st.catGrid}>{cats.map((g) => <CategoryCard key={g.title} g={g} />)}</View>
        ) : (
          <View style={{ gap: space.sm }}>{cats.map((g) => <CategoryRow key={g.title} g={g} open={browseAll || open === g.title} onToggle={() => setOpen(open === g.title ? null : g.title)} />)}</View>
        )}
      </>)}
    </Screen>
  );
}

function Heading({ title }: { title: string }) {
  return <Text style={[type.caption, { color: palette.gold, fontSize: 14, marginTop: space.lg, marginBottom: space.sm }]}>{title}</Text>;
}

function Grid({ tools, wide }: { tools: Tool[]; wide: boolean }) {
  return <View style={st.grid}>{tools.map((t) => <ToolTile key={t.label} t={t} wide={wide} />)}</View>;
}

/** A tool: tapping opens it; the star beside it only pins or unpins. */
function ToolTile({ t, wide }: { t: Tool; wide: boolean }) {
  const favs = useAppStore((s) => s.favouriteTools);
  const toggleFav = useAppStore((s) => s.toggleFavouriteTool);
  const on = favs.includes(t.label);
  return (
    <View style={[st.cell, { width: wide ? '32%' : '48.5%' }]}>
      <Pressable onPress={() => { haptic(); router.push(t.href); }} accessibilityRole="link" accessibilityLabel={`${t.label}. ${t.sub}`} style={({ pressed }) => [st.tile, pressed && { opacity: 0.75 }]}>
        <t.icon size={20} color={palette.cyan} />
        <Text style={[type.body, { fontWeight: '600', marginTop: space.xs, paddingRight: 28 }]} numberOfLines={2}>{t.label}</Text>
        <Text style={type.caption} numberOfLines={2}>{t.sub}</Text>
      </Pressable>
      <Pressable hitSlop={8} style={st.star} accessibilityRole="button" accessibilityLabel={on ? `Unpin ${t.label}` : `Pin ${t.label}`} accessibilityState={{ selected: on }} onPress={() => { haptic(); toggleFav(t.label); }}>
        <Star size={18} color={on ? palette.gold : palette.textMuted} fill={on ? palette.gold : 'transparent'} />
      </Pressable>
    </View>
  );
}

/** Phone: a category row with its art; tap to show its tools. */
function CategoryRow({ g, open, onToggle }: { g: ToolGroup; open: boolean; onToggle: () => void }) {
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <View style={st.cat}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${g.title}. ${g.blurb}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        {g.art ? <Image source={WORKSHOP_ART[g.art]} style={{ width: 64, height: 64, borderRadius: radius.md }} contentFit="cover" accessible={false} /> : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={type.heading} numberOfLines={1}>{g.title}</Text>
          <Text style={type.caption} numberOfLines={2}>{g.blurb}</Text>
        </View>
        <Chevron size={18} color={palette.textSecondary} />
      </Pressable>
      {open ? <View style={{ marginTop: space.sm }}><Grid tools={listed(g)} wide={false} /></View> : null}
    </View>
  );
}

/** Desktop: a category card with its art and every tool listed as a link. */
function CategoryCard({ g }: { g: ToolGroup }) {
  return (
    <View style={[st.cat, { width: '31%', flexGrow: 1, minWidth: 280 }]}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        {g.art ? <Image source={WORKSHOP_ART[g.art]} style={{ width: 96, height: 96, borderRadius: radius.md }} contentFit="cover" accessible={false} /> : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={type.heading}>{g.title}</Text>
          <Text style={type.caption}>{g.blurb}</Text>
        </View>
      </View>
      <View style={{ marginTop: space.sm, gap: 2 }}>
        {listed(g).map((t) => <CatLink key={t.label} t={t} />)}
      </View>
    </View>
  );
}

function CatLink({ t }: { t: Tool }) {
  const favs = useAppStore((s) => s.favouriteTools);
  const toggleFav = useAppStore((s) => s.toggleFavouriteTool);
  const on = favs.includes(t.label);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Pressable onPress={() => router.push(t.href)} accessibilityRole="link" accessibilityLabel={`${t.label}. ${t.sub}`} style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 40, paddingHorizontal: 6, borderRadius: radius.sm, opacity: pressed ? 0.75 : 1 })}>
        <t.icon size={16} color={palette.cyan} />
        <Text style={[type.body, { flex: 1 }]} numberOfLines={1}>{t.label}</Text>
      </Pressable>
      <Pressable hitSlop={8} onPress={() => { haptic(); toggleFav(t.label); }} accessibilityRole="button" accessibilityLabel={on ? `Unpin ${t.label}` : `Pin ${t.label}`} style={{ padding: 6 }}>
        <Star size={16} color={on ? palette.gold : palette.textMuted} fill={on ? palette.gold : 'transparent'} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cell: { flexGrow: 1 },
  star: { position: 'absolute', top: space.sm, right: space.sm, padding: 4 },
  tile: { flex: 1, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.lg, padding: space.md, gap: 2, minHeight: 96 },
  textBtn: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 40 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  cat: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.lg, padding: space.md },
});
