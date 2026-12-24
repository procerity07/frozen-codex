/** My Castle: Personal Strategy at a glance. Before setup, a short invitation; after, the plan in two lines. */
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Target } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';
import { headline, protectedItems } from '@/lib/strategy/summary';
import { MODE_COLOR } from './DailyBriefing';
import { useStrategyView } from './useStrategy';

export function StrategyCard() {
  const view = useStrategyView();
  const troop = useAppStore((x) => x.troopFocus);
  const on = view.configured;
  const go = () => router.push((on ? '/tools/strategy' : '/tools/strategy?setup=1') as Href);
  const prot = on ? protectedItems(view.settings).length : 0;
  const style = view.settings.troop.style;
  const troopText = troop !== 'All' ? troop : style === 'mixed' ? 'Mixed troops' : null;
  const line = [troopText, prot ? `${prot} protected item${prot === 1 ? '' : 's'}` : 'No items protected'].filter(Boolean).join(' · ');
  return (
    <Pressable onPress={go} accessibilityRole="link" accessibilityLabel={on ? `Personal Strategy: ${headline(view)}. ${line}` : 'Personal Strategy: set up strategy'}
      style={({ pressed }) => ({ marginTop: space.md, padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.surface, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
        <Target size={18} color={on ? MODE_COLOR[view.mode] : palette.gold} style={{ marginTop: 2 }} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={type.body}>Personal Strategy</Text>
          {on ? (
            <>
              <Text style={[type.body, { color: MODE_COLOR[view.mode], fontWeight: '700' }]}>{headline(view)}</Text>
              <Text style={type.caption} numberOfLines={1}>{line}</Text>
            </>
          ) : <Text style={type.caption}>Get personalised advice on what to spend, save and prepare for.</Text>}
        </View>
      </View>
      <View style={{ marginTop: space.sm, alignSelf: 'flex-start' }}>
        <Button compact variant={on ? 'secondary' : 'primary'} label={on ? 'Manage strategy' : 'Set up strategy'} onPress={go} />
      </View>
    </Pressable>
  );
}
