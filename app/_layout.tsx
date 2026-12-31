import '@/lib/webAlert';
import { useEffect, useState } from 'react';
import { startAutoSync } from '@/services/deviceSync';
import { ActivityIndicator, AppState, Image, Platform, Pressable, Text, UIManager, View } from 'react-native';
import { Stack, router, useNavigationContainerRef, usePathname, type ErrorBoundaryProps } from 'expo-router';
import * as Font from 'expo-font';
import { Cinzel_700Bold } from '@expo-google-fonts/cinzel/700Bold';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useKeyboardInset } from '@/lib/useKeyboardInset';
import { getDb } from '@/db/client';
import { profileUnreadable, useAppStore, useSaveFailed } from '@/store/useAppStore';
import { palette, space, type } from '@/theme';
import { Button } from '@/components/ui';
import { Home } from 'lucide-react-native';
import { listHeroes } from '@/db/repo';
import { reloadLiveData, useLiveData } from '@/store/useLiveData';
import { refreshAlarms } from '@/services/notifications';
import { autoSync, DEFAULT_MANIFEST_URL } from '@/db/ota';
import { configureTranslation, protectTerms } from '@/i18n/autoTranslate';
import { useRecentTools } from '@/store/useRecentTools';
import { useWebLayout } from '@/lib/layout';
import { RestartBar } from '@/components/domain/RestartBar';
import { DesktopSidebar } from '@/components/domain/DesktopSidebar';
import whatsNew from '@/data/whatsNew.json';

SplashScreen.preventAutoHideAsync().catch(() => undefined);
if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);

// On a PC browser the app sits in a centred column over a themed backdrop instead of stretching edge to edge.
const webBackdrop = {
  backgroundColor: '#050912',
  backgroundImage: 'radial-gradient(ellipse at 50% -10%, rgba(242,201,76,0.14), transparent 55%), radial-gradient(ellipse at 15% 110%, rgba(56,189,248,0.12), transparent 50%), radial-gradient(ellipse at 85% 110%, rgba(168,85,247,0.10), transparent 50%)',
} as unknown as object;
const webColumn = {
  flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center', backgroundColor: palette.bg, overflow: 'hidden',
  borderLeftWidth: 1, borderRightWidth: 1, borderColor: 'rgba(242,201,76,0.25)',
  boxShadow: '0 0 60px rgba(0,0,0,0.6), 0 0 120px rgba(56,189,248,0.08)',
} as unknown as object;

const desktopMain = { flex: 1, minWidth: 0, backgroundColor: palette.bg, overflow: 'hidden', borderRightWidth: 1, borderColor: 'rgba(242,201,76,0.18)' } as unknown as object;

/** Branding either side of the column on very wide screens (no longer shown: the sidebar replaced it). */
function WebSidePanels() {
  const side = { position: 'absolute', top: 0, bottom: 0, width: 'calc((100% - 760px) / 2)', alignItems: 'center', justifyContent: 'center', padding: 32 } as unknown as object;
  return (
    <>
      <View style={[side, { left: 0 }]} pointerEvents="box-none">
        <Image source={require('../assets/icon.png')} style={{ width: 140, height: 140, borderRadius: 28, marginBottom: 20 }} accessibilityLabel="Frozen Codex crest" />
        <Text style={[type.display, { color: palette.gold, textAlign: 'center' }]}>Frozen Codex</Text>
        <Text style={[type.bodySecondary, { textAlign: 'center', marginTop: 8, maxWidth: 260 }]}>Free companion for Puzzles & Chaos: Frozen Castle</Text>
      </View>
      <View style={[side, { right: 0 }]} pointerEvents="box-none">
        <View style={{ gap: 14, maxWidth: 260 }}>
          {['Live event times and countdowns', 'Points and rewards from in-game screens', 'Best den march from your heroes', 'Gift codes checked twice a day'].map((t) => (
            <Text key={t} style={[type.body, { color: palette.textSecondary }]}><Text style={{ color: palette.gold }}>◆ </Text>{t}</Text>
          ))}
          <Text
            style={[type.body, { color: palette.cyan, marginTop: 10, textDecorationLine: 'underline' }]}
            onPress={() => { window.open('https://github.com/procerity07/frozen-codex/releases/latest', '_blank'); }}
            accessibilityRole="link"
          >Get the Android app</Text>
          <Text style={[type.caption, { color: palette.textMuted }]}>Fan-made · not affiliated with the developers</Text>
        </View>
      </View>
    </>
  );
}

/** Home button on the right of every page header, so you can get back to Home in one tap from anywhere. */
function HomeButton() {
  const goHome = () => {
    if (router.canDismiss()) router.dismissAll();
    else router.replace('/');
  };
  return (
    <Pressable onPress={goHome} accessibilityRole="button" accessibilityLabel="Go to Home" hitSlop={10} style={{ padding: 6, marginRight: Platform.OS === 'web' ? 12 : 0 }}>
      <Home size={22} color={palette.gold} />
    </Pressable>
  );
}

const ALARM_REFRESH_EVERY_MS = 24 * 60 * 60 * 1000;

/** Notes each tool screen opened, for "Continue where you left off" on Home. */
function RecentToolTracker({ ready }: { ready: boolean }) {
  const path = usePathname();
  useEffect(() => { useRecentTools.getState().note(path); }, [path]);
  // Website: the browser tab and screen readers get each page's own title.
  const nav = useNavigationContainerRef();
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const show = () => {
      const t = nav.isReady() ? (nav.getCurrentOptions() as { title?: unknown } | null | undefined)?.title : undefined;
      document.title = typeof t === 'string' && t ? `${t} · Frozen Codex` : 'Frozen Codex';
    };
    // The router doesn't say when a page sets its title (a hero's name comes from the database), so look a few times.
    const timers = [0, 150, 600, 2000, 5000].map((ms) => setTimeout(show, ms));
    return () => timers.forEach(clearTimeout);
  }, [nav, path, ready]);
  // Website: Ctrl+K (Cmd+K on Mac) opens search from anywhere.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); router.push('/tools/search'); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return null;
}

if (Platform.OS === 'web' && typeof document !== 'undefined' && !document.getElementById('fc-focus-css')) {
  const el = document.createElement('style');
  el.id = 'fc-focus-css';
  el.textContent = ':focus-visible{outline:2px solid #38BDF8 !important;outline-offset:2px;border-radius:6px}@media (hover:hover){[role=button]:hover,a:hover{filter:brightness(1.15)}[role=button],a{cursor:pointer}}';
  document.head.appendChild(el);
}

/** Shown when a page fails to draw. Without it the Android app would close, with nothing to report. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => { SplashScreen.hideAsync().catch(() => undefined); }, []);
  const where = Platform.OS === 'web' ? `Website ${(globalThis as { __fcBuild?: string }).__fcBuild ?? ''}` : `App v${whatsNew.version} · Android ${Platform.Version}`;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xxl, backgroundColor: palette.bg }}>
      <Text style={type.heading}>Something went wrong</Text>
      <Text style={[type.bodySecondary, { textAlign: 'center' }]}>Your saved data is still on this device. If this keeps happening, please send us a screenshot of this page.</Text>
      <Text noTranslate selectable style={[type.caption, { textAlign: 'center' }]}>{`${where}\n${error.message}`}</Text>
      <Button label="Try again" onPress={() => { void retry(); }} />
    </View>
  );
}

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

  // Linked devices: sync this profile once the app is ready (does nothing when the device isn't linked).
  useEffect(() => { if (state === 'ready') startAutoSync(); }, [state]);

  // Check the online data pack once the database is ready and whenever the app comes back to the front.
  // autoSync skips the check if one ran in the last 3 hours; a merged update reloads the shared data (and the
  // screens that read the database) through reloadLiveData.
  useEffect(() => {
    if (state !== 'ready') return;
    const sync = () => {
      const url = useAppStore.getState().manifestUrl.trim() || DEFAULT_MANIFEST_URL;
      autoSync(url).then((r) => {
        if (r?.status === 'updated' && Platform.OS !== 'web') refreshAlarms(useLiveData.getState().events, useAppStore.getState()).catch(() => undefined);
      }).catch(() => undefined);
    };
    sync();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') sync(); });
    return () => sub.remove();
  }, [state]);

  // Alarms are one-off dated alarms for the next few weeks, so top them up when the app starts and, separately
  // from the data check, whenever it comes back to the front (at most once every 24 hours).
  useEffect(() => {
    if (state !== 'ready' || Platform.OS === 'web') return;
    let last = 0;
    const top = () => {
      if (Date.now() - last < ALARM_REFRESH_EVERY_MS) return;
      // Only a successful top-up counts, so a failed one is tried again next time the app opens.
      reloadLiveData().then(() => refreshAlarms(useLiveData.getState().events, useAppStore.getState())).then(() => { last = Date.now(); }).catch(() => undefined);
    };
    top();
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') top(); });
    // Any change that moves alarms (cycle or rotation week, alarms on/off, lead time, alliance times, reminders,
    // a backup or share code, switching profile, Personal Strategy settings) re-syncs them shortly after.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const pick = (x: ReturnType<typeof useAppStore.getState>) => [x.aceLordAnchorWeek, x.rotationAnchorWeek, x.alarms, x.alarmLeadMinutes, x.allianceTimes, x.reminders, x.activeProfile, x.strategy, x.cycleConfirmed];
    let prev = pick(useAppStore.getState());
    const unsub = useAppStore.subscribe((x) => {
      const next = pick(x);
      if (next.every((v, i) => v === prev[i])) return;
      prev = next;
      clearTimeout(timer);
      timer = setTimeout(() => { refreshAlarms(useLiveData.getState().events, useAppStore.getState()).catch(() => undefined); }, 1500);
    });
    return () => { sub.remove(); unsub(); clearTimeout(timer); };
  }, [state]);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(palette.bg).catch(() => undefined);
    boot();
  }, []);

  // Website layout follows the window size live: centred column on mid widths, sidebar + wide workspace on desktops.
  const layout = useWebLayout();
  const desktop = layout === 'compact' || layout === 'wide';
  const railCollapsed = useAppStore((s) => s.railCollapsed);
  // Pages shrink above the on-screen keyboard so what you type stays in view.
  const keyboard = useKeyboardInset();
  return (
    <GestureHandlerRootView style={[{ flex: 1, backgroundColor: palette.bg }, layout !== 'phone' ? webBackdrop : null, desktop ? { flexDirection: 'row' } : null]}>
      {desktop && state === 'ready' ? <DesktopSidebar compact={layout === 'compact' || railCollapsed} /> : null}
      <View style={layout === 'column' ? webColumn : desktop ? desktopMain : { flex: 1 }}>
      <SafeAreaProvider>
        <View style={{ flex: 1, paddingBottom: keyboard }}>
        <StatusBar style="light" />
        <RecentToolTracker ready={state === 'ready'} />
        <SaveFailedNotice />
        {state === 'ready' ? (
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: palette.bg },
              headerTintColor: palette.text,
              headerTitleStyle: { fontWeight: '700', fontSize: 17 },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: palette.bg },
              animation: 'slide_from_right',
              headerRight: () => <HomeButton />,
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
        {state === 'ready' ? <RestartBar /> : null}
        </View>
      </SafeAreaProvider>
      </View>
    </GestureHandlerRootView>
  );
}

/** Shown only when the device could not save the profile (storage full or blocked), so progress isn't lost silently. */
function SaveFailedNotice() {
  const failed = useSaveFailed();
  if (!failed) return null;
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: palette.surface, borderBottomWidth: 1, borderBottomColor: palette.warning, paddingVertical: space.xs, paddingHorizontal: space.md }}>
      <Text style={[type.caption, { color: palette.warning, textAlign: 'center' }]}>Your latest changes could not be saved on this device (storage may be full or blocked). Free up space, and back up your profile in Settings › Backup & Transfer.</Text>
    </View>
  );
}

/** Resolves once the saved profile has loaded, so first-run setup never flashes for existing users. */
function waitForProfile(): Promise<void> {
  if (useAppStore.persist.hasHydrated()) return Promise.resolve();
  return Promise.race([profileUnreadable, new Promise<void>((resolve) => {
    const unsub = useAppStore.persist.onFinishHydration(() => { unsub(); resolve(); });
  })]);
}
