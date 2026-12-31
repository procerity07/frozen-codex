import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View, type ScrollViewProps } from 'react-native';
import { ArrowUp } from 'lucide-react-native';
import { palette, space } from '@/theme';
import { useDesktop } from '@/lib/layout';
import { useUi } from '@/store/useUi';
import { foldStep, type FoldTrack } from '@/lib/barFold';

/** Scrollable page. `scrollTop` shows a floating ↑ button after scrolling down a long page. */
export type Scroller = { scrollTo: (o: { y: number; animated?: boolean }) => void; scrollToEnd?: (o?: { animated?: boolean }) => void };
/** `scrollRef` lets a screen scroll itself, e.g. to a section. */
/** On desktop browsers, pages keep a readable width (`wide` for dashboards and grids). */
export function Screen({ children, sticky, scrollTop, scrollRef, wide, onScroll, ...rest }: { children: ReactNode; sticky?: ReactNode; scrollTop?: boolean; scrollRef?: { current: Scroller | null }; wide?: boolean } & ScrollViewProps) {
  const desktop = useDesktop();
  const own = useRef<Scroller | null>(null);
  const ref = scrollRef ?? own;
  const [showTop, setShowTop] = useState(false);
  // Phones: fold the top bar's troop row while scrolling down, unfold on scroll up or near the top.
  const fold = useRef<FoldTrack>({ anchor: 0, at: 0 });
  useEffect(() => { useUi.getState().setBarCompact(false); }, []);
  const trackBar = (y: number) => {
    if (desktop) return;
    const ui = useUi.getState();
    ui.setBarCompact(foldStep(fold.current, ui.barCompact, y, Date.now()));
  };
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      {sticky}
      <ScrollView
        ref={ref as never}
        scrollEventThrottle={64}
        onScroll={(e) => { onScroll?.(e); trackBar(e.nativeEvent.contentOffset.y); if (scrollTop) { const y = e.nativeEvent.contentOffset.y; if (y > 900 !== showTop) setShowTop(y > 900); } }}
        style={{ flex: 1 }}
        contentContainerStyle={[{ paddingHorizontal: desktop ? space.xl : space.lg, paddingBottom: 48, paddingTop: sticky ? space.xs : space.md }, desktop ? { width: '100%', maxWidth: wide ? 1320 : 1000, alignSelf: 'center' } : null]}
        keyboardShouldPersistTaps="handled"
        {...rest}
      >
        {children}
      </ScrollView>
      {scrollTop && showTop ? (
        <Pressable onPress={() => ref.current?.scrollTo({ y: 0, animated: true })} accessibilityRole="button" accessibilityLabel="Back to top"
          style={{ position: 'absolute', right: 16, bottom: 96, width: 44, height: 44, borderRadius: 22, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.gold, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 8, elevation: 6 }}>
          <ArrowUp size={20} color={palette.gold} />
        </Pressable>
      ) : null}
    </View>
  );
}
