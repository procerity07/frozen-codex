import { useState } from 'react';
import { Image, Linking, Modal, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';

/** Bundled guide images, keyed by the names used in guide data. */
const IMAGES: Record<string, number> = {
  'gathering/cover': require('../../../assets/guides/gathering/cover.jpg'),
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => [`gathering/fig${n}`, [
    require('../../../assets/guides/gathering/fig1.jpg'), require('../../../assets/guides/gathering/fig2.jpg'), require('../../../assets/guides/gathering/fig3.jpg'),
    require('../../../assets/guides/gathering/fig4.jpg'), require('../../../assets/guides/gathering/fig5.jpg'), require('../../../assets/guides/gathering/fig6.jpg'),
    require('../../../assets/guides/gathering/fig7.jpg'), require('../../../assets/guides/gathering/fig8.jpg'), require('../../../assets/guides/gathering/fig9.jpg'),
    require('../../../assets/guides/gathering/fig10.jpg'), require('../../../assets/guides/gathering/fig11.jpg'),
  ][n - 1]])),
  'greenhouse/cover': require('../../../assets/guides/greenhouse/cover.jpg'),
  'greenhouse/fig2': require('../../../assets/guides/greenhouse/fig2.jpg'),
  'greenhouse/fig3': require('../../../assets/guides/greenhouse/fig3.jpg'),
  'greenhouse/fig4': require('../../../assets/guides/greenhouse/fig4.jpg'),
  'greenhouse/fig5': require('../../../assets/guides/greenhouse/fig5.jpg'),
  'greenhouse/fig6': require('../../../assets/guides/greenhouse/fig6.jpg'),
  'greenhouse/fig7': require('../../../assets/guides/greenhouse/fig7.jpg'),
  'greenhouse/fig8': require('../../../assets/guides/greenhouse/fig8.jpg'),
  'greenhouse/fig9': require('../../../assets/guides/greenhouse/fig9.jpg'),
  'mapappearance/pic1': require('../../../assets/guides/mapappearance/pic1.jpg'),
  'mapappearance/pic2': require('../../../assets/guides/mapappearance/pic2.jpg'),
  'farmaccount/pic1': require('../../../assets/guides/farmaccount/pic1.jpg'),
  'farmaccount/pic2': require('../../../assets/guides/farmaccount/pic2.jpg'),
  'shadowexp/pic1': require('../../../assets/guides/shadowexp/pic1.jpg'),
  'shadowexp/pic2': require('../../../assets/guides/shadowexp/pic2.jpg'),
  'migration/pic1': require('../../../assets/guides/migration/pic1.jpg'),
  'migration/pic2': require('../../../assets/guides/migration/pic2.jpg'),
  'holystone/pic1': require('../../../assets/guides/holystone/pic1.jpg'),
  'medicaltent/pic1': require('../../../assets/guides/medicaltent/pic1.jpg'),
  'heroskin/pic1': require('../../../assets/guides/heroskin/pic1.jpg'),
  'roseastro/pic1': require('../../../assets/guides/roseastro/pic1.jpg'),
  'roseastro/pic2': require('../../../assets/guides/roseastro/pic2.jpg'),
  'showdownopt/pic1': require('../../../assets/guides/showdownopt/pic1.jpg'),
  'showdownf2p/pic1': require('../../../assets/guides/showdownf2p/pic1.jpg'),
  'showdownf2p/pic2': require('../../../assets/guides/showdownf2p/pic2.jpg'),
  'teambuild/pic1': require('../../../assets/guides/teambuild/pic1.jpg'),
  'teambuild/pic2': require('../../../assets/guides/teambuild/pic2.jpg'),
  'teambuild/pic3': require('../../../assets/guides/teambuild/pic3.jpg'),
  'teambuild/pic4': require('../../../assets/guides/teambuild/pic4.jpg'),
  'showdown2/i1': require('../../../assets/guides/showdown2/i1.jpg'),
  'showdown2/i3': require('../../../assets/guides/showdown2/i3.jpg'),
  'showdown2/i5': require('../../../assets/guides/showdown2/i5.jpg'),
  'showdown2/i6': require('../../../assets/guides/showdown2/i6.jpg'),
  'showdown2/i8': require('../../../assets/guides/showdown2/i8.jpg'),
  'showdown2/i9': require('../../../assets/guides/showdown2/i9.jpg'),
  'showdown2/i11': require('../../../assets/guides/showdown2/i11.jpg'),
  'showdown2/i12': require('../../../assets/guides/showdown2/i12.jpg'),
  'showdown2/i14': require('../../../assets/guides/showdown2/i14.jpg'),
  'showdown2/i16': require('../../../assets/guides/showdown2/i16.jpg'),
  'showdown2/i17': require('../../../assets/guides/showdown2/i17.jpg'),
  'showdown2/i20': require('../../../assets/guides/showdown2/i20.jpg'),
  'showdown2/i21': require('../../../assets/guides/showdown2/i21.jpg'),
  'showdown2/i23': require('../../../assets/guides/showdown2/i23.jpg'),
  'showdown2/i24': require('../../../assets/guides/showdown2/i24.jpg'),
  'showdown2/i27': require('../../../assets/guides/showdown2/i27.jpg'),
  'showdown2/i28': require('../../../assets/guides/showdown2/i28.jpg'),
  'showdown2/i30': require('../../../assets/guides/showdown2/i30.jpg'),
  'showdown2/i32': require('../../../assets/guides/showdown2/i32.jpg'),
  'showdown2/i34': require('../../../assets/guides/showdown2/i34.jpg'),
  'showdown2/i38': require('../../../assets/guides/showdown2/i38.jpg'),
  'showdown/pic1': require('../../../assets/guides/showdown/pic1.jpg'),
  'showdown/pic2': require('../../../assets/guides/showdown/pic2.jpg'),
  'showdown/pic3': require('../../../assets/guides/showdown/pic3.jpg'),
  'showdown/pic4': require('../../../assets/guides/showdown/pic4.jpg'),
  'showdown/pic5': require('../../../assets/guides/showdown/pic5.jpg'),
  'showdown/pic6': require('../../../assets/guides/showdown/pic6.jpg'),
  'showdown/pic7': require('../../../assets/guides/showdown/pic7.jpg'),
  'showdown/pic8': require('../../../assets/guides/showdown/pic8.jpg'),
  'showdown/pic9': require('../../../assets/guides/showdown/pic9.jpg'),
  'showdown/pic10': require('../../../assets/guides/showdown/pic10.jpg'),
  'showdown/pic11': require('../../../assets/guides/showdown/pic11.jpg'),
  'showdown/pic12': require('../../../assets/guides/showdown/pic12.jpg'),
  'showdown/pic13': require('../../../assets/guides/showdown/pic13.jpg'),
  'showdown/pic14': require('../../../assets/guides/showdown/pic14.jpg'),
  'eventpages/pic1': require('../../../assets/guides/eventpages/pic1.jpg'),
  'eventpages/pic2': require('../../../assets/guides/eventpages/pic2.jpg'),
  'eventpages/pic3': require('../../../assets/guides/eventpages/pic3.jpg'),
  'eventpages/pic4': require('../../../assets/guides/eventpages/pic4.jpg'),
  'eventpages/pic5': require('../../../assets/guides/eventpages/pic5.jpg'),
  'eventpages/pic6': require('../../../assets/guides/eventpages/pic6.jpg'),
  'eventpages/pic7': require('../../../assets/guides/eventpages/pic7.jpg'),
  'icebound/court': require('../../../assets/guides/icebound/court.jpg'),
  'icebound/chatbg': require('../../../assets/guides/icebound/chatbg.jpg'),
  'icebound/bubble': require('../../../assets/guides/icebound/bubble.jpg'),
  'icebound/skin': require('../../../assets/guides/icebound/skin.jpg'),
  'icebound/eventcenter': require('../../../assets/guides/icebound/eventcenter.jpg'),
  'icebound/calendar': require('../../../assets/guides/icebound/calendar.jpg'),
  'icebound/gather': require('../../../assets/guides/icebound/gather.jpg'),
  'icebound/preview1': require('../../../assets/guides/icebound/preview1.jpg'),
  'icebound/preview2': require('../../../assets/guides/icebound/preview2.jpg'),
  'icebound/preview3': require('../../../assets/guides/icebound/preview3.jpg'),
  'icebound/ring': require('../../../assets/guides/icebound/ring.jpg'),
  'icebound/ring-t': require('../../../assets/guides/icebound/ring-t.jpg'),
  'icebound/ring-e': require('../../../assets/guides/icebound/ring-e.jpg'),
  'icebound/ring-m': require('../../../assets/guides/icebound/ring-m.jpg'),
  'icebound/prism': require('../../../assets/guides/icebound/prism.jpg'),
  'icebound/prism-t': require('../../../assets/guides/icebound/prism-t.jpg'),
  'icebound/prism-e': require('../../../assets/guides/icebound/prism-e.jpg'),
  'icebound/prism-m': require('../../../assets/guides/icebound/prism-m.jpg'),
  'icebound/boots': require('../../../assets/guides/icebound/boots.jpg'),
  'icebound/boots-t': require('../../../assets/guides/icebound/boots-t.jpg'),
  'icebound/boots-e': require('../../../assets/guides/icebound/boots-e.jpg'),
  'icebound/boots-m': require('../../../assets/guides/icebound/boots-m.jpg'),
  'icebound/stele': require('../../../assets/guides/icebound/stele.jpg'),
  'icebound/crest': require('../../../assets/guides/icebound/crest.jpg'),
  'icebound/fang': require('../../../assets/guides/icebound/fang.jpg'),
  'icebound/amber': require('../../../assets/guides/icebound/amber.jpg'),
  'icebound/breath': require('../../../assets/guides/icebound/breath.jpg'),
  'icebound/carnival': require('../../../assets/guides/icebound/carnival.jpg'),
  'icebound/pickaxe': require('../../../assets/guides/icebound/pickaxe.jpg'),
  'icebound/astrolabe': require('../../../assets/guides/icebound/astrolabe.jpg'),
  'icebound/crown': require('../../../assets/guides/icebound/crown.jpg'),
  'icebound/banner1': require('../../../assets/guides/icebound/banner1.jpg'),
  'icebound/banner2': require('../../../assets/guides/icebound/banner2.jpg'),
  'icebound/banner3': require('../../../assets/guides/icebound/banner3.jpg'),
  'icebound/banner4': require('../../../assets/guides/icebound/banner4.jpg'),
};
import { Heart, X, ZoomIn, ZoomOut } from 'lucide-react-native';
import type { Guide, GuideBlock } from '@/types/game';
import { palette, radius, space, type } from '@/theme';
import { Card, Screen } from '@/components/ui';

/** A guide laid out like its original document: cover, numbered headings, tables, author credit and support link. */
export function DocGuide({ g, onBack }: { g: Guide; onBack: () => void }) {
  const d = g.doc!;
  const [zoom, setZoom] = useState<{ img: string; aspect: number; caption: string } | null>(null);
  return (
    <Screen scrollTop>
      <Pressable onPress={onBack} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: space.xs }}>
        <X size={16} color={palette.cyan} /><Text style={[type.caption, { color: palette.cyan }]}>All guides</Text>
      </Pressable>
      <Card accent={palette.gold}>
        {d.cover && IMAGES[d.cover] ? <View style={{ width: '100%', aspectRatio: d.coverAspect ?? 1.6, borderRadius: radius.sm, marginBottom: space.md, overflow: 'hidden' }}><Image source={IMAGES[d.cover]} accessibilityLabel="Cover illustration" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} resizeMode="cover" /></View> : null}
        <Text style={[type.caption, { color: palette.cyan, letterSpacing: 1.5, textTransform: 'uppercase' }]}>{d.kicker}</Text>
        <Text style={[type.title, { color: palette.gold, fontSize: 28, marginTop: 6 }]}>{g.title}</Text>
        <Text style={[type.heading, { marginTop: 2 }]}>{d.subtitle}</Text>
        <Text style={[type.bodySecondary, { marginTop: 8 }]}>{d.tagline}</Text>
        <Text style={[type.caption, { marginTop: 10 }]}>By <Text style={{ color: palette.gold, fontWeight: '700' }}>{d.author}</Text> | Updated {d.updated}</Text>
      </Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: palette.border, marginBottom: space.md }}>
        <Text style={[type.caption, { letterSpacing: 1 }]}>{d.author.toUpperCase()} · PNC PLAYER GUIDE</Text>
        <Text style={[type.caption, { letterSpacing: 1 }]}>UPDATED {d.updated.toUpperCase()}</Text>
      </View>
      {g.sections.map((s) => (
        <View key={s.heading} style={{ marginBottom: space.lg }}>
          <Text style={[type.title, { color: palette.gold, fontSize: 20, marginBottom: space.sm }]}>{s.heading}</Text>
          {(s.blocks ?? s.points.map((p) => ({ p }))).map((b, i) => <Block key={i} b={b} onZoom={setZoom} />)}
        </View>
      ))}
      <Card>
        <Text style={[type.bodySecondary, { fontStyle: 'italic' }]}>{d.footer}</Text>
        {d.supportUrl ? (
          <Pressable onPress={() => { Linking.openURL(d.supportUrl!).catch(() => undefined); }} accessibilityRole="link"
            style={{ marginTop: space.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, borderRadius: radius.md, backgroundColor: palette.gold }}>
            <Heart size={16} color="#1a1205" /><Text style={[type.heading, { color: '#1a1205' }]}>Support {d.author}</Text>
          </Pressable>
        ) : null}
        <Text style={[type.caption, { textAlign: 'center', marginTop: space.md, letterSpacing: 1 }]}>{d.author.toUpperCase()} | {g.title}</Text>
      </Card>
      {zoom ? <ZoomView {...zoom} onClose={() => setZoom(null)} /> : null}
    </Screen>
  );
}

/** Full-screen image viewer: tap a figure to open it, zoom with the buttons and pan by scrolling. */
function ZoomView({ img, aspect, caption, onClose }: { img: string; aspect: number; caption: string; onClose: () => void }) {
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

function Block({ b, onZoom }: { b: GuideBlock; onZoom: (z: { img: string; aspect: number; caption: string }) => void }) {
  const body = [type.body, { lineHeight: 22, marginBottom: space.sm }];
  if ('p' in b) return <Text style={body}>{b.p}</Text>;
  if ('h' in b) return <Text style={[type.heading, { color: palette.cyan, marginTop: space.sm, marginBottom: 6 }]}>{b.h}</Text>;
  if ('label' in b) return <Text style={[type.body, { fontWeight: '700', marginTop: 4, marginBottom: 4 }]}>{b.label}</Text>;
  if ('banner' in b) return IMAGES[b.banner] ? (
    <View style={{ width: '100%', aspectRatio: 900 / 41, borderRadius: radius.sm, overflow: 'hidden', marginBottom: space.md }}>
      <Image source={IMAGES[b.banner]} accessible={false} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} resizeMode="cover" />
    </View>
  ) : null;
  if ('note' in b) return (
    <View style={{ borderLeftWidth: 3, borderLeftColor: palette.cyan, backgroundColor: palette.surface, padding: space.sm, borderRadius: radius.sm, marginBottom: space.md }}>
      {b.title ? <Text style={[type.heading, { color: palette.cyan, marginBottom: 4 }]}>{b.title}</Text> : null}
      <Text selectable style={[type.body, { lineHeight: 22 }]}>{b.note}</Text>
    </View>
  );
  if ('img' in b) return IMAGES[b.img] ? (
    <View style={{ marginBottom: space.md }}>
      <Pressable onPress={() => onZoom(b)} accessibilityRole="imagebutton" accessibilityHint="Opens the image full screen" style={{ width: '100%', aspectRatio: b.aspect, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.border, overflow: 'hidden' }}>
        <Image source={IMAGES[b.img]} accessibilityLabel={b.caption} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} resizeMode="contain" />
        <View style={{ position: 'absolute', right: 6, bottom: 6, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 14, padding: 5 }}><ZoomIn size={14} color="#fff" /></View>
      </Pressable>
      <Text style={[type.caption, { fontStyle: 'italic', marginTop: 6 }]}>{b.caption}</Text>
    </View>
  ) : null;
  if ('formula' in b) return (
    <View style={{ borderLeftWidth: 3, borderLeftColor: palette.gold, backgroundColor: palette.surface, padding: space.sm, borderRadius: radius.sm, marginBottom: space.sm }}>
      <Text style={[type.body, { fontWeight: '700', color: palette.gold }]}>{b.formula}</Text>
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
              <Text style={[type.body, { color: palette.cyan, width: 20, textAlign: 'right' }]}>{'ol' in b ? `${i + 1}.` : '•'}</Text>
              <Text style={[type.body, { flex: 1, lineHeight: 22 }]}>{m && 'ol' in b ? <><Text style={{ fontWeight: '700' }}>{m[1]}</Text> {m[2]}</> : t}</Text>
            </View>
          );
        })}
      </View>
    );
  }
  const [head, ...rows] = b.table;
  return (
    <View style={{ borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, overflow: 'hidden', marginBottom: space.md }}>
      {[head!, ...rows].map((r, ri) => (
        <View key={ri} style={{ flexDirection: 'row', backgroundColor: ri === 0 ? palette.surface : ri % 2 ? 'transparent' : palette.surface + '55', borderTopWidth: ri ? 1 : 0, borderTopColor: palette.border }}>
          {r.map((c, ci) => (
            <Text key={ci} style={[type.caption, { flex: 1, padding: 6, textAlign: 'center', color: ri === 0 ? palette.gold : ci === 0 ? palette.text : palette.textSecondary ?? palette.text, fontWeight: ri === 0 || ci === 0 ? '700' : '400', borderLeftWidth: ci ? 1 : 0, borderLeftColor: palette.border }]}>{c}</Text>
          ))}
        </View>
      ))}
    </View>
  );
}
