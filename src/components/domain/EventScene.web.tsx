/**
 * Web event scene: a plain HTML <video> (muted, inline, looping, no controls, preload none) over the poster.
 * Plays only while the header is on screen, the tab is visible, the route is focused and motion is wanted.
 * If autoplay is blocked or the file fails, the poster stays and nothing retries in a loop.
 */
import { createElement, memo, useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, View, type StyleProp, type ViewStyle } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Asset } from 'expo-asset';
import { useAppStore } from '@/store/useAppStore';
import { shouldPlay, motionWanted } from '@/lib/sceneMotion';
import type { SceneStem } from '@/lib/eventScenes';
import { SCENE_POSTERS, SCENE_VIDEOS } from './eventSceneAssets';
import { MotionToggle } from './MotionToggle';

export interface EventSceneProps { stem: SceneStem; style?: StyleProp<ViewStyle>; control?: 'bottom-right' | 'bottom-left' | 'none'; visible?: boolean }

const uri = (m: number) => { try { return Asset.fromModule(m).uri; } catch { return undefined; } };

export const EventScene = memo(function EventScene({ stem, style, control = 'bottom-right' }: EventSceneProps) {
  const pref = useAppStore((s) => s.eventMotion ?? 'auto');
  const [reduced, setReduced] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [focused, setFocused] = useState(true);
  const [active, setActive] = useState(typeof document === 'undefined' || document.visibilityState !== 'hidden');
  const [visible, setVisible] = useState(true);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const box = useRef<unknown>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => undefined);
    const a = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    const onVis = () => setActive(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVis);
    return () => { a.remove(); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  useEffect(() => {
    const el = box.current as unknown as Element | null;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  const wanted = motionWanted(pref, reduced);
  const play = shouldPlay({ pref, reduced, visible, focused, active, failed, supported: typeof HTMLVideoElement !== 'undefined' });
  useEffect(() => {
    const v = video.current; if (!v) return;
    // An AbortError only means playback was interrupted (paused or unmounted), not that the media failed.
    if (play) v.play().catch((e: unknown) => { if ((e as { name?: string })?.name !== 'AbortError') setFailed(true); }); else v.pause();
  }, [play]);
  const poster = SCENE_POSTERS[stem];
  const posterUri = uri(poster);
  return (
    <View ref={box as never} style={[{ overflow: 'hidden' }, style]} aria-hidden={false} accessible={false}>
      <Image source={poster} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} resizeMode="cover" accessible={false} aria-hidden />
      {wanted && !failed ? createElement('video', {
        ref: video, src: uri(SCENE_VIDEOS[stem]), poster: posterUri, muted: true, loop: true, playsInline: true, preload: 'none', autoPlay: false,
        controls: false, disablePictureInPicture: true, 'aria-hidden': true, tabIndex: -1, 'data-scene': stem,
        onPlaying: () => setPlaying(true), onPause: () => setPlaying(false), onError: () => setFailed(true),
        style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: playing ? 1 : 0, transition: 'opacity 240ms ease', pointerEvents: 'none' },
      }) : null}
      {control !== 'none' ? <MotionToggle playing={wanted && !failed && playing} reduced={reduced} position={control} disabled={failed} /> : null}
    </View>
  );
});
