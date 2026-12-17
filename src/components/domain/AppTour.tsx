import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useUi } from '@/store/useUi';
import { palette, radius, space, type } from '@/theme';

/** One step per tab, in tab-bar order. */
export const TOUR_STEPS: { tab: string; href: Href; title: string; text: string }[] = [
  { tab: 'Home', href: '/', title: 'Home', text: 'Your daily briefing: today\'s events, daily tasks, your next upgrade and quick tools. Tap a card to open it. Realm info and reset timers are at the bottom. Search everything with the magnifier at the top.' },
  { tab: 'My Castle', href: '/profile', title: 'My Castle', text: 'The Royal Keep: your castle, goals, buildings, heroes, achievements and history. The Account tab holds sharing and alliance tools. Manage heroes in Heroes; plan marches in Tools › March planner. Settings is the ⚙️ at the top.' },
  { tab: 'Heroes', href: '/heroes', title: 'Heroes', text: 'All Heroes lists every hero; My Heroes is your own list (tick heroes, or scan screenshots of your hero grid). Each hero page has Info (skills, how to get, stats), My hero, Curio, Soulfice and Bonds tabs.' },
  { tab: 'Events', href: '/events', title: 'Events', text: 'This Week shows the whole week at a glance. All Events has quick filters like Live now and Ending soon. Each event has Points, Rewards, Rules and Info tabs, plus alarms and My Alarms.' },
  { tab: 'Growth', href: '/progression', title: 'Growth', text: 'Citadel, buildings, gear, runes, totems and dragon data. Your next Citadel level, the Planner and My Buildings are at the top.' },
  { tab: 'Tools', href: '/tools', title: 'Tools', text: 'Every tool in one place: gift codes, Sophia, alarms, planners, the Hive Planner, and the guides, shops and items explained.' },
];

const TAB_BAR_HEIGHT = 60;

/** Optional tour pointing at each tab in turn. Opens only when asked for ("Show me around" on Home or in Settings). */
export function AppTour() {
  const open = useUi((s) => s.tourOpen);
  const closeTour = useUi((s) => s.closeTour);
  const setDone = useAppStore((s) => s.setTourDone);
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  if (!open) return null;

  const s = TOUR_STEPS[step]!;
  const last = step === TOUR_STEPS.length - 1;
  const finish = () => { setDone(true); setStep(0); closeTour(); router.navigate('/'); };
  const go = (i: number) => { setStep(i); router.navigate(TOUR_STEPS[i]!.href); };
  const slot = 100 / TOUR_STEPS.length;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={finish}>
      <View style={st.dim} />
      <View style={[st.bubble, { bottom: TAB_BAR_HEIGHT + insets.bottom + 18 }]}>
        <Text style={type.caption}>{`${step + 1} of ${TOUR_STEPS.length}`}</Text>
        <Text style={[type.heading, { marginTop: 2 }]}>{s.title}</Text>
        <Text style={[type.body, { marginTop: space.xs }]}>{s.text}</Text>
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
          <View style={{ flex: 1 }}><Button compact variant="ghost" label="Skip" onPress={finish} /></View>
          {step > 0 ? <View style={{ flex: 1 }}><Button compact variant="secondary" label="Back" onPress={() => go(step - 1)} /></View> : null}
          <View style={{ flex: 1 }}><Button compact label={last ? 'Done' : 'Next'} onPress={() => (last ? finish() : go(step + 1))} /></View>
        </View>
      </View>
      {/* Ring around the tab being described. */}
      <Pressable
        onPress={() => (last ? finish() : go(step + 1))}
        style={[st.ring, { left: `${slot * step}%`, width: `${slot}%`, bottom: insets.bottom + 2, height: TAB_BAR_HEIGHT - 4 }]}
        accessibilityLabel={`${s.tab} tab`}
      />
    </Modal>
  );
}

const st = StyleSheet.create({
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.55)' },
  bubble: { position: 'absolute', left: space.lg, right: space.lg, backgroundColor: palette.surface, borderColor: palette.cyan, borderWidth: 1, borderRadius: radius.lg, padding: space.lg },
  ring: { position: 'absolute', borderWidth: 2, borderColor: palette.cyan, borderRadius: radius.lg },
});
