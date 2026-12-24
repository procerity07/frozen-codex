/** My Castle: a one-line entry to Personal Strategy showing the current mode (or an invitation to set it up). */
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { ChevronRight, Target } from 'lucide-react-native';
import { palette, radius, space, type } from '@/theme';
import { MODE_LABEL } from '@/lib/strategy/types';
import { MODE_COLOR } from './DailyBriefing';
import { useStrategyView } from './useStrategy';

export function StrategyCard() {
  const view = useStrategyView();
  const on = view.configured;
  return (
    <Pressable onPress={() => router.push('/tools/strategy' as Href)} accessibilityRole="link" accessibilityLabel={on ? `Personal Strategy: ${MODE_LABEL[view.mode]}` : 'Set up Personal Strategy'}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md, padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, opacity: pressed ? 0.8 : 1 })}>
      <Target size={18} color={on ? MODE_COLOR[view.mode] : palette.gold} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={type.body}>Personal Strategy</Text>
        <Text style={type.caption} numberOfLines={2}>{on ? `${MODE_LABEL[view.mode]} · ${view.modeReason}` : 'Plan what to save and spend for your events, with a daily briefing on Home.'}</Text>
      </View>
      <ChevronRight size={18} color={palette.textMuted} />
    </Pressable>
  );
}
