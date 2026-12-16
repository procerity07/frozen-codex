/**
 * Web artwork layers. The current WebP shows at once (also the video poster). On a phase change the new still is
 * decoded first, then faded in over the old one (~600 ms; instant with reduced motion); the text never moves.
 * The MP4 is only created when `motion` is on and the banner is on screen in a visible tab, and it stays invisible
 * until a frame is playing, so autoplay refusal, load errors or no video support leave the still showing.
 * Decorative only: hidden from assistive tech and never receives pointer events.
 */
import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import { Asset } from 'expo-asset';
import type { KingdomPhase } from '@/lib/kingdom';
import { KINGDOM_STILLS, KINGDOM_VIDEOS } from './kingdomAssets';

const uri = (m: number) => { try { return Asset.fromModule(m).uri; } catch { return undefined; } };
const layer = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'right center', pointerEvents: 'none' } as const;

export interface KingdomArtProps { phase: KingdomPhase; motion: boolean; instant: boolean; onPlaying: (p: boolean) => void; onFailed: () => void }

export function KingdomArt({ phase, motion, instant, onPlaying, onFailed }: KingdomArtProps) {
  const [shown, setShown] = useState(phase);
  const [prev, setPrev] = useState<KingdomPhase | null>(null);
  const [fading, setFading] = useState(false);
  const [visible, setVisible] = useState(false);
  const [tabOn, setTabOn] = useState(typeof document === 'undefined' || document.visibilityState !== 'hidden');
  const [frame, setFrame] = useState(false);
  const box = useRef<HTMLDivElement | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);

  // Preload the new still, then cross-fade. A stale load (phase changed again meanwhile) is ignored.
  useEffect(() => {
    if (phase === shown) return;
    let stale = false;
    const img = new window.Image();
    const go = () => {
      if (stale) return;
      if (instant) { setPrev(null); setShown(phase); return; }
      setPrev(shown); setShown(phase); setFading(true);
      requestAnimationFrame(() => requestAnimationFrame(() => { if (!stale) setFading(false); }));
    };
    img.onload = go; img.onerror = go; img.src = uri(KINGDOM_STILLS[phase]) ?? '';
    return () => { stale = true; img.onload = null; img.onerror = null; };
  }, [phase, instant]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!prev) return; const t = setTimeout(() => setPrev(null), 700); return () => clearTimeout(t); }, [prev]);

  useEffect(() => {
    const el = box.current; if (!el || typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    const onVis = () => setTabOn(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', onVis); };
  }, []);

  const supported = typeof HTMLVideoElement !== 'undefined' && !!document.createElement('video').canPlayType?.('video/mp4');
  const mount = motion && supported && visible;
  const play = mount && tabOn;
  useEffect(() => { setFrame(false); onPlaying(false); }, [shown, mount]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const v = video.current; if (!v) return;
    if (play) v.play().catch((e: unknown) => { if ((e as { name?: string })?.name !== 'AbortError') onFailed(); });
    else v.pause();
  }, [play, shown, mount]); // eslint-disable-line react-hooks/exhaustive-deps
  // Release the media fully when the element goes away.
  const setVideo = useCallback((v: HTMLVideoElement | null) => {
    if (!v && video.current) { video.current.pause(); video.current.removeAttribute('src'); video.current.load(); }
    video.current = v;
  }, []);

  const still = (p: KingdomPhase, opacity: number, key: string) => createElement('img', { key, src: uri(KINGDOM_STILLS[p]), alt: '', 'aria-hidden': true, draggable: false, decoding: 'async', 'data-kingdom-still': p,
    style: { ...layer, opacity, transition: instant ? 'none' : 'opacity 600ms ease' } });

  return createElement('div', { ref: box, 'aria-hidden': true, 'data-kingdom-art': shown, style: { position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' } },
    prev ? still(prev, 1, `p-${prev}`) : null,
    still(shown, fading ? 0 : 1, `s-${shown}`),
    mount ? createElement('video', {
      key: `v-${shown}`, ref: setVideo, src: uri(KINGDOM_VIDEOS[shown]), poster: uri(KINGDOM_STILLS[shown]), muted: true, loop: true, playsInline: true,
      autoPlay: false, preload: 'auto', controls: false, disablePictureInPicture: true, disableRemotePlayback: true, tabIndex: -1, 'data-kingdom-video': shown,
      onPlaying: () => { setFrame(true); onPlaying(true); }, onPause: () => onPlaying(false), onError: () => onFailed(),
      style: { ...layer, opacity: frame && !prev ? 1 : 0, transition: 'opacity 300ms ease' },
    }) : null,
  );
}
