/**
 * The evolving castle: the stage art for the recorded Citadel level, lit for the time of day (same clock as Home),
 * with gentle snow when motion is allowed. One image is loaded (wide or phone crop, never both, never all stages).
 * Snow pauses when the banner is off screen or the tab is hidden, and is off with reduced motion or the Home
 * motion preference set to still.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Pause, Play } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { palette, radius, type } from '@/theme';
import { castleStage } from '@/lib/keep/castleStages';
import { motionWanted, toggleMotion } from '@/lib/sceneMotion';
import type { KingdomPhase } from '@/lib/kingdom';
import { useKingdomPhase, useStillsPreferred } from '@/components/home/useKingdomClock';
import { CASTLE_ART } from './castleArt';

/** Lighting over the neutral daylight art: [top colour, top alpha, bottom colour, bottom alpha]. */
const LIGHT: Record<KingdomPhase, [string, number, string, number]> = {
  morning: ['#F6B48F', 0.22, '#1B2A55', 0.18], // dawn: peach horizon, soft blue
  afternoon: ['#FFFFFF', 0, '#0B1224', 0.05], // day: natural colours
  evening: ['#F08A3C', 0.3, '#1A1540', 0.38], // dusk: amber sky, deepening shadows
  night: ['#0A1638', 0.4, '#050A1A', 0.36], // night: moonlit blue, light enough to keep the castle and its warm windows visible
};
export const PHASE_NAME: Record<KingdomPhase, string> = { morning: 'Dawn', afternoon: 'Day', evening: 'Dusk', night: 'Night' };

export function CastleBanner({ children, height }: { children?: ReactNode; height?: number }) {
  const citadel = useAppStore((s) => (s.citadel.levelSet ? s.citadel.from : null));
  const stage = castleStage(citadel);
  const phase = useKingdomPhase();
  const { width: win } = useWindowDimensions();
  const [w, setW] = useState(0);
  const narrow = (w || win) < 640;
  const h = height ?? (narrow ? Math.round(Math.min(280, Math.max(220, (w || win) * 0.62))) : Math.round(Math.min(380, Math.max(280, (w || win) * 0.26))));
  const src = narrow ? CASTLE_ART[stage.id].narrow : CASTLE_ART[stage.id].wide;
  const [top, topA, bottom, bottomA] = LIGHT[phase];
  const { reduced, saveData } = useStillsPreferred();
  const pref = useAppStore((s) => s.kingdomMotion ?? 'auto');
  const setPref = useAppStore((s) => s.setKingdomMotion);
  const motion = motionWanted(pref, reduced || saveData);
  const [failed, setFailed] = useState(false);
  const gid = useMemo(() => `kl${Math.random().toString(36).slice(2, 8)}`, []);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: h, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#0B1430', borderWidth: 1, borderColor: palette.goldLine }}>
      {failed ? null : (
        <Image source={src} contentFit="cover" contentPosition={{ left: `${narrow ? 55 : stage.focus.x}%`, top: `${narrow ? stage.focus.y - 4 : stage.focus.y}%` }} transition={reduced ? 0 : 250}
          onError={() => setFailed(true)} style={{ position: 'absolute', inset: 0 } as never} accessible={false} />
      )}
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0 } as never} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg width="100%" height="100%" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={`${gid}l`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={top} stopOpacity={topA} />
              <Stop offset="1" stopColor={bottom} stopOpacity={bottomA} />
            </LinearGradient>
            {/* Text scrim: dark on the left and bottom only, so the castle stays clear. */}
            <LinearGradient id={`${gid}s`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#060B18" stopOpacity={0.72} />
              <Stop offset={narrow ? '0.6' : '0.42'} stopColor="#060B18" stopOpacity={0.08} />
              <Stop offset="1" stopColor="#060B18" stopOpacity={0} />
            </LinearGradient>
            <LinearGradient id={`${gid}b`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0.55" stopColor="#060B18" stopOpacity={0} />
              <Stop offset="1" stopColor="#060B18" stopOpacity={0.75} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${gid}l)`} />
          <Rect width="100%" height="100%" fill={`url(#${gid}s)`} />
          <Rect width="100%" height="100%" fill={`url(#${gid}b)`} />
        </Svg>
        {motion ? <Snow width={w || win} height={h} /> : null}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
      <View style={{ position: 'absolute', right: 8, top: 8, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
        <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, backgroundColor: 'rgba(6,11,24,0.6)' }}>
          <Text style={[type.caption, { color: '#E9DFC8', fontSize: 11 }]}>{stage.name} · {PHASE_NAME[phase]}</Text>
        </View>
        <Pressable onPress={() => setPref(toggleMotion(pref, reduced || saveData))} accessibilityRole="button" accessibilityLabel={motion ? 'Pause kingdom snowfall' : 'Play kingdom snowfall'} hitSlop={6}
          style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(6,11,24,0.6)', borderWidth: 1, borderColor: palette.goldLine }}>
          {motion ? <Pause size={13} color={palette.gold} /> : <Play size={13} color={palette.gold} />}
        </Pressable>
      </View>
    </View>
  );
}

/** A few slow flakes inside the banner only. Paused while off screen or the tab is hidden. */
function Snow({ width, height }: { width: number; height: number }) {
  const flakes = useMemo(() => Array.from({ length: Math.max(10, Math.min(28, Math.round(width / 50))) }, (_, i) => ({
    x: (i * 97) % 100, size: 1.5 + ((i * 37) % 3), dur: 9000 + ((i * 1311) % 7000), delay: (i * 733) % 9000, drift: ((i % 5) - 2) * 6,
  })), [width]);
  // One value per possible flake (at most 28), so a wider window (rotation, resize) never runs out.
  const t = useRef(Array.from({ length: 28 }, () => new Animated.Value(0))).current;
  const host = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof IntersectionObserver === 'undefined') return;
    const el = host.current as unknown as Element | null;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting && document.visibilityState === 'visible'));
    io.observe(el);
    const vis = () => setVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', vis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, []);
  useEffect(() => {
    if (!visible) return;
    const loops = t.slice(0, flakes.length).map((v, i) => Animated.loop(Animated.sequence([
      Animated.delay(flakes[i]!.delay), Animated.timing(v, { toValue: 1, duration: flakes[i]!.dur, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }), Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: Platform.OS !== 'web' }),
    ])));
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [visible, flakes, t]);
  return (
    <View ref={host} style={{ position: 'absolute', inset: 0 } as never}>
      {flakes.map((f, i) => (
        <Animated.View key={i} style={{
          position: 'absolute', left: `${f.x}%`, top: -6, width: f.size, height: f.size, borderRadius: f.size, backgroundColor: 'rgba(255,255,255,0.75)',
          transform: [{ translateY: t[i]!.interpolate({ inputRange: [0, 1], outputRange: [0, height + 12] }) }, { translateX: t[i]!.interpolate({ inputRange: [0, 1], outputRange: [0, f.drift] }) }],
        }} />
      ))}
    </View>
  );
}
