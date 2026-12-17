/** Community guides for an event, shown on the event page itself. Text is the original guide, word for word, with credit. */
import { useState } from 'react';
import { Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { BookOpenCheck } from 'lucide-react-native';
import { CollapsibleSection } from '@/components/ui';
import { Block, DocFooter, PointsSection, ZoomView } from '@/components/domain/DocGuide';
import { AuthorEmblem } from './Cards';
import { GUIDE_HREF, guidesForEvent, type LibEntry } from '@/lib/library';
import { palette, space, type } from '@/theme';

export function EventGuides({ eventId }: { eventId: string }) {
  const list = guidesForEvent(eventId);
  if (!list.length) return null;
  return (
    <View style={{ marginTop: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: space.xs }}>
        <BookOpenCheck size={18} color={palette.gold} />
        <Text style={[type.heading, { color: palette.gold }]}>Community guides</Text>
      </View>
      <Text style={[type.caption, { marginBottom: space.sm }]}>Each guide is written by a player and reproduced with credit, word for word. Guides are kept separate; where they differ, both views stay. Tap one to read it here.</Text>
      {list.map((e) => <GuideInline key={e.guide.id} e={e} />)}
    </View>
  );
}

function GuideInline({ e }: { e: LibEntry }) {
  const [zoom, setZoom] = useState<{ img: string; aspect: number; caption: string } | null>(null);
  const g = e.guide;
  return (
    <CollapsibleSection id={`event.guide.${g.id}`} title={g.title} subtitle={`By ${e.author.name}${e.topics[0] ? ` · ${e.topics[0].title}` : ''} · ${e.minutes} min read`} initiallyOpen={false}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm }}>
        <AuthorEmblem a={e.author} size={32} />
        <View style={{ flex: 1 }}>
          <Text style={[type.body, { fontWeight: '700' }]} noTranslate>{e.author.name}</Text>
          {g.summary ? <Text style={type.caption}>{g.summary}</Text> : null}
        </View>
      </View>
      {g.sections.map((s, i) => (
        <View key={`${s.heading}-${i}`} style={{ marginBottom: space.sm }}>
          <Text style={[type.heading, { marginBottom: 6 }]}>{s.heading}</Text>
          {s.blocks ? s.blocks.map((b, j) => <Block key={j} b={b} onZoom={setZoom} />) : <PointsSection s={s} />}
        </View>
      ))}
      {g.doc ? <DocFooter g={g} /> : null}
      <Text onPress={() => router.push(GUIDE_HREF(g.id) as Href)} accessibilityRole="link" style={[type.caption, { color: palette.cyan, marginTop: space.xs }]}>Open in The Codex Library (notes, reading progress) ›</Text>
      {zoom ? <ZoomView {...zoom} onClose={() => setZoom(null)} /> : null}
    </CollapsibleSection>
  );
}
