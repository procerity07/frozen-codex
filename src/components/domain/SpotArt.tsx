/** Small decorative Codex illustration with edges faded into the panel colour. Hidden from assistive technology. */
import { useId } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { palette } from '@/theme';

export function SpotArt({ source, size = 96, bg = palette.surface, minWindow = 360 }: { source: number; size?: number; bg?: string; minWindow?: number }) {
  const { width } = useWindowDimensions();
  const gid = `sa${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (width < minWindow) return null; // no room: drop the decoration, keep the content
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ width: size, height: size }}>
      <Image source={source} style={{ width: size, height: size }} contentFit="cover" accessible={false} transition={150} />
      <Svg style={{ position: 'absolute', left: 0, top: 0 }} width={size} height={size}>
        <Defs>
          <RadialGradient id={gid} cx="50%" cy="50%" r="50%">
            <Stop offset="0.55" stopColor={bg} stopOpacity="0" />
            <Stop offset="1" stopColor={bg} stopOpacity="1" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={size} height={size} fill={`url(#${gid})`} />
      </Svg>
    </View>
  );
}
