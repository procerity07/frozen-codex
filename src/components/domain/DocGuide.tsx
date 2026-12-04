import { Linking, Pressable, Text, View } from 'react-native';
import { Heart, X } from 'lucide-react-native';
import type { Guide, GuideBlock } from '@/types/game';
import { palette, radius, space, type } from '@/theme';
import { Card, Screen } from '@/components/ui';

/** A guide laid out like its original document: cover, numbered headings, tables, author credit and support link. */
export function DocGuide({ g, onBack }: { g: Guide; onBack: () => void }) {
  const d = g.doc!;
  return (
    <Screen scrollTop>
      <Pressable onPress={onBack} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: space.xs }}>
        <X size={16} color={palette.cyan} /><Text style={[type.caption, { color: palette.cyan }]}>All guides</Text>
      </Pressable>
      <Card accent={palette.gold}>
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
          {(s.blocks ?? s.points.map((p) => ({ p }))).map((b, i) => <Block key={i} b={b} />)}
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
    </Screen>
  );
}

function Block({ b }: { b: GuideBlock }) {
  const body = [type.body, { lineHeight: 22, marginBottom: space.sm }];
  if ('p' in b) return <Text style={body}>{b.p}</Text>;
  if ('h' in b) return <Text style={[type.heading, { color: palette.cyan, marginTop: space.sm, marginBottom: 6 }]}>{b.h}</Text>;
  if ('label' in b) return <Text style={[type.body, { fontWeight: '700', marginTop: 4, marginBottom: 4 }]}>{b.label}</Text>;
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
