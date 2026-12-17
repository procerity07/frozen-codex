/**
 * Shallow header with a static Codex panorama. The image is sized to the header height and anchored right, so the
 * subject on the right is never cropped. Its left edge blends into solid navy behind live text. Only one variant
 * is rendered: the wide file on wide headers, the mobile crop on narrow ones (chosen from the measured width, so
 * nothing loads before layout). Decorative: hidden from assistive technology.
 */
import { useId, useState, type ReactNode } from 'react';
import { View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { palette } from '@/theme';
import { PANORAMA_RATIO } from './codexArt';

export const PANORAMA_BREAKPOINT = 640;

export function PanoramaBanner({ art, height, children, style, accent }: {
  art: { wide: number; narrow: number }; height: { wide: number; narrow: number }; children: ReactNode; style?: ViewStyle; accent?: string;
}) {
  const [w, setW] = useState(0);
  const gid = `pf${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const wide = w >= PANORAMA_BREAKPOINT;
  const h = wide ? height.wide : height.narrow;
  const imgW = Math.round(h * (wide ? PANORAMA_RATIO.wide : PANORAMA_RATIO.narrow));
  // Narrow screens: the image covers more of the width, so the fade is stronger and reaches further.
  const fadeW = Math.min(w, wide ? Math.min(imgW * 0.45, 420) : imgW * 0.7);
  const imgLeft = Math.max(0, w - imgW);
  const onLayout = (e: LayoutChangeEvent) => { const nw = Math.round(e.nativeEvent.layout.width); if (Math.abs(nw - w) > 1) setW(nw); };
  return (
    <View onLayout={onLayout} style={[{ minHeight: h, borderRadius: 14, overflow: 'hidden', backgroundColor: palette.bg, borderWidth: 1, borderColor: accent ?? palette.border }, style]}>
      {w > 0 ? (
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ position: 'absolute', top: 0, bottom: 0, left: imgLeft, width: Math.min(imgW, w) }}>
          <Image source={wide ? (art.wide as number) : (art.narrow as number)} contentFit="cover" contentPosition="right center" style={{ width: '100%', height: '100%' }} accessible={false} transition={150} />
          <Svg style={{ position: 'absolute', left: 0, top: 0 }} width={Math.max(1, fadeW)} height="100%">
            <Defs>
              <LinearGradient id={gid} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={palette.bg} stopOpacity="1" />
                <Stop offset={wide ? '0.35' : '0.5'} stopColor={palette.bg} stopOpacity={wide ? '0.85' : '0.9'} />
                <Stop offset="1" stopColor={palette.bg} stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gid})`} />
          </Svg>
        </View>
      ) : null}
      <View style={{ minHeight: h, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 10, maxWidth: wide ? Math.max(260, w - imgW + fadeW * 0.9) : '78%' }}>{children}</View>
    </View>
  );
}
