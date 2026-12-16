import { useState } from 'react';
import { Image, Linking, Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';

import { IMAGES } from './guideImages';
import { Heart, X, ZoomIn, ZoomOut } from 'lucide-react-native';
import type { Guide, GuideBlock, GuideSection } from '@/types/game';
import { InfoLines } from '@/components/domain/GameUI';
import { palette, radius, space, type } from '@/theme';
import { Card } from '@/components/ui';

/** The guide's own cover and title block, as in its original document. */
export function DocHeader({ g }: { g: Guide }) {
  const d = g.doc!;
  return (
    <>
      <Card accent={palette.gold}>
        {d.cover && IMAGES[d.cover] ? <View style={{ width: '100%', aspectRatio: d.coverAspect ?? 1.6, borderRadius: radius.sm, marginBottom: space.md, overflow: 'hidden' }}><Image source={IMAGES[d.cover]} accessibilityLabel="Cover illustration" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} resizeMode="cover" /></View> : null}
        <Text style={[type.caption, { color: palette.cyan, letterSpacing: 1.5, textTransform: 'uppercase' }]}>{d.kicker}</Text>
        <Text style={[type.title, { color: palette.gold, fontSize: 28, marginTop: 6 }]}>{g.title}</Text>
        <Text style={[type.heading, { marginTop: 2 }]}>{d.subtitle}</Text>
        <Text style={[type.bodySecondary, { marginTop: 8 }]}>{d.tagline}</Text>
        <Text style={[type.caption, { marginTop: 10 }]}>By <Text noTranslate style={{ color: palette.gold, fontWeight: '700' }}>{d.author}</Text> | Updated {d.updated}</Text>
      </Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: palette.border, marginBottom: space.md }}>
        <Text style={[type.caption, { letterSpacing: 1 }]} noTranslate>{d.author.toUpperCase()} · PNC PLAYER GUIDE</Text>
        <Text style={[type.caption, { letterSpacing: 1 }]}>UPDATED {d.updated.toUpperCase()}</Text>
      </View>
    </>
  );
}

/** The guide's own closing credit and support link, unchanged from the original. */
export function DocFooter({ g }: { g: Guide }) {
  const d = g.doc!;
  return (
    <Card>
      <Text style={[type.bodySecondary, { fontStyle: 'italic' }]}>{d.footer}</Text>
      {d.supportUrl ? (
        <Pressable onPress={() => { Linking.openURL(d.supportUrl!).catch(() => undefined); }} accessibilityRole="link"
          style={{ marginTop: space.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, borderRadius: radius.md, backgroundColor: palette.gold }}>
          <Heart size={16} color="#1a1205" /><Text style={[type.heading, { color: '#1a1205' }]} noTranslate>Support {d.author}</Text>
        </Pressable>
      ) : null}
      <Text style={[type.caption, { textAlign: 'center', marginTop: space.md, letterSpacing: 1 }]} noTranslate>{d.author.toUpperCase()} | {g.title}</Text>
    </Card>
  );
}

/** A section of a guide written as bullet points (Frozen Codex guides), laid out as before. */
export function PointsSection({ s, scale = 1 }: { s: GuideSection; scale?: number }) {
  const isTips = /tip/i.test(s.heading);
  return (
    <Card accent={isTips ? palette.gold : undefined}>
      {s.points.map((p, i) => (/^[^:]{2,60}:\s.*\s·\s/.test(p)
        ? <View key={i} style={{ marginBottom: space.sm }}><InfoLines lines={[p]} panel={false} /></View>
        : (
          <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', marginBottom: 8 }}>
            <Text style={[type.body, { color: isTips ? palette.gold : palette.cyan, width: 12, fontSize: 14 * scale }]}>•</Text>
            <Text style={[type.body, { flex: 1, fontSize: 14 * scale, lineHeight: 21 * scale }]}>{p}</Text>
          </View>
        )))}
    </Card>
  );
}

/** Full-screen image viewer: tap a figure to open it, zoom with the buttons and pan by scrolling. */
export function ZoomView({ img, aspect, caption, onClose }: { img: string; aspect: number; caption: string; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const [scale, setScale] = useState(1);
  const w = Math.min(width, 1400) * scale;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.94)' }}>
        <ScrollView horizontal contentContainerStyle={{ minWidth: width }} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ minHeight: height - 120, justifyContent: 'center', alignItems: 'center' }}>
            <Pressable onPress={() => setScale((x) => (x >= 3 ? 1 : x + 1))} accessibilityLabel="Zoom">
              <View style={{ width: w, aspectRatio: aspect }}>
                <Image source={IMAGES[img]} accessibilityLabel={caption} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} resizeMode="contain" />
              </View>
            </Pressable>
          </ScrollView>
        </ScrollView>
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space.md, padding: space.md }}>
          <Pressable onPress={() => setScale((x) => Math.max(1, x - 1))} accessibilityLabel="Zoom out" hitSlop={8}><ZoomOut size={26} color={scale > 1 ? palette.gold : palette.textMuted} /></Pressable>
          <Text style={[type.heading, { color: palette.text, width: 40, textAlign: 'center' }]}>{scale}×</Text>
          <Pressable onPress={() => setScale((x) => Math.min(3, x + 1))} accessibilityLabel="Zoom in" hitSlop={8}><ZoomIn size={26} color={scale < 3 ? palette.gold : palette.textMuted} /></Pressable>
          <Pressable onPress={onClose} accessibilityLabel="Close" hitSlop={8} style={{ marginLeft: space.lg }}><X size={28} color={palette.text} /></Pressable>
        </View>
      </View>
    </Modal>
  );
}

/** One block of a guide, drawn as in the original. `scale` enlarges the reading text (1 = normal). */
export function Block({ b, onZoom, scale = 1 }: { b: GuideBlock; onZoom: (z: { img: string; aspect: number; caption: string }) => void; scale?: number }) {
  const f = (n: number) => n * scale;
  const body = [type.body, { fontSize: f(14), lineHeight: f(22), marginBottom: space.sm }];
  if ('p' in b) return <Text style={body}>{b.p}</Text>;
  if ('h' in b) return <Text style={[type.heading, { color: palette.cyan, marginTop: space.sm, marginBottom: 6, fontSize: f(16), lineHeight: f(22) }]}>{b.h}</Text>;
  if ('label' in b) return <Text style={[type.body, { fontWeight: '700', marginTop: 4, marginBottom: 4, fontSize: f(14), lineHeight: f(20) }]}>{b.label}</Text>;
  if ('banner' in b) return IMAGES[b.banner] ? (
    <View style={{ width: '100%', aspectRatio: 900 / 41, borderRadius: radius.sm, overflow: 'hidden', marginBottom: space.md }}>
      <Image source={IMAGES[b.banner]} accessible={false} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} resizeMode="cover" />
    </View>
  ) : null;
  if ('note' in b) return (
    <View style={{ borderLeftWidth: 3, borderLeftColor: palette.cyan, backgroundColor: palette.surface, padding: space.sm, borderRadius: radius.sm, marginBottom: space.md }}>
      {b.title ? <Text style={[type.heading, { color: palette.cyan, marginBottom: 4, fontSize: f(16), lineHeight: f(22) }]}>{b.title}</Text> : null}
      <Text selectable style={[type.body, { fontSize: f(14), lineHeight: f(22) }]}>{b.note}</Text>
    </View>
  );
  if ('img' in b) return IMAGES[b.img] ? (
    <View style={{ marginBottom: space.md }}>
      <Pressable onPress={() => onZoom(b)} accessibilityRole="imagebutton" accessibilityHint="Opens the image full screen" style={{ width: '100%', aspectRatio: b.aspect, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.border, overflow: 'hidden' }}>
        <Image source={IMAGES[b.img]} accessibilityLabel={b.caption} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} resizeMode="contain" />
        <View style={{ position: 'absolute', right: 6, bottom: 6, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 14, padding: 5 }}><ZoomIn size={14} color="#fff" /></View>
      </Pressable>
      <Text style={[type.caption, { fontStyle: 'italic', marginTop: 6, fontSize: f(13), lineHeight: f(18) }]}>{b.caption}</Text>
    </View>
  ) : null;
  if ('formula' in b) return (
    <View style={{ borderLeftWidth: 3, borderLeftColor: palette.gold, backgroundColor: palette.surface, padding: space.sm, borderRadius: radius.sm, marginBottom: space.sm }}>
      <Text style={[type.body, { fontWeight: '700', color: palette.gold, fontSize: f(14), lineHeight: f(20) }]}>{b.formula}</Text>
    </View>
  );
  if ('ol' in b || 'ul' in b) {
    const items = 'ol' in b ? b.ol : b.ul;
    return (
      <View style={{ marginBottom: space.sm }}>
        {items.map((t, i) => {
          const m = /^([^.:?]{3,60}[.:])\s(.*)$/.exec(t);
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
              <Text style={[type.body, { color: palette.cyan, width: f(20), textAlign: 'right', fontSize: f(14), lineHeight: f(22) }]}>{'ol' in b ? `${i + 1}.` : '•'}</Text>
              <Text style={[type.body, { flex: 1, fontSize: f(14), lineHeight: f(22) }]}>{m && 'ol' in b ? <><Text style={{ fontWeight: '700' }}>{m[1]}</Text> {m[2]}</> : t}</Text>
            </View>
          );
        })}
      </View>
    );
  }
  const [head, ...rows] = b.table;
  const cols = Math.max(...b.table.map((r) => r.length));
  // Wide tables scroll sideways on narrow screens instead of squeezing the text.
  const minW = cols > 3 ? cols * 110 : undefined;
  const grid = (
    <View style={{ borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, overflow: 'hidden', marginBottom: space.md, minWidth: minW, flexGrow: 1 }}>
      {[head!, ...rows].map((r, ri) => (
        <View key={ri} style={{ flexDirection: 'row', backgroundColor: ri === 0 ? palette.surface : ri % 2 ? 'transparent' : palette.surface + '55', borderTopWidth: ri ? 1 : 0, borderTopColor: palette.border }}>
          {r.map((c, ci) => (
            <Text key={ci} style={[type.caption, { flex: 1, padding: 6, textAlign: 'center', fontSize: f(13), lineHeight: f(18), color: ri === 0 ? palette.gold : ci === 0 ? palette.text : palette.textSecondary ?? palette.text, fontWeight: ri === 0 || ci === 0 ? '700' : '400', borderLeftWidth: ci ? 1 : 0, borderLeftColor: palette.border }]}>{c}</Text>
          ))}
        </View>
      ))}
    </View>
  );
  return minW ? <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }} showsHorizontalScrollIndicator>{grid}</ScrollView> : grid;
}
