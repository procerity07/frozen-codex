/**
 * The touch area around one illustration: tap, double tap, pinch, drag and swipe.
 *
 * It uses React Native's own touch handling on purpose. The viewer is a pop-up window (Modal), and a second
 * gesture system living inside that window is one more thing to take down while the window is closing.
 */
import { forwardRef, useEffect, useImperativeHandle, useRef, type ReactNode } from 'react';
import { Animated, PanResponder, Platform, type GestureResponderEvent } from 'react-native';
import { swipeIntent } from '@/lib/heroArt';

const MAX_ZOOM = 4;
const DOUBLE_TAP_MS = 260;

export interface ArtStageHandle { zoomBy: (by: number) => void; reset: () => void }
interface Props {
  /** Another hero: back to normal size. */
  heroId: string;
  width: number; height: number; reduced: boolean; label?: string; children: ReactNode;
  onTap: () => void; onSwipe: (intent: ReturnType<typeof swipeIntent>) => void; onZoomed: (zoomed: boolean) => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const ArtStage = forwardRef<ArtStageHandle, Props>(function ArtStage(props, ref) {
  const p = useRef(props); p.current = props;
  const view = useRef({ z: new Animated.Value(1), x: new Animated.Value(0), y: new Animated.Value(0) }).current;
  const now = useRef({ z: 1, x: 0, y: 0 }).current;
  /** Where the current one- or two-finger movement started. */
  const from = useRef({ fingers: 0, px: 0, py: 0, gap: 1, z: 1, x: 0, y: 0, at: 0, tap: false }).current;
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const set = (z: number, x: number, y: number, animate = false) => {
    now.z = clamp(z, 1, MAX_ZOOM);
    const mx = (p.current.width * (now.z - 1)) / 2, my = (p.current.height * (now.z - 1)) / 2;
    now.x = clamp(x, -mx, mx); now.y = clamp(y, -my, my);
    const go = (v: Animated.Value, to: number) => (animate && !p.current.reduced ? Animated.timing(v, { toValue: to, duration: 180, useNativeDriver: false }).start() : v.setValue(to));
    go(view.z, now.z); go(view.x, now.x); go(view.y, now.y);
  };
  const zoomTo = (z: number) => { set(z, now.x, now.y, true); p.current.onZoomed(now.z > 1.01); };
  useImperativeHandle(ref, () => ({ zoomBy: (by) => zoomTo(now.z + by), reset: () => zoomTo(1) }));

  const stop = () => { if (tapTimer.current) { clearTimeout(tapTimer.current); tapTimer.current = null; } view.z.stopAnimation(); view.x.stopAnimation(); view.y.stopAnimation(); };
  useEffect(() => { set(1, 0, 0); return stop; }, [props.heroId]); // eslint-disable-line react-hooks/exhaustive-deps

  const begin = (e: GestureResponderEvent) => {
    const t = e.nativeEvent.touches ?? [];
    const a = t[0] ?? e.nativeEvent, b = t[1];
    from.fingers = b ? 2 : 1;
    from.px = a.pageX; from.py = a.pageY;
    from.gap = b ? Math.max(1, Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY)) : 1;
    from.z = now.z; from.x = now.x; from.y = now.y;
  };

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { begin(e); from.at = Date.now(); from.tap = from.fingers === 1; },
    onPanResponderMove: (e, g) => {
      const t = e.nativeEvent.touches ?? [];
      if (Math.hypot(g.dx, g.dy) > 8 || t.length > 1) from.tap = false;
      if ((t.length > 1 ? 2 : 1) !== from.fingers) { begin(e); return; }
      const a = t[0] ?? e.nativeEvent, b = t[1];
      if (b) set((from.z * Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY)) / from.gap, from.x, from.y);
      else if (now.z > 1.01) set(now.z, from.x + a.pageX - from.px, from.y + a.pageY - from.py);
      if (t.length > 1) from.at = 0; // a pinch never ends as a swipe
    },
    onPanResponderRelease: (_e, g) => {
      if (from.tap && Date.now() - from.at <= 260) {
        if (tapTimer.current) { clearTimeout(tapTimer.current); tapTimer.current = null; zoomTo(now.z > 1.01 ? 1 : 2.5); }
        else tapTimer.current = setTimeout(() => { tapTimer.current = null; p.current.onTap(); }, DOUBLE_TAP_MS);
        return;
      }
      if (from.at === 0) { zoomTo(now.z <= 1.01 ? 1 : now.z); return; }
      // PanResponder speeds are per millisecond, swipeIntent expects per second.
      if (now.z <= 1.01) p.current.onSwipe(swipeIntent(g.dx, g.dy, g.vx * 1000, g.vy * 1000, false));
    },
  })).current;

  return (
    <Animated.View {...pan.panHandlers} collapsable={false} accessible={!!props.label} role="img" accessibilityLabel={props.label}
      style={[{ width: props.width, height: props.height, alignItems: 'center', justifyContent: 'center', transform: [{ translateX: view.x }, { translateY: view.y }, { scale: view.z }] },
        Platform.OS === 'web' ? ({ touchAction: 'none', userSelect: 'none', cursor: 'auto' } as object) : null]}>
      {props.children}
    </Animated.View>
  );
});
