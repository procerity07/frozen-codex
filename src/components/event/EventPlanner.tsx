/** Planner: the event's existing calculator, unchanged, opened on the selected day where it has days. */
import { Text, View } from 'react-native';
import { PointsPlanner } from '@/components/domain/PointsPlanner';
import { ColCalc, RePoints } from '@/components/domain/BattleTools';
import { keyFor } from '@/lib/eventPrep';
import { space, type } from '@/theme';
import { Heading, StageContext, useEventCtx } from './parts';

export function EventPlanner() {
  const { caps, selected } = useEventCtx();
  const c = caps.calculator;
  if (!c) return null;
  if (c === 'COL') return <View><Heading title="Conquest points calculator" sub="Troops needed for an agreed trade" /><ColCalc /></View>;
  if (c === 'RE') return <View><Heading title="Kill points calculator" sub="Foreign troops only" /><RePoints /></View>;
  const day = selected ? keyFor(c, selected.n) ?? undefined : undefined;
  return (
    <View>
      <Heading title="Plan my points" sub="Points from items you have, the phase they reach, and how many of one item a target needs. Nothing is used up by planning." />
      <StageContext />
      {/* Keyed by day so choosing another stage opens the planner on it. */}
      <PointsPlanner key={day ?? 'first'} prefix={c} initialDay={day} />
      <Text style={[type.caption, { marginTop: space.sm }]}>Points are whole numbers per item, as the game counts them.</Text>
    </View>
  );
}
