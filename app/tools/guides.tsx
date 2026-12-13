import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ItemGuide } from '@/components/domain/ItemGuide';
import { GuideList } from '@/components/domain/GuideList';
import { Pressable, Text, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { guides } from '@/data/seed';
import { useShops } from '@/services/content';
import { palette, space, type, verdictColors } from '@/theme';
import { Badge, Card, Chip, ChipRow, ModeTabs, Row, Screen, SectionHeader, Segmented, type DetailMode } from '@/components/ui';
import type { Verdict } from '@/types/game';

const VIEWS = ['Guides', 'Shops', 'Items'] as const;
const ORDER: Verdict[] = ['Must Buy', 'Situational', 'Trap / Skip'];

export default function GuidesScreen() {
  const [view, setView] = useState<(typeof VIEWS)[number]>('Guides');
  // ?view= opens a section directly (used by the Tools hub).
  const params = useLocalSearchParams<{ view?: string }>();
  useEffect(() => { if (params.view && (VIEWS as readonly string[]).includes(params.view)) setView(params.view as (typeof VIEWS)[number]); }, [params.view]);
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <Stack.Screen options={{ title: view === 'Shops' ? 'Shops' : view === 'Items' ? 'Items explained' : 'Game guides' }} />
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.md }}>
        <Segmented options={VIEWS} value={view} onChange={setView} labels={{ Guides: 'Guides', Shops: 'Shops', Items: 'Items explained' }} />
      </View>
      {view === 'Shops' ? <ShopAdvisor /> : view === 'Items' ? <ItemGuide /> : <GuideList />}
    </View>
  );
}

function ShopAdvisor() {
  const [profile, setProfile] = useState<'f2p' | 'spender'>('f2p');
  const shops = useShops();
  const [shopId, setShopId] = useState(shops[0]!.id);
  const shop = shops.find((s) => s.id === shopId) ?? shops[0]!;
  const sorted = [...shop.items].sort((a, b) => ORDER.indexOf(a[profile]) - ORDER.indexOf(b[profile]));
  // Essential: the Must Buy items with price and limit. Advanced: every item with the reasoning behind each rating.
  const pref = useAppStore((st) => st.displayMode ?? 'essential');
  const [mode, setMode] = useState<DetailMode>(pref);
  const adv = mode === 'advanced';
  const items = adv ? sorted : sorted.filter((i) => i[profile] === 'Must Buy');
  const hidden = sorted.length - items.length;
  return (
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
      {items.map((i) => {
        const v = i[profile];
        return (
          <Card key={i.name} style={{ padding: space.md }} accent={verdictColors[v]}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Text style={type.heading}>{i.name}</Text>
                <Text style={type.numberSmall}>{i.price}{i.limit ? (/no limit/i.test(i.limit) ? ' · No limit' : ` · Limit: ${i.limit}`) : ''}</Text>
                {i.requires ? <Text style={[type.caption, { color: palette.warning }]}>Requires {i.requires}</Text> : null}
              </View>
              <Badge label={v} color={verdictColors[v]} />
            </Row>
            {adv ? <Text style={[type.bodySecondary, { marginTop: 4 }]}>{i.reason}</Text> : null}
          </Card>
        );
      })}
      {!adv ? (
        <Pressable accessibilityRole="button" onPress={() => setMode('advanced')} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.sm, paddingHorizontal: 4 }}>
          <Text style={[type.body, { color: palette.cyan }]}>{items.length ? '' : 'Nothing marked Must Buy here. '}{hidden ? `Show all ${sorted.length} items and why` : 'Show why each item is rated'}</Text>
          <ChevronDown size={18} color={palette.cyan} />
        </Pressable>
      ) : null}
    </Screen>
  );
}

