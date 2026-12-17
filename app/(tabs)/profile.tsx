import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Settings, LayoutGrid } from 'lucide-react-native';
import { MailGen } from '@/components/domain/BattleTools';
import { GameTabs } from '@/components/domain/GameUI';
import { KeepScreen } from '@/components/keep/KeepScreen';
import { AvatarPicker, ProfileAvatar } from '@/components/domain/ProfileAvatar';
import { ProfileSwitcher } from '@/components/domain/ProfileSwitcher';
import { ShareAccount } from '@/components/domain/ShareAccount';
import { Button, Card, CollapsibleSection, Screen, haptic, FadeView } from '@/components/ui';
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

      <CollapsibleSection title="Alliance" icon={LayoutGrid} initiallyOpen={false}>
        <Card>
          <Text style={type.bodySecondary}>Plan where every member's castle goes around the Fort.</Text>
          <View style={{ marginTop: space.sm }}><Button icon={LayoutGrid} label="Open Hive Planner" onPress={() => router.push('/tools/hive')} /></View>
        </Card>
        <CollapsibleSection title="Alliance mail" subtitle="Ready-made messages for Discord or in-game mail" initiallyOpen={false}><MailGen /></CollapsibleSection>
      </CollapsibleSection>

      </FadeView>) : null}
    </Screen>
  );
}
