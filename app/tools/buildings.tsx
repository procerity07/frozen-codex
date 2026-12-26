import { BuildingDirectory } from '@/components/keep/KeepBuildings';
import { DevTabs } from '@/components/domain/DevTabs';
import { KeepLink } from '@/components/keep/KeepLink';
import { CodexAsk } from '@/components/domain/BuildTheCodex';
import { Text, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { Calculator } from 'lucide-react-native';
import { buildings, buildingCosts, CITADEL_MAX } from '@/data/seed';
import { palette, space, type } from '@/theme';
import { Badge, Button, Card, CollapsibleSection, Row, Screen, SectionHeader, Stepper } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { costLine, NextUpgrades } from '@/components/domain/NextUpgrades';
import { citadelIsSet } from '@/lib/citadelSet';
import { formatDurationShort } from '@/lib/time';

/** How many of each building a castle has; enter the lowest one. */
const COUNT: Record<string, number> = { residence: 5, 'medical-tent': 5, farm: 4, lumberyard: 4, quarry: 4, furnace: 4, 'well-of-life': 2 };

export default function MyBuildings() {
  const c = useAppStore((s) => s.citadel);
  const set = useAppStore((s) => s.setCitadel);
  const citadel = Math.min(Math.max(1, c.from || 1), CITADEL_MAX);
  const levels = c.buildingLevels ?? {};
  const list = buildings.filter((b) => b.id !== 'citadel' && buildingCosts[b.id as keyof typeof buildingCosts]);
  const setLevel = (id: string, n: number) => set({ buildingLevels: { ...levels, [id]: n } });
  const rows = list.map((b) => {
    const unlocked = citadel >= b.unlockCitadel;
    const lv = levels[b.id];
    const next = lv !== undefined ? (buildingCosts as Record<string, { level: number; cost: Record<string, number>; seconds: number | null }[]>)[b.id]?.find((r) => r.level === lv + 1) : undefined;
    return { b, unlocked, lv, gap: lv !== undefined ? citadel - lv : 0, next };
  });
  const setCount = rows.filter((r) => r.lv !== undefined).length;
  const behind = rows.filter((r) => r.lv !== undefined && r.gap > 0 && r.unlocked).sort((x, y) => y.gap - x.gap);

  return (
    <Screen>
      <KeepLink label="See all buildings in The Royal Keep" />
      <Stack.Screen options={{ title: 'Kingdom Development' }} />
      <DevTabs current="buildings" />
      <Card>
        <Row style={{ gap: space.md, alignItems: 'flex-end' }}>
          <Stepper label="Citadel level" value={citadel} min={1} max={CITADEL_MAX} onChange={(n) => set({ from: n, to: Math.min(CITADEL_MAX, Math.max(n + 1, c.to)) })} />
          <View style={{ flex: 1 }}><Button compact variant="secondary" icon={Calculator} label="Citadel Planner" onPress={() => router.push('/tools/citadel')} /></View>
        </Row>
        {!citadelIsSet(c) ? <View style={{ marginTop: space.sm }}><Button compact label={`My Citadel is level ${citadel}`} onPress={() => set({ from: citadel })} /></View> : null}
        {setCount < list.length ? <View style={{ marginTop: space.sm }}><Button compact variant="secondary" label="Set the rest to my Citadel level" onPress={() => {
          const nl = { ...levels }; for (const r of rows) if (nl[r.b.id] === undefined && r.unlocked) nl[r.b.id] = Math.min(citadel, r.b.maxLevel);
          set({ buildingLevels: nl });
        }} /></View> : null}
        <Text style={[type.caption, { marginTop: space.sm }]}>
          {`${setCount} of ${list.length} buildings set. Set each one once and the planner and recommendations use your real levels. Saved on this device; back it up in Settings.`}
        </Text>
      </Card>

      <NextUpgrades unsetHint="Level not set, so estimated. Set it below." />

      {behind.length ? (<CollapsibleSection id="buildings.behind" title="Behind your Citadel" subtitle={`${behind.length} building${behind.length === 1 ? '' : 's'} below your Citadel level, furthest behind first`} initiallyOpen={false}>
        <Card style={{ paddingVertical: space.sm }}>
          {behind.slice(0, 8).map((r, i) => (
            <View key={r.b.id} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: palette.border }}>
              <Row style={{ alignItems: 'center', gap: space.sm }}>
                <Text style={[type.body, { flex: 1, fontWeight: '600' }]}>{`${r.b.name} Lv. ${r.lv}`}</Text>
                <Badge label={`${r.gap} behind`} color={r.gap >= 5 ? palette.danger : palette.gold} />
              </Row>
              {r.next ? <Text style={[type.caption, { color: palette.textMuted }]}>{`Next: Lv. ${r.next.level}${r.next.seconds != null ? ` · ${formatDurationShort(r.next.seconds)}` : ''} · ${costLine(r.next.cost)}`}</Text> : null}
            </View>
          ))}
        </Card>
      </CollapsibleSection>) : null}

      <SectionHeader title="Targets and next upgrades" subtitle="Every building, its target for your next Citadel and its next upgrade" />
      <Card><BuildingDirectory /></Card>
      <SectionHeader title="All buildings" subtitle="Where you have several, enter the lowest one" />
      {rows.map((r) => (
        <Card key={r.b.id} style={{ padding: space.md, opacity: r.unlocked ? 1 : 0.5 }}>
          <Row style={{ alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1.2 }}>
              <Text style={[type.body, { fontWeight: '600' }]}>{r.b.name}{COUNT[r.b.id] ? <Text style={type.caption}>{`  ×${COUNT[r.b.id]}`}</Text> : null}</Text>
              <Text style={type.caption} numberOfLines={2}>{r.unlocked ? r.b.purpose : `Unlocks at Citadel ${r.b.unlockCitadel}`}</Text>
              {r.lv === undefined && r.unlocked ? <Text style={[type.caption, { color: palette.gold }]}>Not set</Text> : null}
            </View>
            <View style={{ flex: 1 }}>
              <Stepper label={r.lv === undefined ? 'Level (guess)' : 'Level'} value={r.lv ?? Math.min(citadel, r.b.maxLevel)} min={0} max={r.b.maxLevel} onChange={(n) => setLevel(r.b.id, n)} />
            </View>
          </Row>
          {r.next ? <Text style={[type.caption, { marginTop: 6, color: palette.textMuted }]}>{`Next Lv. ${r.next.level} (base, before your bonuses)${r.next.seconds != null ? ` · ${formatDurationShort(r.next.seconds)}` : ''} · ${costLine(r.next.cost)}`}</Text> : null}
        </Card>
      ))}
      <CodexAsk records={['buildings', 'glory']} />
    </Screen>
  );
}
