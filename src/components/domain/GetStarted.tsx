import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { getLink, onLinkChange } from '@/services/deviceSync';
import { router } from 'expo-router';
import { CheckCircle2, Circle, ChevronRight } from 'lucide-react-native';
import { Card, Row, haptic } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useShallow } from 'zustand/react/shallow';
import { citadelIsSet } from './MyAccount';
import { palette, space, type } from '@/theme';

/** First steps that make the rest of the app personal. Each ticks itself off and links to where it is done. */
function useSetupSteps() {
  const s = useAppStore(useShallow((x) => ({ troopFocus: x.troopFocus, citadel: x.citadel, roster: x.roster, setupHidden: x.setupHidden, realm: x.realm, favouritesSet: x.favouritesSet })));
  const c = s.citadel;
  const citadelSet = citadelIsSet(c);
  const [linked, setLinked] = useState(false);
  useEffect(() => { getLink().then((l) => setLinked(!!l)).catch(() => undefined); return onLinkChange((l) => setLinked(!!l)); }, []);
  // Quick setup (asked on first run) shows here only if it was skipped; the rest is optional personalising.
  const steps = [
    { done: citadelSet, quick: true, label: 'Set your Citadel level', hint: 'Shows what your next Citadel level needs and costs.', go: '/tools/citadel' },
    { done: s.troopFocus !== 'All', quick: true, label: 'Pick your main troop type', hint: 'Tap Infantry, Cavalry or Archer at the top. The app then highlights what helps it.', go: null },
    { done: Object.keys(c.pieceLevels ?? {}).length > 0, quick: false, label: 'Scan equipment screenshots', hint: 'Fastest way to fill in gear, runes and totems: take screenshots in the game and let the app read them.', go: '/tools/scan-equipment' },
    { done: Object.keys(c.buildingLevels ?? {}).length > 0, quick: false, label: 'Enter building levels', hint: 'Ticks off Citadel requirements and suggests what to build next.', go: '/tools/buildings' },
    { done: Object.keys(s.roster ?? {}).length > 0, quick: false, label: 'Set up your hero roster', hint: 'Used for upgrade tips and march suggestions.', go: '/tools/roster-setup' },
    { done: !!(s.realm?.lordName || s.realm?.number || s.realm?.server), quick: false, extra: true, label: 'Add your lord name and realm', hint: 'Used for the welcome banner and gift code redeeming.', go: '/tools/settings' },
    { done: !!s.favouritesSet, quick: false, extra: true, label: 'Pin your favourite tools', hint: 'Star tools on the Tools tab to put them on Home.', go: '/tools' },
    { done: linked, quick: false, label: 'Link another device', hint: 'Keep this profile the same on your phone and computer. No account needed.', go: '/tools/settings' },
  ] as const;
  // Steps added later ('extra') never bring the card back for players who finished the original ones.
  const left = steps.filter((x) => !x.done && !('extra' in x)).length;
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
        <Text style={type.heading}>{steps.some((x) => x.quick && !x.done) ? 'Finish setting up' : 'Personalise further'}</Text>
        <Text style={type.caption}>{`${steps.filter((x) => x.done).length} of ${steps.length} done`}</Text>
      </Row>
      <Text style={[type.caption, { marginBottom: space.sm }]}>Optional. Each one makes more pages about your own castle.</Text>
      {steps.filter((x) => !x.done || !x.quick).map((x) => (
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
