import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { ChevronRight, Swords } from 'lucide-react-native';
import { haptic } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';

/** Opens the den march page. Shown on Home and at the top of the March planner. */
export function DenMarchLink() {
  return (
    <Pressable onPress={() => { haptic(); router.push('/tools/den-march' as Href); }} accessibilityRole="link" accessibilityLabel="What is my best march for dens?"
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: space.md, marginBottom: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.gold, backgroundColor: palette.surface, opacity: pressed ? 0.75 : 1 })}>
      <Swords size={22} color={palette.gold} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[type.body, { fontWeight: '700' }]}>What is my best march for dens?</Text>
        <Text style={type.caption}>Upload your heroes and see your best marches.</Text>
      </View>
      <ChevronRight size={18} color={palette.gold} />
    </Pressable>
  );
}
