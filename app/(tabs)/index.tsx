import { useCallback, useRef, useState, type ReactElement } from 'react';
import { useFocusEffect } from 'expo-router';
import { useUi } from '@/store/useUi';
import { View } from 'react-native';
import { space } from '@/theme';
import { Screen } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useDesktop } from '@/lib/layout';
import { arrange, normaliseLayout, type HomeSection } from '@/lib/homeLayout';
import { UpdateBanner } from '@/components/domain/UpdateBanner';
import { AutoWhatsNew } from '@/components/domain/Dashboard';
import { CodexHomeCard } from '@/components/domain/BuildTheCodex';
import { KingdomBanner } from '@/components/home/KingdomBanner';
import { TodaysFocus } from '@/components/home/TodaysFocus';
import { DailyBriefing } from '@/components/strategy/DailyBriefing';
import { useStrategyConfigured } from '@/components/strategy/useStrategy';
import { ActiveEvents } from '@/components/home/ActiveEvents';
import { ChecklistSection } from '@/components/home/ChecklistSection';
import { WarCouncil } from '@/components/home/WarCouncil';
import { MyKingdom } from '@/components/home/MyKingdom';
import { CompactShortcuts, MyTools } from '@/components/home/MyTools';
import { RealmInfo } from '@/components/home/RealmInfo';
import { CustomiseHome } from '@/components/home/CustomiseHome';
import { ThankYouNote } from '@/components/home/ThankYouNote';
import { DiscordPopup } from '@/components/home/DiscordPopup';

/**
 * Home: a daily command centre built around four questions. What is happening today (Living Kingdom, Active
 * Events), what do I need to do (Today's Focus, Daily Checklist), what should I prepare for (The War Council),
 * and what am I working towards (My Kingdom). Each section owns its own data and clock, so countdowns never
 * re-render the whole page. Order and visibility come from the profile's Home layout (Customise Home).
 */
export default function HomeScreen() {
  const desktop = useDesktop();
  const layout = normaliseLayout(useAppStore((x) => x.homeLayout));
  const [customise, setCustomise] = useState(false);
  const { all, main, side } = arrange(layout);
  // While the banner (with its reset and cycle) is on screen, the top bar hides its duplicates; restored on scroll or leaving Home.
  const setBannerVisible = useUi((x) => x.setHomeBannerVisible);
  const bannerBottom = useRef(400);
  useFocusEffect(useCallback(() => { setBannerVisible(true); return () => setBannerVisible(false); }, [setBannerVisible]));

  // Once Personal Strategy is set up, the Daily Briefing takes Today's Focus's place (it includes its items).
  const strategyOn = useStrategyConfigured();
  const render = (id: HomeSection): ReactElement | null => {
    switch (id) {
      case 'focus': return strategyOn ? <DailyBriefing key={id} /> : <TodaysFocus key={id} />;
      case 'events': return <ActiveEvents key={id} />;
      case 'checklist': return <ChecklistSection key={id} />;
      case 'council': return <WarCouncil key={id} limit={desktop ? 5 : 3} />;
      case 'kingdom': return <MyKingdom key={id} compact={!desktop} />;
      case 'tools': return <MyTools key={id} visible={desktop ? 6 : 4} compactShown={layout.compactShortcuts} />;
      case 'community': return <View key={id} style={{ marginTop: -space.md, marginBottom: space.md }}><CodexHomeCard /></View>;
      case 'realm': return <RealmInfo key={id} />;
    }
  };

  return (
    <Screen scrollTop wide onScroll={(e) => setBannerVisible(e.nativeEvent.contentOffset.y < bannerBottom.current - 40)}>
      <UpdateBanner />
      <AutoWhatsNew />
      <DiscordPopup />
      <View onLayout={(e) => { bannerBottom.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height; }}><KingdomBanner onCustomise={() => setCustomise(true)} /></View>
      <ThankYouNote />
      {layout.compactShortcuts ? <CompactShortcuts max={desktop ? 6 : 4} /> : null}
      {desktop ? (
        // Desktop: main column (~8/12) and secondary column (~4/12); each column stacks on its own, so no gaps.
        <View style={{ flexDirection: 'row', gap: space.lg, alignItems: 'flex-start' }}>
          <View style={{ flex: 2, minWidth: 0 }}>{main.map(render)}</View>
          <View style={{ flex: 1, minWidth: 0 }}>{side.map(render)}</View>
        </View>
      ) : all.map(render)}
      <CustomiseHome open={customise} onClose={() => setCustomise(false)} />
    </Screen>
  );
}
