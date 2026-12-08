/** Light, quick animations (≈250 ms). All respect the phone's "reduce motion" setting via Reanimated. */
import { useEffect, type ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

/** Fades and slides content in slightly when it first appears. */
/**
 * Entering animations can stay stuck at zero opacity on phones (seen on Android: blank hero pages),
 * so on the app content just appears; the website keeps the fade.
 */
const ANIMATE_ENTER = Platform.OS === 'web';

export function FadeInView({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  if (!ANIMATE_ENTER) return <View style={style}>{children}</View>;
  return <Animated.View entering={FadeInDown.duration(260).delay(delay).reduceMotion(ReduceMotion.System)} style={style}>{children}</Animated.View>;
}

/** Plain fade, for content that opens inside a section. */
export function FadeView({ children }: { children: ReactNode }) {
  if (!ANIMATE_ENTER) return <View>{children}</View>;
  return <Animated.View entering={FadeIn.duration(220).reduceMotion(ReduceMotion.System)}>{children}</Animated.View>;
}

/** Softly pulses its content (for "Live now" / time left). */
export function Pulse({ children, active = true }: { children: ReactNode; active?: boolean }) {
  const o = useSharedValue(1);
  useEffect(() => {
    o.value = active ? withRepeat(withSequence(withTiming(0.55, { duration: 900, easing: Easing.inOut(Easing.quad) }), withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) })), -1, false, undefined, ReduceMotion.System) : 1;
  }, [active, o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

/** Bar that fills up to `ratio` when shown. */
export function AnimatedFill({ ratio, color, height }: { ratio: number; color: string; height: number }) {
  const w = useSharedValue(0);
  useEffect(() => { w.value = withTiming(Math.max(0, Math.min(1, ratio)), { duration: 600, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }); }, [ratio, w]);
  const st = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return <Animated.View style={[{ height, backgroundColor: color, borderRadius: height }, st]} />;
}
