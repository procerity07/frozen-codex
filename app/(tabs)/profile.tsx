import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { KeepScreen } from '@/components/keep/KeepScreen';
import { AvatarPicker, ProfileAvatar } from '@/components/domain/ProfileAvatar';
import { ProfileSwitcher } from '@/components/domain/ProfileSwitcher';
import { StrategyCard } from '@/components/strategy/StrategyCard';
import { Screen } from '@/components/ui';
import { space } from '@/theme';

/** My Castle: the Royal Keep, with the profile switcher, and avatar above it. Settings is in the header. */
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
      </View>
      <StrategyCard />
      <KeepScreen />
    </Screen>
  );
}
