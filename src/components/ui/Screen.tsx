import { type ReactNode, useRef, useState } from 'react';
import { Pressable, ScrollView, View, type ScrollViewProps } from 'react-native';
import { ArrowUp } from 'lucide-react-native';
import { palette, space } from '@/theme';

/** Scrollable page. `scrollTop` shows a floating ↑ button after scrolling down a long page. */
export type Scroller = { scrollTo: (o: { y: number; animated?: boolean }) => void; scrollToEnd?: (o?: { animated?: boolean }) => void };
/** `scrollRef` lets a screen scroll itself, e.g. to a section. */
export function Screen({ children, sticky, scrollTop, scrollRef, ...rest }: { children: ReactNode; sticky?: ReactNode; scrollTop?: boolean; scrollRef?: { current: Scroller | null } } & ScrollViewProps) {
  const own = useRef<Scroller | null>(null);
  const ref = scrollRef ?? own;
  const [showTop, setShowTop] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      {sticky}
      <ScrollView
        ref={ref as never}
        scrollEventThrottle={64}
        onScroll={(e) => { rest.onScroll?.(e); if (scrollTop) { const y = e.nativeEvent.contentOffset.y; if (y > 900 !== showTop) setShowTop(y > 900); } }}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 48, paddingTop: sticky ? space.xs : space.md }}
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
