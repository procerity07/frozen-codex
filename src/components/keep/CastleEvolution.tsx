/** View castle evolution: browse all seven stage illustrations. Read-only: never changes progress, awards or levels. */
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { BottomSheet, Button } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';
import { CASTLE_STAGES, castleStage } from '@/lib/keep/castleStages';
import { CASTLE_ART, CASTLE_RATIO } from './castleArt';
import { useCitadelLevel } from './useKeepData';

export function CastleEvolutionButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button compact variant="secondary" label="View castle evolution" onPress={() => setOpen(true)} />
      {open ? <CastleEvolution onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function CastleEvolution({ onClose }: { onClose: () => void }) {
  const citadel = useCitadelLevel();
  const cur = castleStage(citadel);
  const [i, setI] = useState(() => Math.max(0, CASTLE_STAGES.findIndex((s) => s.id === cur.id)));
  const s = CASTLE_STAGES[i]!;
  const go = (d: number) => setI((x) => Math.min(CASTLE_STAGES.length - 1, Math.max(0, x + d)));
  // Load only this image; warm the neighbours so next/previous feel instant.
  useEffect(() => {
    for (const n of [i - 1, i + 1]) { const st = CASTLE_STAGES[n]; if (st) Image.prefetch(String(CASTLE_ART[st.id].wide)).catch(() => undefined); }
  }, [i]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'ArrowRight') go(1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const touch = useRef<number | null>(null);
  // Status only when the Citadel level is recorded; otherwise every stage is a preview.
  const status = !cur.known ? 'Preview' : s.id === cur.id ? 'Current' : s.from <= (citadel ?? 0) ? 'Reached' : 'Upcoming';
  const color = status === 'Current' ? palette.gold : status === 'Reached' ? palette.success : status === 'Upcoming' ? palette.cyan : palette.textSecondary;
  return (
    <BottomSheet visible onClose={onClose} title="Castle evolution" subtitle={`${i + 1} of ${CASTLE_STAGES.length} · browsing changes nothing`} heightRatio={0.9}>
      <View style={{ gap: space.sm }}>
        <View onTouchStart={(e) => { touch.current = e.nativeEvent.pageX; }} onTouchEnd={(e) => { const x = touch.current; touch.current = null; if (x === null) return; const dx = e.nativeEvent.pageX - x; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); }}
          style={{ width: '100%', aspectRatio: CASTLE_RATIO.wide, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: palette.goldLine, backgroundColor: '#0B1430' }}>
          <Image source={CASTLE_ART[s.id].wide} contentFit="cover" style={{ width: '100%', height: '100%' }} accessibilityLabel={`${s.name} illustration`} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Pressable onPress={() => go(-1)} disabled={i === 0} accessibilityRole="button" accessibilityLabel="Previous stage" style={navBtn(i === 0)}><ChevronLeft size={20} color={palette.text} /></Pressable>
          <View style={{ flex: 1, alignItems: 'center' }} accessibilityLiveRegion="polite">
            <Text style={[type.heading, { color: palette.gold }]}>{s.name}</Text>
            <Text style={type.caption}>Citadel {s.from}{s.to > s.from ? `–${s.to}` : ''}</Text>
            <Text style={[type.caption, { color, fontWeight: '700' }]}>{status}</Text>
          </View>
          <Pressable onPress={() => go(1)} disabled={i === CASTLE_STAGES.length - 1} accessibilityRole="button" accessibilityLabel="Next stage" style={navBtn(i === CASTLE_STAGES.length - 1)}><ChevronRight size={20} color={palette.text} /></Pressable>
        </View>
        {!cur.known ? <Text style={[type.caption, { textAlign: 'center' }]}>Set your Citadel level to see which stages you have reached.</Text> : null}
        <Text style={[type.caption, { textAlign: 'center' }]}>The art shows your progress in Frozen Codex; it is not the in-game castle model.</Text>
      </View>
    </BottomSheet>
  );
}

const navBtn = (off: boolean) => ({ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: palette.border, alignItems: 'center' as const, justifyContent: 'center' as const, opacity: off ? 0.35 : 1 });
