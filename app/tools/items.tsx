import { useState } from 'react';
import { Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Field, Screen, Segmented } from '@/components/ui';
import { ItemGuide } from '@/components/domain/ItemGuide';
import { ExpiryBody } from './item-expiry';
import { ScoringBody } from './item-scoring';
import { space, type } from '@/theme';

type ItemView = 'all' | 'expiring' | 'scoring';
const VIEWS: ItemView[] = ['all', 'expiring', 'scoring'];

/** Item Codex: what items do, which expire and where they score, in one place. Old item routes redirect here. */
export default function ItemCodex() {
  const params = useLocalSearchParams<{ view?: string; item?: string; q?: string }>();
  const view: ItemView = VIEWS.includes(params.view as ItemView) ? (params.view as ItemView) : 'all';
  const [q, setQ] = useState(params.q ?? '');
  return (
    <Screen scrollTop>
      <Stack.Screen options={{ title: 'Item Codex' }} />
      <Segmented options={VIEWS} value={view} onChange={(v) => router.setParams({ view: v } as never)} labels={{ all: 'All items', expiring: 'Expiring', scoring: 'Event scoring' }} />
      <View style={{ height: space.sm }} />
      {view === 'all' ? (<>
        <Field placeholder="Search items" value={q} onChangeText={setQ} autoCorrect={false} accessibilityLabel="Search items" />
        <Text style={[type.caption, { marginBottom: space.sm }]}>What each item does. Expiry and scoring show only where the app has a record; nothing else is assumed to be permanent.</Text>
        <ItemGuide bare query={q} />
      </>) : null}
      {view === 'expiring' ? <ExpiryBody /> : null}
      {view === 'scoring' ? <ScoringBody key={params.item} initial={params.item} /> : null}
    </Screen>
  );
}
