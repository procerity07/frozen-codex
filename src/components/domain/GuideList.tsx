import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { BookOpen, ChevronRight, Coins, Flame, Lightbulb, Shield, Sparkles, Swords, X } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { guides } from '@/data/seed';
import { palette, radius, space, type } from '@/theme';
import { Card, Row, Screen } from '@/components/ui';
import { InfoLines } from '@/components/domain/GameUI';
import { DocGuide } from '@/components/domain/DocGuide';

/** Guides grouped by topic; each opens as its own readable page of section cards. */
const GROUPS: { title: string; icon: LucideIcon; ids: string[] }[] = [
  { title: 'Getting started', icon: Sparkles, ids: ['new-player', 'focus', 'save-for-events', 'vip', 'move-data'] },
  { title: 'Events, heroes and combat', icon: Swords, ids: ['event-pages-xa', 'icebound-court-xa', 'alliance-showdown-xa', 'owned-heroes', 'bosses', 'arena'] },
  { title: 'Economy and growth', icon: Coins, ids: ['gathering-pixelking', 'institute', 'glory', 'gold-rush'] },
  { title: 'Other systems', icon: Flame, ids: ['dragon', 'greenhouse-pixelking'] },
];

function GuidePage({ id, onBack }: { id: string; onBack: () => void }) {
  const g = guides.find((x) => x.id === id)!;
  if (g.doc) return <DocGuide g={g} onBack={onBack} />;
  return (
    <Screen scrollTop>
      <Pressable onPress={onBack} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: space.xs }}>
        <X size={16} color={palette.cyan} /><Text style={[type.caption, { color: palette.cyan }]}>All guides</Text>
      </Pressable>
      <Text style={[type.title, { color: palette.gold, marginTop: space.xs }]}>{g.title}</Text>
      <Text style={[type.bodySecondary, { marginTop: 4, marginBottom: space.md }]}>{g.summary}</Text>
      {g.sections.map((s) => {
        const isTips = /tip/i.test(s.heading);
        return (
          <Card key={s.heading} accent={isTips ? palette.gold : undefined}>
            <Row gap={8} style={{ marginBottom: space.sm }}>
              {isTips ? <Lightbulb size={16} color={palette.gold} /> : <BookOpen size={16} color={palette.cyan} />}
              <Text style={[type.heading, { color: isTips ? palette.gold : palette.cyan, flex: 1 }]}>{s.heading}</Text>
            </Row>
            {s.points.map((p, i) => (/^[^:]{2,60}:\s.*\s·\s/.test(p)
              ? <View key={i} style={{ marginBottom: space.sm }}><InfoLines lines={[p]} panel={false} /></View>
              : (
                <Row key={i} gap={8} style={{ alignItems: 'flex-start', marginBottom: 8 }}>
                  <Text style={[type.body, { color: isTips ? palette.gold : palette.cyan, width: 12 }]}>•</Text>
                  <Text style={[type.body, { flex: 1, lineHeight: 21 }]}>{p}</Text>
                </Row>
              )))}
          </Card>
        );
      })}
    </Screen>
  );
}

export function GuideList({ initial }: { initial?: string } = {}) {
  const [open, setOpen] = useState<string | null>(initial && guides.some((g) => g.id === initial) ? initial : null);
  useEffect(() => { if (initial && guides.some((g) => g.id === initial)) setOpen(initial); }, [initial]);
  if (open) return <GuidePage id={open} onBack={() => setOpen(null)} />;
  const listed = new Set(GROUPS.flatMap((g) => g.ids));
  const extra = guides.filter((g) => g.id !== 'bag-items' && !listed.has(g.id)).map((g) => g.id);
  const groups = extra.length ? [...GROUPS, { title: 'More', icon: Shield, ids: extra }] : GROUPS;
  return (
    <Screen scrollTop>
      {groups.map((grp) => {
        const items = grp.ids.map((id) => guides.find((g) => g.id === id)).filter(Boolean) as typeof guides;
        if (!items.length) return null;
        const Icon = grp.icon;
        return (
          <View key={grp.title} style={{ marginBottom: space.md }}>
            <Row gap={8} style={{ marginBottom: space.xs, marginTop: space.sm }}>
              <Icon size={16} color={palette.gold} />
              <Text style={[type.heading, { color: palette.gold }]}>{grp.title}</Text>
            </Row>
            {items.map((g) => (
              <Pressable key={g.id} onPress={() => setOpen(g.id)} accessibilityRole="button"
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: space.md, marginBottom: space.sm, opacity: pressed ? 0.8 : 1 })}>
                <View style={{ flex: 1 }}>
                  <Text style={[type.body, { fontWeight: '700' }]}>{g.title}</Text>
                  <Text style={[type.caption, { marginTop: 2 }]} numberOfLines={2}>{g.summary}</Text>
                </View>
                <ChevronRight size={18} color={palette.textMuted} />
              </Pressable>
            ))}
          </View>
        );
      })}
    </Screen>
  );
}
