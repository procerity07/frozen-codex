import { CodexAsk } from '@/components/domain/BuildTheCodex';
import { listHeroes } from '@/db/repo';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ItemGuide } from '@/components/domain/ItemGuide';
import { GuideList } from '@/components/domain/GuideList';
import { Text, View } from 'react-native';
import { useAppStore } from '@/store/useAppStore';
import { guides } from '@/data/seed';
import { useShops } from '@/services/content';
import { palette, space, type, verdictColors } from '@/theme';
import { Accordion, AdvancedLink, Badge, Card, Chip, ChipRow, ModeTabs, Row, Screen, SectionHeader, Segmented, useDetailMode, DetailModeContext } from '@/components/ui';
import type { Verdict } from '@/types/game';

const VIEWS = ['Guides', 'Shops', 'Items'] as const;
const ORDER: Verdict[] = ['Must Buy', 'Situational', 'Trap / Skip'];
const GROUPS: { v: Verdict; title: string; sub: string }[] = [
  { v: 'Must Buy', title: 'Buy these first', sub: 'Best value here' },
  { v: 'Situational', title: 'Buy if you need it', sub: 'Depends on your goals' },
  { v: 'Trap / Skip', title: 'Usually skip', sub: 'Lower value for the price' },
];

export default function GuidesScreen() {
  const [view, setView] = useState<(typeof VIEWS)[number]>('Guides');
  // ?view= opens a section directly (used by the Tools hub).
  const params = useLocalSearchParams<{ view?: string; guide?: string; shop?: string }>();
  useEffect(() => { if (params.view && (VIEWS as readonly string[]).includes(params.view)) setView(params.view as (typeof VIEWS)[number]); }, [params.view]);
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <Stack.Screen options={{ title: view === 'Shops' ? 'Shops' : view === 'Items' ? 'Items explained' : 'Game guides' }} />
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.md }}>
        <Segmented options={VIEWS} value={view} onChange={setView} labels={{ Guides: 'Guides', Shops: 'Shops', Items: 'Items explained' }} />
      </View>
      {view === 'Shops' ? <ShopAdvisor initial={params.shop} /> : view === 'Items' ? <ItemGuide /> : <GuideList initial={params.guide} />}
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

