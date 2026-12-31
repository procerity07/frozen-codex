/**
 * The fireworks over the Home banner in the app. Same show as the website (see NewYear.web.tsx): bursts open in the
 * sky beside the castle, in the same colours and order. Reduced motion or paused scenery shows a still burst.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View, type LayoutChangeEvent } from 'react-native';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { motionWanted } from '@/lib/sceneMotion';
import { useStillsPreferred } from './useKingdomClock';
import { FIREWORK_EVENTS, FIREWORK_LOOP, FIREWORK_WHITE, fireworkFit, newYearShowing } from './newYearShared';

export { NEW_YEAR_GREETING, NEW_YEAR_WISH, newYearShowing } from './newYearShared';

const SPARKS = 18;
const FLIGHT = 2300;
const ROCKET_END = 0.26;
/** Only some of the bursts, so a phone is not asked to move hundreds of sparks at once. */
const SHOWN = [0, 1, 3, 4, 5, 7, 9];

function Burst({ e, w, h, play }: { e: (typeof FIREWORK_EVENTS)[number]; w: number; h: number; play: boolean }) {
  const t = useRef(new Animated.Value(play ? 0 : 0.6)).current;
  useEffect(() => {
    if (!play) { t.setValue(0.6); return; }
    t.setValue(0);
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(e.start * 1000),
      Animated.timing(t, { toValue: 1, duration: FLIGHT, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.delay(Math.max(0, FIREWORK_LOOP * 1000 - e.start * 1000 - FLIGHT)),
      Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [play, e.start, t]);
  const sparks = useMemo(() => Array.from({ length: SPARKS * 2 }, (_, i) => i < SPARKS ? { a: (i / SPARKS) * Math.PI * 2, r: 1 } : { a: ((i - SPARKS + 0.5) / SPARKS) * Math.PI * 2, r: 0.55 }), []);
  const { k, tx, ty } = fireworkFit(w, h);
  const bx = tx + e.x * k, by = ty + e.y * k;
  const lx = tx + (e.x + (565 - e.x) * 0.42) * k, ly = ty + (e.y + 137) * k; // where the rocket leaves from
  const r = e.reach * k;
  const clamp = { extrapolate: 'clamp' as const };
  const rocketP = t.interpolate({ inputRange: [0, ROCKET_END], outputRange: [0, 1], ...clamp });
  const sparkP = t.interpolate({ inputRange: [ROCKET_END, 1], outputRange: [0, 1], ...clamp });
  const rocketOpacity = t.interpolate({ inputRange: [0, 0.02, ROCKET_END - 0.02, ROCKET_END], outputRange: [0, 1, 1, 0], ...clamp });
  const sparkOpacity = t.interpolate({ inputRange: [ROCKET_END, ROCKET_END + 0.03, 0.78, 1], outputRange: [0, 1, 1, 0], ...clamp });
  return (
    <>
      {play ? (
        <Animated.View style={{ position: 'absolute', left: 0, top: 0, width: 3, height: 3, borderRadius: 1.5, backgroundColor: FIREWORK_WHITE, opacity: rocketOpacity, shadowColor: e.color, shadowOpacity: 1, shadowRadius: 4, shadowOffset: { width: 0, height: 0 },
          transform: [{ translateX: rocketP.interpolate({ inputRange: [0, 1], outputRange: [lx, bx] }) }, { translateY: rocketP.interpolate({ inputRange: [0, 1], outputRange: [ly, by] }) }] }} />
      ) : null}
      <View style={{ position: 'absolute', left: bx, top: by, width: 0, height: 0 }}>
        {sparks.map(({ a, r: ring }, i) => {
          const dx = Math.cos(a) * r * ring, dy = Math.sin(a) * r * ring;
          return (
            <Animated.View key={i} style={{ position: 'absolute', width: 4, height: 4, borderRadius: 2, marginLeft: -2, marginTop: -2, backgroundColor: e.color, opacity: sparkOpacity, shadowColor: e.color, shadowOpacity: 1, shadowRadius: 5, shadowOffset: { width: 0, height: 0 },
              transform: [
                { translateX: sparkP.interpolate({ inputRange: [0, 1], outputRange: [0, dx] }) },
                { translateY: sparkP.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, dy * 0.75, dy + 12 * k] }) },
                { scale: sparkP.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0.5] }) },
              ] }} />
          );
        })}
      </View>
    </>
  );
}

/** Put it inside the banner art's box; it ignores touches. */
export function NewYearFireworks() {
  const now = useNow(60_000);
  const pref = useAppStore((s) => s.kingdomMotion ?? 'auto');
  const { reduced, saveData } = useStillsPreferred();
  const [box, setBox] = useState({ w: 0, h: 0 });
  if (!newYearShowing(now.getTime())) return null;
  const play = motionWanted(pref, reduced || saveData);
  const onLayout = (ev: LayoutChangeEvent) => setBox({ w: ev.nativeEvent.layout.width, h: ev.nativeEvent.layout.height });
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" onLayout={onLayout} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      {box.w > 0 ? SHOWN.map((i) => <Burst key={i} e={FIREWORK_EVENTS[i]!} w={box.w} h={box.h} play={play} />) : null}
    </View>
  );
}
