import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { KeepScreen } from '@/components/keep/KeepScreen';
import { AvatarPicker, ProfileAvatar } from '@/components/domain/ProfileAvatar';
import { ProfileSwitcher } from '@/components/domain/ProfileSwitcher';
import { Screen, haptic } from '@/components/ui';
import { palette, space, type } from '@/theme';

/** My Castle: the Royal Keep, with the profile switcher, avatar and settings above it. */
export default function ProfileScreen() {
  const [avatarOpen, setAvatarOpen] = useState(false);
  const params = useLocalSearchParams<{ tab?: string }>();
  useEffect(() => {
    // Old tabs moved to their own places. replace() keeps Back from looping to this redirect.
    if (params.tab === 'battle') router.replace('/tools/march');
    else if (params.tab === 'heroes') router.replace('/heroes?view=Mine' as never);
    else if (params.tab === 'overview' || params.tab === 'account') router.replace('/tools/settings?section=backup' as never);
  }, [params.tab]);
  return (
    <Screen scrollTop wide>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm }}>
        <Pressable onPress={() => setAvatarOpen(true)} accessibilityRole="button" accessibilityLabel="Change avatar" hitSlop={6}><ProfileAvatar size={40} /></Pressable>
        <View style={{ flex: 1, alignItems: 'flex-start' }}><ProfileSwitcher /></View>
        <AvatarPicker visible={avatarOpen} onClose={() => setAvatarOpen(false)} />
        <Pressable onPress={() => { haptic(); router.push('/tools/settings'); }} accessibilityRole="button" accessibilityLabel="Settings" hitSlop={10}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 10, borderRadius: 20, borderWidth: 1, borderColor: palette.border }, pressed && { opacity: 0.7 }]}>
          <Settings size={16} color={palette.cyan} />
          <Text style={[type.caption, { color: palette.cyan }]}>Settings</Text>
        </Pressable>
      </View>
      <KeepScreen />
    </Screen>
  );
}
