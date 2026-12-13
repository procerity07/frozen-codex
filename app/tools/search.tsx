import { useDataVersion, useEvents } from '@/store/useLiveData';
import { useEffect, useMemo, useState } from 'react';
import { listHeroes, listSophia } from '@/db/repo';
import { loadShops } from '@/services/content';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Stack, router, type Href } from 'expo-router';
import { Field, haptic } from '@/components/ui';
import { searchEverything, type ResultKind, type SearchSources } from '@/lib/globalSearch';
import { palette, space, type } from '@/theme';

const KIND_COLOR: Record<ResultKind, string> = { Hero: palette.gold, Event: palette.cyan, Curio: '#A855F7', Guide: palette.success, 'Shop item': palette.textSecondary, "Sophia's Test": palette.cyan };

/** Search heroes, events, curios, guides, shop items and Sophia's Test answers in one place. */
export default function SearchScreen() {
  const [q, setQ] = useState('');
  const liveEvents = useEvents();
  // Heroes, shops and Sophia's answers come from the same current records as their own screens.
  const [live, setLive] = useState<SearchSources>({});
  const version = useDataVersion();
  useEffect(() => {
    let on = true;
    Promise.all([listHeroes().catch(() => undefined), loadShops().catch(() => undefined), listSophia().catch(() => undefined)])
      .then(([heroes, shops, sophia]) => { if (on) setLive({ heroes: heroes?.length ? heroes : undefined, shops, sophia: sophia?.length ? sophia : undefined }); });
    return () => { on = false; };
  }, [version]);
  const results = useMemo(() => searchEverything(q, liveEvents, 40, live), [q, liveEvents, live]);
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <Stack.Screen options={{ title: 'Search' }} />
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, height: 56 }}>
        <Field placeholder="Hero, event, curio, item, Sophia question…" value={q} onChangeText={setQ} autoFocus autoCapitalize="none" />
      </View>
      <FlatList
        data={results}
        keyExtractor={(r, i) => `${r.kind}-${r.title}-${i}`}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 60 }}
        ListEmptyComponent={<Text style={[type.bodySecondary, { marginTop: space.lg }]}>{q.trim().length < 2 ? 'Type at least 2 letters.' : 'Nothing found.'}</Text>}
        renderItem={({ item }) => (
          <Pressable onPress={() => { haptic(); router.push(item.href as Href); }} style={({ pressed }) => [{ paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: palette.border }, pressed && { opacity: 0.7 }]}>
            <Text style={[type.caption, { color: KIND_COLOR[item.kind] }]}>{item.kind}</Text>
            <Text style={[type.body, { fontWeight: '600' }]} numberOfLines={1} noTranslate={item.kind === 'Hero' || item.kind === 'Curio'}>{item.title}</Text>
            <Text style={type.caption} numberOfLines={2}>{item.detail}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}
