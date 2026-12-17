import { useEffect, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { getLink, onLinkChange } from '@/services/deviceSync';
import { router } from 'expo-router';
import { CheckCircle2, Circle, ChevronRight } from 'lucide-react-native';
import { Card, Row, haptic } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useUi } from '@/store/useUi';
import { useShallow } from 'zustand/react/shallow';
import { citadelIsSet } from './MyAccount';
import { palette, space, type } from '@/theme';

/** First steps that make the rest of the app personal. Each ticks itself off and links to where it is done. */
function useSetupSteps() {
  const s = useAppStore(useShallow((x) => ({ troopFocus: x.troopFocus, citadel: x.citadel, roster: x.roster, setupHidden: x.setupHidden, realm: x.realm, favouritesSet: x.favouritesSet, cycleConfirmed: x.cycleConfirmed })));
  const c = s.citadel;
  const citadelSet = citadelIsSet(c);
  const [linked, setLinked] = useState(false);
  useEffect(() => { getLink().then((l) => setLinked(!!l)).catch(() => undefined); return onLinkChange((l) => setLinked(!!l)); }, []);
  // Quick setup (asked on first run) shows here only if it was skipped; the rest is optional personalising.
  const steps = [
    { done: citadelSet, quick: true, label: 'Set your Citadel level', hint: 'Shows what your next Citadel level needs and costs.', go: '/tools/citadel' },
    { done: s.troopFocus !== 'All', quick: true, label: 'Pick your main troop type', hint: 'Tap Infantry, Cavalry or Archer at the top. The app then highlights what helps it.', go: null },
    // The cycle has a calculated default; this only records that the player checked it.
    { done: !!s.cycleConfirmed, quick: true, extra: true, label: 'Confirm your event cycle', hint: 'Check which week of the 4-week rotation your realm is in.', go: 'cycle' },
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

/**
 * Setup summary: one short card with the real completion count, a slim progress line, Continue setup and Maybe later.
 * Continue setup reveals the steps (essentials first, the rest optional). Maybe later hides it; Settings brings it back.
 */
export function GetStarted() {
  const { steps, left, hidden } = useSetupSteps();
  const [open, setOpen] = useState(false);
  const openCycle = useUi((x) => x.setCyclePicker);
  const openTour = useUi((x) => x.openTour);
  const { width } = useWindowDimensions();
  if (hidden || !left) return null;
  const done = steps.filter((x) => x.done).length;
  const essentialsLeft = steps.filter((x) => x.quick && !x.done).length;
  const next = steps.find((x) => !x.done && x.go);
  const go = (x: (typeof steps)[number]) => { haptic(); if (x.go === 'cycle') openCycle(true); else if (x.go) router.push(x.go as never); };
  const narrow = width < 430;
  const wideRow = width >= 760;
  const buttons = (
    <>
      <Pressable onPress={() => { haptic(); setOpen(!open); }} accessibilityRole="button" accessibilityState={{ expanded: open }}
        style={({ focused }: any) => ({ minHeight: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', backgroundColor: palette.cyan, borderWidth: focused ? 2 : 0, borderColor: palette.text })}>
        <Text style={[type.caption, { color: palette.bg, fontWeight: '800' }]}>{open ? 'Hide steps' : 'Continue setup'}</Text>
      </Pressable>
      <Pressable onPress={() => useAppStore.setState({ setupHidden: true })} accessibilityRole="button" accessibilityHint="Hides setup. Settings can show it again." hitSlop={6}
        style={{ minHeight: 36, paddingHorizontal: 10, justifyContent: 'center' }}>
        <Text style={[type.caption, { color: palette.textSecondary, fontWeight: '700' }]}>Maybe later</Text>
      </Pressable>
      {narrow ? null : (
        <Pressable onPress={openTour} accessibilityRole="button" hitSlop={6} style={{ minHeight: 36, paddingHorizontal: 10, justifyContent: 'center', marginLeft: wideRow ? 0 : 'auto' }}>
          <Text style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>Show me around</Text>
        </Pressable>
      )}
    </>
  );
  return (
    <Card accent={palette.cyan}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center', gap: space.sm }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={type.heading}>{essentialsLeft ? 'Set up your castle' : 'Personalise further'}</Text>
          <Row style={{ gap: space.sm, flexWrap: 'wrap' }}>
            <Text style={type.caption}>{`${done} of ${steps.length} done · ${essentialsLeft ? `${essentialsLeft} essential left` : 'all optional'}`}</Text>
            {next ? (
              <Pressable onPress={() => go(next)} accessibilityRole="button" accessibilityLabel={`Next step: ${next.label}`} hitSlop={4} style={{ minHeight: 24, justifyContent: 'center' }}>
                <Text style={[type.caption, { color: palette.cyan, fontWeight: '700' }]} numberOfLines={1}>{`Next: ${next.label} ›`}</Text>
              </Pressable>
            ) : null}
          </Row>
        </View>
        {wideRow ? <Row style={{ gap: space.xs }}>{buttons}</Row> : null}
      </Row>
      <View accessible accessibilityRole="progressbar" accessibilityLabel={`Setup progress, ${done} of ${steps.length} steps done`} accessibilityValue={{ min: 0, max: steps.length, now: done }}
        style={{ height: 4, borderRadius: 2, backgroundColor: palette.border, marginTop: 8, overflow: 'hidden' }}>
        <View style={{ width: `${Math.round((done / steps.length) * 100)}%`, height: '100%', backgroundColor: palette.cyan }} />
      </View>
      {wideRow ? null : <Row style={{ marginTop: 8, gap: space.sm, flexWrap: 'wrap' }}>{buttons}</Row>}
      {open ? (
        <View style={{ marginTop: space.sm }}>
          {[['Essentials', true], ['Optional', false]].map(([title, quick]) => (
            <View key={String(title)}>
              <Text style={[type.caption, { marginTop: space.xs, color: palette.textSecondary, fontWeight: '700' }]}>{String(title)}</Text>
              {steps.filter((x) => x.quick === quick).map((x) => (
                <Pressable key={x.label} disabled={!x.go || x.done} onPress={() => go(x)} accessibilityRole={x.go && !x.done ? 'button' : undefined}
                  style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', paddingVertical: 6, opacity: x.done ? 0.55 : 1 }}>
                  {x.done ? <CheckCircle2 size={18} color={palette.success} /> : <Circle size={18} color={palette.textMuted} />}
                  <View style={{ flex: 1 }}>
                    <Text style={[type.body, x.done && { textDecorationLine: 'line-through' }]}>{x.label}</Text>
                    {!x.done ? <Text style={type.caption}>{x.hint}</Text> : null}
                  </View>
                  {x.go && !x.done ? <ChevronRight size={16} color={palette.textMuted} /> : null}
                </Pressable>
              ))}
            </View>
          ))}
          {narrow ? <Pressable onPress={openTour} accessibilityRole="button" style={{ minHeight: 40, justifyContent: 'center' }}><Text style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>Show me around</Text></Pressable> : null}
        </View>
      ) : null}
    </Card>
  );
}
