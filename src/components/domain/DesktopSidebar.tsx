import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Link, router, usePathname, type Href } from 'expo-router';
import Constants from 'expo-constants';
import { CalendarDays, Castle, Crown, Download, Heart, House, LayoutGrid, MessagesSquare, PanelLeftClose, PanelLeftOpen, Settings } from 'lucide-react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ProfileSwitcher } from '@/components/domain/ProfileSwitcher';
import { AvatarPicker, ProfileAvatar } from '@/components/domain/ProfileAvatar';
import type { LucideIcon } from 'lucide-react-native';
import { DISCORD_URL } from './DiscordLink';
import { useAppStore } from '@/store/useAppStore';
import { DEFAULT_FAVOURITES, findTool } from '@/lib/toolCatalog';
import { palette, radius, space, tint, type } from '@/theme';

const QUICK = ['Royal Armoury', 'Hive Planner', 'The Codex Library', "Sophia's Test"];
const COMMUNITY = ['Build the Codex', 'The Codex Library'];

const NAV: { label: string; icon: LucideIcon; href: Href; match: (p: string) => boolean }[] = [
  { label: 'Home', icon: House, href: '/', match: (p) => p === '/' },
  { label: 'My Castle', icon: Castle, href: '/profile', match: (p) => p.startsWith('/profile') },
  { label: 'Heroes', icon: Crown, href: '/heroes', match: (p) => p.startsWith('/heroes') || p.startsWith('/hero/') },
  { label: 'Events', icon: CalendarDays, href: '/events', match: (p) => p.startsWith('/events') || p.startsWith('/event/') },
  { label: 'Tools', icon: LayoutGrid, href: '/tools', match: (p) => p === '/tools' || p.startsWith('/progression') || (p.startsWith('/tools/') && p !== '/tools/settings') },
];

/**
 * One sidebar row: icon beside the label. The layout sits on an inner View because a Link with asChild drops a
 * Pressable's style function on the web (rows then stacked the icon above the label).
 */
function NavItem({ label, Icon, href, on, small, compact }: { label: string; Icon: LucideIcon; href: Href; on: boolean; small: boolean; compact: boolean }) {
  const [hover, setHover] = useState(false);
  return (
    // A real link (<a href>), so pages can be opened in a new tab and the address copied.
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={label} accessibilityState={{ selected: on }} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)}>
        <View style={{
          flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: small ? 38 : 44,
          paddingHorizontal: compact ? 0 : space.md, justifyContent: compact ? 'center' : 'flex-start', borderRadius: radius.md,
          backgroundColor: on ? tint(palette.gold, 0.16) : hover ? tint(palette.text, 0.07) : 'transparent',
          borderLeftWidth: compact ? 0 : 3, borderLeftColor: on ? palette.gold : 'transparent',
        }}>
          {/* Icon-only sidebar: the browser shows the page name when hovering. */}
          <View ref={(n) => { if (n && compact) (n as unknown as HTMLElement).title = label; }}><Icon size={small ? 18 : 20} color={on ? palette.gold : hover ? palette.text : palette.textSecondary} /></View>
          {compact ? null : <Text style={[type.body, { fontSize: small ? 15 : 16, color: on ? palette.gold : hover ? palette.text : small ? palette.textSecondary : palette.text, fontWeight: on ? '700' : '500' }]} numberOfLines={1}>{label}</Text>}
        </View>
      </Pressable>
    </Link>
  );
}

/** Website sidebar on wide screens: the same five sections as the bottom tabs, your favourite tools and settings.
 *  `compact` shows icons only. */
export function DesktopSidebar({ compact }: { compact: boolean }) {
  const path = usePathname();
  const favs = useAppStore((s) => s.favouriteTools);
  const favsSet = useAppStore((s) => s.favouritesSet);
  const favTools = (favsSet || favs.length ? favs : DEFAULT_FAVOURITES).map((l) => findTool(l)).filter((t) => !!t);
  // Quick Access skips anything already in your favourites, so no tool appears twice.
  const favLabels = new Set(favTools.map((t) => t!.label));
  const quick = QUICK.map((l) => findTool(l)).filter((t) => !!t && !favLabels.has(t.label));
  const community = COMMUNITY.map((l) => findTool(l)).filter((t) => !!t && !favLabels.has(t.label) && !quick.some((q) => q!.label === t.label));
  const item = (label: string, Icon: LucideIcon, href: Href, on: boolean, small = false) => (
    <NavItem key={label} label={label} Icon={Icon} href={href} on={on} small={small} compact={compact} />
  );
  return (
    <View style={{ width: compact ? 72 : 248, backgroundColor: '#0A1020', borderRightWidth: 1, borderRightColor: palette.border }}>
      <ScrollView contentContainerStyle={{ padding: compact ? space.sm : space.md, gap: 4, minHeight: '100%' }}>
        <Pressable onPress={() => router.navigate('/')} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.md, justifyContent: compact ? 'center' : 'flex-start' }}>
          <Image source={require('../../../assets/icon.png')} style={{ width: 36, height: 36, borderRadius: 8 }} accessibilityLabel="Frozen Codex" />
          {compact ? null : <View><Text style={[type.heading, { color: palette.gold }]}>Frozen Codex</Text><Text style={type.caption}>Kingdom Companion</Text></View>}
        </Pressable>
        {NAV.map((n) => item(n.label, n.icon, n.href, n.match(path)))}
        {favTools.length ? (
          <View style={{ marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: palette.border, gap: 2 }}>
            {compact ? null : <Text style={[type.caption, { marginBottom: 6, paddingHorizontal: space.md, letterSpacing: 1, fontWeight: '700' }]}>YOUR FAVOURITES</Text>}
            {favTools.map((t) => item(t!.label, t!.icon, t!.href, path === String(t!.href).split('?')[0], true))}
          </View>
        ) : null}
        {quick.length ? (
          <View style={{ marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: palette.border, gap: 2 }}>
            {compact ? null : <Text style={[type.caption, { marginBottom: 6, paddingHorizontal: space.md, letterSpacing: 1, fontWeight: '700' }]}>QUICK ACCESS</Text>}
            {quick.map((t) => item(t!.label, t!.icon, t!.href, path === String(t!.href).split('?')[0] && !String(t!.href).includes('?'), true))}
          </View>
        ) : null}
        {community.length ? (
          <View style={{ marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: palette.border, gap: 2 }}>
            {compact ? null : <Text style={[type.caption, { marginBottom: 6, paddingHorizontal: space.md, letterSpacing: 1, fontWeight: '700' }]}>COMMUNITY</Text>}
            {community.map((t) => item(t!.label, t!.icon, t!.href, path === String(t!.href).split('?')[0], true))}
          </View>
        ) : null}
        <View style={{ flex: 1 }} />
        <View style={{ marginTop: space.md, paddingTop: space.md, borderTopWidth: 1, borderTopColor: palette.border, gap: 2 }}>
          <ProfileBlock compact={compact} />
          {item('Settings', Settings, '/tools/settings', path === '/tools/settings', true)}
          <Pressable onPress={() => { window.open('https://github.com/procerity07/frozen-codex/releases/latest', '_blank'); }} accessibilityRole="link" accessibilityLabel="Get the Android app"
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 7, paddingHorizontal: compact ? 0 : space.md, justifyContent: compact ? 'center' : 'flex-start' }}>
            <Download size={15} color={palette.cyan} />
            {compact ? null : <Text style={[type.bodySecondary, { color: palette.cyan }]}>Get the Android app</Text>}
          </Pressable>
          <Pressable onPress={() => { window.open(DISCORD_URL, '_blank'); }} accessibilityRole="link" accessibilityLabel="Join the Frozen Codex Discord"
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 7, paddingHorizontal: compact ? 0 : space.md, justifyContent: compact ? 'center' : 'flex-start' }}>
            <MessagesSquare size={15} color={palette.textMuted} />
            {compact ? null : <Text style={type.bodySecondary}>Join our Discord</Text>}
          </Pressable>
          <Pressable onPress={() => { window.open('https://ko-fi.com/frozencodex', '_blank'); }} accessibilityRole="link" accessibilityLabel="Support on Ko-fi"
            style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 7, paddingHorizontal: compact ? 0 : space.md, justifyContent: compact ? 'center' : 'flex-start' }}>
            <Heart size={15} color={palette.textMuted} />
            {compact ? null : <Text style={type.bodySecondary}>Support on Ko-fi</Text>}
          </Pressable>
          <CollapseButton compact={compact} />
          {compact ? null : <Text style={[type.caption, { paddingHorizontal: space.md, marginTop: 4 }]}>{`Version ${Constants.expoConfig?.version ?? ''} · Fan-made`}</Text>}
        </View>
      </ScrollView>
    </View>
  );
}

/** Who you are: avatar, profile name, Citadel, focus and realm. Opens the profile switcher; the avatar opens the picker. */
function ProfileBlock({ compact }: { compact: boolean }) {
  const name = useAppStore((s) => s.profiles.find((p) => p.id === s.activeProfile)?.name ?? 'Profile');
  const citadel = useAppStore((s) => (s.citadel.levelSet ? s.citadel.from : null));
  const focus = useAppStore((s) => s.troopFocus);
  const realm = useAppStore((s) => s.realm.number);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(false);
  const facts = [citadel ? `Citadel ${citadel}` : null, focus === 'All' ? 'All troops' : focus, realm ? `Realm ${realm}` : null].filter(Boolean).join(' · ');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: compact ? 0 : space.sm, paddingVertical: 6, justifyContent: compact ? 'center' : 'flex-start' }}>
      <Pressable onPress={() => setPick(true)} accessibilityRole="button" accessibilityLabel="Choose avatar"><ProfileAvatar size={compact ? 36 : 40} /></Pressable>
      {compact ? null : (
        <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`Profile: ${name}. Switch profile`} style={{ flex: 1, minWidth: 0 }}>
          <Text style={[type.body, { fontWeight: '700' }]} numberOfLines={1}>{name}</Text>
          <Text style={type.caption} numberOfLines={1}>{facts}</Text>
        </Pressable>
      )}
      <BottomSheet visible={open} onClose={() => setOpen(false)} title="Profiles" heightRatio={0.6}><ProfileSwitcher /></BottomSheet>
      <AvatarPicker visible={pick} onClose={() => setPick(false)} />
    </View>
  );
}

function CollapseButton({ compact }: { compact: boolean }) {
  const collapsed = useAppStore((s) => s.railCollapsed);
  const set = useAppStore((s) => s.setRailCollapsed);
  const Icon = compact ? PanelLeftOpen : PanelLeftClose;
  const label = compact ? 'Expand sidebar' : 'Collapse sidebar';
  return (
    <Pressable onPress={() => set(!compact)} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded: !compact }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 36, paddingHorizontal: compact ? 0 : space.md, justifyContent: compact ? 'center' : 'flex-start' }}>
      <Icon size={16} color={palette.textSecondary} />
      {compact ? null : <Text style={type.bodySecondary}>Collapse</Text>}
    </Pressable>
  );
}
