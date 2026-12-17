import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Redirect, router, type Href } from 'expo-router';
import { Search } from 'lucide-react-native';
import { eventCurrencies } from '@/data/seed';
import { useEvents } from '@/store/useLiveData';
import { palette, space, type } from '@/theme';
import { Badge, Card, Field, Row, Screen, Segmented } from '@/components/ui';

/** Resource planning: which event currencies expire and which are safe to keep. */
/** Old route: the Item Codex now holds this view. */
export default function ItemExpiryScreen() { return <Redirect href={'/tools/items?view=expiring' as Href} />; }

export function ExpiryBody() {
  const seedEvents = useEvents();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'save' | 'spend'>('all');
  const rows = eventCurrencies.filter((c) => (filter === 'all' || (filter === 'save' ? !c.expires : c.expires)) && (`${c.name} ${c.eventId}`).toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <Text style={[type.caption, { marginTop: space.sm }]}>Event currencies and whether they vanish when the event ends. Spend the ones that expire first. <Text style={{ color: palette.cyan }} onPress={() => router.setParams({ view: 'scoring' } as never)}>Where items score</Text></Text>
      <View style={{ marginTop: space.sm, gap: space.sm }}>
        <Row><Search size={16} color={palette.textMuted} /><Field placeholder="Search currencies" value={q} onChangeText={setQ} /></Row>
        <Segmented options={['all', 'save', 'spend'] as const} value={filter} onChange={setFilter} labels={{ all: 'All', save: 'Safe to save', spend: 'Expires' }} />
      </View>
      <View style={{ marginTop: space.md }}>
        {rows.map((c) => (
          <Card key={c.id} style={{ padding: space.md }} accent={c.expires ? palette.danger : palette.success}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={[type.heading, { flex: 1 }]}>{c.name}</Text>
              <Badge label={c.expires ? 'Expires' : 'Keeps'} color={c.expires ? palette.danger : palette.success} />
            </Row>
            <Pressable onPress={() => router.push(`/event/${c.eventId}`)}><Text style={[type.caption, { color: palette.cyan, marginTop: 2 }]}>{seedEvents.find((e) => e.id === c.eventId)?.name ?? c.eventId}</Text></Pressable>
            <Text style={[type.bodySecondary, { marginTop: 4 }]}>{c.guidance}</Text>
            {c.salvage ? <Text style={[type.caption, { marginTop: 2 }]}>Salvage: {c.salvage}</Text> : null}
          </Card>
        ))}
      </View>
    </>
  );
}

