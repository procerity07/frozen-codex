/** Kingdom overview tiles and the district grid. Real recorded values only; "not entered" is never shown as 0. */
import { memo, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { BookOpen, Building2, Castle, Crown, Dumbbell, Flag, Flame, Gauge, Heart, LayoutGrid, Mail, Shield, Zap } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { palette, radius, space, tint, type } from '@/theme';
import { ProgressBar } from '@/components/ui';
import { citadelLevels, CITADEL_MAX } from '@/data/seed';
import { BUILDING_ID } from '@/lib/calculators';
import { useGoalRows } from '@/components/domain/GoalsCard';
import { HERO_TOTAL, useCitadelLevel, useKeep } from './useKeepData';
import { fmtPower } from './KeepIdentity';

interface Tile { key: string; icon: LucideIcon; label: string; value: string; sub?: string; ratio?: number | null; href: Href; action?: string; color: string }

export const KeepOverview = memo(function KeepOverview({ cols }: { cols: number }) {
  const citadel = useCitadelLevel();
  const bl = useAppStore((s) => s.citadel.buildingLevels);
  const roster = useAppStore((s) => s.roster);
  const keep = useKeep();
  const goals = useGoalRows();
  const tiles = useMemo<Tile[]>(() => {
    const owned = Object.keys(roster).length;
    const known = bl && Object.keys(bl).length > 0;
    const next = citadel !== null ? citadelLevels.find((l) => l.level === citadel + 1) : undefined;
    const req = next?.requires ?? [];
    const met = known ? req.filter((r) => (bl![BUILDING_ID[r.building] ?? ''] ?? -1) >= r.level).length : 0;
    const equip = goals.filter((g) => g.kind === 'equipment');
    const maxBond = Math.max(0, ...Object.values(roster).map((e) => e.bond ?? 0));
    // Up to four known values; anything not recorded is left out rather than shown as a placeholder.
    const all: (Tile | null)[] = [
      citadel !== null ? { key: 'castle', icon: Castle, color: palette.gold, label: 'Citadel', value: `Level ${citadel}`, sub: known && next ? `${met} / ${req.length} requirements met for ${citadel + 1}` : `of ${CITADEL_MAX}`, ratio: citadel / CITADEL_MAX, href: '/tools/citadel' } : null,
      owned ? { key: 'heroes', icon: Crown, color: palette.gold, label: 'Heroes', value: `${owned} / ${HERO_TOTAL}`, sub: maxBond ? `collected · highest bond Lv. ${maxBond}` : 'collected', ratio: owned / HERO_TOTAL, href: '/heroes?view=Mine' as Href } : null,
      equip.length ? { key: 'equip', icon: Shield, color: palette.cyan, label: 'Equipment target', value: equip[0]!.title, sub: equip[0]!.detail, ratio: equip[0]!.ratio ?? null, href: '/progression?view=Equipment' as Href } : null,
      keep.power !== null ? { key: 'power', icon: Zap, color: palette.gold, label: 'Power', value: fmtPower(keep.power), sub: 'as you recorded it', href: '/profile' as Href } : null,
    ];
    return all.filter((t): t is Tile => !!t).slice(0, 4);
  }, [citadel, bl, roster, keep.power, goals]);
  if (!tiles.length) return <Text style={type.caption}>Nothing recorded yet. Your Citadel level, heroes, an equipment target or your power will show here once entered.</Text>;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }} accessibilityLabel="Kingdom overview">
      {tiles.map((t) => (
        <Pressable key={t.key} onPress={() => router.push(t.href)} accessibilityRole="button" accessibilityLabel={`${t.label}: ${t.value}${t.sub ? ` ${t.sub}` : ''}`}
          style={({ hovered, focused }: any) => ({ flexBasis: `${Math.floor(100 / cols) - 2}%` as never, flexGrow: 1, minWidth: 130, padding: space.sm, borderRadius: radius.md, borderWidth: focused ? 2 : 1, borderColor: focused ? palette.cyan : hovered ? palette.goldLine : palette.border, backgroundColor: palette.surface, gap: 2 })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(t.color, 0.14) }}><t.icon size={14} color={t.color} /></View>
            <Text style={[type.caption, { fontWeight: '700', letterSpacing: 0.5 }]}>{t.label.toUpperCase()}</Text>
          </View>
          <Text style={[type.heading, { color: t.action ? palette.textSecondary : palette.text }]} numberOfLines={1}>{t.value}</Text>
          {t.sub ? <Text style={[type.caption, { fontSize: 11 }]} numberOfLines={1}>{t.sub}</Text> : null}
          {t.ratio !== null && t.ratio !== undefined ? <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(t.ratio * 100) }}><ProgressBar ratio={t.ratio} color={t.color} height={4} /></View> : null}
          {t.action ? <Text style={[type.caption, { color: palette.cyan, fontWeight: '600' }]}>{t.action} ›</Text> : null}
        </Pressable>
      ))}
    </View>
  );
});

/** Districts open existing tools, named as they are in Tools with the district's own name below. Places without a tool yet (research, treasury) are left out until one exists. */
export const DISTRICTS: { id: string; name: string; does: string; icon: LucideIcon; href: Href }[] = [
  { id: 'central-keep', name: 'Citadel Planner', does: 'Central Keep', icon: Castle, href: '/tools/citadel' },
  { id: 'construction-yard', name: 'Buildings', does: 'Construction Yard', icon: Building2, href: '/tools/buildings' },
  { id: 'barracks', name: 'Troop training', does: 'Barracks', icon: Dumbbell, href: '/tools/training' },
  { id: 'royal-armoury', name: 'Royal Armoury', does: 'Gear, runes, totems, holystones', icon: Shield, href: '/progression?view=Equipment' as Href },
  { id: 'hall-of-legends', name: 'Heroes', does: 'Hall of Legends', icon: Crown, href: '/heroes' },
  { id: 'war-room', name: 'Hive Planner', does: 'War Room', icon: LayoutGrid, href: '/tools/hive' },
  { id: 'heralds-tower', name: 'Alliance mail', does: "Herald's Tower", icon: Mail, href: '/tools/alliance-mail' },
  { id: 'dragon-lair', name: 'Dragon & Glory', does: 'Dragon Lair', icon: Flame, href: '/progression?view=Dragon%20%26%20Glory' as Href },
  { id: 'muster-ground', name: 'March planner', does: 'Muster Ground', icon: Flag, href: '/tools/march' },
  { id: 'scriptorium', name: 'Guides', does: 'Scriptorium', icon: BookOpen, href: '/tools/guides?view=Guides' as Href },
  { id: 'celestial-chamber', name: 'Bonds and hero tools', does: 'Celestial Chamber', icon: Heart, href: '/heroes?view=Reference' as Href },
  { id: 'counting-house', name: 'Time calculator', does: 'Clock Tower', icon: Gauge, href: '/tools/bonuses' },
];

export function KeepDistricts({ cols }: { cols: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {DISTRICTS.map((d) => (
        <Pressable key={d.id} onPress={() => router.push(d.href)} accessibilityRole="link" accessibilityLabel={`${d.name}: ${d.does}`}
          style={({ hovered, focused }: any) => ({ flexBasis: `${Math.floor(100 / cols) - 2}%` as never, flexGrow: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.sm, paddingVertical: 8, borderRadius: radius.md, borderWidth: focused ? 2 : 1, borderColor: focused ? palette.cyan : hovered ? palette.goldLine : palette.border, backgroundColor: palette.bg })}>
          <d.icon size={18} color={palette.gold} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[type.body, { fontWeight: '600' }]} numberOfLines={1}>{d.name}</Text>
            <Text style={[type.caption, { fontSize: 11 }]} numberOfLines={1}>{d.does}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
