import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { CheckCircle2, Circle, ChevronRight } from 'lucide-react-native';
import { Card, Row, haptic } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useShallow } from 'zustand/react/shallow';
import { citadelIsSet } from './MyAccount';
import { palette, space, type } from '@/theme';

/** First steps that make the rest of the app personal. Each ticks itself off and links to where it is done. */
function useSetupSteps() {
  const s = useAppStore(useShallow((x) => ({ troopFocus: x.troopFocus, citadel: x.citadel, roster: x.roster, setupHidden: x.setupHidden })));
  const c = s.citadel;
  const citadelSet = citadelIsSet(c);
  const steps = [
    { done: s.troopFocus !== 'All', label: 'Pick your main troop type', hint: 'Tap Infantry, Cavalry or Archer at the top. The app then highlights what helps it.', go: null },
    { done: citadelSet, label: 'Set your Citadel level and boosts', hint: 'Shows what your next Citadel level needs and costs.', go: '/tools/citadel' },
    { done: Object.keys(c.buildingLevels ?? {}).length > 0, label: 'Enter your building levels', hint: 'Ticks off Citadel requirements and suggests what to build next.', go: '/tools/buildings' },
    { done: Object.keys(c.pieceLevels ?? {}).length > 0, label: 'Enter your gear, runes and totems', hint: 'Upgrades › Equipment shows what reaching your goal costs.', go: '/progression?view=Equipment' },
    { done: Object.keys(s.roster ?? {}).length > 0, label: 'Mark the heroes you own', hint: 'Heroes › My Heroes. Used for upgrade tips and march advice.', go: '/tools/roster-setup' },
  ] as const;
  const left = steps.filter((x) => !x.done).length;
  return { steps, left, hidden: s.setupHidden };
}

/** True once every setup step is done or the card was hidden: Home then puts today's plan first. */
export function useSetupDone(): boolean {
  const { left, hidden } = useSetupSteps();
  return hidden || !left;
}

export function GetStarted() {
  const { steps, left, hidden } = useSetupSteps();
  if (hidden || !left) return null;
  return (
    <Card accent={palette.cyan}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={type.heading}>Get started</Text>
        <Text style={type.caption}>{`${steps.length - left} of ${steps.length} done`}</Text>
      </Row>
      <Text style={[type.caption, { marginBottom: space.sm }]}>A few minutes here makes every page about your account.</Text>
      {steps.map((x) => (
        <Pressable key={x.label} disabled={!x.go} onPress={() => { haptic(); if (x.go) router.push(x.go as never); }} accessibilityRole={x.go ? 'button' : undefined}
          style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', paddingVertical: 6, opacity: x.done ? 0.55 : 1 }}>
          {x.done ? <CheckCircle2 size={18} color={palette.success} /> : <Circle size={18} color={palette.textMuted} />}
          <View style={{ flex: 1 }}>
            <Text style={[type.body, x.done && { textDecorationLine: 'line-through' }]}>{x.label}</Text>
            {!x.done ? <Text style={type.caption}>{x.hint}</Text> : null}
          </View>
          {x.go && !x.done ? <ChevronRight size={16} color={palette.textMuted} /> : null}
        </Pressable>
      ))}
      <Pressable onPress={() => useAppStore.setState({ setupHidden: true })} hitSlop={8} accessibilityRole="button"><Text style={[type.caption, { color: palette.cyan, marginTop: space.sm, textAlign: 'right' }]}>Hide this</Text></Pressable>
    </Card>
  );
}
