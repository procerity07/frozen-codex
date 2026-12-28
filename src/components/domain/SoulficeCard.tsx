import { Switch, Text, View } from 'react-native';
import { Accordion, Card, Chip, Row, Stepper } from '@/components/ui';
import { InfoLines } from '@/components/domain/GameUI';
import { SOULFICE_PRAYER, isUtilitySoulfice, SOULFICE_EQUIP, SOULFICE_MAX_PCT, SOULFICE_UTILITY_QUALITIES, soulficeFamily, SOULFICE_KINDS, SOULFICE_MAX, SOULFICE_QUALITIES, SOULFICE_SAND_TO_MAX, soulficeKnownLevels, soulficeStatNames, soulficeStats, type SoulficeKind, type SoulficeQuality } from '@/data/seed';
import { useAppStore } from '@/store/useAppStore';
import { palette, space, type } from '@/theme';
import type { Hero } from '@/types/game';

const QUALITY_COLOR: Record<SoulficeQuality, string> = { Common: '#22C55E', Uncommon: '#3B82F6', Superb: '#A855F7', Epic: '#F59E0B', Legendary: '#EF4444', Mythic: '#22D3EE' };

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
  const canEquip = !!owned && owned.stars >= SOULFICE_EQUIP.stars && owned.enhancement >= SOULFICE_EQUIP.enhancement && owned.level >= SOULFICE_EQUIP.level;
  const equipped = !!c.equipped && canEquip;
  const general = kind.startsWith('Troop') || isUtilitySoulfice(kind);
  const matches = general || (hero.unitType !== 'Civil' && kind.startsWith(hero.unitType));
  const maxPct = SOULFICE_MAX_PCT[soulficeFamily(kind)][quality];
  const qualities = isUtilitySoulfice(kind) ? SOULFICE_UTILITY_QUALITIES : SOULFICE_QUALITIES;

  return (
    <Card accent={QUALITY_COLOR[quality]}>
      <Row style={{ justifyContent: 'space-between', marginBottom: space.sm }}>
        <View style={{ flex: 1 }}>
          <Text style={type.body}>Equipped on {hero.name}</Text>
          <Text style={[type.caption, { color: equipped ? palette.success : palette.textSecondary }]}>
            {hero.rarity < SOULFICE_EQUIP.stars ? `Needs a 5★+ hero at +3 and Lv. 300+. Shown for reference.` : !owned ? `Add ${hero.name} to My Heroes to track a Soulfice. Shown for reference.` : !canEquip ? `Needs ${hero.name} at 5★+, +3 and Lv. 300+ (now ${owned.stars}★ +${owned.enhancement}, Lv. ${owned.level}). Shown for reference.` : equipped ? 'Active for the whole account: works without the hero marching, and stacks with Soulfice on other heroes.' : 'Not equipped. Shown for reference.'}
          </Text>
        </View>
        <Switch accessibilityLabel={`Soulfice equipped on ${hero.name}`} value={equipped} disabled={!canEquip} onValueChange={(v) => set({ equipped: v })} trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text} />
      </Row>

      <Text style={[type.heading, { color: QUALITY_COLOR[quality] }]} noTranslate>{`${quality} ${kind} Soulfice +${enh}`}</Text>

      <Text style={[type.caption, { marginTop: space.sm }]}>Quality</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
        {qualities.map((q) => <Chip key={q} label={q} color={QUALITY_COLOR[q]} active={quality === q} onPress={() => set({ quality: q, enhancement: Math.min(enh, SOULFICE_MAX[q]) })} />)}
      </View>
      <Text style={[type.caption, { marginTop: space.sm }]}>Type</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
        {SOULFICE_KINDS.map((k) => <Chip key={k} label={k} active={kind === k} onPress={() => set({ kind: k, quality: isUtilitySoulfice(k) && !SOULFICE_UTILITY_QUALITIES.includes(quality) ? 'Superb' : quality })} />)}
      </View>
      <Row style={{ marginTop: space.sm, alignItems: 'center', justifyContent: 'space-between' }}>
        <Stepper label="Enhancement" value={enh} min={0} max={max} onChange={(n) => set({ enhancement: n })} format={(n) => `+${n}`} />
      </Row>
      <Text style={type.caption}>{quality} max is +{max}{SOULFICE_SAND_TO_MAX[quality] ? ` (about ${SOULFICE_SAND_TO_MAX[quality]!.toLocaleString('en-US')} Heroic Soul Sand from +0)` : ''}.{quality === 'Legendary' ? ' Legendary comes from ascending an Epic +25 (Soulforge Lv. 35).' : quality === 'Mythic' ? ' How to get Mythic is not recorded yet.' : ''}</Text>

      <View style={{ marginTop: space.md }}>
        <Text style={type.heading}>Boosts</Text>
        {stats ? (
          <>
            {stats.legion.map((l) => <Row key={l.stat} style={{ justifyContent: 'space-between', paddingVertical: 3 }}><Text style={type.body}>{l.stat}</Text><Text style={[type.body, { color: palette.success, fontWeight: '700' }]}>+{l.pct}%</Text></Row>)}
            <Row style={{ justifyContent: 'space-between', paddingVertical: 3 }}><Text style={type.body}>Hero ATK and DEF (match-3)</Text><Text style={[type.body, { color: palette.success, fontWeight: '700' }]}>+{stats.heroAtkDef.toLocaleString('en-US')}</Text></Row>
            <Text style={type.caption}>{stats.bonusLines !== null ? `Plus ${stats.bonusLines} random bonus lines` : 'Plus random bonus lines, one more every 5 enhancement levels'} (reroll with Refine, 200 sand).</Text>
          </>
        ) : (
          <>
            {soulficeStatNames(kind).map((n) => <Row key={n} style={{ justifyContent: 'space-between', paddingVertical: 3 }}><Text style={type.body}>{n}</Text><Text style={[type.body, { color: enh === max ? palette.success : palette.textSecondary, fontWeight: '700' }]}>{maxPct !== undefined ? `${enh === max ? '' : 'up to '}+${maxPct}%` : '?'}</Text></Row>)}
            {!isUtilitySoulfice(kind) ? <Text style={type.body}>Plus Hero ATK and DEF (match-3).</Text> : null}
            <Text style={type.caption}>{enh === max ? `Max for ${quality}.` : `Value at +${enh} not recorded; up to +${maxPct ?? '?'}% at +${max}.`}{known.length ? ` In-game values recorded at ${known.map((k) => `+${k}`).join(', ')}.` : ''}</Text>
          </>
        )}
        {!matches ? <Text style={[type.caption, { marginTop: 4, color: palette.warning }]}>{kind.split(' ')[0]} stones can only go on {kind.split(' ')[0]} heroes. {hero.name} is {hero.unitType}: use a {hero.unitType === 'Civil' ? 'Troop or utility' : `${hero.unitType}, Troop or utility`} stone.</Text> : null}
        <Text style={[type.caption, { marginTop: 4, color: palette.textMuted }]}>Infantry, Cavalry and Archer stones give double the % of Troop stones (90% vs 45% at Legendary max), but only for that troop type. Soulfice on every hero stacks into one account-wide bonus.</Text>
      </View>
      <View style={{ marginTop: space.md }}>
        <Accordion title="How to get Soulfice" subtitle="Soul Forge prayers, levels and odds">
          <InfoLines panel={false} lines={[
            `Prayer Level (total EXP): ${SOULFICE_PRAYER.levels.map((l) => `Lv. ${l.level}: ${l.qualities} (${l.totalExp.toLocaleString('en-US')} EXP)`).join(' · ')}`,
            `Chances per prayer: ${SOULFICE_PRAYER.odds}`,
          ]} />
          {SOULFICE_PRAYER.notes.map((n) => <Row key={n} gap={8} style={{ alignItems: 'flex-start', marginTop: 6 }}><Text style={[type.body, { color: palette.cyan, width: 12 }]}>•</Text><Text style={[type.body, { flex: 1 }]}>{n}</Text></Row>)}
        </Accordion>
      </View>
    </Card>
  );
}
