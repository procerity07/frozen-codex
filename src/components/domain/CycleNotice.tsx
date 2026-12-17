import { Pressable, Text, View } from 'react-native';
import { CalendarSync } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { useAppStore } from '@/store/useAppStore';
import { useUi } from '@/store/useUi';
import { useNow } from '@/store/useNow';
import { cycleForDate, rotationWeek } from '@/lib/time';
import { palette, space, type } from '@/theme';

/** One selector for the event cycle everywhere: which week, and whether the player has confirmed it.
 *  An inferred default week is never treated as confirmed. */
export function useCycleState() {
  const now = useNow(60_000);
  const s = useAppStore(useShallow((x) => ({ al: x.aceLordAnchorWeek, rot: x.rotationAnchorWeek, confirmed: x.cycleConfirmed })));
  return { cycle: cycleForDate(now, s.al), week: rotationWeek(now, s.rot), confirmed: s.confirmed };
}

/** Shown beside cycle-dependent advice while the week is unconfirmed. Opens the week picker directly. */
export function CycleNotice({ style }: { style?: object }) {
  const { confirmed } = useCycleState();
  const open = useUi((x) => x.setCyclePicker);
  if (confirmed) return null;
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm, marginBottom: space.xs }, style]}>
      <Text style={[type.caption, { color: palette.warning }]}>Expected scoring day: your event week isn't confirmed.</Text>
      <Pressable onPress={() => open(true)} accessibilityRole="button" hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32 }}>
        <CalendarSync size={14} color={palette.cyan} />
        <Text style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>Confirm event week</Text>
      </Pressable>
    </View>
  );
}
