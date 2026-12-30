import { useDataVersion, useEvents } from '@/store/useLiveData';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useIsFocused } from 'expo-router';
import { listHeroes, listSophia } from '@/db/repo';
import { loadShops } from '@/services/content';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Platform } from 'react-native';
import { Stack, router, type Href } from 'expo-router';
import { MessageCircleQuestion } from 'lucide-react-native';
import { Field, haptic } from '@/components/ui';
import { searchEverything, type ResultKind, type SearchSources } from '@/lib/globalSearch';
import { palette, space, type } from '@/theme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { handoff } from '@/lib/helper';
import { SEARCHABLE_TOOLS } from '@/lib/toolCatalog';
import { EventPoster } from '@/components/domain/EventPoster';

const TOOLS = SEARCHABLE_TOOLS.filter((t) => t.label !== 'Search').map((t) => ({ label: t.label, sub: t.sub, href: String(t.href), keys: t.keys }));
/** Recent searches, kept on this device only. */
const RECENT_KEY = 'frozen-codex-recent-searches';

const KIND_COLOR: Record<ResultKind, string> = { Tool: palette.gold, Hero: palette.gold, Event: palette.cyan, Curio: '#A855F7', Guide: palette.success, Author: palette.gold, Topic: palette.success, 'Shop item': palette.textSecondary, "Sophia's Test": palette.cyan };

/** Search heroes, events, curios, guides, shop items and Sophia's Test answers in one place. */
export default function SearchScreen() {
  const [q, setQ] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => { AsyncStorage.getItem(RECENT_KEY).then((r) => { try { const a = JSON.parse(r ?? '[]'); if (Array.isArray(a)) setRecent(a.filter((x) => typeof x === 'string').slice(0, 6)); } catch { /* none */ } }).catch(() => undefined); }, []);
  const remember = (text: string) => {
    const t = text.trim();
    if (t.length < 2) return;
    const next = [t, ...recent.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6);
    setRecent(next);
    AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => undefined);
  };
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
  const results = useMemo(() => searchEverything(q, liveEvents, 40, { ...live, tools: TOOLS }), [q, liveEvents, live]);
  const [sel, setSel] = useState(-1);
  const focused = useIsFocused();
  const listRef = useRef<FlatList<(typeof results)[number]>>(null);
  useEffect(() => { setSel(-1); }, [q]);
  useEffect(() => { setSel((s) => Math.min(s, results.length - 1)); }, [results.length]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || !focused) return;
    const onKey = (e: KeyboardEvent) => {
      // Only from the search box itself (or nothing focused), so buttons and links keep their own Enter/arrow keys.
      const el = document.activeElement as HTMLElement | null;
      if (el && el !== document.body && el.tagName !== 'INPUT') return;
      if (e.key === 'ArrowDown') { e.preventDefault(); setSel((i) => Math.min(results.length - 1, i + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((i) => Math.max(0, i - 1)); }
      else if (e.key === 'Enter' && results.length) { const r = results[Math.max(0, sel)]; if (r) { remember(q); router.push(r.href as Href); } }
      else if (e.key === 'Escape') { if (q) setQ(''); else if (router.canGoBack()) router.back(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [results, sel, q, focused]);
  const retries = useRef<{ n: number; t?: ReturnType<typeof setTimeout> }>({ n: 0 });
  const resultsLen = useRef(results.length);
  resultsLen.current = results.length;
  useEffect(() => () => { if (retries.current.t) clearTimeout(retries.current.t); retries.current = { n: 0 }; }, [results, focused]);
  useEffect(() => { retries.current.n = 0; if (sel >= 0 && sel < results.length) listRef.current?.scrollToIndex({ index: sel, viewPosition: 0.5, animated: true }); }, [sel]);
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <Stack.Screen options={{ title: 'Search' }} />
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, height: 56 }}>
        <Field placeholder="Tool, hero, event, guide, author, item, Sophia question…" value={q} onChangeText={setQ} autoFocus autoCapitalize="none" />
      </View>
      <FlatList
        ref={listRef}
        onScrollToIndexFailed={(info) => {
          // Not measured yet: jump close to it, then try again once those rows are drawn.
          // At most 3 tries, cancelled if the results change or the screen is left, and never past the end of the list.
          if (retries.current.n >= 3 || info.index >= results.length) return;
          retries.current.n++;
          listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
          if (retries.current.t) clearTimeout(retries.current.t);
          retries.current.t = setTimeout(() => {
            retries.current.t = undefined;
            if (info.index < resultsLen.current) listRef.current?.scrollToIndex({ index: info.index, viewPosition: 0.5, animated: true });
          }, 60);
        }}
        data={results}
        keyExtractor={(r, i) => `${r.kind}-${r.title}-${i}`}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingBottom: 60 }}
        ListEmptyComponent={q.trim().length < 2 && recent.length ? (
          <View style={{ marginTop: space.md }}>
            <Text style={type.caption}>Recent searches</Text>
            {recent.map((r) => (
              <Pressable key={r} onPress={() => setQ(r)} accessibilityRole="button" style={{ paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: palette.border }}>
                <Text style={type.body}>{r}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => { setRecent([]); AsyncStorage.removeItem(RECENT_KEY).catch(() => undefined); }} accessibilityRole="button" hitSlop={8}><Text style={[type.caption, { color: palette.cyan, marginTop: space.sm }]}>Clear recent searches</Text></Pressable>
          </View>
        ) : <Text style={[type.bodySecondary, { marginTop: space.lg }]}>{q.trim().length < 2 ? 'Type at least 2 letters. Tools, heroes, events, guides, authors, shop items and Sophia answers.' : 'Nothing found.'}</Text>}
        ListFooterComponent={results.length ? undefined : (
          <Pressable onPress={() => { haptic(); handoff.q = q.trim().length < 2 ? '' : q.trim(); router.push('/tools/helper'); }} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, marginTop: space.sm }}>
            <MessageCircleQuestion size={16} color={palette.cyan} />
            <Text style={[type.body, { color: palette.cyan }]}>{q.trim().length < 2 ? 'Or ask a question' : 'Ask it as a question'}</Text>
          </Pressable>
        )}
        renderItem={({ item, index }) => (
          <Pressable onPress={() => { haptic(); remember(q); router.push(item.href as Href); }} style={({ pressed }) => [{ paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: palette.border }, index === sel && { backgroundColor: palette.surface }, pressed && { opacity: 0.7 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            {item.kind === 'Event' ? <EventPoster eventId={item.href.slice('/event/'.length)} width={56} /> : null}
            <View style={{ flex: 1 }}>
            <Text style={[type.caption, { color: KIND_COLOR[item.kind] }]}>{item.kind}</Text>
            <Text style={[type.body, { fontWeight: '600' }]} numberOfLines={1} noTranslate={item.kind === 'Hero' || item.kind === 'Curio'}>{item.title}</Text>
            <Text style={type.caption} numberOfLines={2}>{item.detail}</Text>
            </View>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}
