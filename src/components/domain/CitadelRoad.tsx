import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { citadelLevels, CITADEL_MAX } from '@/data/seed';
import { BUILDING_ID } from '@/lib/calculators';
import { palette, radius, space, type } from '@/theme';
import { Card } from '@/components/ui';

/** Current Citadel → each building the next level requires → next Citadel. Levels not entered stay "Not recorded". */
export function CitadelRoad({ from, levels }: { from: number; levels?: Record<string, number> }) {
  if (from >= CITADEL_MAX) return null;
  const next = citadelLevels.find((l) => l.level === from + 1);
  const req = next?.requires ?? [];
  const items = req.map((r) => {
    const id = BUILDING_ID[r.building];
    const have = id ? levels?.[id] : undefined;
    const state: 'ready' | 'short' | 'unknown' = have === undefined ? 'unknown' : have >= r.level ? 'ready' : 'short';
    return { r, have, state, left: have === undefined ? 0 : r.level - have };
  });
  const color = { ready: palette.success, short: palette.gold, unknown: palette.textMuted } as const;
  const allReady = items.every((x) => x.state === 'ready');
  const box = (c: string) => ({ borderWidth: 1, borderColor: c, borderRadius: radius.md, padding: space.sm, alignItems: 'center' as const, backgroundColor: palette.surface });
  return (
    <Card>
      <Text style={[type.heading, { color: palette.gold }]}>Road to Citadel {from + 1}</Text>
      <View style={[box(palette.success), { marginTop: space.sm, alignSelf: 'center', minWidth: 160 }]}>
        <Text style={[type.heading, { color: palette.success }]}>Citadel {from}</Text>
        <Text style={type.caption}>Current</Text>
      </View>
      <View style={{ width: 1, height: 14, backgroundColor: palette.border, alignSelf: 'center' }} />
      {items.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, justifyContent: 'center', borderTopWidth: 1, borderBottomWidth: 1, borderColor: palette.border, paddingVertical: space.sm }}>
          {items.map(({ r, have, state, left }) => (
            <View key={r.building} style={[box(color[state]), { minWidth: 130, flexGrow: 1, flexBasis: 130 }]}>
              <Text style={[type.body, { fontWeight: '600', textAlign: 'center' }]}>{r.building} {r.level}</Text>
              <Text style={[type.caption, { color: color[state] }]}>{state === 'ready' ? 'Ready' : state === 'short' ? `${left} level${left === 1 ? '' : 's'} left (Lv. ${have})` : 'Not recorded'}</Text>
            </View>
          ))}
        </View>
      ) : <Text style={[type.caption, { textAlign: 'center' }]}>No building requirements recorded for this level.</Text>}
      <View style={{ width: 1, height: 14, backgroundColor: palette.border, alignSelf: 'center' }} />
      <View style={[box(allReady ? palette.success : palette.gold), { alignSelf: 'center', minWidth: 160 }]}>
        <Text style={[type.heading, { color: allReady ? palette.success : palette.gold }]}>Citadel {from + 1}</Text>
        <Text style={type.caption}>{allReady ? 'Buildings ready' : 'Requirements remaining'}</Text>
      </View>
      {items.some((x) => x.state === 'unknown') ? <Text onPress={() => router.push('/tools/buildings')} style={[type.caption, { marginTop: space.sm, color: palette.cyan }]}>Enter building levels in My Buildings →</Text> : null}
    </Card>
  );
}
