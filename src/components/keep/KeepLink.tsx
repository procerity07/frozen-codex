import { Pressable, Text } from 'react-native';
import { router, type Href } from 'expo-router';
import { Castle } from 'lucide-react-native';
import { palette, space, type } from '@/theme';

/** Small link to The Royal Keep from related pages. */
export function KeepLink({ label = 'Open The Royal Keep' }: { label?: string }) {
  return (
    <Pressable onPress={() => router.navigate('/profile?tab=keep' as Href)} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, marginVertical: space.xs }}>
      <Castle size={14} color={palette.gold} />
      <Text style={[type.caption, { color: palette.gold, fontWeight: '600' }]}>{label} ›</Text>
    </Pressable>
  );
}
