/** Kingdom overview tiles and the district grid. Real recorded values only; "not entered" is never shown as 0. */
import { memo, useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { BookOpen, Building2, Castle, Crown, Dumbbell, Flag, Gauge, Heart, LayoutGrid, Shield, Target, Zap } from 'lucide-react-native';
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
    const inst = bl?.institute;
    return [
      { key: 'castle', icon: Castle, color: palette.gold, label: 'Castle', value: citadel !== null ? `Level ${citadel}` : 'Not entered', sub: citadel !== null ? `of ${CITADEL_MAX}` : undefined, ratio: citadel !== null ? citadel / CITADEL_MAX : null, href: '/tools/citadel', action: citadel === null ? 'Set Citadel level' : undefined },
      { key: 'build', icon: Building2, color: palette.cyan, label: 'Buildings', value: !known ? 'Not entered' : next ? `${met} / ${req.length}` : 'Max level', sub: known && next ? `requirements met for Citadel ${citadel! + 1}` : undefined, ratio: known && req.length ? met / req.length : null, href: '/tools/buildings', action: !known ? 'Set building levels' : undefined },
      { key: 'heroes', icon: Crown, color: palette.gold, label: 'Heroes', value: `${owned} / ${HERO_TOTAL}`, sub: 'collected', ratio: owned / HERO_TOTAL, href: '/tools/roster-setup', action: owned ? undefined : 'Add heroes' },
      { key: 'equip', icon: Shield, color: palette.cyan, label: 'Equipment', value: equip.length ? `${equip.filter((g) => g.ratio === 1).length} / ${equip.length}` : 'No targets', sub: equip.length ? 'targets reached' : undefined, ratio: equip.length ? equip.filter((g) => g.ratio === 1).length / equip.length : null, href: '/progression?view=Equipment' as Href, action: equip.length ? undefined : 'Configure equipment' },
      { key: 'research', icon: BookOpen, color: palette.cyan, label: 'Research', value: inst !== undefined ? `Institute Lv. ${inst}` : 'Not entered', sub: 'research levels are not tracked', href: '/tools/bonuses', action: inst === undefined ? 'Set Institute level' : undefined },
      { key: 'bond', icon: Heart, color: '#F07A8A', label: 'Bonds', value: owned ? `Highest Lv. ${maxBond}` : 'No heroes', href: '/heroes?view=Reference' as Href },
      { key: 'power', icon: Zap, color: palette.gold, label: 'Power', value: keep.power !== null ? fmtPower(keep.power) : 'Not entered', href: '/profile' as Href, action: keep.power === null ? 'Add in Edit' : undefined },
      { key: 'goals', icon: Target, color: palette.success, label: 'Development', value: `${goals.length} active goal${goals.length === 1 ? '' : 's'}`, href: '/profile' as Href },
    ];
  }, [citadel, bl, roster, keep.power, goals]);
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

/** Districts open existing tools. Places without a tool yet (research, treasury) are left out until one exists. */
export const DISTRICTS: { id: string; name: string; does: string; icon: LucideIcon; href: Href }[] = [
  { id: 'central-keep', name: 'Central Keep', does: 'Citadel planner', icon: Castle, href: '/tools/citadel' },
  { id: 'construction-yard', name: 'Construction Yard', does: 'Building levels', icon: Building2, href: '/tools/buildings' },
  { id: 'barracks', name: 'Barracks', does: 'Troop training', icon: Dumbbell, href: '/tools/training' },
  { id: 'royal-armoury', name: 'Royal Armoury', does: 'Equipment planner', icon: Shield, href: '/progression?view=Equipment' as Href },
  { id: 'hall-of-legends', name: 'Hall of Legends', does: 'Hero collection', icon: Crown, href: '/heroes' },
  { id: 'war-room', name: 'War Room', does: 'Hive planner', icon: LayoutGrid, href: '/tools/hive' },
  { id: 'muster-ground', name: 'Muster Ground', does: 'March planner', icon: Flag, href: '/tools/march' },
  { id: 'scriptorium', name: 'Scriptorium', does: 'Guide library', icon: BookOpen, href: '/tools/guides?view=Guides' as Href },
  { id: 'celestial-chamber', name: 'Celestial Chamber', does: 'Bonds and hero tools', icon: Heart, href: '/heroes?view=Reference' as Href },
  { id: 'counting-house', name: 'Bonus Ledger', does: 'Your speed and cost bonuses', icon: Gauge, href: '/tools/bonuses' },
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
