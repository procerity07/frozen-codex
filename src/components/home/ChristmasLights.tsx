/** Christmas Day only: a string of fairy lights across the top of the Home castle picture. Twinkles only when scenery motion is on. */
import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const COLOURS = ['#E53935', '#43A047', '#F2C94C', '#42A5F5'];

/** 25 December on the device's own clock. */
export const isChristmasDay = (d: Date) => d.getMonth() === 11 && d.getDate() === 25;

export function ChristmasLights({ count, motion }: { count: number; motion: boolean }) {
  const glow = useRef([new Animated.Value(1), new Animated.Value(0.45)]).current;
  useEffect(() => {
    if (!motion) { glow[0]!.setValue(1); glow[1]!.setValue(1); return; }
    const native = Platform.OS !== 'web';
    const loops = glow.map((v, i) => Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: i ? 1 : 0.45, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
      Animated.timing(v, { toValue: i ? 0.45 : 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: native }),
    ])));
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [motion, glow]);
  // The wire sags between hooks; each bulb hangs from the wire at its own point.
  const sag = (i: number) => Math.sin(((i + 0.5) / count) * Math.PI * 3) ** 2 * 10;
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 34 }}>
      <Svg width="100%" height="24" viewBox="0 0 300 24" preserveAspectRatio="none" style={{ position: 'absolute', top: 0, left: 0 }}>
        <Path d="M0 2 Q50 26 100 2 T200 2 T300 2" stroke="#1E3A24" strokeWidth={1.6} fill="none" />
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 4 }}>
        {Array.from({ length: count }, (_, i) => {
          const c = COLOURS[i % COLOURS.length]!;
          return (
            <Animated.View key={i} style={{ alignItems: 'center', marginTop: 2 + sag(i), opacity: glow[i % 2] }}>
              <View style={{ width: 4, height: 3, backgroundColor: '#2E4A33', borderTopLeftRadius: 1, borderTopRightRadius: 1 }} />
              <View style={{ width: 8, height: 12, borderRadius: 5, backgroundColor: c, shadowColor: c, shadowOpacity: 0.95, shadowRadius: 7, shadowOffset: { width: 0, height: 0 }, elevation: 4 }} />
            </Animated.View>
          );
        })}
      </View>
    </View>
  );
}
