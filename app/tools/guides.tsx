import { CodexAsk } from '@/components/domain/BuildTheCodex';
import { listHeroes } from '@/db/repo';
import { Stack, router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ItemGuide } from '@/components/domain/ItemGuide';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BookOpenCheck, ChevronLeft, Compass, Feather, Library, Package, ShoppingCart, Users } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { useShops } from '@/services/content';
import { palette, radius, space, type, verdictColors } from '@/theme';
import { Accordion, AdvancedLink, Badge, Card, Chip, ChipRow, ModeTabs, Row, Screen, Segmented, useDetailMode, DetailModeContext } from '@/components/ui';
import { useWebLayout } from '@/lib/layout';
import { catalogue, guidesForTool, GUIDE_HREF } from '@/lib/library';
import { GuideReader } from '@/components/library/GuideReader';
import { Authors, AuthorPage, Browse, CollectionPage, Discover, MyLibrary, SeriesPage, TopicPage, Topics, type LibraryTab } from '@/components/library/LibraryViews';
import { Contribute } from '@/components/library/Contribute';
import type { Verdict } from '@/types/game';
import type { ToolLink } from '@/types/library';

const VIEWS = ['Guides', 'Shops', 'Items'] as const;
type View_ = (typeof VIEWS)[number];
const ORDER: Verdict[] = ['Must Buy', 'Situational', 'Trap / Skip'];
const GROUPS: { v: Verdict; title: string; sub: string }[] = [
  { v: 'Must Buy', title: 'Buy these first', sub: 'Best value here' },
  { v: 'Situational', title: 'Buy if you need it', sub: 'Depends on your goals' },
  { v: 'Trap / Skip', title: 'Usually skip', sub: 'Lower value for the price' },
];

type NavId = Exclude<LibraryTab, 'browse'> | 'Shops' | 'Items';
const NAV: { id: NavId; label: string; icon: LucideIcon }[] = [
  { id: 'discover', label: 'Discover', icon: Compass },
  { id: 'topics', label: 'Topics', icon: Library },
  { id: 'authors', label: 'Authors', icon: Users },
  { id: 'mine', label: 'My Library', icon: BookOpenCheck },
  { id: 'contribute', label: 'Contribute', icon: Feather },
  { id: 'Shops', label: 'Shops', icon: ShoppingCart },
  { id: 'Items', label: 'Items explained', icon: Package },
];
const TABS: LibraryTab[] = ['discover', 'topics', 'authors', 'mine', 'contribute', 'browse'];

type Params = { view?: string; tab?: string; guide?: string; author?: string; topic?: string; collection?: string; series?: string; resume?: string; section?: string; shelf?: string; focus?: string; shop?: string };

/** One navigation for the library, Shops and Items: a single compact row on phones, a side panel on desktop. */
function LibraryNav({ active, children }: { active: NavId; children: ReactNode }) {
  const layout = useWebLayout();
  const side = layout === 'wide' || layout === 'compact';
  const pick = (id: NavId) => {
    const clear = { guide: undefined, author: undefined, topic: undefined, collection: undefined, series: undefined, shelf: undefined, focus: undefined };
    if (id === 'Shops' || id === 'Items') router.setParams({ ...clear, view: id, tab: undefined } as never);
    else router.setParams({ ...clear, view: 'Guides', tab: id } as never);
  };
  const item = (n: (typeof NAV)[number], vertical: boolean) => {
    const on = n.id === active;
    const Icon = n.icon;
    return (
      <Pressable key={n.id} onPress={() => pick(n.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={n.label}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: vertical ? 9 : 7, paddingHorizontal: vertical ? space.md : 10, borderRadius: radius.md, opacity: pressed ? 0.75 : 1,
          backgroundColor: on ? palette.goldDim : 'transparent', borderWidth: 1, borderColor: on ? palette.goldLine : vertical ? 'transparent' : palette.border })}>
        <Icon size={16} color={on ? palette.gold : palette.textSecondary} />
        <Text style={[type.caption, { color: on ? palette.text : palette.textSecondary, fontWeight: on ? '700' : '500' }]}>{n.label}</Text>
      </Pressable>
    );
  };
  if (side) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: palette.bg }}>
        <View style={{ width: 210, borderRightWidth: 1, borderRightColor: palette.border, padding: space.md, gap: 4 }} accessibilityRole="tablist">
          <Text style={[type.heading, { color: palette.gold, marginBottom: 2 }]}>The Codex Library</Text>
          <Text style={[type.caption, { fontSize: 11, fontStyle: 'italic', marginBottom: space.md }]}>Written by players. Preserved by Frozen Codex.</Text>
          {NAV.slice(0, 5).map((n) => item(n, true))}
          <View style={{ height: 1, backgroundColor: palette.border, marginVertical: space.sm }} />
          {NAV.slice(5).map((n) => item(n, true))}
        </View>
        <View style={{ flex: 1 }}>{children}</View>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <View style={{ borderBottomWidth: 1, borderBottomColor: palette.border }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: space.lg, paddingVertical: space.sm }} accessibilityRole="tablist">
          {NAV.slice(0, 5).map((n) => item(n, false))}
          <View style={{ width: 1, backgroundColor: palette.border, marginHorizontal: 2 }} />
          {NAV.slice(5).map((n) => item(n, false))}
        </ScrollView>
      </View>
      {children}
    </View>
  );
}

function BackLink({ label = 'Back' }: { label?: string }) {
  return (
    <Pressable onPress={() => (router.canGoBack() ? router.back() : router.setParams({ author: undefined, topic: undefined, collection: undefined, series: undefined } as never))} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingVertical: 4, marginBottom: space.xs }}>
      <ChevronLeft size={16} color={palette.cyan} /><Text style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>{label}</Text>
    </Pressable>
  );
}

export default function GuidesScreen() {
  // ?view= opens a section directly (used by the Tools hub); ?guide=, ?author=, ?topic=, ?collection= and ?series=
  // open library pages, so every guide, author and collection has its own link.
  const params = useLocalSearchParams<Params>();
  const view: View_ = params.view && (VIEWS as readonly string[]).includes(params.view) ? (params.view as View_) : 'Guides';
  const c = catalogue();
  const entry = view === 'Guides' && params.guide ? c.byId.get(params.guide) : undefined;
  if (entry) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <Stack.Screen options={{ title: entry.guide.title }} />
        <GuideReader key={`${entry.guide.id}-${params.section ?? ''}`} e={entry} resume={params.resume === '1'} section={params.section !== undefined && /^\d+$/.test(params.section) ? Number(params.section) : undefined} />
      </View>
    );
  }
  const tab: LibraryTab = params.tab && (TABS as string[]).includes(params.tab) ? (params.tab as LibraryTab) : 'discover';
  const detail = params.author ? 'author' : params.collection ? 'collection' : params.series ? 'series' : params.topic ? 'topic' : null;
  const active: NavId = view !== 'Guides' ? view : detail === 'author' ? 'authors' : detail ? 'topics' : tab === 'browse' ? 'discover' : tab;
  const title = view === 'Shops' ? 'Shops' : view === 'Items' ? 'Items explained' : 'The Codex Library';
  let body: ReactNode;
  if (view === 'Shops') body = <ShopAdvisor initial={params.shop} />;
  else if (view === 'Items') body = <ItemGuide />;
  else {
    const page = detail === 'author' ? <AuthorPage id={params.author!} />
      : detail === 'collection' ? <CollectionPage id={params.collection!} />
      : detail === 'series' ? <SeriesPage id={params.series!} />
      : detail === 'topic' ? <TopicPage id={params.topic!} />
      : tab === 'topics' ? <Topics /> : tab === 'authors' ? <Authors /> : tab === 'mine' ? <MyLibrary initial={params.shelf} /> : tab === 'contribute' ? <Contribute /> : tab === 'browse' ? <Browse autoFocus={params.focus === '1'} /> : <Discover />;
    body = <Screen scrollTop wide>{detail || tab === 'browse' ? <BackLink /> : null}{page}</Screen>;
  }
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <Stack.Screen options={{ title }} />
      <LibraryNav active={active}>{body}</LibraryNav>
      <CodexAsk records={view === 'Shops' ? ['shops'] : view === 'Guides' ? ['vip'] : []} />
    </View>
  );
}

function useWishNames(): string[] {
  const wish = useAppStore((st) => st.wishlist);
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => { const ids = Object.keys(wish); if (!ids.length) { setNames([]); return; } listHeroes().then((hs) => setNames(hs.filter((h) => ids.includes(h.id)).map((h) => h.name.toLowerCase()))).catch(() => undefined); }, [wish]);
  return names;
}

function ShopAdvisor({ initial }: { initial?: string }) {
  const [profile, setProfile] = useState<'f2p' | 'spender'>('f2p');
  const shops = useShops();
  const [shopId, setShopId] = useState(initial && shops.some((x) => x.id === initial) ? initial : shops[0]!.id);
  useEffect(() => { if (initial && shops.some((x) => x.id === initial)) setShopId(initial); }, [initial]);
  const shop = shops.find((s) => s.id === shopId) ?? shops[0]!;
  const sorted = [...shop.items].sort((a, b) => ORDER.indexOf(a[profile]) - ORDER.indexOf(b[profile]));
  // Essential: every item in three groups (buy first open, the other two folded) with price and limit.
  // Advanced: every item with the reasoning behind each rating.
  const [mode, setMode] = useDetailMode();
  const adv = mode === 'advanced';
  const wishNames = useWishNames();
  const goals = useAppStore((st) => st.citadel);
  const focus = useAppStore((st) => st.troopFocus);
  const tagFor = (name: string): string | null => {
    const n = name.toLowerCase();
    if (wishNames.some((w) => n.includes(w))) return 'Wish list hero';
    if (Object.keys(goals.equipGoals ?? {}).length && /essence|spinel|crystal|arcane core/.test(n)) return 'Equipment goal';
    if (goals.levelSet && goals.to > goals.from && /construction|building speedup|general speedup|speedup/.test(n) && !/train|research|heal/.test(n)) return 'Citadel goal';
    if (focus && focus !== 'All' && n.includes(String(focus).toLowerCase())) return `${focus} focus`;
    return null;
  };
  const itemCard = (i: (typeof sorted)[number], why: boolean) => {
    const v = i[profile];
    const tag = tagFor(i.name);
    return (
      <Card key={i.name} style={{ padding: space.md }} accent={verdictColors[v]}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={type.heading}>{i.name}</Text>
            <Text style={type.numberSmall}>{i.price}{i.limit ? (/no limit/i.test(i.limit) ? ' · No limit' : ` · Limit: ${i.limit}`) : ''}</Text>
            {i.requires ? <Text style={[type.caption, { color: palette.warning }]}>Requires {i.requires}</Text> : null}
            {tag ? <Text style={[type.caption, { color: palette.cyan }]}>Matches your {tag}</Text> : null}
          </View>
          <Badge label={v} color={verdictColors[v]} />
        </Row>
        {why ? <Text style={[type.bodySecondary, { marginTop: 4 }]}>{i.reason}</Text> : null}
      </Card>
    );
  };
  return (
    <DetailModeContext.Provider value={mode}>
    <Screen scrollTop sticky={<View style={{ backgroundColor: palette.bg, paddingTop: space.sm }}>
      <View style={{ paddingHorizontal: space.lg }}>
        <Segmented options={['f2p', 'spender'] as const} value={profile} onChange={setProfile} labels={{ f2p: 'F2P', spender: 'Low / Mid Spender' }} />
      </View>
      <ChipRow>{shops.map((s) => <Chip key={s.id} label={s.name} active={s.id === shopId} onPress={() => setShopId(s.id)} />)}</ChipRow>
    </View>}>
      <View style={{ marginTop: space.sm }}><ModeTabs mode={mode} onChange={setMode} /></View>
      <Card style={{ padding: space.md }}>
        <Text style={type.heading}>{shop.name}</Text>
        <Text style={type.caption}>Currency: {shop.currency} · Refresh: {shop.refresh}</Text>
        <Text style={[type.caption, { marginTop: 4, color: shop.checkedOn ? palette.success : palette.textMuted }]}>
          {shop.checkedOn
            ? `Prices and limits checked in-game on ${shop.checkedOn}. Buy/Skip ratings are suggestions.`
            : 'Prices not checked in-game yet. Buy/Skip ratings are suggestions.'}
        </Text>
      </Card>
      {guidesForTool(`shop:${shop.id}` as ToolLink).map((e) => (
        <Pressable key={e.guide.id} onPress={() => router.push(GUIDE_HREF(e.guide.id) as Href)} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 }}>
          <BookOpenCheck size={14} color={palette.cyan} />
          <Text style={[type.caption, { color: palette.cyan, flex: 1 }]}>Community guide: {e.guide.title} by <Text noTranslate style={{ fontWeight: '700' }}>{e.author.name}</Text></Text>
        </Pressable>
      ))}
      {adv ? sorted.map((i) => itemCard(i, true)) : GROUPS.map((g) => {
        const list = sorted.filter((i) => i[profile] === g.v);
        if (!list.length) return null;
        return (
          <Accordion key={g.v} title={`${g.title} (${list.length})`} subtitle={g.sub} accent={verdictColors[g.v]} initiallyOpen={g.v === 'Must Buy'}>
            {list.map((i) => itemCard(i, false))}
          </Accordion>
        );
      })}
      {!adv ? <AdvancedLink label="Show why each item is rated" onPress={() => setMode('advanced')} /> : null}
    </Screen>
    </DetailModeContext.Provider>
  );
}

