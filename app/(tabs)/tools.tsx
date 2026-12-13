import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { Bell, BookOpen, Brain, Building2, Castle, Crown, Database, Gift, Hourglass, LayoutGrid, Package, ScanLine, Search, Settings, Shield, ShoppingCart, Swords, TrendingUp, Users } from 'lucide-react-native';
import { Field, Screen, haptic } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';

interface Tool { label: string; sub: string; icon: LucideIcon; href: Href; keys?: string }
/** Only tools that exist in the app; each opens its screen (or the right section of a tab). */
const GROUPS: { title: string; tools: Tool[] }[] = [
  { title: 'Everyday tools', tools: [
    { label: 'Gift Codes', sub: 'Copy and redeem codes', icon: Gift, href: '/tools/gift-codes', keys: 'redeem rewards' },
    { label: "Sophia's Test", sub: 'Find quiz answers', icon: Brain, href: '/tools/sophia', keys: 'quiz question' },
    { label: 'My Alarms', sub: 'Event alarms and reminders', icon: Bell, href: '/tools/reminders', keys: 'notifications reminder' },
    { label: 'Search', sub: 'Heroes, events, guides and items', icon: Search, href: '/tools/search', keys: 'find' },
  ] },
  { title: 'Planning & calculators', tools: [
    { label: 'Citadel Planner', sub: 'What your next level needs', icon: Castle, href: '/tools/citadel', keys: 'upgrade resources cost' },
    { label: 'Buildings', sub: 'Levels and what to build next', icon: Building2, href: '/tools/buildings', keys: 'upgrade' },
    { label: 'Equipment', sub: 'Gear, runes, totems and holystones', icon: TrendingUp, href: '/progression?view=Equipment', keys: 'gear rune totem essence' },
    { label: 'Items that expire', sub: 'Event currencies to spend or keep', icon: Hourglass, href: '/tools/item-expiry', keys: 'expiry currency resource save spend' },
    { label: 'Scan equipment', sub: 'Read levels from screenshots', icon: ScanLine, href: '/tools/scan-equipment', keys: 'screenshot ocr' },
  ] },
  { title: 'Heroes & alliance', tools: [
    { label: 'My Heroes', sub: 'Add or update the heroes you own', icon: Crown, href: '/tools/roster-setup', keys: 'roster scan screenshot' },
    { label: 'Hive Planner', sub: 'Plan your alliance hive', icon: LayoutGrid, href: '/tools/hive', keys: 'alliance map castles' },
    { label: 'Alliance events', sub: 'Your alliance times and schedule', icon: Users, href: '/events?view=All%20Events' as Href, keys: 'infernal gate showdown' },
    { label: 'Matchups', sub: 'Troop and element counters', icon: Swords, href: '/heroes?view=Reference' as Href, keys: 'counter troop triangle element' },
  ] },
  { title: 'Knowledge base', tools: [
    { label: 'Game Guides', sub: 'How the game works', icon: BookOpen, href: '/guides?view=Guides' as Href, keys: 'learn' },
    { label: 'Shops', sub: 'What each shop sells', icon: ShoppingCart, href: '/guides?view=Shops' as Href, keys: 'buy store' },
    { label: 'Items explained', sub: 'What your items do', icon: Package, href: '/guides?view=Items' as Href, keys: 'bag inventory' },
    { label: 'Data gaps', sub: 'What is still unconfirmed', icon: Database, href: '/tools/data-gaps', keys: 'missing unverified' },
  ] },
  { title: 'App', tools: [
    { label: 'Settings', sub: 'Alerts, language, backup', icon: Settings, href: '/tools/settings', keys: 'backup import export language' },
    { label: 'My Castle', sub: 'Your account and stats', icon: Shield, href: '/profile' as Href, keys: 'account castle profile' },
  ] },
];

/** Every tool in one place, grouped, with a filter box. */
export default function ToolsHub() {
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const groups = GROUPS.map((g) => ({ ...g, tools: g.tools.filter((t) => !term || `${t.label} ${t.sub} ${t.keys ?? ''}`.toLowerCase().includes(term)) })).filter((g) => g.tools.length);
  return (
    <Screen>
      <Text style={[type.title, { marginBottom: space.md }]}>Tools</Text>
      <Field placeholder="Find a tool…" value={q} onChangeText={setQ} autoCorrect={false} />
      {groups.map((g) => (
        <View key={g.title} style={{ marginTop: space.lg }}>
          <Text style={[type.caption, { color: palette.gold, fontSize: 14, marginBottom: space.sm }]}>{g.title}</Text>
          <View style={st.grid}>
            {g.tools.map((t) => (
              <Pressable key={t.label} onPress={() => { haptic(); router.push(t.href); }} accessibilityRole="button" style={({ pressed }) => [st.tile, pressed && { opacity: 0.75 }]}>
                <t.icon size={22} color={palette.cyan} />
                <Text style={[type.body, { fontWeight: '600', marginTop: space.sm }]}>{t.label}</Text>
                <Text style={type.caption}>{t.sub}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      {!groups.length ? <Text style={[type.bodySecondary, { marginTop: space.lg }]}>No tool matches “{q}”.</Text> : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: { width: '48.5%', flexGrow: 1, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.lg, padding: space.md, gap: 2 },
});
