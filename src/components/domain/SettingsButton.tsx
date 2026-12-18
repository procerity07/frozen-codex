import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { haptic } from '@/components/ui';
import { palette } from '@/theme';

/** Settings cog for the mobile header: a 44×44 touch area around a small round icon. Opens Settings on top of the current screen. */
export function SettingsButton() {
  return (
    <Pressable onPress={() => { haptic(); router.push('/tools/settings'); }} accessibilityRole="button" accessibilityLabel="Settings"
      style={({ pressed }) => [{ width: 44, height: 44, marginVertical: -6, marginRight: -6, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.7 }]}>
      <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: palette.border, alignItems: 'center', justifyContent: 'center' }}>
        <Settings size={16} color={palette.cyan} />
      </View>
    </Pressable>
  );
}
