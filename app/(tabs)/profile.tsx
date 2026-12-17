import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Settings, LayoutGrid, Mail } from 'lucide-react-native';
import { GameTabs } from '@/components/domain/GameUI';
import { KeepScreen } from '@/components/keep/KeepScreen';
import { AvatarPicker, ProfileAvatar } from '@/components/domain/ProfileAvatar';
import { ProfileSwitcher } from '@/components/domain/ProfileSwitcher';
import { ShareAccount } from '@/components/domain/ShareAccount';
import { Button, Row, Screen, SectionHeader, haptic, FadeView } from '@/components/ui';
import { palette, space, type } from '@/theme';

export default function ProfileScreen() {
  const [avatarOpen, setAvatarOpen] = useState(false);
  const tiny = useWindowDimensions().width < 360;
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<'keep' | 'overview'>(() => (params.tab === 'overview' ? 'overview' : 'keep'));
  useEffect(() => {
    if (params.tab === 'keep' || params.tab === 'overview') setTab(params.tab);
    // Old tabs moved to their own places: march planning to the March planner, the hero roster to Heroes › My Heroes.
    else if (params.tab === 'battle') router.replace('/tools/march');
    else if (params.tab === 'heroes') router.replace('/heroes?view=Mine' as never);
    else setTab('keep');
  }, [params.tab]);
  return (
    <Screen scrollTop wide>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm }}>
        {tab === 'keep' ? null : <Pressable onPress={() => setAvatarOpen(true)} accessibilityRole="button" accessibilityLabel="Choose avatar" hitSlop={6}><ProfileAvatar size={40} /></Pressable>}
        <View style={{ flex: 1, alignItems: 'flex-start' }}><ProfileSwitcher /></View>
        <AvatarPicker visible={avatarOpen} onClose={() => setAvatarOpen(false)} />
        <Pressable onPress={() => { haptic(); router.push('/tools/settings'); }} accessibilityRole="button" accessibilityLabel="Settings" hitSlop={10}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 20, borderWidth: 1, borderColor: palette.border }, pressed && { opacity: 0.7 }]}>
          <Settings size={16} color={palette.cyan} />
          <Text style={[type.caption, { color: palette.cyan }]}>Settings</Text>
        </Pressable>
      </View>

      <GameTabs tabs={[{ key: 'keep' as const, label: tiny ? 'Keep' : 'Royal Keep' }, { key: 'overview' as const, label: 'Account' }]} value={tab} onChange={setTab} />
      {tab === 'keep' ? (<FadeView key="keep"><KeepScreen /></FadeView>) : null}
      {tab === 'overview' ? (<FadeView key="overview">
      <ShareAccount />

      <SectionHeader title="Alliance tools" icon={LayoutGrid} />
      <Row style={{ gap: space.sm, flexWrap: 'wrap' }}>
        <Button compact variant="secondary" icon={LayoutGrid} label="Hive Planner" onPress={() => router.push('/tools/hive')} />
        <Button compact variant="secondary" icon={Mail} label="Alliance Mail" onPress={() => router.push('/tools/alliance-mail')} />
      </Row>

      </FadeView>) : null}
    </Screen>
  );
}
