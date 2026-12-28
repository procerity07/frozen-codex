import { perProfile } from '@/components/perProfile';
import { KeepLink } from '@/components/keep/KeepLink';
import { BonusPanel, useEffectiveBuild } from '@/components/domain/BonusPanel';
import { PersonalBonusesPanel } from '@/components/domain/PersonalBonusesPanel';
import { CodexAsk } from '@/components/domain/BuildTheCodex';
import { Pressable, Switch, Text, View } from 'react-native';
import { Split } from '@/components/layout/Split';
import { Stack } from 'expo-router';
import { SpeedupCalc } from '@/components/domain/UpgradeTools';
import { CITADEL_MAX, buildingCosts, citadelLevels, heroes } from '@/data/seed';
import { palette, space, type } from '@/theme';
import { Accordion, Badge, Button, Card, Chip, ChipRow, CollapsibleSection, ConfidenceNote, DetailView, NumberField, Row, Screen, SectionHeader, Stat, Stepper } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { civilBonuses } from '@/lib/roster';
import { fmt, fmtFull, planBuildings, planCitadel, RESOURCE_KEYS, type ResourceKey } from '@/lib/calculators';
import { NextUpgrades } from '@/components/domain/NextUpgrades';
import { CitadelRoad } from '@/components/domain/CitadelRoad';
import { formatDurationShort } from '@/lib/time';
import { updatedText } from '@/lib/personalBonuses';
import { useState } from 'react';
import { DevTabs } from '@/components/domain/DevTabs';

const LABEL: Record<ResourceKey, string> = { food: 'Food', wood: 'Wood', stone: 'Stone', iron: 'Iron', ancientTome: 'Ancient Tome', astronomyTome: 'Astronomy Tome', gloryCodex: 'Glory Codex', goldStatue: 'Gold Statue', silverStatue: 'Silver Statue', apocalypseCodex: 'Apocalypse Codex' };

function CitadelPlanner() {
  const c = useAppStore((s) => s.citadel);
  const set = useAppStore((s) => s.setCitadel);
  const use = useAppStore((s) => s.resourceUse);
  const setUse = useAppStore((s) => s.setResourceUse);
  const setOwned = useAppStore((s) => s.setOwned);
  const ownedAt = useAppStore((s) => s.ownedAt);
  // 'once' keeps the numbers on this screen only and never saves them.
  const [once, setOnce] = useState<Partial<Record<ResourceKey, number>> | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const mode: 'remember' | 'once' | 'ignore' = once ? 'once' : use;
  const owned: Partial<Record<ResourceKey, number>> = mode === 'ignore' ? {} : mode === 'once' ? once! : c.owned;
  const setHave = (k: ResourceKey, n: number) => (mode === 'once' ? setOnce({ ...once, [k]: n }) : setOwned({ ...c.owned, [k]: n }));
  const from = Math.min(Math.max(1, c.from || 1), CITADEL_MAX);
  const atMax = from >= CITADEL_MAX;
  const to = atMax ? CITADEL_MAX : Math.min(Math.max(from + 1, c.to || 0), CITADEL_MAX);
  const eff = useEffectiveBuild();
  const plan = planCitadel(citadelLevels, from, to, owned, eff.bonuses);
  const b = c.bonuses;
  const withBuildings = !c.skipBuildings;
  const steps = planBuildings(citadelLevels, from, to, c.buildingLevels, buildingCosts, eff.bonuses);
  const grand = Object.fromEntries(RESOURCE_KEYS.map((k) => [k, plan.totals[k] + (withBuildings ? steps.reduce((t, x) => t + x.totals[k], 0) : 0)])) as Record<ResourceKey, number>;
  // Levels with no recorded cost are left out, so the totals are then a known minimum rather than the full cost.
  const gaps = [...plan.missingLevels.map((n) => `Citadel ${n}`), ...(withBuildings ? steps.flatMap((x) => x.missing.map((n) => `${x.name} ${n}`)) : [])];
  // Unknown stays unknown: a resource you haven't entered is never treated as zero.
  const short = (k: ResourceKey) => (owned[k] === undefined ? undefined : Math.max(0, grand[k] - owned[k]!));
  const buildingSeconds = steps.reduce((t, x) => t + x.netSeconds, 0);
  const longest = steps.reduce((m, x) => Math.max(m, x.netSeconds), 0);
  const setBLevel = (id: string, n: number) => set({ buildingLevels: { ...c.buildingLevels, [id]: n } });
  const costLine = (cost: Record<string, number>) => RESOURCE_KEYS.filter((k) => cost[k]).map((k) => `${LABEL[k]} ${fmt(cost[k]!)}`).join(' · ');
  const roster = useAppStore((s) => s.roster);
  const buildBonuses = civilBonuses(heroes, roster).filter((x) => x.stat === 'buildSpeed' || x.stat === 'buildCost');
  const knownSpeed = buildBonuses.filter((x) => x.stat === 'buildSpeed' && x.active && x.value !== null).reduce((t, x) => t + x.value!, 0);
  // Flat construction cost cuts from owned heroes (e.g. Chloe: Stone/Iron, William: Food/Wood), per upgrade.
  const heroFlat: Record<'food' | 'wood' | 'stone' | 'iron', number> = { food: 0, wood: 0, stone: 0, iron: 0 };
  for (const x of buildBonuses) {
    if (!x.active || x.value === null || x.unit !== 'flat') continue;
    const m = /Construction (Food|Wood|Stone|Iron) Cost/.exec(x.skill);
    if (m) heroFlat[m[1]!.toLowerCase() as keyof typeof heroFlat] += Math.abs(x.value);
  }
  const hasHeroFlat = Object.values(heroFlat).some(Boolean);
  const setB = (k: 'civilSpeedPct' | 'builderGearPct' | 'vipPct' | 'institutePct' | 'costReductionPct', v: number) => set({ bonuses: { ...b, [k]: v, ...(k === 'costReductionPct' ? { costPctBy: undefined } : {}) } }); // one typed cut replaces per-resource ones
  const flat = b.flatCut ?? {};
  const setFlat = (k: keyof typeof heroFlat, v: number) => set({ bonuses: { ...b, flatCut: { ...flat, [k]: v } } });
  const isOn = (k: keyof NonNullable<typeof b.off>) => !b.off?.[k];
  const toggle = (k: keyof NonNullable<typeof b.off>) => set({ bonuses: { ...b, off: { ...b.off, [k]: isOn(k) } } });
  // A plain function (not a component) so typing does not remount the input and close the keyboard.
  const boost = (k: 'civilSpeedPct' | 'builderGearPct' | 'vipPct' | 'institutePct' | 'costReductionPct', label: string, hint: string) => (
    <Row key={k} style={{ marginTop: space.sm, alignItems: 'flex-end' }}>
      <Switch accessibilityLabel={label} value={isOn(k)} onValueChange={() => toggle(k)} trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text} />
      <View style={{ flex: 1, opacity: isOn(k) ? 1 : 0.4 }}>
        <NumberField label={label} value={b[k] || 0} onChange={(n) => setB(k, n)} max={k === 'costReductionPct' ? 90 : 10000} decimal suffix="%" />
        <Text style={type.caption}>{hint}</Text>
      </View>
    </Row>
  );

  return (
    <Screen wide>
      <KeepLink label="Plan it in The Royal Keep" />
      <Stack.Screen options={{ title: 'Kingdom Development' }} />
      <DevTabs current="citadel" />
      <DetailView
        essential={<>
<Split left={<>
      <Card>
        <Row style={{ gap: space.md }}>
          <Stepper label="Current Citadel" value={from} min={1} max={CITADEL_MAX} onChange={(n) => set({ from: n, to: Math.min(CITADEL_MAX, Math.max(n + 1, c.to)) })} />
          <Stepper label="Target Citadel" value={to} min={Math.min(from + 1, CITADEL_MAX)} max={CITADEL_MAX} onChange={(n) => set({ to: n })} />
        </Row>
        {atMax ? <Text style={[type.caption, { marginTop: space.sm, color: palette.success }]}>{`Citadel ${CITADEL_MAX} is the maximum level.`}</Text> : null}
        <Row style={{ marginTop: space.lg, justifyContent: 'space-between' }}>
          <Stat label="Citadel time" value={formatDurationShort(plan.netSeconds)} color={palette.cyan} />
          <Stat label="Buildings first" value={withBuildings && steps.length ? formatDurationShort(buildingSeconds) : '—'} align="right" />
        </Row>
        <Text style={[type.caption, { marginTop: space.sm }]}>
          {plan.speed > 1 ? `Times include +${Math.round((plan.speed - 1) * 100)}% build speed. ` : 'No build speed boosts set. '}
          {withBuildings && steps.length ? `Building upgrades add up to ${formatDurationShort(buildingSeconds)} of builder time; the longest is ${formatDurationShort(longest)}.` : ''}
        </Text>
        {plan.unknownTimeLevels.length ? (
          <Text style={[type.caption, { marginTop: space.sm, color: palette.gold }]}>Build time unknown for Citadel {plan.unknownTimeLevels.join(', ')}; not counted.</Text>
        ) : null}
        <Row style={{ marginTop: space.md, justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={type.body}>Include required buildings</Text>
            <Text style={type.caption}>Adds the Wall, War Hall and other upgrades each Citadel level needs.</Text>
          </View>
          <Switch accessibilityLabel="Include required buildings" value={withBuildings} onValueChange={() => set({ skipBuildings: withBuildings })} trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text} />
        </Row>
      </Card>

      <View style={{ marginTop: space.md }}><CitadelRoad from={from} levels={c.buildingLevels} /></View>

      <NextUpgrades unsetHint='Level not set, so estimated. Set your levels in Buildings.' />

</>} right={<>
      <SectionHeader title={gaps.length ? 'What you need (known minimum)' : 'What you need'} subtitle={`Citadel ${from} → ${to}${withBuildings && steps.length ? ' plus buildings' : ''} · type what you own`} />
      {gaps.length ? <Text style={[type.caption, { color: palette.gold, marginBottom: space.sm }]}>{`No cost recorded yet for ${gaps.slice(0, 6).join(', ')}${gaps.length > 6 ? ` and ${gaps.length - 6} more` : ''}. Those levels are not counted, so the real cost is higher.`}</Text> : null}
      <Text style={[type.caption, { marginBottom: space.xs }]}>Base game costs with the bonuses below applied. Bonuses you haven't entered (alliance, titles, buffs) can change the in-game amount.</Text>
      <PersonalBonusesPanel context="build" resources={(['food', 'wood', 'stone', 'iron'] as const).filter((k) => grand[k] > 0)} />
      <BonusPanel r={eff.speed} extra={eff.cost} />
      <View style={{ height: space.sm }} />
      <SectionHeader title="Resources you already have" subtitle={mode === 'ignore' ? 'Ignored — remaining shows the full cost' : mode === 'once' ? 'Used for this calculation only, not saved' : ownedAt ? `Saved · ${updatedText(ownedAt, Date.now())}` : 'Saved on this device. Type amounts like 2.5M or 800K.'} />
      <ChipRow>
        <Chip label="Remember" active={mode === 'remember'} onPress={() => { setOnce(null); setUse('remember'); }} />
        <Chip label="Use once" active={mode === 'once'} onPress={() => setOnce(mode === 'once' ? once : {})} />
        <Chip label="Ignore" active={mode === 'ignore'} onPress={() => { setOnce(null); setUse('ignore'); }} />
      </ChipRow>
      {mode === 'remember' && Object.keys(c.owned).length ? (confirmClear ? (
        <Row style={{ gap: space.sm, marginTop: space.xs, flexWrap: 'wrap', alignItems: 'center' }}>
          <Text style={type.caption}>Clear saved resources?</Text>
          <Button compact variant="secondary" label="Clear" onPress={() => { setOwned({}); setConfirmClear(false); }} />
          <Button compact variant="ghost" label="Cancel" onPress={() => setConfirmClear(false)} />
        </Row>
      ) : <Button compact variant="ghost" label="Clear saved resources" onPress={() => setConfirmClear(true)} />) : null}
      <View style={{ height: space.sm }} />
      <Card style={{ paddingVertical: space.sm }}>
        <Row style={{ paddingVertical: 6 }}>
          <Text style={[type.caption, { flex: 1.3 }]}>Item</Text>
          <Text style={[type.caption, { flex: 1, textAlign: 'right' }]}>{gaps.length ? 'Required (min.)' : 'Required'}</Text>
          <Text style={[type.caption, { width: 110, textAlign: 'right' }]}>Available</Text>
          <Text style={[type.caption, { flex: 1, textAlign: 'right' }]}>Remaining</Text>
        </Row>
        {RESOURCE_KEYS.filter((k) => grand[k] > 0).map((k) => (
          <Row key={k} style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: palette.border, alignItems: 'center' }}>
            <Text style={[type.body, { flex: 1.3 }]} numberOfLines={1}>{LABEL[k]}</Text>
            <Text style={[type.numberSmall, { flex: 1, textAlign: 'right' }]}>{fmt(grand[k])}</Text>
            <View style={{ width: 110, paddingLeft: space.sm }}>{mode === 'ignore' ? <Text style={[type.caption, { textAlign: 'right' }]}>Ignored</Text> : <NumberField name={LABEL[k]} value={owned[k]} zero onClear={() => { const { [k]: _gone, ...rest } = mode === 'once' ? once ?? {} : c.owned; if (mode === 'once') setOnce(rest); else setOwned(rest); }} onChange={(n) => setHave(k, n)} />}</View>
            {(() => { const r = mode === 'ignore' ? grand[k] : short(k); return <Text style={[type.numberSmall, { flex: 1, textAlign: 'right', color: r === undefined ? palette.textSecondary : r ? palette.danger : palette.success }]}>{r === undefined ? 'Not entered' : r ? fmt(r) : '✓'}</Text>; })()}
          </Row>
        ))}
      </Card>
</>} />

        </>}
        advanced={<>
      {withBuildings ? (<>
        <SectionHeader title="Buildings to upgrade first" subtitle={steps.length ? 'Tap one to see each level. Set its current level if it differs.' : 'Nothing extra needed for this range'} />
        {steps.map((x) => (
          <Accordion key={x.id} title={`${x.name} ${x.from} → ${x.to}`} subtitle={`${formatDurationShort(x.netSeconds)} · ${costLine(x.totals)}`} accent={palette.cyan}>
            <Row style={{ alignItems: 'flex-end', gap: space.md }}>
              <NumberField label="Current level" value={x.from} onChange={(n) => setBLevel(x.id, n)} min={1} max={x.to} width={120} />
              <Text style={[type.caption, { flex: 1 }]}>Needed at Lv. {x.to} for Citadel {citadelLevels.find((l) => l.requires.some((r) => r.building === x.name && r.level === x.to))?.level ?? to}.</Text>
            </Row>
            {x.levels.map((l) => (
              <View key={l.level} style={{ marginTop: space.sm, paddingTop: space.sm, borderTopWidth: 1, borderTopColor: palette.border }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={type.heading}>Lv. {l.level}</Text>
                  <Text style={type.numberSmall}>{l.seconds === null ? 'Time unknown' : formatDurationShort(l.seconds)}</Text>
                </Row>
                <Text style={type.bodySecondary}>{costLine(l.cost)}</Text>
              </View>
            ))}
            {x.missing.length ? <Text style={[type.caption, { marginTop: space.sm, color: palette.gold }]}>No cost recorded for Lv. {x.missing.join(', ')}; not counted.</Text> : null}
          </Accordion>
        ))}
      </>) : null}

      <SectionHeader title="Citadel levels" subtitle={`${plan.levels.length} upgrade${plan.levels.length === 1 ? '' : 's'}`} />
      {plan.levels.map((l) => (
        <Accordion key={l.level} title={`Citadel ${l.level}`} subtitle={formatDurationShort((l.baseSeconds ?? 0) / plan.speed)}>
          {l.requires.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {l.requires.map((r) => <Badge key={r.building} label={`${r.building} ${r.level}`} color={palette.cyan} />)}
            </View>
          ) : <Text style={type.caption}>Requirements not recorded.</Text>}
          <Text style={[type.bodySecondary, { marginTop: space.sm }]}>{costLine(l.cost as unknown as Record<string, number>)}</Text>
        </Accordion>
      ))}
      {to > 40 ? <Text style={[type.caption, { marginTop: space.sm }]}>Citadel 41–45 costs come from a player calculator.</Text> : null}

      <SpeedupCalc needSeconds={plan.netSeconds} label={`Citadel ${from} → ${to}`} />

      <CollapsibleSection title="Boosts" subtitle={`Build speed +${Math.round(eff.speed.total * 10) / 10}%${Math.max(0, ...Object.values(eff.cost.byResource ?? {})) ? ` · cost −${Math.max(0, ...Object.values(eff.cost.byResource ?? {}))}%` : ''} · switch each on or off`}>

      <Card>
        <Text style={type.heading}>Build speed</Text>
        {boost('civilSpeedPct', 'Civil hero speed', "Saya, Elsa and other heroes with Construction Speed")}
        {boost('builderGearPct', 'Builder gear', "Builder's Set: construction speed on your gear")}
        {boost('vipPct', 'VIP', "Construction speed from your VIP level")}
        {boost('institutePct', 'Institute research', "Construction speed researched in the Institute")}
        {knownSpeed ? (
          <View style={{ marginTop: space.sm }}>
            <Button compact variant="secondary" label={`Use my heroes: +${knownSpeed}% civil hero speed`} onPress={() => setB('civilSpeedPct', knownSpeed)} />
          </View>
        ) : null}

        <Text style={[type.heading, { marginTop: space.lg }]}>Cheaper upgrades</Text>
        {boost('costReductionPct', 'Cost reduction', "Percentage cuts, e.g. Dragon's Lair or events")}
        {b.costPctBy ? <Text style={[type.caption, { marginTop: 4 }]}>{`Per-resource cuts: ${Object.entries(b.costPctBy).map(([k, v]) => `${k} −${v ?? 0}%`).join(', ')}. Typing a cost reduction above replaces them.`}</Text> : null}
        <Row style={{ marginTop: space.md, justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={type.body}>Flat cut per upgrade</Text>
            <Text style={type.caption}>Heroes like William (Food/Wood) and Chloe (Stone/Iron) take a fixed amount off every upgrade.</Text>
          </View>
          <Switch accessibilityLabel="Flat cut per upgrade" value={isOn('flatCut')} onValueChange={() => toggle('flatCut')} trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text} />
        </Row>
        <View style={{ opacity: isOn('flatCut') ? 1 : 0.4 }}>
          <Row style={{ marginTop: space.sm }}>
            <NumberField label="Food" value={flat.food ?? 0} onChange={(n) => setFlat('food', n)} />
            <NumberField label="Wood" value={flat.wood ?? 0} onChange={(n) => setFlat('wood', n)} />
          </Row>
          <Row style={{ marginTop: space.sm }}>
            <NumberField label="Stone" value={flat.stone ?? 0} onChange={(n) => setFlat('stone', n)} />
            <NumberField label="Iron" value={flat.iron ?? 0} onChange={(n) => setFlat('iron', n)} />
          </Row>
          {hasHeroFlat ? (
            <View style={{ marginTop: space.sm }}>
              <Button compact variant="secondary" label="Use my heroes' flat cuts" onPress={() => set({ bonuses: { ...b, flatCut: heroFlat } })} />
            </View>
          ) : null}
        </View>

        {buildBonuses.length ? (
          <View style={{ marginTop: space.md, gap: 4 }}>
            <Text style={type.caption}>From My Heroes</Text>
            {buildBonuses.map((x) => (
              <Text key={`${x.heroId}-${x.skill}`} style={type.bodySecondary}>
                {x.hero}: {x.skill} {x.active && x.value !== null ? (x.unit === 'flat' ? `${x.value < 0 ? '−' : '+'}${fmtFull(Math.abs(x.value))} per upgrade` : `${x.value < 0 ? '' : '+'}${x.value}%`) : `(${x.note.toLowerCase()})`}
              </Text>
            ))}
          </View>
        ) : (
          <Text style={[type.caption, { marginTop: space.sm }]}>Tip: add William, Chloe, Elsa or Saya under Heroes › My Heroes to fill these in with one tap.</Text>
        )}
      </Card>

      </CollapsibleSection>
        </>}
      />
      <ConfidenceNote confidence="community" />
      <CodexAsk records={['citadel', 'vip']} />
    </Screen>
  );
}
export default perProfile(CitadelPlanner);
