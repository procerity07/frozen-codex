import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Card, haptic } from '@/components/ui';
import { citadelLevels, upgradeTable } from '@/data/seed/progression';
import { buildings } from '@/data/seed';
import { BUILDING_ID } from '@/lib/calculators';
import { pickFocus } from '@/lib/equipFocus';
import { useAppStore } from '@/store/useAppStore';
import { palette, space, troopColors, type } from '@/theme';
import { citadelIsSet } from './MyAccount';

export interface Step { key: string; title: string; detail: string; go: () => void }

const ESSENCE: Record<string, string> = { gear: 'Gear Essence', rune: 'Rune Essence', totem: 'Totem Essence', holystone: 'Holystone Essence' };

const buildingName = (id: string) => buildings.find((b) => b.id === id)?.name ?? id;

/** The few most useful upgrades right now, worked out from what the player has entered. */
/** The upgrade suggestions, most useful first. */
export function useNextSteps(): Step[] {
  const focus = useAppStore((s) => s.troopFocus);
  const c = useAppStore((s) => s.citadel);
  const steps: Step[] = [];

  if (focus === 'All') steps.push({ key: 'troop', title: 'Pick your main troop type', detail: 'Gear, rune and totem suggestions are based on it.', go: () => router.push('/profile' as never) });

  const next = citadelLevels.find((l) => l.level === c.from + 1);
  const levels = c.buildingLevels ?? {};
  if (next && citadelIsSet(c) && Object.keys(levels).length) {
    const short = next.requires.map((r) => ({ id: BUILDING_ID[r.building], need: r.level, name: r.building })).filter((r) => r.id && (levels[r.id] ?? 0) < r.need);
    if (short.length) for (const r of short.slice(0, 2)) steps.push({ key: `b.${r.id}`, title: `Upgrade the ${r.name || buildingName(r.id!)} to Lv. ${r.need}`, detail: `Citadel Lv. ${next.level} needs it · yours is Lv. ${levels[r.id!] ?? 0}`, go: () => router.push('/tools/buildings') });
    else steps.push({ key: 'citadel', title: `Upgrade your Citadel to Lv. ${next.level}`, detail: 'All the buildings it needs are ready. Check you have the resources.', go: () => router.push('/progression' as never) });
  }

  if (focus !== 'All') {
    for (const kind of ['gear', 'rune', 'totem', 'holystone']) {
      const { pick, why } = pickFocus(kind, c.pieceLevels, c.pieceStars, focus);
      if (!pick) continue;
      const row = upgradeTable(kind as 'gear').find((r) => r.level === pick.lv + 1);
      const cost = row?.essence ? ` · about ${row.essence.toLocaleString()} ${ESSENCE[kind]}` : '';
      steps.push({ key: `e.${kind}`, title: `Enhance your ${pick.name} to +${pick.lv + 1}`, detail: `${why}${cost}`, go: () => router.push(`/progression?view=Equipment&armoury=${kind}` as never) });
    }
  }

  return steps;
}

export function NextSteps() {
  const focus = useAppStore((s) => s.troopFocus);
  const steps = useNextSteps();
  const shown = steps.slice(0, 5);
  return (
    <Card>
      <Text style={type.heading}>What to upgrade next</Text>
      {shown.length ? shown.map((s, i) => (
        <Pressable key={s.key} onPress={() => { haptic(); s.go(); }} accessibilityRole="button"
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: palette.border, marginTop: i ? 0 : 6 }}>
          <Text style={[type.heading, { width: 20, color: focus !== 'All' ? troopColors[focus] : palette.cyan }]}>{i + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={type.body}>{s.title}</Text>
            <Text style={type.caption}>{s.detail}</Text>
          </View>
          <ChevronRight size={16} color={palette.textMuted} />
        </Pressable>
      )) : (
        <Pressable onPress={() => router.push('/profile' as never)}>
          <Text style={[type.caption, { marginTop: 6 }]}>Enter your Citadel, building and equipment levels in My Castle, and your next upgrades show here.</Text>
        </Pressable>
      )}
    </Card>
  );
}
