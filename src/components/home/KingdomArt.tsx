/**
 * Native artwork layers: the still shows at once; the new still is prefetched and faded in on a phase change
 * (instant with reduced motion). The silent loop (expo-video) is created only while motion is on, and shown only
 * once ready, so any failure leaves the still. Pauses when the app is in the background or Home loses focus.
 * Decorative: hidden from accessibility and never receives touches.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Image, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { video } from '@/lib/video';
import type { KingdomPhase } from '@/lib/kingdom';
import { KINGDOM_STILLS, KINGDOM_VIDEOS } from './kingdomAssets';

export interface KingdomArtProps { phase: KingdomPhase; motion: boolean; instant: boolean; onPlaying: (p: boolean) => void; onFailed: () => void }
const fill = { position: 'absolute' as const, top: 0, left: 0, right: 0, bottom: 0, width: '100%' as const, height: '100%' as const };

export function KingdomArt({ phase, motion, instant, onPlaying, onFailed }: KingdomArtProps) {
  const [shown, setShown] = useState(phase);
  const [prev, setPrev] = useState<KingdomPhase | null>(null);
  const fade = useRef(new Animated.Value(1)).current;
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [focused, setFocused] = useState(true);
  useEffect(() => { const s = AppState.addEventListener('change', (x) => setActive(x === 'active')); return () => s.remove(); }, []);
  useFocusEffect(useCallback(() => { setFocused(true); return () => setFocused(false); }, []));
  useEffect(() => {
    if (phase === shown) return;
    let stale = false;
    const src = Image.resolveAssetSource(KINGDOM_STILLS[phase]);
    const go = () => {
      if (stale) return;
      if (instant) { setPrev(null); setShown(phase); return; }
      setPrev(shown); setShown(phase); fade.setValue(0);
      Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }).start(() => { if (!stale) setPrev(null); });
    };
    (src?.uri ? Image.prefetch(src.uri) : Promise.resolve(true)).then(go, go);
    return () => { stale = true; };
  }, [phase, instant]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[fill, { overflow: 'hidden' }]}>
      {prev ? <Image source={KINGDOM_STILLS[prev]} style={fill} resizeMode="cover" /> : null}
      <Animated.Image source={KINGDOM_STILLS[shown]} style={[fill, { opacity: fade }]} resizeMode="cover" />
      {video && motion && !prev ? <Player key={shown} phase={shown} play={active && focused} onPlaying={onPlaying} onFailed={onFailed} /> : null}
    </View>
  );
}

function Player({ phase, play, onPlaying, onFailed }: { phase: KingdomPhase; play: boolean; onPlaying: (p: boolean) => void; onFailed: () => void }) {
  const { useVideoPlayer, VideoView } = video!;
  const player = useVideoPlayer(KINGDOM_VIDEOS[phase], (p) => { p.loop = true; p.muted = true; p.audioMixingMode = 'mixWithOthers'; });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const s = player.addListener('statusChange', ({ status }) => { if (status === 'error') onFailed(); if (status === 'readyToPlay') setReady(true); });
    return () => s.remove();
  }, [player]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { if (play) player.play(); else player.pause(); } catch { onFailed(); } }, [play, player]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onPlaying(ready && play); return () => onPlaying(false); }, [ready, play]); // eslint-disable-line react-hooks/exhaustive-deps
  return <VideoView player={player} nativeControls={false} fullscreenOptions={{ enable: false }} allowsPictureInPicture={false} contentFit="cover" style={[fill, { opacity: ready ? 1 : 0 }]} />;
}
