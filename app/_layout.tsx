import '@/lib/webAlert';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Text, UIManager, View } from 'react-native';
import { Stack } from 'expo-router';
import * as Font from 'expo-font';
import { Cinzel_700Bold } from '@expo-google-fonts/cinzel/700Bold';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { getDb } from '@/db/client';
import { useAppStore } from '@/store/useAppStore';
import { palette, space, type } from '@/theme';
import { Button } from '@/components/ui';
import { listHeroes } from '@/db/repo';
import { configureTranslation, protectTerms } from '@/i18n/autoTranslate';

SplashScreen.preventAutoHideAsync().catch(() => undefined);
if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

// On a PC browser the app sits in a centred column over a themed backdrop instead of stretching edge to edge.
const WIDE_WEB = Platform.OS === 'web' && typeof window !== 'undefined' && window.innerWidth > 820;
const webBackdrop = {
  backgroundColor: '#050912',
  backgroundImage: 'radial-gradient(ellipse at 50% -10%, rgba(242,201,76,0.14), transparent 55%), radial-gradient(ellipse at 15% 110%, rgba(56,189,248,0.12), transparent 50%), radial-gradient(ellipse at 85% 110%, rgba(168,85,247,0.10), transparent 50%)',
} as unknown as object;
const webColumn = {
  flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center', backgroundColor: palette.bg, overflow: 'hidden',
  borderLeftWidth: 1, borderRightWidth: 1, borderColor: 'rgba(242,201,76,0.25)',
  boxShadow: '0 0 60px rgba(0,0,0,0.6), 0 0 120px rgba(56,189,248,0.08)',
} as unknown as object;

export default function RootLayout() {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');

  const boot = () => {
    setState('loading');
    Promise.all([getDb(), waitForProfile(), Font.loadAsync({ Cinzel_700Bold }).catch(() => undefined)])
      .then(() => setState('ready'))
      .catch((e: unknown) => { setError(e instanceof Error ? e.message : String(e)); setState('error'); })
      .finally(() => { SplashScreen.hideAsync().catch(() => undefined); });
  };

  const translateMode = useAppStore((s) => s.translateMode);
  useEffect(() => {
    if (state !== 'ready') return;
    configureTranslation(translateMode).catch(() => undefined);
  }, [state, translateMode]);
  useEffect(() => {
    if (state !== 'ready') return;
    listHeroes().then((hs) => protectTerms(hs.map((h) => h.name))).catch(() => undefined);
  }, [state]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(palette.bg).catch(() => undefined);
    boot();
  }, []);

  return (
    <GestureHandlerRootView style={[{ flex: 1, backgroundColor: palette.bg }, WIDE_WEB ? webBackdrop : null]}>
      <View style={WIDE_WEB ? webColumn : { flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        {state === 'ready' ? (
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: palette.bg },
              headerTintColor: palette.text,
              headerTitleStyle: { fontWeight: '700', fontSize: 17 },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: palette.bg },
              animation: 'slide_from_right',
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="onboarding" options={{ headerShown: false, animation: 'fade' }} />
          </Stack>
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xxl }}>
            {state === 'loading' ? (
              <>
                <ActivityIndicator color={palette.cyan} />
                <Text style={type.bodySecondary}>Preparing the codex…</Text>
              </>
            ) : (
              <>
                <Text style={type.heading}>Database failed to open</Text>
                <Text style={[type.bodySecondary, { textAlign: 'center' }]}>{error}</Text>
                <Button label="Retry" onPress={boot} />
              </>
            )}
          </View>
        )}
      </SafeAreaProvider>
      </View>
    </GestureHandlerRootView>
  );
}

/** Resolves once the saved profile has loaded, so first-run setup never flashes for existing users. */
function waitForProfile(): Promise<void> {
  if (useAppStore.persist.hasHydrated()) return Promise.resolve();
  return new Promise((resolve) => {
    const unsub = useAppStore.persist.onFinishHydration(() => { unsub(); resolve(); });
  });
}
