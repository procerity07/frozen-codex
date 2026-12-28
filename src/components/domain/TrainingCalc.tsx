import { BonusPanel, useResolved } from '@/components/domain/BonusPanel';
import { PersonalBonusesPanel } from '@/components/domain/PersonalBonusesPanel';
import { useEffect, useState } from 'react';
import { Split } from '@/components/layout/Split';
import { Pressable, Switch, Text, View } from 'react-native';
import { listHeroes } from '@/db/repo';
import { useDataVersion } from '@/store/useLiveData';
import { heroes as bundledHeroes } from '@/data/seed';
import type { Hero } from '@/types/game';
import { palette, space, type } from '@/theme';
import { Card, Chip, ChipRow, DetailView, NumberField, Row, SectionHeader, Segmented, Stat } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { civilBonuses } from '@/lib/roster';
import { fmtFull } from '@/lib/calculators';
import { formatDuration } from '@/lib/time';
import { affordable, RESOURCES, TIER_CAMP_LEVEL, TIER_POWER, TROOP_TIERS, trainingCost, type TroopCost, type TroopType } from '@/lib/training';

const TYPES: readonly TroopType[] = ['Infantry', 'Cavalry', 'Archer'];
const LABEL: Record<(typeof RESOURCES)[number], string> = { food: 'Food', wood: 'Wood', stone: 'Stone', iron: 'Iron' };
/** Military Talent "Cost Down": training and healing resource cost −25% for 60 min (24 h cooldown). */
const COST_DOWN_PCT = 25;
const AMOUNTS = [1000, 10000, 50000, 100000, 500000];
const blankCost: TroopCost = { food: 0, wood: 0, stone: 0, iron: 0, seconds: 0 };

/** Resources, time and power to train troops, from per-troop costs you enter once (saved per tier). */
export function TrainingCalc() {
  const saved = useAppStore((s) => s.savedCalcs);
  const save = useAppStore((s) => s.saveCalc);
  const roster = useAppStore((s) => s.roster);
  const focus = useAppStore((s) => s.troopFocus);
  const [troop, setTroop] = useState<TroopType>(focus === 'All' ? 'Infantry' : focus);
  const [tier, setTier] = useState(Number(saved.trainingUi?.tier ?? 10));
  const s = saved.training ?? {};
  /** A copy without one value, for boxes that were emptied. */
  const without = (o: Record<string, number>, k: string) => { const { [k]: _gone, ...rest } = o; return rest; };
  const set = (k: string, v: number) => save('training', { ...s, [k]: v });
  const costKey = (k: keyof TroopCost) => `${troop}-${tier}-${k}`;
  const per: TroopCost = { ...blankCost, ...Object.fromEntries((Object.keys(blankCost) as (keyof TroopCost)[]).map((k) => [k, saved.trainingCosts?.[costKey(k)] ?? 0])) };
  const setPer = (k: keyof TroopCost, v: number) => save('trainingCosts', { ...(saved.trainingCosts ?? {}), [costKey(k)]: v });

  // Owned-hero bonuses the app knows about (Fiona, Carvell, Schubert…): shown as a hint, not added automatically.
  // Current hero records (including downloaded updates), the same ones the hero pages use.
  const [heroes, setHeroes] = useState<Hero[]>(bundledHeroes);
  const dataVersion = useDataVersion();
  useEffect(() => { let on = true; listHeroes().then((h) => { if (on && h.length) setHeroes(h); }).catch(() => undefined); return () => { on = false; }; }, [dataVersion]);
  const heroSpeed = civilBonuses(heroes, roster).filter((b) => b.stat === 'trainSpeed' && b.active && b.value !== null).reduce((t, b) => t + b.value!, 0);

  const costDown = (s.costDown ?? 0) > 0;
  // Cost reductions are added together (assumed; the in-game stacking rule is not verified).
  // Shared bonuses: the typed values, recorded Lord Details training speed (if chosen) and custom/temporary bonuses.
  const speedR = useResolved('trainSpeed', [{ label: 'Training speed you entered', value: s.speedPct ?? 0, origin: 'planner' }]);
  const cutR = useResolved('trainCost', [{ label: 'Cost cut you entered', value: s.costCutPct ?? 0, origin: 'planner' }, ...(costDown ? [{ label: 'Cost Down talent', value: COST_DOWN_PCT, origin: 'planner' as const }] : [])]);
  // A bonus can cut one resource only, so each resource has its own cut.
  const cuts = Object.fromEntries(RESOURCES.map((k) => [k, Math.min(100, cutR.byResource?.[k] ?? cutR.total)])) as Record<(typeof RESOURCES)[number], number>;
  const cutKinds = [...new Set(Object.values(cuts))];
  const cutText = cutKinds.length === 1 ? `−${cutKinds[0]}%` : RESOURCES.filter((k) => cuts[k]).map((k) => `${LABEL[k]} −${cuts[k]}%`).join(', ');
  const anyCut = cutKinds.some((x) => x > 0);
  const speedPct = speedR.total;
  const r = trainingCost({ count: s.count ?? 0, perTroop: per, speedPct, costCutPct: cuts, capacity: s.capacity ?? 0 }, tier);
  const canAfford = affordable({ food: s.haveFood, wood: s.haveWood, stone: s.haveStone, iron: s.haveIron }, per, cuts);
  // Costs never typed in are unknown, not free: results then show a known minimum. A cost typed as 0 counts.
  const missing = RESOURCES.filter((k) => saved.trainingCosts?.[costKey(k)] === undefined);
  const filled = missing.length < RESOURCES.length;
  const missingNote = missing.length ? `Not entered: ${missing.map((k) => LABEL[k]).join(', ')}. Enter 0 if a resource is really not needed.` : '';

  return (
    <>
    <DetailView id="training.boosts" advancedLabel="Training speed, cost cuts and batch size" advancedSubtitle="Edit the boosts used above"
      essential={<>
      <Text style={[type.bodySecondary, { marginTop: space.sm }]}>Work out the resources, time and power for training troops. Enter one troop's cost from the in-game training screen once; it is remembered for each tier.</Text>
      <View style={{ marginTop: space.md }}><Segmented options={TYPES} value={troop} onChange={setTroop} /></View>
      <ChipRow>
        {TIER_POWER.map((_, i) => <Chip key={i} label={`T${i + 1}`} active={tier === i + 1} onPress={() => { setTier(i + 1); save('trainingUi', { tier: i + 1 }); }} />)}
      </ChipRow>
      <Text style={type.caption}>{TROOP_TIERS[troop][tier - 1]} · {TIER_POWER[tier - 1]} power each · Camp Lv. {TIER_CAMP_LEVEL[tier - 1]}</Text>

<Split left={<>
      <SectionHeader title="Cost of ONE troop (before bonuses)" subtitle="From the training screen in-game" />
      <Card>
        <Text style={[type.caption, { marginBottom: space.sm, color: palette.warning }]}>Enter the cost and time for 1 troop with no speed or cost boosts active, so they are not counted twice.</Text>
        <Row>{(['food', 'wood'] as const).map((k) => <NumberField key={k} label={LABEL[k]} value={saved.trainingCosts?.[costKey(k)]} zero onClear={() => save('trainingCosts', without(saved.trainingCosts ?? {}, costKey(k)))} onChange={(v) => setPer(k, v)} />)}</Row>
        <Row style={{ marginTop: space.sm }}>{(['stone', 'iron'] as const).map((k) => <NumberField key={k} label={LABEL[k]} value={saved.trainingCosts?.[costKey(k)]} zero onClear={() => save('trainingCosts', without(saved.trainingCosts ?? {}, costKey(k)))} onChange={(v) => setPer(k, v)} />)}</Row>
        {filled && missingNote ? <Text style={[type.caption, { marginTop: space.sm, color: palette.warning }]}>{missingNote}</Text> : null}
        <View style={{ marginTop: space.sm }}><NumberField label="Training time per troop (seconds)" value={per.seconds} onChange={(v) => setPer('seconds', v)} suffix="s" /></View>
      </Card>

      <SectionHeader title="How many to train?" />
      <Card>
        <View><NumberField label="Troops to train" value={s.count ?? 0} onChange={(v) => set('count', v)} /></View>
        <ChipRow>{AMOUNTS.map((a) => <Chip key={a} label={fmtFull(a)} active={s.count === a} onPress={() => set('count', a)} />)}</ChipRow>
      </Card>
</>} right={<>
      <SectionHeader title="Result" />
      <Card>
        {!filled || !((s.count ?? 0) > 0) ? (
          <Text style={type.bodySecondary}>Enter the cost of one troop and how many to train.</Text>
        ) : (
          <>
            <Row style={{ flexWrap: 'wrap' }}>{RESOURCES.filter((k) => r[k] > 0).map((k) => <View key={k} style={{ minWidth: '45%' }}><Stat label={LABEL[k]} value={fmtFull(r[k])} /></View>)}</Row>
            <Row style={{ marginTop: space.md, justifyContent: 'space-between' }}>
              <Stat label="Training time" value={per.seconds ? formatDuration(r.seconds * 1000) : '—'} color={palette.cyan} />
              <Stat label="Power gained" value={fmtFull(r.power)} color={palette.gold} align="right" />
            </Row>
            {missing.length ? <Text style={[type.caption, { marginTop: space.sm, color: palette.warning }]}>Known minimum: {missing.map((k) => LABEL[k]).join(', ')} not entered, so not counted.</Text> : null}
            {anyCut ? <Text style={[type.caption, { marginTop: space.sm }]}>Includes {cutText} cost{costDown ? ' (with Cost Down)' : ''}.</Text> : null}
            {r.batches ? <Text style={[type.caption, { marginTop: space.sm }]}>{r.batches} batch{r.batches > 1 ? 'es' : ''} at your training capacity.</Text> : null}
          </>
        )}
      </Card>

      <SectionHeader title="How many can I afford?" subtitle="Enter what you have" />
      <Card>
        <Row>{(['haveFood', 'haveWood'] as const).map((k) => <NumberField key={k} label={k === 'haveFood' ? 'Food' : 'Wood'} value={s[k]} zero onClear={() => save('training', without(s, k))} onChange={(v) => set(k, v)} />)}</Row>
        <Row style={{ marginTop: space.sm }}>{(['haveStone', 'haveIron'] as const).map((k) => <NumberField key={k} label={k === 'haveStone' ? 'Stone' : 'Iron'} value={s[k]} zero onClear={() => save('training', without(s, k))} onChange={(v) => set(k, v)} />)}</Row>
        <Text style={[type.heading, { marginTop: space.md, color: palette.success }]}>{!filled ? 'Enter the cost of one troop first' : Number.isFinite(canAfford) ? `${missing.length ? 'At most ' : ''}${fmtFull(canAfford)} ${TROOP_TIERS[troop][tier - 1]}` : missing.length ? 'Enter every resource cost to see how many you can afford' : 'No limit: with your cost cut, training uses no resources'}</Text>
        {filled && missing.length && Number.isFinite(canAfford) ? <Text style={[type.caption, { color: palette.warning }]}>Upper limit: {missing.map((k) => LABEL[k]).join(', ')} cost not entered.</Text> : null}
      </Card>
</>} />
      {(
        <Card style={{ padding: space.md }}>
          <Text style={type.heading}>Boosts used in this result</Text>
          <Row style={{ justifyContent: 'space-between', marginTop: 4 }}><Text style={type.bodySecondary}>Training speed bonus</Text><Text style={type.number}>{`+${speedPct}%`}</Text></Row>
          <Row style={{ justifyContent: 'space-between' }}><Text style={type.bodySecondary}>Resource cost cut</Text><Text style={type.number}>{`${cutText}${costDown ? ' (with Cost Down)' : ''}`}</Text></Row>
          {s.capacity ? <Row style={{ justifyContent: 'space-between' }}><Text style={type.bodySecondary}>Batch size</Text><Text style={type.number}>{fmtFull(s.capacity)}</Text></Row> : null}
          <Row style={{ justifyContent: 'space-between', marginTop: space.sm }}>
            <Text style={[type.caption, { color: speedPct || anyCut ? palette.success : palette.textMuted, flex: 1 }]}>{s.speedPct || anyCut ? 'Using your saved boosts. Check temporary talents are still on in-game.' : 'No boosts saved.'}</Text>
            <Pressable accessibilityRole="button" onPress={() => useAppStore.setState((st) => ({ openSections: { ...st.openSections, 'training.boosts': true } }))} hitSlop={8}><Text style={[type.body, { color: palette.cyan }]}>Edit boosts</Text></Pressable>
          </Row>
        </Card>
      )}
      <PersonalBonusesPanel context="train" />
      <BonusPanel r={speedR} extra={cutR} />
      </>}
      advanced={<>
      <Card>
        <Row>
          <NumberField label="Training speed bonus" value={s.speedPct ?? 0} onChange={(v) => set('speedPct', v)} max={10000} decimal suffix="%" />
          <NumberField label="Training cost reduction" value={s.costCutPct ?? 0} onChange={(v) => set('costCutPct', v)} max={100} decimal suffix="%" />
        </Row>
        <Pressable onPress={() => set('costDown', costDown ? 0 : 1)} style={{ marginTop: space.sm }}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={type.body}>Cost Down talent active (−{COST_DOWN_PCT}%)</Text>
              <Text style={type.caption}>Military talent: training and healing cost −25% for 60 min, 24 h cooldown. Added to your cost reduction above.</Text>
            </View>
            <Switch accessibilityLabel="Cost Down talent active" value={costDown} onValueChange={(on) => set('costDown', on ? 1 : 0)} trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text} />
          </Row>
        </Pressable>
        <View style={{ marginTop: space.sm }}><NumberField label="Training capacity (troops per batch)" value={s.capacity ?? 0} onChange={(v) => set('capacity', v)} /></View>
        <Text style={[type.caption, { marginTop: space.sm }]}>
          Use the totals from your Lord stats (research, VIP, buffs and heroes). {heroSpeed ? `Your owned heroes add +${heroSpeed}% training speed (already part of your in-game total).` : 'Fiona, Carvell and Schubert add training speed; Fiona also cuts training cost; Lucia adds capacity.'}
        </Text>
      </Card>

      </>}
    />
    </>
  );
}
