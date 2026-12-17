import { CycleNotice } from '@/components/domain/CycleNotice';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Redirect, router, type Href } from 'expo-router';
import { useEvents } from '@/store/useLiveData';
import { useAppStore } from '@/store/useAppStore';
import { SCORE_ITEMS, itemScoring } from '@/lib/itemScoring';
import { palette, space, type } from '@/theme';
import { Badge, Card, Chip, Row, Screen } from '@/components/ui';

const fmt = (d?: Date) => (d ? d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }) : 'Not in the next 4 weeks');

/** Pick an item and see where the app's event data says it earns points, and when each of those days comes round next. */
/** Old route: the Item Codex now holds this view. */
export default function ItemScoringScreen() { return <Redirect href={'/tools/items?view=scoring' as Href} />; }

export function ScoringBody({ initial }: { initial?: string }) {
  const events = useEvents();
  const aceLordAnchorWeek = useAppStore((s) => s.aceLordAnchorWeek);
  const rotationAnchorWeek = useAppStore((s) => s.rotationAnchorWeek);
  const [id, setId] = useState(SCORE_ITEMS.find((i) => i.id === initial)?.id ?? SCORE_ITEMS[0]!.id);
  const item = SCORE_ITEMS.find((i) => i.id === id)!;
  const r = useMemo(() => itemScoring(item, events, new Date(), { aceLordAnchorWeek, rotationAnchorWeek }), [item, events, aceLordAnchorWeek, rotationAnchorWeek]);
  return (
    <>
      <Text style={[type.caption, { marginTop: space.sm }]}>Pick an item to see which event days give points for it and when each one is next (UTC dates). Taken from the scoring recorded in this app; check the event in game before spending.</Text>
      <CycleNotice style={{ marginTop: space.sm }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: space.sm }}>
        {SCORE_ITEMS.map((i) => <Chip key={i.id} label={i.name} active={i.id === id} onPress={() => setId(i.id)} />)}
      </View>
      <Text style={[type.heading, { marginTop: space.md }]}>{item.name}</Text>
      {r.keeps !== undefined ? <Text style={[type.caption, { marginTop: 2 }]}>{r.keeps ? 'Kept after its event ends.' : 'Disappears when its event ends.'} <Text style={{ color: palette.cyan }} onPress={() => router.setParams({ view: 'expiring' } as never)}>See expiring items</Text></Text> : null}
      {!r.days.length && !r.royal.length ? <Card style={{ padding: space.md, marginTop: space.sm }}><Text style={type.bodySecondary}>No scoring recorded yet for this item.</Text></Card> : null}
      {r.days.map((d) => (
        <Pressable key={`${d.eventId}-${d.weekday}`} onPress={() => router.push(`/event/${d.eventId}`)}>
          <Card style={{ padding: space.md, marginTop: space.sm }} accent={palette.gold}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={[type.heading, { flex: 1 }]}>{d.event} · {d.weekday}</Text>
              <Badge label={fmt(d.next)} color={palette.cyan} />
            </Row>
            <Text style={[type.bodySecondary, { marginTop: 2 }]}>{d.theme}</Text>
            {d.lines.map((l) => <Text key={l} style={[type.caption, { marginTop: 4 }]}>{l}</Text>)}
          </Card>
        </Pressable>
      ))}
      {r.royal.length ? (
        <Card style={{ padding: space.md, marginTop: space.sm }} accent={palette.textMuted}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={[type.heading, { flex: 1 }]}>Royal Arms Race</Text>
            <Badge label="May count" color={palette.gold} />
          </Row>
          <Text style={[type.caption, { marginTop: 2 }]}>Each slot draws one theme at random, so this only counts if it is drawn. Next Royal Arms Race day: {fmt(r.royalNext)}.</Text>
          {r.royal.map((x) => <Text key={x.utc + x.theme} style={[type.bodySecondary, { marginTop: 4 }]}>{x.theme} · {x.utc} UTC</Text>)}
        </Card>
      ) : null}
    </>
  );
}
