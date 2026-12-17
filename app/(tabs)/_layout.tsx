import { Redirect, Tabs } from 'expo-router';
import { useAppStore } from '@/store/useAppStore';
import { CalendarDays, Castle, Crown, House, LayoutGrid, TrendingUp } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { useWindowDimensions } from 'react-native';
import type React from 'react';
import { CommanderBar } from '@/components/domain/CommanderBar';
import { palette } from '@/theme';
import { AppTour } from '@/components/domain/AppTour';
import { DesktopIntro } from '@/components/domain/DesktopIntro';
import { KeepRecorder } from '@/components/keep/KeepRecorder';
import { CyclePickerSheet } from '@/components/domain/CyclePickerSheet';
import { useDesktop } from '@/lib/layout';

/** Active tab gets a soft gold glow behind its icon. */
function TabIcon({ focused, children }: { focused: boolean; children: React.ReactNode }) {
  return (
    <View style={{ width: 44, height: 30, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: focused ? palette.goldDim : 'transparent', shadowColor: palette.gold, shadowOpacity: focused ? 0.6 : 0, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } }}>
      {children}
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const onboarded = useAppStore((st) => st.onboarded);
  const desktop = useDesktop();
  // Six tabs on a 320 px phone: the short label keeps every tab readable.
  const narrowBar = useWindowDimensions().width < 360;
  if (!onboarded) return <Redirect href="/onboarding" />;
  return (
    <>
    <Tabs
      screenOptions={{
        header: () => <CommanderBar />,
        tabBarActiveTintColor: palette.gold,
        tabBarInactiveTintColor: palette.textMuted,
        // Floating pill tab bar, raised off the bottom edge.
        tabBarStyle: desktop ? { display: 'none' } : {
          position: 'absolute', left: 8, right: 8, bottom: insets.bottom + 10, height: 66, borderRadius: 33,
          backgroundColor: palette.surface, borderTopWidth: 1, borderWidth: 1, borderColor: palette.goldLine, borderTopColor: palette.goldLine,
          paddingTop: 6, paddingHorizontal: 10, paddingBottom: 8, shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 12,
        },
        tabBarItemStyle: { height: 52, paddingHorizontal: 0, minWidth: 0 },
        tabBarLabelStyle: { fontSize: 10, lineHeight: 14, fontWeight: '600', marginTop: 2, textAlign: 'center' },
        sceneStyle: { backgroundColor: palette.bg, paddingBottom: desktop ? 0 : 66 + insets.bottom + 14 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color, size, focused }) => <TabIcon focused={focused}><House color={color} size={size - 2} /></TabIcon> }} />
      <Tabs.Screen name="profile" options={{ title: 'My Castle', tabBarLabel: narrowBar ? 'Castle' : 'My Castle', tabBarIcon: ({ color, size, focused }) => <TabIcon focused={focused}><Castle color={color} size={size - 2} /></TabIcon> }} />
      <Tabs.Screen name="heroes" options={{ title: 'Heroes', tabBarIcon: ({ color, size, focused }) => <TabIcon focused={focused}><Crown color={color} size={size - 2} /></TabIcon> }} />
      <Tabs.Screen name="events" options={{ title: 'Events', tabBarIcon: ({ color, size, focused }) => <TabIcon focused={focused}><CalendarDays color={color} size={size - 2} /></TabIcon> }} />
      <Tabs.Screen name="progression" options={{ title: 'Growth', tabBarIcon: ({ color, size, focused }) => <TabIcon focused={focused}><TrendingUp color={color} size={size - 2} /></TabIcon> }} />
      <Tabs.Screen name="tools" options={{ title: 'Tools', tabBarIcon: ({ color, size, focused }) => <TabIcon focused={focused}><LayoutGrid color={color} size={size - 2} /></TabIcon> }} />
    </Tabs>
    {desktop ? <DesktopIntro /> : <AppTour />}
    <CyclePickerSheet />
    <KeepRecorder />
    </>
  );
}
