import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { PackageCheck } from 'lucide-react-native';
import { palette, space, type } from '@/theme';
import { Card, CollapsibleSection } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { eventPrep } from '@/lib/eventPrep';

/** "Use today / save for later" checklist for this week's Ace Lord or Arms Race. */
export function EventPrepCard({ now, inline }: { now: Date; inline?: boolean }) {
  const anchor = useAppStore((s) => s.aceLordAnchorWeek);
  const p = eventPrep(now, anchor);
  const names = (list: { label: string }[]) => list.map((i) => i.label).join(', ');
  const body = (
      <Card>
        {p.today ? (
          <View style={{ marginBottom: space.sm }}>
            <Text style={[type.heading, { color: palette.success }]}>Use today · Day {p.today.day} {p.today.label}</Text>
            <Text style={[type.body, { fontWeight: '600' }]}>{p.today.items.length ? names(p.today.items) : 'No saved items score today.'}</Text>
          </View>
        ) : null}
        {p.holdBack.length ? (
          <View style={{ marginBottom: space.sm }}>
            <Text style={[type.heading, { color: palette.gold }]}>Don't use yet</Text>
            <Text style={[type.body, { fontWeight: '600' }]}>{names(p.holdBack)}</Text>
          </View>
        ) : null}
        {p.later.map((d) => (
          <View key={d.key} style={{ paddingVertical: 4, borderTopWidth: 1, borderTopColor: palette.border }}>
            <Text style={type.caption}>Day {d.day}{d.key === 'AR6' ? '–7' : ''} · {d.label}</Text>
            <Text style={type.body}>{d.items.length ? names(d.items) : 'Nothing from your bag scores (points come from actions).'}</Text>
          </View>
        ))}
        <Pressable onPress={() => router.push(`/event/${p.eventId}`)}><Text style={[type.caption, { color: palette.cyan, marginTop: space.xs }]}>See points per item in {p.event} → Plan my points</Text></Pressable>
      </Card>
  );
  if (inline) return body;
  return (
    <CollapsibleSection title="What to use today" icon={PackageCheck} subtitle={`${p.event}: what to use today and what to save for later this week`} initiallyOpen={!!p.today}>
      {body}
    </CollapsibleSection>
  );
}
