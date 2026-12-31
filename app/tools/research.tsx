import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { DevTabs } from '@/components/domain/DevTabs';
import { SetGearTotals } from '@/components/armoury/SetGear';
import { CodexAsk } from '@/components/domain/BuildTheCodex';
import { research, type ResearchItem } from '@/data/seed';
import { palette, space, type } from '@/theme';
import { Button, Card, Chip, Screen, SectionHeader, Stepper } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { fmt } from '@/lib/calculators';
import { gearCut, researchCostWith, sameStars } from '@/lib/setGear';
import { formatDurationShort } from '@/lib/time';

const MAT_ORDER = ['food', 'wood', 'stone', 'iron', 'ancientTome', 'inscription', 'documentFragment', 'apocalypseResearchMaterial'] as const;
const MAT_LABEL: Record<string, string> = {
  food: 'Food', wood: 'Wood', stone: 'Stone', iron: 'Iron', ancientTome: 'Ancient Tome',
  inscription: 'Inscription', documentFragment: 'Document Fragment', apocalypseResearchMaterial: 'Apocalypse Research Material',
};

type Totals = { cost: Record<string, number>; /** Costs without Tech gear. */ full: Record<string, number>; seconds: number; power: number; institute: number };

/** Adds up every level above `from` up to `to` for one item. */
function addRange(t: Totals, item: ResearchItem, from: number, to: number, cut: ReturnType<typeof gearCut>) {
  for (const l of item.levels) {
    if (l.level <= from || l.level > to) continue;
    for (const [k, v] of Object.entries(l.cost)) { t.cost[k] = (t.cost[k] ?? 0) + researchCostWith(v, k, cut); t.full[k] = (t.full[k] ?? 0) + v; }
    t.seconds += l.seconds; t.power += l.power; t.institute = Math.max(t.institute, l.institute);
  }
}

function TotalsCard({ title, t, speed }: { title: string; t: Totals; speed: number }) {
  const mats = MAT_ORDER.filter((k) => t.full[k]);
  return (
    <Card>
      <Text style={[type.body, { fontWeight: '700', color: palette.gold }]}>{title}</Text>
      {t.seconds === 0 ? <Text style={[type.caption, { marginTop: 4 }]}>Nothing to research yet. Raise a goal above your current level.</Text> : (
        <View style={{ marginTop: space.xs, gap: 2 }}>
          {mats.map((k) => (
            <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
              <Text style={type.bodySecondary}>{MAT_LABEL[k]}</Text>
              <Text style={[type.body, { flexShrink: 1, textAlign: 'right' }]}>{fmt(t.cost[k]!)}{t.cost[k]! < t.full[k]! ? <Text style={type.caption}>{`  was ${fmt(t.full[k]!)}`}</Text> : null}</Text>
            </View>
          ))}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
            <Text style={type.bodySecondary}>{speed ? `Time with +${speed}% speed` : 'Time (no speed bonus)'}</Text>
            <Text style={type.body}>{formatDurationShort(t.seconds / (1 + speed / 100))}</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={type.bodySecondary}>Power gained</Text>
            <Text style={type.body}>{fmt(t.power)}</Text>
          </View>
          {t.institute ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={type.bodySecondary}>Institute level needed</Text>
              <Text style={type.body}>{`Lv. ${t.institute}`}</Text>
            </View>
          ) : null}
        </View>
      )}
    </Card>
  );
}

export default function ResearchScreen() {
  const c = useAppStore((s) => s.citadel);
  const set = useAppStore((s) => s.setCitadel);
  const now = c.researchLevels ?? {};
  const goal = c.researchGoals ?? {};
  const speed = c.researchSpeedPct ?? 0;
  const cut = gearCut(c.setGear, 'tech');
  const [cat, setCat] = useState(research.categories[0]!.id);
  const items = useMemo(() => research.items.filter((i) => i.category === cat), [cat]);
  const max = (i: ResearchItem) => i.levels[i.levels.length - 1]?.level ?? 0;
  const goalOf = (i: ResearchItem) => Math.max(goal[i.id] ?? 0, now[i.id] ?? 0);

  const sum = (list: ResearchItem[]) => {
    const t: Totals = { cost: {}, full: {}, seconds: 0, power: 0, institute: 0 };
    for (const i of list) addRange(t, i, now[i.id] ?? 0, goalOf(i), cut);
    return t;
  };
  const catTotals = sum(items);
  const allTotals = sum(research.items);
  const catName = research.categories.find((x) => x.id === cat)?.name ?? '';
  const setNow = (id: string, n: number) => set({ researchLevels: { ...now, [id]: n } });
  const setGoal = (id: string, n: number) => set({ researchGoals: { ...goal, [id]: n } });
  const goalsFor = (fn: (i: ResearchItem) => number) => {
    const g = { ...goal }; for (const i of items) g[i.id] = fn(i); set({ researchGoals: g });
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Kingdom Development' }} />
      <DevTabs current="research" />
      <Card>
        <Text style={type.body}>Set the level you have for each research and the level you want. The totals add up everything in between.</Text>
        <View style={{ marginTop: space.sm, flexDirection: 'row' }}>
          <Stepper label="Research speed bonus %" value={speed} min={0} max={500} step={5} onChange={(n) => set({ researchSpeedPct: n })} />
        </View>
        <Text style={[type.caption, { marginTop: space.sm }]}>Costs and times have not been checked in-game by Frozen Codex. Times are before speed bonuses unless you enter one. Saved on this device; back it up in Settings.</Text>
      </Card>

      <Card style={{ marginBottom: space.md }}>
        <SetGearTotals set="tech" footer={
          <View style={{ marginTop: space.sm, gap: space.sm }}>
            {sameStars(c.setGear, 'tech') === 7 ? <Text style={type.caption}>The +120% isn’t added for you: include it in the research speed bonus above.</Text> : null}
            <Text style={type.caption}>Costs on this page take the percentage off first, then the flat cut, as the game does for buildings.</Text>
            <Button compact variant="secondary" label="Choose piece by piece in the Royal Armoury" onPress={() => router.push('/progression?view=Equipment&armoury=gear&set=tech' as never)} />
          </View>
        } />
      </Card>

      {/* Wraps instead of scrolling sideways, so all 12 trees are visible and reachable with a mouse too. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.sm }}>
        {research.categories.map((x) => <Chip key={x.id} label={x.name} active={x.id === cat} onPress={() => setCat(x.id)} />)}
      </View>

      <TotalsCard title={`${catName}: to your goals`} t={catTotals} speed={speed} />

      <SectionHeader title={catName} subtitle={`${items.length} research items`} />
      <View style={{ flexDirection: 'row', gap: space.sm, marginBottom: space.sm }}>
        <View style={{ flex: 1 }}><Button compact variant="secondary" label="Goal: max all" onPress={() => goalsFor(max)} /></View>
        <View style={{ flex: 1 }}><Button compact variant="secondary" label="Clear goals" onPress={() => goalsFor((i) => now[i.id] ?? 0)} /></View>
      </View>
      {items.map((i) => {
        const cur = now[i.id] ?? 0;
        const nextLv = i.levels.find((l) => l.level === cur + 1);
        const req = nextLv?.requires?.map(([id, lv]) => `${research.items.find((x) => x.id === id)?.name ?? id} Lv. ${lv}`).join(', ');
        return (
          <Card key={i.id} style={{ marginBottom: space.sm }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.sm }}>
              <Text style={[type.body, { fontWeight: '700', flexShrink: 1 }]}>{i.name}</Text>
              <Text style={type.caption}>{`Max Lv. ${max(i)}`}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.xs }}>
              <Stepper label="Now" value={cur} min={0} max={max(i)} onChange={(n) => setNow(i.id, n)} />
              <Stepper label="Goal" value={goalOf(i)} min={cur} max={max(i)} onChange={(n) => setGoal(i.id, n)} />
            </View>
            {nextLv ? (
              <Text style={[type.caption, { marginTop: space.xs }]}>
                {`Next: ${[nextLv.institute ? `Institute Lv. ${nextLv.institute}` : '', req ? `needs ${req}` : '', formatDurationShort(nextLv.seconds / (1 + speed / 100))].filter(Boolean).join(' · ')}`}
              </Text>
            ) : <Text style={[type.caption, { marginTop: space.xs, color: palette.gold }]}>Maxed</Text>}
          </Card>
        );
      })}

      <TotalsCard title="All research: to your goals" t={allTotals} speed={speed} />
      <CodexAsk records={[`research:${cat}`]} />
    </Screen>
  );
}
