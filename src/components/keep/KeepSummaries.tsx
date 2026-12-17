/** Compact research and equipment summaries that link to the full planners (nothing is duplicated here). */
import { Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useAppStore } from '@/store/useAppStore';
import { palette, space, type } from '@/theme';
import { Button, ProgressBar } from '@/components/ui';
import { useGoalRows } from '@/components/domain/GoalsCard';

export function ResearchOverview() {
  const inst = useAppStore((s) => s.citadel.buildingLevels?.institute);
  const b = useAppStore((s) => s.citadel.bonuses);
  return (
    <View style={{ gap: 4 }}>
      <Text style={type.body}>Institute {inst !== undefined ? `Lv. ${inst}` : 'level not entered'}{inst !== undefined && inst >= 28 ? ' · Formations unlocked' : ''}</Text>
      <Text style={type.caption}>{b.institutePct ? `Research construction bonus entered: +${b.institutePct}%` : 'No research construction bonus entered.'}</Text>
      <Text style={type.caption}>Frozen Codex doesn't track individual research levels yet, so there is no research progress to show.</Text>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: 4, flexWrap: 'wrap' }}>
        <Button compact variant="secondary" label="Time calculator" onPress={() => router.push('/tools/bonuses')} />
        <Button compact variant="secondary" label="Institute level" onPress={() => router.push('/tools/buildings')} />
      </View>
    </View>
  );
}

export function EquipmentOverview() {
  const rows = useGoalRows().filter((g) => g.kind === 'equipment');
  const pieces = useAppStore((s) => Object.keys(s.citadel.pieceLevels ?? {}).length);
  return (
    <View style={{ gap: 6 }}>
      <Text style={type.caption}>{pieces ? `${pieces} equipment pieces recorded` : 'No equipment recorded yet.'}</Text>
      {rows.length ? rows.map((g) => (
        <View key={g.key} style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
            <Text style={[type.body, { flex: 1 }]} numberOfLines={1}>{g.title}</Text>
            <Text style={[type.caption, { color: g.ratio === 1 ? palette.success : palette.textSecondary }]}>{g.ratio === 1 ? 'Reached' : ''}</Text>
          </View>
          <Text style={type.caption}>{g.detail}</Text>
          {g.ratio !== null ? <ProgressBar ratio={g.ratio} color={palette.cyan} height={4} /> : null}
        </View>
      )) : <Text style={type.caption}>Set a target level for gear, runes, totems or holystones in the Royal Armoury.</Text>}
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: 4 }}>
        <Button compact variant="secondary" label="Open the Royal Armoury" onPress={() => router.push('/progression?view=Equipment' as Href)} />
      </View>
    </View>
  );
}
