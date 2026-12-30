/**
 * The Codex Collection viewer: a full-screen modal for appreciating one hero illustration at a time.
 *
 * - Artwork: 5:7, contain (never cropped), capped at 2.5× its file size; enhanced art first, otherwise the
 *   hero's initial. Hero name and image always come from the
 *   same `hero` record, so a slow image can never sit under another hero's name (expo-image recycles by id).
 * - Navigation: arrows, ←/→, swipe, thumbnails; wraps around; stays within the collection it was opened with
 *   (the gallery's current filters and order), or All Heroes / Favourites on request.
 * - Gestures: tap toggles controls, double tap zooms, pinch zooms, drag pans when zoomed, swipe down closes at
 *   default zoom. Zoom resets on every hero change.
 * - Keyboard: ←/→, Esc, + / − / 0 for zoom, Space pauses Showcase. Focus returns to the opener on close.
 * - Browser back closes it (one history entry). Background scroll is locked and restored.
 * - Only the current, previous and next illustrations are requested.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Modal, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { Asset } from 'expo-asset';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ChevronLeft, ChevronRight, Expand, GalleryHorizontalEnd, Heart, Info, Maximize, Minimize, Pause, Play, RotateCcw, Shuffle, X, ZoomIn, ZoomOut } from 'lucide-react-native';
import type { Hero } from '@/types/game';
import { useAppStore } from '@/store/useAppStore';
import { ART_H, ART_W, SHOWCASE_INTERVALS, TRANSPARENCY, fitArt, resolveArt, shuffleOrder, step, swipeIntent } from '@/lib/heroArt';
import { DEFAULT_ART_PREFS } from '@/lib/artPrefs';
import { palette, rarityColors, rarityLabels, tint } from '@/theme';
import { HERO_TABLES } from '@/components/heroes/heroTables';

/** A stable empty list: a selector must not return a new array on every call. */
const NO_ITEMS: string[] = [];

const TABLES = HERO_TABLES;
const BG = '#05080F';
const GOLD = '#D9B45A';
const IVORY = '#F3EBDD';
const MAX_ZOOM = 4;
const ZOOMBAR_H = 52;
const isWeb = Platform.OS === 'web';

export type ArtScope = 'context' | 'all' | 'favourites';
export interface ArtViewerProps {
  open: boolean;
  /** The collection the viewer was opened from, in display order (e.g. the gallery's filtered, sorted list). */
  heroes: Hero[];
  /** e.g. "Cavalry Heroes", "Filtered Heroes", "All Heroes". */
  contextLabel: string;
  /** Every hero, for "All Heroes" and "Favourites". */
  allHeroes: Hero[];
  startId?: string;
  startShowcase?: boolean;
  onClose: () => void;
  /** Offered when the opened collection is empty because of the gallery's filters. */
  onClearFilters?: () => void;
}

const webUri = (m?: number) => { try { return m ? Asset.fromModule(m).uri : undefined; } catch { return undefined; } };

export function ArtViewer(p: ArtViewerProps) {
  if (!p.open) return null;
  return <ViewerBody {...p} />;
}

function ViewerBody({ heroes, contextLabel, allHeroes, startId, startShowcase, onClose, onClearFilters }: ArtViewerProps) {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const favs = useAppStore((s) => s.favouriteHeroes ?? NO_ITEMS);
  const toggleFav = useAppStore((s) => s.toggleFavouriteHero);
  const prefs = { ...DEFAULT_ART_PREFS, ...useAppStore((s) => s.artPrefs) };
  const setPrefs = useAppStore((s) => s.setArtPrefs);

  const sameAsAll = heroes.length === allHeroes.length;
  const [scope, setScope] = useState<ArtScope>(sameAsAll ? 'all' : 'context');
  // All Heroes and Favourites open on enhanced entries when "Enhanced artwork only" is on, like the gallery.
  const pool = useMemo(() => (prefs.enhancedOnly ? allHeroes.filter((h) => resolveArt(TABLES, h.id, 'grid').kind !== 'none') : allHeroes), [allHeroes, prefs.enhancedOnly]);
  const list = useMemo(() => (scope === 'context' || (scope === 'all' && sameAsAll) ? heroes : scope === 'all' ? pool : pool.filter((h) => favs.includes(h.id))), [scope, heroes, pool, favs, sameAsAll]);
  const label = scope === 'context' ? contextLabel : scope === 'all' ? 'All Heroes' : 'Favourite Heroes';
  const [id, setId] = useState<string | undefined>(startId ?? heroes[0]?.id);
  // If the current hero leaves the list (e.g. unfavourited while browsing favourites), stay at the same position.
  const lastIdx = useRef(0);
  // A hero opened directly that isn't in this collection is shown as unavailable, never swapped for another hero.
  const [missingStart, setMissingStart] = useState<string | null>(startId && !heroes.some((h) => h.id === startId) ? startId : null);
  let idx = list.findIndex((h) => h.id === id);
  if (idx < 0 && list.length) idx = Math.min(lastIdx.current, list.length - 1);
  lastIdx.current = Math.max(0, idx);
  const missing = missingStart ? allHeroes.find((h) => h.id === missingStart) ?? { id: missingStart, name: 'This hero' } : null;
  const hero = !missing && idx >= 0 ? list[idx] : undefined;
  const n = list.length;

  const [ui, setUi] = useState(true);
  const [info, setInfo] = useState(false);
  const wide = W >= 1024;
  const [thumbs, setThumbs] = useState(wide && prefs.thumbs);
  // Small screens keep thumbnails closed, including after resizing down from a wide window.
  useEffect(() => { if (!wide) setThumbs(false); }, [wide]);
  const [zoomBar, setZoomBar] = useState(false);
  const [reduced, setReduced] = useState(false);
  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => undefined); const s = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced); return () => s.remove(); }, []);

  // ---------------------------------------------------------------- navigation
  const go = useCallback((by: number) => { if (missingStart) { setMissingStart(null); if (n) setId(list[by > 0 ? 0 : n - 1]!.id); return; } if (n > 1) setId(list[step(Math.max(0, idx), by, n)]!.id); }, [idx, n, list, missingStart]);
  const goTo = useCallback((i: number) => { if (list[i]) setId(list[i]!.id); }, [list]);

  // ---------------------------------------------------------------- showcase
  const [show, setShow] = useState<{ on: boolean; paused: boolean; order: number[]; pos: number }>({ on: false, paused: false, order: [], pos: 0 });
  const startShow = useCallback(() => {
    const start = Math.max(0, idx);
    setShow({ on: true, paused: false, order: prefs.shuffle ? shuffleOrder(n, start, Date.now()) : [...Array(n).keys()].map((k) => (k + start) % n), pos: 0 });
  }, [idx, n, prefs.shuffle]);
  const stopShow = () => setShow((s) => ({ ...s, on: false }));
  useEffect(() => { if (startShowcase && n > 1) startShow(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const a = AppState.addEventListener('change', (st) => setHidden(st !== 'active'));
    const vis = () => setHidden(document.visibilityState === 'hidden');
    if (isWeb) document.addEventListener('visibilitychange', vis);
    return () => { a.remove(); if (isWeb) document.removeEventListener('visibilitychange', vis); };
  }, []);
  useEffect(() => {
    if (!show.on || show.paused || hidden || n < 2) return;
    const t = setTimeout(() => {
      setShow((s) => { const pos = (s.pos + 1) % s.order.length; goTo(s.order[pos]!); return { ...s, pos }; });
    }, prefs.interval * 1000);
    return () => clearTimeout(t);
  }, [show, hidden, n, prefs.interval, goTo]);
  // A list change (scope switch) ends the showcase so its order never points at the wrong heroes.
  useEffect(() => { setShow((s) => (s.on ? { ...s, on: false } : s)); }, [scope]);

  // ---------------------------------------------------------------- zoom and pan
  const scale = useSharedValue(1), saved = useSharedValue(1), tx = useSharedValue(0), ty = useSharedValue(0), stx = useSharedValue(0), sty = useSharedValue(0);
  const [zoomed, setZoomed] = useState(false);
  const setZoom = useCallback((z: number) => {
    const v = Math.min(MAX_ZOOM, Math.max(1, z));
    scale.value = withTiming(v, { duration: reduced ? 0 : 180 }); saved.value = v;
    if (v === 1) { tx.value = withTiming(0, { duration: reduced ? 0 : 180 }); ty.value = withTiming(0, { duration: reduced ? 0 : 180 }); stx.value = 0; sty.value = 0; }
    setZoomed(v > 1);
  }, [reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { scale.value = 1; saved.value = 1; tx.value = 0; ty.value = 0; stx.value = 0; sty.value = 0; setZoomed(false); }, [hero?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------------------------------------------------------- close, history, focus, scroll lock
  const closing = useRef(false);
  const pushed = useRef(false);
  const close = useCallback(() => {
    if (closing.current) return;
    if (isWeb && pushed.current && (window.history.state as { codexArt?: boolean } | null)?.codexArt) { window.history.back(); return; }
    closing.current = true; onClose();
  }, [onClose]);
  const closeRef = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  useEffect(() => {
    if (!isWeb) return;
    const opener = document.activeElement as HTMLElement | null;
    const body = document.body, prevOverflow = body.style.overflow, y = window.scrollY;
    body.style.overflow = 'hidden';
    window.history.pushState({ ...(window.history.state ?? {}), codexArt: true }, '');
    pushed.current = true;
    const onPop = () => { if (!closing.current) { closing.current = true; onClose(); } };
    window.addEventListener('popstate', onPop);
    setTimeout(() => (closeRef.current as unknown as HTMLElement | null)?.focus?.(), 50);
    return () => {
      window.removeEventListener('popstate', onPop);
      body.style.overflow = prevOverflow; window.scrollTo(0, y);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => undefined);
      setTimeout(() => opener?.focus?.(), 0);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const openDetails = (target: string) => { closing.current = true; onClose(); if (isWeb && pushed.current) window.history.back(); setTimeout(() => router.push(`/hero/${target}`), isWeb ? 60 : 0); };

  // ---------------------------------------------------------------- keyboard (web)
  useEffect(() => {
    if (!isWeb) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      // Escape reaches the Modal's onRequestClose (react-native-web handles it there).
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === '+' || e.key === '=') setZoom(saved.value + 0.5);
      else if (e.key === '-') setZoom(saved.value - 0.5);
      else if (e.key === '0') setZoom(1);
      else if (e.key === ' ' && show.on && (e.target as HTMLElement)?.getAttribute?.('role') !== 'button') { e.preventDefault(); setShow((s) => ({ ...s, paused: !s.paused })); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, close, info, setZoom, show.on]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------------------------------------------------------- fullscreen (web, when supported)
  const fsSupported = isWeb && typeof document !== 'undefined' && !!document.fullscreenEnabled;
  const [fs, setFs] = useState(false);
  useEffect(() => { if (!fsSupported) return; const f = () => setFs(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, [fsSupported]);
  const toggleFs = () => { if (!fsSupported) return; (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined); };

  // ---------------------------------------------------------------- neighbours only (web prefetch; native assets are local)
  useEffect(() => {
    if (!isWeb || n < 2) return;
    const imgs = [step(idx, -1, n), step(idx, 1, n)].map((i) => {
      const r = resolveArt(TABLES, list[i]!.id, 'viewer');
      const src = webUri(r.source); if (!src) return null;
      const im = new window.Image(); im.decoding = 'async'; im.src = src; return im;
    });
    // Cancel requests that are no longer needed when navigating quickly.
    return () => imgs.forEach((im) => { if (im && !im.complete) im.src = ''; });
  }, [idx, n, list]);

  // ---------------------------------------------------------------- layout
  const topBar = ui ? 56 : 0;
  const bottomBar = ui ? (W < 600 ? 132 : 112) : 0;
  const strip = ui && thumbs ? 92 : 0;
  const sidePad = ui && W >= 600 ? 72 : 12;
  const availW = W - insets.left - insets.right - sidePad * 2;
  const availH = H - insets.top - insets.bottom - topBar - (ui && zoomBar ? ZOOMBAR_H : 0) - bottomBar - strip - 24;
  const art = hero ? resolveArt(TABLES, hero.id, 'viewer') : { kind: 'none' as const, width: 0, height: 0 };
  const box = art.kind === 'none' ? fitArt(availW, availH, 256, 256, 1.5) : fitArt(availW, availH, art.width || ART_W, art.height || ART_H, art.kind === 'hires' ? 1 : 2.5);
  const rc = hero ? (rarityColors as Record<number, string>)[hero.rarity] ?? GOLD : GOLD;

  // ---------------------------------------------------------------- gestures
  const onSwipe = useCallback((intent: ReturnType<typeof swipeIntent>) => { if (intent === 'next') go(1); else if (intent === 'prev') go(-1); else if (intent === 'close') close(); }, [go, close]);
  const toggleUi = useCallback(() => setUi((v) => !v), []);
  const syncZoom = useCallback((v: number) => setZoomed(v > 1.01), []);
  const pinch = Gesture.Pinch()
    .onUpdate((e) => { scale.value = Math.min(MAX_ZOOM, Math.max(1, saved.value * e.scale)); })
    .onEnd(() => { saved.value = scale.value; if (scale.value <= 1.01) { scale.value = withTiming(1); tx.value = withTiming(0); ty.value = withTiming(0); stx.value = 0; sty.value = 0; } runOnJS(syncZoom)(scale.value); });
  const pan = Gesture.Pan().minDistance(8)
    .onUpdate((e) => {
      if (saved.value > 1.01) {
        const mx = (box.width * (scale.value - 1)) / 2, my = (box.height * (scale.value - 1)) / 2;
        tx.value = Math.min(mx, Math.max(-mx, stx.value + e.translationX)); ty.value = Math.min(my, Math.max(-my, sty.value + e.translationY));
      }
    })
    .onEnd((e) => {
      if (saved.value > 1.01) { stx.value = tx.value; sty.value = ty.value; return; }
      runOnJS(onSwipe)(swipeIntent(e.translationX, e.translationY, e.velocityX, e.velocityY, false));
    });
  const dbl = Gesture.Tap().numberOfTaps(2).maxDuration(260).onEnd(() => {
    const z = saved.value > 1.01 ? 1 : 2.5;
    scale.value = withTiming(z, { duration: 180 }); saved.value = z;
    if (z === 1) { tx.value = withTiming(0); ty.value = withTiming(0); stx.value = 0; sty.value = 0; }
    runOnJS(syncZoom)(z);
  });
  const single = Gesture.Tap().numberOfTaps(1).maxDuration(250).requireExternalGestureToFail(dbl).onEnd(() => { runOnJS(toggleUi)(); });
  const gesture = Gesture.Simultaneous(Gesture.Simultaneous(pinch, pan), Gesture.Exclusive(dbl, single));
  const artStyle = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }] }));

  // Mouse-wheel zoom on the artwork (web).
  const stage = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  useEffect(() => {
    if (!isWeb) return;
    const el = stage.current as unknown as HTMLElement | null; if (!el) return;
    const wheel = (e: WheelEvent) => { e.preventDefault(); setZoom(saved.value + (e.deltaY < 0 ? 0.25 : -0.25)); };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [setZoom]); // eslint-disable-line react-hooks/exhaustive-deps

  const fav = hero ? favs.includes(hero.id) : false;
  const announce = hero && !show.on ? `${hero.name}, ${idx + 1} of ${n}` : '';
  const transition = reduced ? 0 : show.on ? 700 : 220;

  return (
    <Modal visible transparent={false} animationType={reduced ? 'none' : 'fade'} onRequestClose={() => (info ? setInfo(false) : close())} statusBarTranslucent supportedOrientations={['portrait', 'landscape', 'landscape-left', 'landscape-right']}>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: BG }}>
        <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }} accessibilityViewIsModal aria-modal role="dialog" aria-label={`The Codex Collection${hero ? `: ${hero.name}` : ''}`}>
          {/* Vignette and a soft glow in the hero's rarity colour, both decorative. */}
          <Svg pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} accessible={false}>
            <Defs>
              <RadialGradient id="glow" cx="50%" cy="45%" r="45%"><Stop offset="0" stopColor={rc} stopOpacity="0.16" /><Stop offset="1" stopColor={rc} stopOpacity="0" /></RadialGradient>
              <RadialGradient id="vig" cx="50%" cy="50%" r="75%"><Stop offset="0.55" stopColor="#000" stopOpacity="0" /><Stop offset="1" stopColor="#000" stopOpacity="0.65" /></RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#glow)" />
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#vig)" />
          </Svg>

          {/* Screen readers hear the hero after manual navigation only (never during Showcase). */}
          <Text accessibilityLiveRegion="polite" aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 }}>{announce}</Text>

          {ui ? (
            <View style={{ height: topBar, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 4 }}>
              <Btn refObj={closeRef} label="Close artwork viewer" onPress={close}><X size={20} color={IVORY} /></Btn>
              <View style={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
                <Text style={{ color: GOLD, fontFamily: 'Cinzel_700Bold', fontSize: 13, letterSpacing: 1.5 }} numberOfLines={1}>{W < 600 ? 'ART GALLERY' : 'THE CODEX COLLECTION'}</Text>
                {n ? <Text style={{ color: '#9AA6B8', fontSize: 12, fontVariant: ['tabular-nums'] }} numberOfLines={1}>{`${missing ? '–' : idx + 1} / ${n} · ${label}`}</Text> : null}
              </View>
              {n > 1 ? <Btn label={show.on ? 'Stop Showcase Mode' : 'Start Showcase Mode'} onPress={() => (show.on ? stopShow() : startShow())} active={show.on}><GalleryHorizontalEnd size={18} color={show.on ? GOLD : IVORY} /></Btn> : null}
              {hero && !missing ? <Btn label={zoomBar ? 'Hide zoom controls' : 'Zoom controls'} onPress={() => setZoomBar(!zoomBar)} active={zoomBar || zoomed} pressed={zoomBar}><ZoomIn size={18} color={zoomed ? GOLD : IVORY} /></Btn> : null}
              {fsSupported ? <Btn label={fs ? 'Exit full screen' : 'Full screen'} onPress={toggleFs}>{fs ? <Minimize size={18} color={IVORY} /> : <Maximize size={18} color={IVORY} />}</Btn> : null}
              <Btn label="About these illustrations" onPress={() => setInfo(!info)} active={info}><Info size={18} color={IVORY} /></Btn>
            </View>
          ) : (
            // Controls hidden: one discreet, focusable way back for keyboard and screen-reader users.
            <Btn label="Show controls" onPress={() => setUi(true)} style={{ position: 'absolute', top: insets.top + 6, right: insets.right + 6, zIndex: 5, opacity: 0.35 }}><Expand size={16} color={IVORY} /></Btn>
          )}

          {ui && zoomBar && hero && !missing ? (
            <View style={{ height: ZOOMBAR_H, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 }} accessibilityLabel="Zoom controls">
              <Btn label="Zoom out" onPress={() => setZoom(saved.value - 0.5)} disabled={!zoomed}><ZoomOut size={16} color={IVORY} /></Btn>
              <Btn label="Reset zoom" onPress={() => setZoom(1)} disabled={!zoomed}><RotateCcw size={16} color={IVORY} /></Btn>
              <Btn label="Zoom in" onPress={() => setZoom(saved.value + 0.5)}><ZoomIn size={16} color={IVORY} /></Btn>
            </View>
          ) : null}
          <View ref={stage} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {missing ? (
              <View style={{ alignItems: 'center', padding: 24, maxWidth: 360, gap: 8 }}>
                <Text style={{ color: IVORY, fontFamily: 'Cinzel_700Bold', fontSize: 18, textAlign: 'center' }}>{missing.name}</Text>
                <Text style={{ color: '#B9C2D0', fontSize: 13, textAlign: 'center' }}>Enhanced artwork for this hero is not available in this collection.</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <TextBtn label="View Hero Details" onPress={() => openDetails(missing.id)} />
                  {n ? <TextBtn label="Browse the collection" onPress={() => { setMissingStart(null); setId(list[0]!.id); }} /> : null}
                </View>
              </View>
            ) : !hero ? (
              <EmptyCollection scope={scope} onAll={() => setScope('all')} onClose={close} onClearFilters={scope === 'context' ? onClearFilters : undefined} />
            ) : (
              <GestureDetector gesture={gesture}>
                <Animated.View style={[{ width: box.width, height: box.height, alignItems: 'center', justifyContent: 'center' }, artStyle]} collapsable={false}
                  accessible={!!art.source} role="img" accessibilityLabel={art.source ? `${hero.name}, enhanced illustration` : undefined}>
                  {art.source ? (
                    <Image source={art.source} recyclingKey={hero.id} contentFit="contain" transition={transition} cachePolicy="memory-disk" priority="high"
                      style={{ width: box.width, height: box.height, borderRadius: 6, pointerEvents: 'none' }} draggable={false} accessible={false} />
                  ) : (
                    <View style={{ width: box.width, height: box.height, borderRadius: 8, borderWidth: 1, borderColor: tint(rc, 0.4), alignItems: 'center', justifyContent: 'center', backgroundColor: tint(rc, 0.06) }} accessibilityLabel={`${hero.name}, no illustration available`}>
                      <Text style={{ color: rc, fontSize: Math.max(48, box.width * 0.35), fontFamily: 'Cinzel_700Bold' }}>{hero.name.slice(0, 1)}</Text>
                    </View>
                  )}
                </Animated.View>
              </GestureDetector>
            )}
            {ui && n > 1 && W >= 600 ? (
              <>
                <Btn label="Previous hero" onPress={() => go(-1)} style={{ position: 'absolute', left: 12, top: '50%', marginTop: -22 }}><ChevronLeft size={24} color={IVORY} /></Btn>
                <Btn label="Next hero" onPress={() => go(1)} style={{ position: 'absolute', right: 12, top: '50%', marginTop: -22 }}><ChevronRight size={24} color={IVORY} /></Btn>
              </>
            ) : null}
            {art.kind === 'none' && hero && ui ? <Text style={{ position: 'absolute', bottom: 8, left: 12, color: '#9AA6B8', fontSize: 12 }}>Enhanced artwork not yet available</Text> : null}
          </View>

          {ui && thumbs && n > 1 ? <Thumbs list={list} idx={idx} onPick={goTo} /> : null}

          {ui && hero ? (
            <View style={{ minHeight: bottomBar, paddingHorizontal: 16, paddingBottom: 8, alignItems: 'center', gap: 2 }}>
              <Text style={{ color: IVORY, fontFamily: 'Cinzel_700Bold', fontSize: W < 600 ? 22 : 26, letterSpacing: 1 }} numberOfLines={1} accessibilityRole="header">{hero.name.toUpperCase()}</Text>
              <Text style={{ color: '#B9C2D0', fontSize: 13 }} numberOfLines={1}>{[rarityLabels[hero.rarity as keyof typeof rarityLabels], hero.unitType].filter(Boolean).join('  •  ')}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
                <Btn label={fav ? `Remove ${hero.name} from favourites` : `Add ${hero.name} to favourites`} onPress={() => toggleFav(hero.id)} active={fav} pressed={fav}><Heart size={18} color={fav ? '#F07A8A' : IVORY} fill={fav ? '#F07A8A' : 'transparent'} /></Btn>
                {n > 1 && W < 600 ? <Btn label="Show thumbnails" onPress={() => setThumbs(!thumbs)} active={thumbs}><GalleryHorizontalEnd size={18} color={IVORY} /></Btn> : null}
                {n > 1 && W >= 600 ? <Btn label={thumbs ? 'Hide thumbnails' : 'Show thumbnails'} onPress={() => { setThumbs(!thumbs); if (wide) setPrefs({ thumbs: !thumbs }); }} active={thumbs}><GalleryHorizontalEnd size={18} color={IVORY} /></Btn> : null}
                <TextBtn label="View Hero Details" onPress={() => openDetails(hero.id)} />
                <ScopeChips scope={scope} setScope={setScope} contextLabel={contextLabel} showContext={!sameAsAll} />
              </View>
              {show.on ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <Text style={{ color: GOLD, fontSize: 12, fontWeight: '700' }}>SHOWCASE</Text>
                  <Btn label={show.paused ? 'Resume Showcase' : 'Pause Showcase'} onPress={() => setShow((s) => ({ ...s, paused: !s.paused }))}>{show.paused ? <Play size={16} color={IVORY} /> : <Pause size={16} color={IVORY} />}</Btn>
                  {SHOWCASE_INTERVALS.map((s) => <TextBtn key={s} label={`${s}s`} onPress={() => setPrefs({ interval: s })} selected={prefs.interval === s} />)}
                  <Btn label={prefs.shuffle ? 'Shuffle on' : 'Shuffle off'} onPress={() => { setPrefs({ shuffle: !prefs.shuffle }); setShow((s) => ({ ...s, order: !prefs.shuffle ? shuffleOrder(n, Math.max(0, idx), Date.now()) : [...Array(n).keys()].map((k) => (k + Math.max(0, idx)) % n), pos: 0 })); }} active={prefs.shuffle} pressed={prefs.shuffle}><Shuffle size={16} color={prefs.shuffle ? GOLD : IVORY} /></Btn>
                  <TextBtn label="Exit Showcase" onPress={stopShow} />
                </View>
              ) : null}
            </View>
          ) : null}

          {info ? (
            <View style={{ position: 'absolute', top: insets.top + topBar + 4, right: 12, left: W < 600 ? 12 : undefined, maxWidth: 380, padding: 14, borderRadius: 10, backgroundColor: 'rgba(12,18,32,0.96)', borderWidth: 1, borderColor: 'rgba(217,180,90,0.35)' }}>
              <Text style={{ color: IVORY, fontSize: 13, lineHeight: 19 }}>{TRANSPARENCY}</Text>
              <TextBtn label="Close" onPress={() => setInfo(false)} />
            </View>
          ) : null}
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

function ScopeChips({ scope, setScope, contextLabel, showContext }: { scope: ArtScope; setScope: (s: ArtScope) => void; contextLabel: string; showContext: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }} accessibilityRole="radiogroup" accessibilityLabel="Collection">
      {showContext ? <TextBtn label={contextLabel} onPress={() => setScope('context')} selected={scope === 'context'} radio /> : null}
      <TextBtn label="All Heroes" onPress={() => setScope('all')} selected={scope === 'all'} radio />
      <TextBtn label="Favourites" onPress={() => setScope('favourites')} selected={scope === 'favourites'} radio />
    </View>
  );
}

function EmptyCollection({ scope, onAll, onClose, onClearFilters }: { scope: ArtScope; onAll: () => void; onClose: () => void; onClearFilters?: () => void }) {
  return (
    <View style={{ alignItems: 'center', padding: 24, maxWidth: 360, gap: 8 }}>
      <Heart size={28} color={GOLD} />
      <Text style={{ color: IVORY, fontFamily: 'Cinzel_700Bold', fontSize: 18, textAlign: 'center' }}>{scope === 'favourites' ? 'No favourite heroes yet' : 'No heroes in this collection'}</Text>
      <Text style={{ color: '#B9C2D0', fontSize: 13, textAlign: 'center' }}>{scope === 'favourites' ? 'Tap the heart under any illustration to add it here. Favourites are separate from the heroes you own.' : 'No illustrations match the current filters.'}</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>{onClearFilters ? <TextBtn label="Clear filters" onPress={() => { onClearFilters(); onClose(); }} /> : null}<TextBtn label="Browse all heroes" onPress={onAll} /><TextBtn label="Close" onPress={onClose} /></View>
    </View>
  );
}

const THUMB_W = 52, THUMB_H = 73;
function Thumbs({ list, idx, onPick }: { list: Hero[]; idx: number; onPick: (i: number) => void }) {
  const ref = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const { width } = useWindowDimensions();
  useEffect(() => { ref.current?.scrollTo({ x: Math.max(0, idx * (THUMB_W + 6) - width / 2 + THUMB_W / 2), animated: true }); }, [idx, width]);
  // Only thumbnails near the current hero are rendered as images; the rest are placeholders until scrolled near.
  const [range, setRange] = useState<[number, number]>([0, 0]);
  useEffect(() => { const half = Math.ceil(width / (THUMB_W + 6)); setRange([idx - half, idx + half]); }, [idx, width]);
  return (
    <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 92, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 12, gap: 6, alignItems: 'center', height: 88 }}
      onScroll={(e) => { const x = e.nativeEvent.contentOffset.x; const first = Math.floor(x / (THUMB_W + 6)); setRange([first - 4, first + Math.ceil(width / (THUMB_W + 6)) + 4]); }} scrollEventThrottle={64}
      accessibilityLabel="Heroes in this collection">
      {list.map((h, i) => {
        const r = resolveArt(TABLES, h.id, 'thumb');
        const on = i === idx;
        const near = i >= range[0] && i <= range[1];
        return (
          <Pressable key={h.id} onPress={() => onPick(i)} accessibilityRole="button" accessibilityLabel={`${h.name}${on ? ', showing' : ''}`} accessibilityState={{ selected: on }}
            style={({ focused }: any) => ({ width: THUMB_W, height: THUMB_H, borderRadius: 4, overflow: 'hidden', borderWidth: on || focused ? 2 : 1, borderColor: on ? GOLD : focused ? palette.cyan : 'rgba(255,255,255,0.12)', opacity: on ? 1 : 0.7, backgroundColor: '#0D1424', alignItems: 'center', justifyContent: 'center' })}>
            {near && r.source ? <Image source={r.source} style={{ width: THUMB_W, height: THUMB_H }} contentFit="cover" recyclingKey={`t-${h.id}`} /> : <Text style={{ color: '#6B778A', fontSize: 16, fontFamily: 'Cinzel_700Bold' }}>{h.name.slice(0, 1)}</Text>}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function Btn({ label, onPress, children, active, pressed, disabled, style, refObj }: { label: string; onPress: () => void; children: React.ReactNode; active?: boolean; pressed?: boolean; disabled?: boolean; style?: object; refObj?: any }) {
  return (
    <Pressable ref={refObj} onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled, ...(pressed !== undefined ? { selected: pressed } : {}) }} hitSlop={4}
      style={({ hovered, focused, pressed: p }: { hovered?: boolean; focused?: boolean; pressed: boolean }) => [{
        width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : 1,
        backgroundColor: p ? 'rgba(255,255,255,0.16)' : hovered || active ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.03)',
        borderWidth: focused ? 2 : 1, borderColor: focused ? palette.cyan : active ? 'rgba(217,180,90,0.45)' : 'rgba(255,255,255,0.08)',
      }, style]}>
      {children}
    </Pressable>
  );
}

function TextBtn({ label, onPress, selected, radio }: { label: string; onPress: () => void; selected?: boolean; radio?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole={radio ? 'radio' : 'button'} accessibilityState={selected !== undefined ? (radio ? { checked: selected } : { selected }) : undefined} hitSlop={4}
      style={({ hovered, focused }: { pressed: boolean; hovered?: boolean; focused?: boolean }) => ({ minHeight: 36, paddingHorizontal: 10, borderRadius: 18, justifyContent: 'center', borderWidth: focused ? 2 : 1,
        borderColor: focused ? palette.cyan : selected ? 'rgba(217,180,90,0.6)' : 'rgba(255,255,255,0.08)', backgroundColor: selected ? 'rgba(217,180,90,0.14)' : hovered ? 'rgba(255,255,255,0.08)' : 'transparent' })}>
      <Text style={{ color: selected ? GOLD : IVORY, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}
