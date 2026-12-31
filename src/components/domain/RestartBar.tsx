import { useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import { usePathname, useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RefreshCw, X } from 'lucide-react-native';
import { Button } from '@/components/ui';
import { restartApp, useUpdateReady } from '@/services/restart';
import { palette, radius, space, type } from '@/theme';

/** Tells people a newer version is ready, with a button to restart into it. It floats under the page title, so nothing on the page moves. */
export function RestartBar() {
  const ready = useUpdateReady();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  // The tabs have the clock and troop buttons at the top; other pages just a title.
  const below = useSegments()[0] === '(tabs)' ? 98 : 60;
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!ready || hidden || path === '/onboarding') return null;
  const restart = () => {
    setBusy(true);
    restartApp().catch(() => { setBusy(false); Alert.alert('Could not restart', 'Close the app fully and open it again to get the newest version.'); });
  };
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + below, alignItems: 'center', paddingHorizontal: space.md, zIndex: 20, elevation: 20 }}>
      <View accessibilityRole="alert" style={{ width: '100%', maxWidth: 560, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, paddingLeft: space.md, paddingRight: space.xs, borderRadius: radius.md, borderWidth: 1, borderColor: palette.gold, backgroundColor: palette.surface }}>
        <RefreshCw size={18} color={palette.gold} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[type.body, { fontWeight: '700' }]}>Update ready</Text>
          <Text style={type.caption}>Get the newest version.</Text>
        </View>
        <Button compact variant="gold" label={busy ? 'Restarting…' : Platform.OS === 'web' ? 'Reload now' : 'Restart now'} disabled={busy} onPress={restart} />
        <Pressable onPress={() => setHidden(true)} accessibilityRole="button" accessibilityLabel="Hide until next time" hitSlop={4} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
          <X size={18} color={palette.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}
