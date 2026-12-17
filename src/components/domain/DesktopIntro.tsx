import { Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BottomSheet, Button } from '@/components/ui';
import { useUi } from '@/store/useUi';
import { palette, space, type } from '@/theme';

const KEY = 'frozen-codex-desktop-intro-seen';

const POINTS: [string, string][] = [
  ['Sidebar', 'Every section is on the left. Your favourite tools are listed under it.'],
  ['Search', 'Press Ctrl+K (Cmd+K on Mac) on any page. Use the arrow keys and Enter to open a result.'],
  ['Profiles', 'Your profile name is in the top bar. Click it to switch between castles.'],
  ['Favourites', 'Star a tool on the Tools page to pin it to the sidebar.'],
];

/** Optional introduction for people using the app on a computer. Opens only when asked for ("Show me around"). */
export function DesktopIntro() {
  const open = useUi((s) => s.tourOpen);
  const closeTour = useUi((s) => s.closeTour);
  const close = () => { closeTour(); AsyncStorage.setItem(KEY, '1').catch(() => undefined); };
  return (
    <BottomSheet visible={open} onClose={close} title="Using Frozen Codex on a computer" heightRatio={0.6}>
      <View style={{ gap: space.md }}>
        {POINTS.map(([h, d]) => (
          <View key={h}>
            <Text style={[type.body, { fontWeight: '700', color: palette.gold }]}>{h}</Text>
            <Text style={type.bodySecondary}>{d}</Text>
          </View>
        ))}
        <Button label="Start using Frozen Codex" onPress={close} />
      </View>
    </BottomSheet>
  );
}
