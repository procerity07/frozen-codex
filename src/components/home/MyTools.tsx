/** My Tools: pinned favourites (6 on desktop, 4 on phones, more on expand) and recent tools that aren't pinned. */
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { ArrowLeft, ArrowRight, Calculator, LayoutGrid, Settings2, X } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { ago, useRecentTools } from '@/store/useRecentTools';
import { DEFAULT_FAVOURITES, findTool, type Tool } from '@/lib/toolCatalog';
import { haptic } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';
import { Section, TextAction } from './Section';

const SHORT: Record<string, string> = { 'Gift Codes': 'Codes', "Sophia's Test": 'Sophia', 'Hive Planner': 'Hive' };

export function useFavourites(): Tool[] {
  const favs = useAppStore((x) => x.favouriteTools);
  const set = useAppStore((x) => x.favouritesSet);
  return useMemo(() => (set || favs.length ? favs : DEFAULT_FAVOURITES).map((l) => findTool(l)).filter((t): t is Tool => !!t), [favs, set]);
}

/** The optional slim row under the banner. */
export function CompactShortcuts({ max }: { max: number }) {
  const favs = useFavourites().slice(0, max);
  return (
    <View style={{ flexDirection: 'row', gap: space.xs, marginBottom: space.md }} accessibilityLabel="Favourite tools">
      {favs.map((t) => <ToolTile key={t.label} t={t} slim />)}
      <ToolTile t={{ label: 'All tools', icon: LayoutGrid, href: '/tools' as Href } as Tool} slim />
    </View>
  );
}

export function MyTools({ visible, compactShown }: { visible: number; compactShown: boolean }) {
  const favs = useFavourites();
  const recentList = useRecentTools((x) => x.list);
  const removeRecent = useRecentTools((x) => x.remove);
  const clearRecent = useRecentTools((x) => x.clear);
  const moveFav = useAppStore((x) => x.moveFavouriteTool);
  const toggleFav = useAppStore((x) => x.toggleFavouriteTool);
  const favsSet = useAppStore((x) => x.favouritesSet);
  const [more, setMore] = useState(false);
  const [edit, setEdit] = useState(false);
  const pinned = new Set(favs.map((t) => t.label));
  const recent = recentList.filter((r) => !pinned.has(r.label)).map((r) => ({ t: findTool(r.label), at: r.at })).filter((r): r is { t: Tool; at: number } => !!r.t).slice(0, 4);
  // With the compact row on, favourites already show under the banner, so only recents (and editing) show here.
  const list = more || edit ? favs : favs.slice(0, visible);
  return (
    <Section id="tools" title="My Tools" icon={Calculator} summary={`${favs.length} pinned${recent.length ? ` · ${recent.length} recent` : ''}`}
      right={<Pressable onPress={() => setEdit(!edit)} accessibilityRole="button" accessibilityLabel={edit ? 'Finish customising shortcuts' : 'Customise shortcuts'} accessibilityState={{ expanded: edit }} hitSlop={6} style={{ padding: 6 }}><Settings2 size={16} color={edit ? palette.cyan : palette.textSecondary} /></Pressable>}>
      {!compactShown || edit ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
            {list.map((t, i) => (
              <View key={t.label} style={{ width: '31%', flexGrow: 1 }}>
                <ToolTile t={t} />
                {edit && favsSet ? (
                  <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
                    <Ctl icon={ArrowLeft} label={`Move ${t.label} earlier`} on={() => moveFav(t.label, -1)} disabled={i === 0} />
                    <Ctl icon={X} label={`Unpin ${t.label}`} on={() => toggleFav(t.label)} />
                    <Ctl icon={ArrowRight} label={`Move ${t.label} later`} on={() => moveFav(t.label, 1)} disabled={i === list.length - 1} />
                  </View>
                ) : null}
              </View>
            ))}
          </View>
          {edit && !favsSet ? <Text style={[type.caption, { marginTop: 4 }]}>These are the default shortcuts. Star tools on the Tools tab to pick your own, then reorder them here.</Text> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md }}>
            {favs.length > visible && !edit ? <TextAction label={more ? 'Show fewer' : `Show all ${favs.length} pinned`} onPress={() => setMore(!more)} /> : null}
            <TextAction label="View all tools" onPress={() => router.push('/tools')} />
          </View>
        </>
      ) : <TextAction label="Customise or view all tools" onPress={() => router.push('/tools')} />}
      {recent.length ? (
        <View style={{ marginTop: space.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={[type.caption, { flex: 1 }]}>Recently used</Text>
            <TextAction label="Clear" color={palette.textSecondary} a11y="Clear recently used tools" onPress={clearRecent} />
          </View>
          {recent.map(({ t, at }) => (
            <View key={t.label} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 40 }}>
              <Pressable onPress={() => { haptic(); router.push(t.href); }} accessibilityRole="link" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 6 }}>
                <t.icon size={16} color={palette.cyan} />
                <Text style={[type.body, { flex: 1 }]} numberOfLines={1}>{t.label}</Text>
                <Text style={type.caption}>{ago(at)}</Text>
              </Pressable>
              <Ctl icon={X} label={`Remove ${t.label} from recent`} on={() => removeRecent(t.label)} />
            </View>
          ))}
        </View>
      ) : null}
    </Section>
  );
}

function ToolTile({ t, slim }: { t: Tool; slim?: boolean }) {
  return (
    <Pressable onPress={() => { haptic(); router.push(t.href); }} accessibilityRole="link" accessibilityLabel={t.label}
      style={({ pressed }) => ({ flex: slim ? 1 : undefined, minWidth: 0, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: slim ? 8 : space.sm, paddingHorizontal: 4, borderRadius: radius.md, backgroundColor: palette.bg, borderWidth: 1, borderColor: palette.border, opacity: pressed ? 0.75 : 1, minHeight: 44 })}>
      <t.icon size={slim ? 16 : 20} color={palette.gold} />
      <Text style={[type.caption, { color: palette.text }]} numberOfLines={1}>{SHORT[t.label] ?? t.label}</Text>
    </Pressable>
  );
}

function Ctl({ icon: I, label, on, disabled }: { icon: typeof X; label: string; on: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={on} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} hitSlop={4}
      style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : 1 }}><I size={14} color={palette.textSecondary} /></Pressable>
  );
}
