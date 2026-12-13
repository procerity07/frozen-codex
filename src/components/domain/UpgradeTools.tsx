import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Hourglass, TrendingUp } from 'lucide-react-native';
import type { Hero } from '@/types/game';
import { palette, space, type } from '@/theme';
import { Card, Chip, ChipRow, CollapsibleSection, NumberField, Row, Stat } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { enhancementLabel, levelCap, maxEnhancement, type RosterEntry } from '@/lib/roster';
import { planHeroUpgrade, SPEEDUP_SIZES, speedupLabel, speedupMinutes, suggestUpgrades } from '@/lib/upgrades';
import { fmtFull } from '@/lib/calculators';
import { formatDurationShort } from '@/lib/time';

/** Cost to take one owned hero to a target level / enhancement / bond. */
export function HeroUpgradePlanner({ hero, entry }: { hero: Hero; entry: RosterEntry }) {
  const cap = levelCap(entry.stars) ?? 400;
  const [lv, setLv] = useState(Math.min(cap, Math.max(entry.level, [31, 71, 131, 211, 310, 350, 400].find((x) => x > entry.level) ?? cap)));
  const [enh, setEnh] = useState(Math.min(maxEnhancement(entry.stars), Math.max(entry.enhancement, 5)));
  const [bond, setBond] = useState(entry.bond);
  const p = planHeroUpgrade(hero, entry, { level: lv, enhancement: enh, bond });
  return (
    <CollapsibleSection title="Upgrade planner" icon={TrendingUp} subtitle="What it costs to reach a target" initiallyOpen={false}>
      <Card>
        <Text style={type.caption}>Now: Lv. {entry.level} · {enhancementLabel(entry.enhancement)} · bond {entry.bond}</Text>
        <Row style={{ marginTop: space.sm }}>
          <NumberField label={`Target level (max ${cap})`} value={lv} onChange={(n) => setLv(Math.min(cap, n))} />
          {hero.rarity >= 5 ? <NumberField label="Target bond" value={bond} onChange={(n) => setBond(Math.min(99, n))} /> : null}
        </Row>
        <Text style={[type.caption, { marginTop: space.sm }]}>Target enhancement</Text>
        <ChipRow>{Array.from({ length: maxEnhancement(entry.stars) + 1 }, (_, i) => i).filter((i) => i >= entry.enhancement).map((i) => <Chip key={i} label={enhancementLabel(i)} active={enh === i} onPress={() => setEnh(i)} />)}</ChipRow>
        <Row style={{ marginTop: space.md, justifyContent: 'space-between' }}>
          <Stat label="Hero shards" value={fmtFull(p.shards)} color={palette.gold} />
          <Stat label={p.exp.exact ? 'Hero EXP' : 'Hero EXP (approx.)'} value={p.exp.unknownRange && !p.exp.exp ? '?' : fmtFull(p.exp.exp)} color={palette.cyan} align="right" />
        </Row>
        {p.exp.unknownRange ? <Text style={type.caption}>EXP for {p.exp.unknownRange} isn't known yet, so it's not included.</Text> : null}
        {!p.exp.exact && p.exp.exp ? <Text style={type.caption}>EXP is spread evenly inside each level bracket, so it's an estimate.</Text> : null}
        {p.books.length ? <Text style={[type.body, { marginTop: space.sm }]}>Evolution Books: {p.books.join(', ')}</Text> : null}
        {p.bondExp ? <Text style={[type.body, { marginTop: space.sm }]}>Bond EXP about {fmtFull(p.bondExp)} (estimate)</Text> : null}
        {p.troopSkill ? <Text style={[type.body, { marginTop: space.sm }]}>Troop skill {p.troopSkill.from}% → <Text style={{ color: palette.gold }}>{p.troopSkill.to}%</Text></Text> : null}
        {p.unlocks.length ? (
          <View style={{ marginTop: space.sm }}>
            <Text style={type.caption}>Unlocks on the way</Text>
            {p.unlocks.map((u) => <Text key={u.skill} style={type.body}>Lv. {u.level} · {u.skill}</Text>)}
          </View>
        ) : null}
        {p.notes.map((n) => <Text key={n} style={[type.caption, { marginTop: 4, color: palette.gold }]}>{n}</Text>)}
      </Card>
    </CollapsibleSection>
  );
}

/** Best next upgrades across the whole roster. */
export function UpgradeSuggestions({ heroes }: { heroes: Hero[] }) {
  const roster = useAppStore((s) => s.roster);
  const focus = useAppStore((s) => s.troopFocus);
  const list = suggestUpgrades(heroes, roster, focus);
  return (
    <CollapsibleSection title="What to upgrade next" icon={TrendingUp} subtitle={focus === 'All' ? 'Suggestions from your heroes, with the reasons' : `${focus} heroes first, then everything else`} initiallyOpen={false}>
      <Card>
        {list.length ? list.map((s, i) => (
          <Pressable key={`${s.heroId}-${s.title}`} onPress={() => router.push(`/hero/${s.heroId}`)} style={{ flexDirection: 'row', gap: space.sm, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: palette.border }}>
            <Text style={[type.heading, { color: palette.gold, width: 20 }]}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={type.body}><Text style={{ fontWeight: '700' }} noTranslate>{s.hero}</Text> · {s.title}</Text>
              <Text style={type.caption}>{s.detail}</Text>
              {s.reasons.map((x) => <Text key={x} style={[type.caption, { color: palette.success }]}>{`✓ ${x}`}</Text>)}
            </View>
          </Pressable>
        )) : null}
        {list.length ? <View style={{ marginTop: 6 }}>
          <Text style={type.caption}>Your upgrade materials (shards, Hero EXP, books): not checked. Make sure you have them before you start.</Text>
          <Text style={[type.caption, { marginTop: 4 }]}>Ordered by combat stats (Troop Capacity, your type's ATK, DEF and HP) for the cost, not by power. Time shard and level spending for Ace Lord days.</Text>
        </View> : <Text style={type.caption}>Add your heroes with their levels and enhancement to get suggestions.</Text>}
      </Card>
    </CollapsibleSection>
  );
}

/** Totals the player's speedups and compares them to a build time. */
export function SpeedupCalc({ needSeconds, label }: { needSeconds?: number; label?: string }) {
  const counts = useAppStore((s) => s.speedups);
  const set = useAppStore((s) => s.setSpeedup);
  const mins = speedupMinutes(counts);
  const have = mins * 60;
  return (
    <CollapsibleSection title="Speedup inventory" icon={Hourglass} subtitle="Building or universal speedups you own" initiallyOpen={false}>
      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {SPEEDUP_SIZES.map((m) => (
            <View key={m} style={{ width: '30%', minWidth: 90 }}>
              <NumberField label={speedupLabel(m)} value={counts[String(m)] ?? 0} onChange={(n) => set(String(m), n)} />
            </View>
          ))}
        </View>
        <Row style={{ marginTop: space.md, justifyContent: 'space-between' }}>
          <Stat label="Total" value={formatDurationShort(have)} color={palette.cyan} />
          {needSeconds ? <Stat label={label ?? 'Needed'} value={formatDurationShort(needSeconds)} align="right" /> : null}
        </Row>
        {needSeconds ? (
          <Text style={[type.body, { marginTop: space.sm, color: have >= needSeconds ? palette.success : palette.gold }]}>
            {have >= needSeconds ? `Enough — ${formatDurationShort(have - needSeconds)} left over.` : `Short by ${formatDurationShort(needSeconds - have)} (${Math.floor((have / needSeconds) * 100)}% covered).`}
          </Text>
        ) : null}
      </Card>
    </CollapsibleSection>
  );
}
