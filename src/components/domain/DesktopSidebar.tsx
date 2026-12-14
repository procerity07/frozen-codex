import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Link, router, usePathname, type Href } from 'expo-router';
import Constants from 'expo-constants';
import { CalendarDays, Castle, Crown, Download, House, LayoutGrid, Settings, TrendingUp } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { ALL_TOOLS, DEFAULT_FAVOURITES } from '@/lib/toolCatalog';
import { palette, radius, space, tint, type } from '@/theme';

const NAV: { label: string; icon: LucideIcon; href: Href; match: (p: string) => boolean }[] = [
  { label: 'Home', icon: House, href: '/', match: (p) => p === '/' },
  { label: 'Events', icon: CalendarDays, href: '/events', match: (p) => p.startsWith('/events') || p.startsWith('/event/') },
  { label: 'Heroes', icon: Crown, href: '/heroes', match: (p) => p.startsWith('/heroes') || p.startsWith('/hero/') },
  { label: 'Growth', icon: TrendingUp, href: '/progression', match: (p) => p.startsWith('/progression') },
  { label: 'Tools', icon: LayoutGrid, href: '/tools', match: (p) => p === '/tools' || (p.startsWith('/tools/') && p !== '/tools/settings') },
  { label: 'My Castle', icon: Castle, href: '/profile', match: (p) => p.startsWith('/profile') },
];

/** Website sidebar on wide screens: the same six sections as the bottom tabs, your favourite tools and settings.
 *  `compact` shows icons only. */
export function DesktopSidebar({ compact }: { compact: boolean }) {
  const path = usePathname();
  const favs = useAppStore((s) => s.favouriteTools);
  const favsSet = useAppStore((s) => s.favouritesSet);
  const favTools = (favsSet || favs.length ? favs : DEFAULT_FAVOURITES).map((l) => ALL_TOOLS.find((t) => t.label === l)).filter((t) => !!t);
  const item = (label: string, Icon: LucideIcon, href: Href, on: boolean, small = false) => (
    // A real link (<a href>), so pages can be opened in a new tab and the address copied.
    <Link key={label} href={href} asChild>
    <Pressable accessibilityRole="link" accessibilityLabel={label} accessibilityState={{ selected: on }}
      style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: small ? 7 : 10, paddingHorizontal: compact ? 0 : space.md, justifyContent: compact ? 'center' : 'flex-start', borderRadius: radius.sm, backgroundColor: on ? tint(palette.gold, 0.16) : hovered || pressed ? tint(palette.text, 0.06) : 'transparent' }]}>
      {/* Icon-only sidebar: the browser shows the page name when hovering. */}
      <View ref={(n) => { if (n && compact) (n as unknown as HTMLElement).title = label; }}><Icon size={small ? 15 : 18} color={on ? palette.gold : palette.textSecondary} /></View>
      {compact ? null : <Text style={[small ? type.bodySecondary : type.body, on && { color: palette.gold, fontWeight: '700' }]} numberOfLines={1}>{label}</Text>}
    </Pressable>
    </Link>
  );
  return (
    <View style={{ width: compact ? 72 : 232, backgroundColor: '#0A1020', borderRightWidth: 1, borderRightColor: palette.border }}>
      <ScrollView contentContainerStyle={{ padding: compact ? space.sm : space.md, gap: 2, minHeight: '100%' }}>
        <Pressable onPress={() => router.navigate('/')} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.md, justifyContent: compact ? 'center' : 'flex-start' }}>
          <Image source={require('../../../assets/icon.png')} style={{ width: 36, height: 36, borderRadius: 8 }} accessibilityLabel="Frozen Codex" />
          {compact ? null : <View><Text style={[type.heading, { color: palette.gold }]}>Frozen Codex</Text><Text style={type.caption}>Command centre</Text></View>}
        </Pressable>
        {NAV.map((n) => item(n.label, n.icon, n.href, n.match(path)))}
        {favTools.length ? (
          <View style={{ marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: palette.border, gap: 2 }}>
            {compact ? null : <Text style={[type.caption, { marginBottom: 4, paddingHorizontal: space.md }]}>YOUR FAVOURITES</Text>}
            {favTools.map((t) => item(t!.label, t!.icon, t!.href, path === String(t!.href).split('?')[0], true))}
          </View>
        ) : null}
        <View style={{ flex: 1 }} />
        <View style={{ marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: palette.border, gap: 2 }}>
          {item('Settings', Settings, '/tools/settings', path === '/tools/settings', true)}
          <Pressable onPress={() => { window.open('https://github.com/procerity07/frozen-codex/releases/latest', '_blank'); }} accessibilityRole="link" accessibilityLabel="Get the Android app"
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 7, paddingHorizontal: compact ? 0 : space.md, justifyContent: compact ? 'center' : 'flex-start' }}>
            <Download size={15} color={palette.cyan} />
            {compact ? null : <Text style={[type.bodySecondary, { color: palette.cyan }]}>Get the Android app</Text>}
          </Pressable>
          {compact ? null : <Text style={[type.caption, { paddingHorizontal: space.md, marginTop: 4 }]}>{`Version ${Constants.expoConfig?.version ?? ''} · Fan-made`}</Text>}
        </View>
      </ScrollView>
    </View>
  );
}
