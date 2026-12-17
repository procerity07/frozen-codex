import { useEffectiveBuild } from '@/components/domain/BonusPanel';
import { Text, View } from 'react-native';
import { citadelLevels, buildingCosts, CITADEL_MAX } from '@/data/seed';
import { palette, space, type } from '@/theme';
import { Badge, Card, Row, SectionHeader } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { BUILDING_ID, fmt, recommendUpgrades, RESOURCE_KEYS } from '@/lib/calculators';
import { formatDurationShort } from '@/lib/time';

export const BUILDING_NAME: Record<string, string> = {};
for (const [n, id] of Object.entries(BUILDING_ID)) if (!BUILDING_NAME[id]) BUILDING_NAME[id] = n;

export const RES_LABEL: Record<string, string> = { food: 'Food', wood: 'Wood', stone: 'Stone', iron: 'Iron', ancientTome: 'Ancient Tome', astronomyTome: 'Astronomy Tome', gloryCodex: 'Glory Codex', goldStatue: 'Gold Statue', silverStatue: 'Silver Statue', apocalypseCodex: 'Apocalypse Codex' };
export const costLine = (cost: Record<string, number>) => RESOURCE_KEYS.filter((k) => cost[k]).map((k) => `${RES_LABEL[k]} ${fmt(cost[k]!)}`).join(' · ');

/** The next upgrades to reach the next Citadel level, prerequisites first. */
export function NextUpgrades({ unsetHint }: { unsetHint: string }) {
  const c = useAppStore((s) => s.citadel);
  const eff = useEffectiveBuild().bonuses;
  const from = Math.min(Math.max(1, c.from || 1), CITADEL_MAX);
  if (from >= CITADEL_MAX) return null;
  const ignoreOwned = useAppStore((x) => x.resourceUse === 'ignore');
  const tips = recommendUpgrades(citadelLevels, from, c.buildingLevels, buildingCosts, ignoreOwned ? {} : c.owned, eff, BUILDING_NAME);
  if (!tips.length) return null;
  return (<>
    <SectionHeader title="Recommended next upgrades" subtitle={`In order, to reach Citadel ${from + 1}. Prerequisites come first.`} />
    <Card style={{ paddingVertical: space.sm }}>
      {tips.map((t, i) => (
        <View key={`${t.id}-${t.level}`} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: palette.border }}>
          <Row style={{ alignItems: 'center', gap: space.sm }}>
            <Text style={[type.numberSmall, { width: 22, color: palette.gold }]}>{i + 1}</Text>
            <Text style={[type.body, { flex: 1, fontWeight: '600' }]}>{t.level - t.from > 1 ? `${t.name} ${t.from} → ${t.level}` : `${t.name} → Lv. ${t.level}`}</Text>
            {t.affordable && Object.keys(t.cost).length ? <Badge label="Can afford" color={palette.success} /> : null}
          </Row>
          <View style={{ marginLeft: 30 }}>
            <Text style={type.caption}>{t.reason}{t.seconds != null ? ` · ${formatDurationShort(t.seconds)}` : ''}</Text>
            {Object.keys(t.cost).length ? <Text style={[type.caption, { color: palette.textMuted }]}>{costLine(t.cost)}</Text> : null}
            {t.assumed ? <Text style={[type.caption, { color: palette.gold }]}>{unsetHint}</Text> : null}
          </View>
        </View>
      ))}
      <Text style={[type.caption, { marginTop: space.sm }]}>Based on the game's requirement lists. "Can afford" uses the amounts in the Citadel Planner, in this order.</Text>
    </Card>
  </>);
}
