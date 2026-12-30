import { CodexAsk } from '@/components/domain/BuildTheCodex';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { RotateCcw } from 'lucide-react-native';
import type { BagDayKey, BagItem } from '@/types/game';
import { aceLordDayPhases, aceLordPhases, armsRaceDayPhases, bagDayLabels, bagItems } from '@/data/seed';
import { elementColors, palette, space, type } from '@/theme';
import { Accordion, Badge, Button, Card, Chip, ChipRow, ConfidenceNote, NumberField, ProgressBar, ProgressRing, Row, SectionHeader, Table } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { bagPoints, fmt, fmtFull, phaseProgress } from '@/lib/calculators';

// Items that score when obtained (e.g. Draconic Holy Water) can't be saved up for points, so the planner leaves them out.
const ITEMS = bagItems.filter((i) => !i.scoresOnObtain);
const DAY_KEYS = Object.keys(bagDayLabels) as BagDayKey[];
const GROUPS: BagItem['group'][] = ['Shards', 'Scrolls', 'Bond', 'AP & Stamina', 'Speedups', 'Dragon', 'Curio', 'Essences'];

/** Points from saved items for one event (Ace Lord, Arms Race or Duel days), shown inside the event page. */
export function PointsPlanner({ prefix, initialDay }: { prefix: 'AL' | 'AR'; initialDay?: BagDayKey }) {
  const inv = useAppStore((s) => s.bagInventory);
  const setQty = useAppStore((s) => s.setBagQty);
  const reset = useAppStore((s) => s.resetBag);
  const keys = DAY_KEYS.filter((k) => k.startsWith(prefix));
  const [day, setDay] = useState<BagDayKey>(initialDay && keys.includes(initialDay) ? initialDay : keys[0]!);
  const [earnedByDay, setEarnedByDay] = useState<Partial<Record<BagDayKey, number>>>({});
  const earned = earnedByDay[day] ?? 0;
  const setEarned = (n: number) => setEarnedByDay((m) => ({ ...m, [day]: n }));

  const result = useMemo(() => bagPoints(ITEMS, inv, day), [inv, day]);
  const dayVerified = ITEMS.filter((i) => i.points[day]).every((i) => i.verifiedDays?.includes(day));
  const perDay = useMemo(() => keys.map((k) => ({ key: k, total: bagPoints(ITEMS, inv, k).total })), [inv, keys]);
  const isAL = day.startsWith('AL');
  const isAR = day.startsWith('AR');
  const dayNo = Number(day.slice(2));
  // Arms Race Days 2 to 6 have no recorded phase list: show none rather than the generic placeholder as if it were this day's.
  const phases = isAL ? aceLordDayPhases[dayNo] ?? aceLordPhases : armsRaceDayPhases[dayNo] ?? [];
  const progress = phases.length ? phaseProgress(earned + result.total, phases) : null;
  // Reverse: from points already earned, how many of one item reach a chosen phase.
  const [targetPhase, setTargetPhase] = useState<number | null>(null);
  const target = phases.find((p) => p.phase === targetPhase) ?? phases.find((p) => p.points > earned) ?? null;
  const need = target ? Math.max(0, target.points - earned) : 0;
  const reverse = ITEMS.filter((i) => i.points[day]).map((i) => {
    const per = i.points[day]!;
    const n = Math.ceil(need / per);
    const have = inv[i.id] ?? 0;
    return { i, per, n, have };
  });

  return (
    <View>
      <Text style={[type.caption, { marginBottom: space.xs }]}>Enter the items you're saving to see how many points they give on each day.</Text>
      <ChipRow>{keys.map((k) => <Chip key={k} label={`Day ${k.slice(2)}`} active={k === day} onPress={() => setDay(k)} color={k.startsWith('AL') ? palette.gold : k.startsWith('AR') ? palette.cyan : elementColors.Dark} />)}</ChipRow>
      <Card>
        <Text style={type.caption}>{bagDayLabels[day]}</Text>
        <Row style={{ marginTop: space.sm, justifyContent: 'space-between' }}>
          <View>
            <Text style={type.caption}>Points from your bag</Text>
            <Text style={[type.numberLarge, { color: palette.cyan }]}>{fmtFull(result.total)}</Text>
          </View>
          {progress ? <ProgressRing ratio={progress.ratio} label={`${Math.round(progress.ratio * 100)}%`} sub={`Phase ${progress.reached.length}/${phases.length}`} color={isAL ? palette.gold : palette.cyan} /> : null}
        </Row>
        {progress ? (
          <>
            <View style={{ marginTop: space.md }}><NumberField label={`Points already earned on Day ${dayNo}`} value={earned} onChange={setEarned} /></View>
            <Text style={[type.bodySecondary, { marginTop: space.sm }]}>
              {progress.next ? `${fmtFull(progress.remaining)} pts to Phase ${progress.next.phase}: ${progress.next.reward}` : `All ${phases.length} phases reached.`}
            </Text>
          </>
        ) : null}
      </Card>

      {progress && target ? (
        <>
          <SectionHeader title="Items needed for a phase" />
          <Card>
            <Text style={type.caption}>Uses "Points already earned" above. Pick a phase to see how many of each item reach it on its own.</Text>
            <ChipRow>{phases.map((p) => <Chip key={p.phase} label={`Phase ${p.phase}`} active={p.phase === target.phase} onPress={() => setTargetPhase(p.phase)} color={isAL ? palette.gold : palette.cyan} />)}</ChipRow>
            <Text style={[type.bodySecondary, { marginTop: space.xs }]}>{need ? `${fmtFull(need)} pts to Phase ${target.phase} (${fmt(target.points)})` : `Phase ${target.phase} already reached.`}</Text>
            {need ? reverse.map(({ i, per, n, have }) => (
              <Row key={i.id} style={{ justifyContent: 'space-between', marginTop: 6 }}>
                <View style={{ flex: 1 }}>
                  <Text style={type.body}>{i.label}</Text>
                  <Text style={type.caption}>{fmtFull(per)} pts / {i.unit} · {i.verifiedDays?.includes(day) ? 'in-game' : 'estimated'}{have ? ` · you have ${fmtFull(have)}` : ''}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[type.numberSmall, { color: palette.gold }]}>{fmtFull(n)}</Text>
                  {have ? <Text style={[type.caption, { color: have >= n ? palette.success : palette.textMuted }]}>{have >= n ? `${fmtFull(have - n)} left over` : `${fmtFull(n - have)} short`}</Text> : null}
                </View>
              </Row>
            )) : null}
          </Card>
        </>
      ) : null}

      {isAR && !progress ? <Text style={[type.caption, { marginTop: space.sm }]}>{`The phase rewards for Arms Race Day ${dayNo} are not recorded yet, so no phase progress is shown. Item points above are still calculated.`}</Text> : null}
      {progress ? (
        <>
          <SectionHeader title={isAL ? 'Ace Lord phases' : 'Arms Race phases'} />
          <Card>
            {phases.map((p) => {
              const total = earned + result.total;
              return (
                <View key={p.phase} style={{ marginBottom: space.sm }}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Text style={[type.body, { flex: 1, fontWeight: '600' }]}>Phase {p.phase}</Text>
                    <Text style={[type.numberSmall, { color: palette.gold }]}>{fmt(p.points)}</Text>
                  </Row>
                  <Text style={type.caption}>{p.reward}</Text>
                  <View style={{ marginTop: 4 }}><ProgressBar ratio={total / p.points} color={total >= p.points ? palette.success : palette.cyan} /></View>
                </View>
              );
            })}
          </Card>
        </>
      ) : null}

      {result.lines.length ? (
        <>
          <SectionHeader title="Breakdown" />
          <Table rows={result.lines} columns={[
            { key: 'i', title: 'Item', flex: 2, render: (l) => l.item.label },
            { key: 'q', title: 'Qty', align: 'right', render: (l) => fmtFull(l.qty) },
            { key: 'p', title: 'Points', align: 'right', render: (l) => fmtFull(l.points) },
          ]} />
        </>
      ) : null}

      <SectionHeader title="Your saved items" right={<Button compact variant="ghost" icon={RotateCcw} label="Reset" onPress={reset} />} />
      {GROUPS.map((g) => {
        const items = ITEMS.filter((i) => i.group === g);
        const scoring = items.filter((i) => i.points[day]).length;
        return (
          <Accordion key={g} title={g} subtitle={`${scoring}/${items.length} score on ${day}`} initiallyOpen={g === 'Shards'}>
            {items.map((i) => (
              <Row key={i.id} style={{ marginBottom: space.sm, opacity: i.points[day] ? 1 : 0.55 }}>
                <View style={{ flex: 1 }}>
                  <Text style={type.body}>{i.label}</Text>
                  <Text style={type.caption}>{i.points[day] ? `${fmtFull(i.points[day]!)} pts / ${i.unit}${i.verifiedDays?.includes(day) ? ' · in-game' : ''}` : 'No points today'}</Text>
                </View>
                <NumberField name={i.label} value={inv[i.id] ?? 0} onChange={(n) => setQty(i.id, n)} width={110} />
              </Row>
            ))}
          </Accordion>
        );
      })}

      <SectionHeader title="Best day for your items" />
      <Card>
        {[...perDay].sort((a, b) => b.total - a.total).map((d) => (
          <Row key={d.key} style={{ justifyContent: 'space-between', marginBottom: 6 }}>
            <Text style={[type.body, { flex: 1 }]} numberOfLines={1}>{bagDayLabels[d.key]}</Text>
            <Badge label={fmtFull(d.total)} color={d.key === day ? palette.cyan : palette.textSecondary} />
          </Row>
        ))}
      </Card>
      {dayVerified ? (
        <Text style={[type.caption, { marginTop: space.sm, color: palette.success }]}>Point values for this day were confirmed in-game.</Text>
      ) : (
        <ConfidenceNote confidence="estimate" />
      )}
      <CodexAsk records={[`bag:${day}`]} />
    </View>
  );
}
