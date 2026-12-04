import { Switch, Text, View } from 'react-native';
import { Card, Chip, Row, Stepper } from '@/components/ui';
import { SOULFICE_KINDS, SOULFICE_MAX, SOULFICE_QUALITIES, SOULFICE_SAND_TO_MAX, soulficeKnownLevels, soulficeStatNames, soulficeStats, type SoulficeKind, type SoulficeQuality } from '@/data/seed';
import { useAppStore } from '@/store/useAppStore';
import { palette, space, type } from '@/theme';
import type { Hero } from '@/types/game';

const QUALITY_COLOR: Record<SoulficeQuality, string> = { Common: '#22C55E', Uncommon: '#3B82F6', Superb: '#A855F7', Epic: '#F59E0B', Legendary: '#EF4444' };

/** Default stone for a hero: its own troop type, Type II, Superb +20. */
function defaultKind(hero: Hero): SoulficeKind {
  return (['Infantry', 'Cavalry', 'Archer'].includes(hero.unitType) ? `${hero.unitType} Type II` : 'Troop Type II') as SoulficeKind;
}

/** Soulfice for one hero: pick quality, type and enhancement; shows its boosts where known from in-game screens. */
export function SoulficeCard({ hero }: { hero: Hero }) {
  const saved = useAppStore((s) => s.soulficeChoice[hero.id]);
  const setChoice = useAppStore((s) => s.setSoulficeChoice);
  const owned = useAppStore((s) => s.roster[hero.id]);
  const c = saved ?? { quality: 'Superb', kind: defaultKind(hero), enhancement: 20 };
  const quality = c.quality as SoulficeQuality;
  const kind = c.kind as SoulficeKind;
  const max = SOULFICE_MAX[quality];
  const enh = Math.min(c.enhancement, max);
  const set = (p: Partial<typeof c>) => setChoice(hero.id, { ...c, ...p });
  const stats = soulficeStats(quality, enh, kind);
  const known = soulficeKnownLevels(quality, kind);
  const equipped = !!c.equipped && !!owned;
  const matches = kind.startsWith('Troop') || kind.startsWith(hero.unitType);

  return (
    <Card accent={QUALITY_COLOR[quality]}>
      <Row style={{ justifyContent: 'space-between', marginBottom: space.sm }}>
        <View style={{ flex: 1 }}>
          <Text style={type.body}>Equipped on {hero.name}</Text>
          <Text style={[type.caption, { color: equipped ? palette.success : palette.textSecondary }]}>
            {!owned ? `Add ${hero.name} to My Heroes to track a Soulfice. Shown for reference.` : equipped ? 'Active: works without the hero marching.' : 'Not equipped. Shown for reference.'}
          </Text>
        </View>
        <Switch value={equipped} disabled={!owned} onValueChange={(v) => set({ equipped: v })} trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text} />
      </Row>

      <Text style={[type.heading, { color: QUALITY_COLOR[quality] }]} noTranslate>{`${quality} ${kind} Soulfice +${enh}`}</Text>

      <Text style={[type.caption, { marginTop: space.sm }]}>Quality</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
        {SOULFICE_QUALITIES.map((q) => <Chip key={q} label={q} color={QUALITY_COLOR[q]} active={quality === q} onPress={() => set({ quality: q, enhancement: Math.min(enh, SOULFICE_MAX[q]) })} />)}
      </View>
      <Text style={[type.caption, { marginTop: space.sm }]}>Type</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
        {SOULFICE_KINDS.map((k) => <Chip key={k} label={k} active={kind === k} onPress={() => set({ kind: k })} />)}
      </View>
      <Row style={{ marginTop: space.sm, alignItems: 'center', justifyContent: 'space-between' }}>
        <Stepper label="Enhancement" value={enh} min={0} max={max} onChange={(n) => set({ enhancement: n })} format={(n) => `+${n}`} />
      </Row>
      <Text style={type.caption}>{quality} max is +{max}{SOULFICE_SAND_TO_MAX[quality] ? ` (about ${SOULFICE_SAND_TO_MAX[quality]!.toLocaleString('en-US')} Heroic Soul Sand from +0)` : ''}.{quality === 'Legendary' ? ' Legendary comes from ascending an Epic +25 (Soulforge Lv. 35).' : ''}</Text>

      <View style={{ marginTop: space.md }}>
        <Text style={type.heading}>Boosts</Text>
        {stats ? (
          <>
            {stats.legion.map((l) => <Row key={l.stat} style={{ justifyContent: 'space-between', paddingVertical: 3 }}><Text style={type.body}>{l.stat}</Text><Text style={[type.body, { color: palette.success, fontWeight: '700' }]}>+{l.pct}%</Text></Row>)}
            <Row style={{ justifyContent: 'space-between', paddingVertical: 3 }}><Text style={type.body}>Hero ATK and DEF (match-3)</Text><Text style={[type.body, { color: palette.success, fontWeight: '700' }]}>+{stats.heroAtkDef.toLocaleString('en-US')}</Text></Row>
            <Text style={type.caption}>Plus {stats.bonusLines} random bonus lines (reroll with Refine, 200 sand).</Text>
          </>
        ) : kind === 'Upgrade' || kind === 'Research' ? (
          <Text style={type.caption}>Utility stone: boosts {kind === 'Upgrade' ? 'building' : 'research'} instead of troops. Values not recorded yet.</Text>
        ) : (
          <>
            <Text style={type.body}>{soulficeStatNames(kind).join(' and ')}, plus Hero ATK and DEF.</Text>
            <Text style={type.caption}>Exact values at +{enh} not recorded yet.{known.length ? ` Known for ${quality} ${kind.startsWith('Troop') ? 'Troop' : 'type'} stones at ${known.map((k) => `+${k}`).join(', ')}.` : ''}</Text>
          </>
        )}
        {!matches ? <Text style={[type.caption, { marginTop: 4, color: palette.warning }]}>This stone boosts {kind.split(' ')[0]} troops, but {hero.name} is {hero.unitType}. A {hero.unitType} or Troop stone fits better.</Text> : null}
        <Text style={[type.caption, { marginTop: 4, color: palette.textMuted }]}>Troop-type stones give double the % of Troop stones, but only for that troop type.</Text>
      </View>
    </Card>
  );
}
