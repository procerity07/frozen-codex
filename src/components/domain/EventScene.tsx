/**
 * Native (Android) event scene: the poster shows at once; the silent looping video fades in over it only while
 * it should play. expo-video owns the player lifecycle (released when this component unmounts). Parents mount
 * it with key={stem}, so changing event never shows stale media. Any failure leaves the poster in place.
 */
import { memo, useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, AppState, Image, View, type StyleProp, type ViewStyle } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { video } from '@/lib/video';
import { useAppStore } from '@/store/useAppStore';
import { shouldPlay, motionWanted } from '@/lib/sceneMotion';
import type { SceneStem } from '@/lib/eventScenes';
import { SCENE_POSTERS, SCENE_VIDEOS } from './eventSceneAssets';
import { MotionToggle } from './MotionToggle';

export interface EventSceneProps { stem: SceneStem; style?: StyleProp<ViewStyle>; control?: 'bottom-right' | 'bottom-left' | 'none'; visible?: boolean }

export const EventScene = memo(function EventScene({ stem, style, control = 'bottom-right', visible = true }: EventSceneProps) {
  const pref = useAppStore((s) => s.eventMotion ?? 'auto');
  const [reduced, setReduced] = useState(false);
  const [focused, setFocused] = useState(true);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [failed, setFailed] = useState(!video);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => undefined);
    const a = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    const b = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => { a.remove(); b.remove(); };
  }, []);
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  const wanted = motionWanted(pref, reduced);
  // The player is only created when motion is wanted, so posters-only users never load the video.
  return (
    <View style={[{ overflow: 'hidden' }, style]} accessible={false} importantForAccessibility="no-hide-descendants">
      <Image source={SCENE_POSTERS[stem]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} resizeMode="cover" accessible={false} />
      {wanted && !failed ? <Player stem={stem} play={shouldPlay({ pref, reduced, visible, focused, active, failed, supported: true })} onFail={() => setFailed(true)} onShown={setShown} /> : null}
      {control !== 'none' ? <MotionToggle playing={wanted && !failed && shown} reduced={reduced} position={control} disabled={failed} /> : null}
    </View>
  );
});

function Player({ stem, play, onFail, onShown }: { stem: SceneStem; play: boolean; onFail: () => void; onShown: (v: boolean) => void }) {
  const { useVideoPlayer, VideoView } = video!;
  const player = useVideoPlayer(SCENE_VIDEOS[stem], (p) => { p.loop = true; p.muted = true; p.audioMixingMode = 'mixWithOthers'; });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const s = player.addListener('statusChange', ({ status }) => { if (status === 'error') onFail(); if (status === 'readyToPlay') setReady(true); });
    return () => s.remove();
  }, [player]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { if (play) player.play(); else player.pause(); } catch { onFail(); } }, [play, player]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onShown(ready && play); }, [ready, play]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <VideoView player={player} nativeControls={false} fullscreenOptions={{ enable: false }} allowsPictureInPicture={false} contentFit="cover"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: ready ? 1 : 0 }} />
  );
}
