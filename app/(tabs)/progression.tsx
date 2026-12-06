import { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Castle, Calculator, Feather, Gem, Shield, Sparkles } from 'lucide-react-native';
import type { TroopFocus, UpgradeCostRow } from '@/types/game';
import {
  buildings, CITADEL_MAX, citadelEffects, citadelLevels, dragonExpItems, dragonLair, draconicStones, gearSlots, gearStages, gloryBuildings, holystoneNotes, holystoneSets, runeExtras, runeSets,
  totemEnergyTiers, totemSets, upgradeTable, buildingCosts,
} from '@/data/seed';
import type { CitadelLevel } from '@/types/game';
import { palette, space, troopColors, type } from '@/theme';
import { Accordion, Badge, ProgressBar, Button, Stepper, Card, Chip, ChipRow, CollapsibleSection, ConfidenceNote, NumberField, Row, Screen, SectionHeader, Stat, Table, TroopEmblem, haptic } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { BUILDING_ID, fmt, fmtFull, planCitadel } from '@/lib/calculators';
import { RES_LABEL, costLine } from '@/components/domain/NextUpgrades';
import { formatDurationShort } from '@/lib/time';

const VIEWS = ['Citadel & Buildings', 'Equipment', 'Dragon & Glory'] as const;
type View_ = (typeof VIEWS)[number];

const relevant = (focus: TroopFocus, f: TroopFocus | string) => focus === 'All' || f === focus || f === 'All';

export default function ProgressionScreen() {
  const [view, setView] = useState<View_>('Citadel & Buildings');
  const focus = useAppStore((s) => s.troopFocus);
  return (
    <Screen scrollTop sticky={<View style={{ backgroundColor: palette.bg }}><ChipRow>{VIEWS.map((v) => <Chip key={v} label={v} active={v === view} onPress={() => setView(v)} />)}</ChipRow></View>}>
      {focus !== 'All' ? (
        <Row style={{ marginTop: space.xs }}><TroopEmblem type={focus} size={16} /><Text style={type.caption}>Highlighting upgrades for {focus} mains</Text></Row>
      ) : null}
      {view === 'Citadel & Buildings' && <><MyProgressCard /><CitadelView /></>}
      {view === 'Equipment' && (
        <>
          <EquipSummary />
          <CollapsibleSection title="Gear" icon={Shield} initiallyOpen={false}><GearView focus={focus} /></CollapsibleSection>
          <CollapsibleSection title="Runes" icon={Gem} initiallyOpen={false}><RunesView focus={focus} /></CollapsibleSection>
          <CollapsibleSection title="Totems" icon={Feather} initiallyOpen={false}><TotemsView focus={focus} /></CollapsibleSection>
          <CollapsibleSection title="Holystones" icon={Sparkles} initiallyOpen={false}><HolystonesView /></CollapsibleSection>
        </>
      )}
      {view === 'Dragon & Glory' && <><DragonView focus={focus} /><GloryView focus={focus} /></>}
    </Screen>
  );
}

/** Upgrade costs from the level after yours (set with the stepper) to the top. */
function CostTable({ rows, kind }: { rows: UpgradeCostRow[]; kind: string; unit?: string }) {
  const c = useAppStore((s) => s.citadel);
  const setCitadel = useAppStore((s) => s.setCitadel);
  const max = rows.length ? rows[rows.length - 1]!.level : 0;
  const have = trackedLevels(kind, c.pieceLevels);
  const mine = have.length ? Math.min(...have) : 0;
  const top = Math.max(mine, Math.min(max, c.equipGoals?.[kind] ?? max));
  const left = rows.filter((r) => r.level > mine && r.level <= top);
  const bands = [1, 11, 21, 31].map((s) => left.filter((r) => r.level >= s && r.level <= s + 9)).filter((b) => b.length);
  const gap = gapCost(rows, have, top);
  const setPiece = (k: string, v: string) => { const n = { ...c.pieceLevels }; const x = parseInt(v, 10); if (Number.isNaN(x)) delete n[k]; else n[k] = Math.max(0, Math.min(max, x)); setCitadel({ pieceLevels: n }); };
  const focus = useAppStore((s) => s.troopFocus);
  const mineFor = trackedFor(kind, c.pieceLevels, focus);
  const gapFor = gapCost(rows, mineFor, top);
  const keys = PIECES[kind]!.flatMap((g) => g.items.map((i) => pieceKey(kind, g.group, i)));
  const [fill, setFill] = useState('');
  const bulk = (f: (k: string, v: number | undefined) => number | undefined) => {
    const n = { ...c.pieceLevels };
    for (const k of keys) { const v = f(k, n[k]); if (v === undefined) delete n[k]; else n[k] = Math.max(0, Math.min(max, v)); }
    haptic(); setCitadel({ pieceLevels: n });
  };
  const box = (k: string, label: string, item: string) => { const v = c.pieceLevels?.[k]; const on = forTroop(kind, item, focus); return (
    <TextInput value={v === undefined ? '' : String(v)} onChangeText={(t) => setPiece(k, t)} keyboardType="number-pad" placeholder="–" placeholderTextColor={palette.textMuted} accessibilityLabel={`${label} level`} selectTextOnFocus
      style={{ flex: 1, minWidth: 0, borderWidth: 1, borderColor: v !== undefined && v >= top ? palette.success : focus !== 'All' && on ? troopColors[focus] : palette.border, opacity: on ? 1 : 0.4, borderRadius: 8, paddingVertical: 8, color: palette.text, backgroundColor: palette.surface, textAlign: 'center', fontWeight: '600' }} />
  ); };
  const groups = PIECES[kind]!;
  const grid = groups.length === 1;
  return (
    <>
      <Card style={{ padding: space.md }}>
        <Text style={type.heading}>Your levels</Text>
        <Text style={[type.caption, { marginBottom: space.sm }]}>{`Each piece levels on its own. Leave locked ones blank. Green = at your goal.${focus !== 'All' && kind !== 'holystone' ? ` Pieces for ${focus} are highlighted${kind === 'rune' ? ' (Troop runes help every type)' : ''}.` : ''}`}</Text>
        {grid ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {groups[0]!.items.map((i) => (
              <View key={i} style={{ width: '31%' }}>
                <Text style={[type.caption, { textAlign: 'center' }, focus !== 'All' && forTroop(kind, i, focus) ? { color: troopColors[focus], fontWeight: '700' } : null]} numberOfLines={1}>{i}</Text>
                <View style={{ flexDirection: 'row' }}>{box(pieceKey(kind, groups[0]!.group, i), i, i)}</View>
              </View>
            ))}
          </View>
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 4 }}>
              <View style={{ width: 52 }} />
              {groups[0]!.items.map((i) => <Text key={i} style={[type.caption, { flex: 1, textAlign: 'center' }, focus !== 'All' && forTroop(kind, i, focus) ? { color: troopColors[focus], fontWeight: '700' } : null]} numberOfLines={1}>{kind === 'rune' ? RUNE_NAMES[Number(i) - 1] : kind === 'totem' ? `${i} (${({ Bear: 'Inf', Eagle: 'Arch', Wolf: 'Cav' } as Record<string, string>)[i]})` : i}</Text>)}
            </View>
            {groups.map((g) => (
              <View key={g.group} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginBottom: 6 }}>
                <Text style={[type.caption, { width: 52 }]}>{g.group}</Text>
                {g.items.map((i) => <View key={i} style={{ flex: 1, flexDirection: 'row' }}>{box(pieceKey(kind, g.group, i), `${g.group} ${i}`, i)}</View>)}
              </View>
            ))}
          </>
        )}
        <Text style={[type.caption, { marginTop: space.md, marginBottom: 4 }]}>Quick edit</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <TextInput value={fill} onChangeText={setFill} keyboardType="number-pad" placeholder="Lv" placeholderTextColor={palette.textMuted} accessibilityLabel="Set all to level" style={{ width: 56, borderWidth: 1, borderColor: palette.border, borderRadius: 8, paddingVertical: 6, color: palette.text, backgroundColor: palette.surface, textAlign: 'center' }} />
          <Chip label="Set all" onPress={() => { const x = parseInt(fill, 10); if (!Number.isNaN(x)) bulk(() => x); }} />
          <Chip label="Fill blanks" onPress={() => { const x = parseInt(fill, 10); if (!Number.isNaN(x)) bulk((_, v) => v ?? x); }} />
          <Chip label="+1 all" onPress={() => bulk((_, v) => (v === undefined ? undefined : v + 1))} />
          <Chip label="−1 all" onPress={() => bulk((_, v) => (v === undefined ? undefined : v - 1))} />
          <Chip label="Clear" onPress={() => bulk(() => undefined)} />
        </View>
      </Card>
      <Card style={{ padding: space.md }} accent={have.length && mine < top ? palette.gold : palette.success}>
        <Stepper label="Goal level" value={top} min={mine} max={max} onChange={(n) => setCitadel({ equipGoals: { ...c.equipGoals, [kind]: n } })} />
        {!have.length ? <Text style={type.caption}>Enter your levels to see what reaching the goal costs.</Text> : mine >= top ? <Text style={[type.body, { color: palette.success }]}>Every piece you entered is at the goal.</Text> : (
          <>
            <Text style={[type.caption, { marginTop: 4 }]}>{`${have.filter((v) => v < top).length} of ${have.length} pieces below Lv. ${top} need`}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: 4 }}>
              <Stat label="Essence" value={fmt(gap.essence)} color={palette.gold} />
              {gap.spinel ? <Stat label="Spinel" value={fmt(gap.spinel)} /> : null}
              {gap.crystal ? <Stat label="Crystal" value={fmt(gap.crystal)} /> : null}
              {gap.arcaneCore ? <Stat label="Arcane Core" value={String(gap.arcaneCore)} /> : null}
            </View>
            {focus !== 'All' && kind !== 'holystone' && mineFor.length !== have.length ? <Text style={[type.body, { marginTop: space.sm, color: troopColors[focus] }]}>{`${focus} pieces only: ${fmt(gapFor.essence)} Essence${gapFor.spinel ? ` · ${fmt(gapFor.spinel)} Spinel` : ''}${gapFor.crystal ? ` · ${fmt(gapFor.crystal)} Crystal` : ''}${gapFor.arcaneCore ? ` · ${gapFor.arcaneCore} Core` : ''}`}</Text> : null}
          </>
        )}
      </Card>
      {bands.length ? <Text style={[type.caption, { marginTop: space.sm }]}>{`Cost per level, from your lowest piece (Lv. ${mine}) to Lv. ${top}`}</Text> : null}
      {bands.map((band, i) => (
        <Accordion key={band[0]!.level} title={`Levels ${band[0]!.level}–${band[band.length - 1]!.level}`} subtitle={`Essence total ${fmtFull(band.reduce((s, r) => s + r.essence, 0))}`} initiallyOpen={i === 0 && mine > 0}>
          <Table
            rows={band}
            columns={[
              { key: 'l', title: 'Lv', flex: 0.5, render: (r) => String(r.level) },
              { key: 'e', title: 'Essence', align: 'right', render: (r) => fmtFull(r.essence) },
              { key: 's', title: 'Spinel', align: 'right', render: (r) => (r.spinel ? fmtFull(r.spinel) : '—') },
              { key: 'c', title: 'Crystal', align: 'right', render: (r) => (r.crystal ? fmtFull(r.crystal) : '—') },
              { key: 'a', title: 'Core', align: 'right', flex: 0.7, render: (r) => (r.arcaneCore ? String(r.arcaneCore) : '—') },
            ]}
          />
        </Accordion>
      ))}
      <ConfidenceNote confidence="estimate" />
    </>
  );
}

const SLOTS = ['Weapon', 'Shield', 'Armour', 'Helm', 'Ring', 'Boots'];
/** Every piece levelled on its own, as in Lord Info: 6 gear pieces, 6 rune sets (tabs) of 4 runes, 3 totems (Bear, Eagle, Wolf) per set I–V, 3 holystones per set I–IV. */
const PIECES: Record<string, { group: string; items: string[] }[]> = {
  gear: [{ group: 'Gear', items: SLOTS }],
  rune: SLOTS.map((g, i) => ({ group: `Set ${i + 1}`, items: ['1', '2', '3', '4'] })),
  totem: ['I', 'II', 'III', 'IV', 'V'].map((g) => ({ group: `Set ${g}`, items: ['Bear', 'Eagle', 'Wolf'] })),
  holystone: ['I', 'II', 'III', 'IV'].map((g) => ({ group: `Set ${g}`, items: ['Strength', 'Eternal', 'Life'] })),
};
/** Column names for the 4 runes in each set, left to right as in-game. */
const RUNE_NAMES = ['Infantry', 'Archer', 'Cavalry', 'Troop'];
const TOTEM_TROOP: Record<string, TroopFocus> = { Bear: 'Infantry', Eagle: 'Archer', Wolf: 'Cavalry' };
/** Whether a piece boosts the chosen troop type (Troop runes, holystones and unknowns count for every type). */
function forTroop(kind: string, item: string, focus: TroopFocus) {
  if (focus === 'All') return true;
  if (kind === 'rune') { const n = RUNE_NAMES[Number(item) - 1]; return n === focus || n === 'Troop'; }
  if (kind === 'totem') return TOTEM_TROOP[item] === focus;
  if (kind === 'gear') { const g = gearSlots[SLOTS.indexOf(item)]; return !g || g.attack === focus || g.defense === focus; }
  return true;
}
/** Levels of the pieces that boost the chosen troop type. */
function trackedFor(kind: string, levels: Record<string, number> | undefined, focus: TroopFocus) {
  return PIECES[kind]!.flatMap((g) => g.items.filter((i) => forTroop(kind, i, focus)).map((i) => levels?.[pieceKey(kind, g.group, i)])).filter((v): v is number => v !== undefined);
}
const pieceKey = (kind: string, group: string, item: string) => `${kind}.${group}.${item}`;
/** Levels of the pieces you have entered (blank = not tracked, e.g. still locked). */
function trackedLevels(kind: string, levels: Record<string, number> | undefined) {
  return PIECES[kind]!.flatMap((g) => g.items.map((i) => levels?.[pieceKey(kind, g.group, i)])).filter((v): v is number => v !== undefined);
}
/** Total cost of taking every tracked piece from its own level up to the goal. */
function gapCost(rows: UpgradeCostRow[], have: number[], goal: number) {
  const t = { essence: 0, spinel: 0, crystal: 0, arcaneCore: 0 };
  for (const lv of have) for (const r of rows) if (r.level > lv && r.level <= goal) { t.essence += r.essence; t.spinel += r.spinel ?? 0; t.crystal += r.crystal ?? 0; t.arcaneCore += r.arcaneCore ?? 0; }
  return t;
}

const EQUIP: { kind: 'gear' | 'rune' | 'totem' | 'holystone'; name: string }[] = [{ kind: 'gear', name: 'Gear' }, { kind: 'rune', name: 'Runes' }, { kind: 'totem', name: 'Totems' }, { kind: 'holystone', name: 'Holystones' }];

/** One line per equipment type: your level, your goal and what the gap costs. Goals are set in each cost table below. */
function EquipSummary() {
  const c = useAppStore((s) => s.citadel);
  const focus = useAppStore((s) => s.troopFocus);
  const lines = useMemo(() => EQUIP.map(({ kind, name }) => {
    const rows = upgradeTable(kind);
    const max = rows.length ? rows[rows.length - 1]!.level : 0;
    const have = trackedLevels(kind, c.pieceLevels);
    const low = have.length ? Math.min(...have) : 0;
    const goal = Math.max(low, Math.min(max, c.equipGoals?.[kind] ?? max));
    const g = gapCost(rows, have, goal);
    const parts = [['Essence', g.essence], ['Spinel', g.spinel], ['Crystal', g.crystal], ['Core', g.arcaneCore]].filter(([, v]) => v).map(([k, v]) => `${fmt(v as number)} ${k}`);
    const f = focus !== 'All' && kind !== 'holystone' ? gapCost(rows, trackedFor(kind, c.pieceLevels, focus), goal).essence : null;
    return { name, f, set: have.length > 0, mine: low, n: have.length, goal, text: !have.length ? 'Enter levels in the cost table below' : low >= goal ? 'Goal reached' : parts.join(' · ') };
  }), [c.pieceLevels, c.equipGoals, focus]);
  return (
    <Card>
      <Text style={type.heading}>Your equipment goals</Text>
      {lines.map((l) => (
        <Row key={l.name} style={{ justifyContent: 'space-between', marginTop: space.sm, alignItems: 'flex-start' }}>
          <Text style={[type.body, { width: 92 }]}>{l.name}</Text>
          <View style={{ flex: 1 }}>
            <Text style={type.body}>{l.set ? `${l.n} pieces · lowest Lv. ${l.mine} → goal ${l.goal}` : `Not set · goal Lv. ${l.goal}`}</Text>
            <Text style={type.caption}>{l.text}</Text>
            {l.set && l.f !== null && l.f !== undefined ? <Text style={[type.caption, { color: troopColors[focus as Exclude<TroopFocus, 'All'>] }]}>{`${focus}: ${fmt(l.f)} Essence`}</Text> : null}
          </View>
        </Row>
      ))}
      <Text style={[type.caption, { marginTop: space.sm }]}>Costs add up every piece you have entered, each from its own level to the goal.</Text>
    </Card>
  );
}

/** Your Citadel level, the next upgrade's requirements and what you're short of (uses the Citadel Planner inputs). */
function MyProgressCard() {
  const c = useAppStore((s) => s.citadel);
  const levels = c.buildingLevels ?? {};
  const next = citadelLevels.find((l) => l.level === c.from + 1);
  const plan = useMemo(() => (next ? planCitadel(citadelLevels, c.from, c.from + 1, c.owned, c.bonuses) : null), [c, next]);
  const short = plan ? (Object.entries(plan.deficit) as [string, number][]).filter(([, v]) => v > 0) : [];
  const haveOwned = Object.values(c.owned).some((v) => (v ?? 0) > 0);
  // Readiness for Citadel from → goal: resources you own against the total cost, and buildings at the levels needed.
  const ready = useMemo(() => {
    if (c.to <= c.from) return null;
    const p = planCitadel(citadelLevels, c.from, c.to, c.owned, c.bonuses);
    const need = (Object.values(p.totals) as number[]).reduce((x, y) => x + y, 0);
    const miss = (Object.values(p.deficit) as number[]).reduce((x, y) => x + y, 0);
    const res = need ? 1 - miss / need : 1;
    const req = new Map<string, number>();
    for (const l of citadelLevels) if (l.level > c.from && l.level <= c.to) for (const r of l.requires) { const id = BUILDING_ID[r.building]; if (id) req.set(id, Math.max(req.get(id) ?? 0, r.level)); }
    const met = [...req].filter(([id, lv]) => (levels[id] ?? 0) >= lv).length;
    const bld = req.size ? met / req.size : 1;
    return { ratio: req.size ? (res + bld) / 2 : res, res, met, total: req.size };
  }, [c, levels]);
  return (
    <Card accent={palette.success}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View>
          <Text style={type.caption}>Your Citadel</Text>
          <Text style={[type.title, { color: palette.success }]}>{next ? `Lv. ${c.from} → ${next.level}` : `Lv. ${c.from}`}</Text>
        </View>
        <Text style={type.caption}>{`Goal Lv. ${c.to}`}</Text>
      </Row>
      {ready ? (
        <View style={{ marginTop: space.xs }}>
          <ProgressBar ratio={ready.ratio} color={ready.ratio >= 1 ? palette.success : palette.gold} />
          <Text style={[type.caption, { marginTop: 4 }]}>{`Ready for Lv. ${c.to}: ${Math.floor(ready.ratio * 100)}% · resources ${Math.floor(ready.res * 100)}%${ready.total ? ` · buildings ${ready.met}/${ready.total}` : ''}`}</Text>
        </View>
      ) : null}
      {next && plan ? (
        <>
          <Text style={[type.caption, { marginTop: space.md, marginBottom: 4 }]}>Needs</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {next.requires.length ? next.requires.map((r) => {
              const have = levels[BUILDING_ID[r.building] ?? ''];
              const ok = have !== undefined && have >= r.level;
              const color = have === undefined ? palette.textMuted : ok ? palette.success : palette.warning;
              return <Badge key={r.building} color={color} label={`${ok ? '✓ ' : ''}${r.building} ${have !== undefined && !ok ? `${have}/` : 'Lv. '}${r.level}`} />;
            }) : <Text style={type.body}>No building requirements</Text>}
          </View>
          <Text style={[type.caption, { marginTop: space.sm }]}>{`Cost with your boosts: ${costLine(plan.totals as Record<string, number>)}`}</Text>
          {plan.netSeconds ? <Text style={type.caption}>{`Build time: ${formatDurationShort(plan.netSeconds)}`}</Text> : null}
          {haveOwned ? (
            <Text style={[type.body, { marginTop: 4, color: short.length ? palette.warning : palette.success }]}>
              {short.length ? `Short: ${short.map(([k, v]) => `${fmt(v)} ${RES_LABEL[k] ?? k}`).join(' · ')}` : 'You have everything for the next level.'}
            </Text>
          ) : null}
          {!Object.keys(levels).length || !haveOwned ? <Text style={[type.caption, { marginTop: 4 }]}>{!Object.keys(levels).length ? 'Set your building levels in My Buildings to tick off requirements.' : 'Enter what you own in the Citadel Planner to see what you are short of.'}</Text> : null}
        </>
      ) : <Text style={[type.body, { marginTop: space.sm }]}>Citadel is at the top level.</Text>}
      <Row style={{ marginTop: space.md }}>
        <View style={{ flex: 1 }}><Button compact variant="secondary" icon={Calculator} label="Planner" onPress={() => router.push('/tools/citadel')} /></View>
        <View style={{ flex: 1 }}><Button compact variant="secondary" icon={Castle} label="My Buildings" onPress={() => router.push('/tools/buildings')} /></View>
      </Row>
    </Card>
  );
}

/** Cost and time of one level after the player's boosts (same maths as the Citadel Planner). */
function useBoosted() {
  const c = useAppStore((s) => s.citadel);
  const [mode, setMode] = useState<'mine' | 'base'>('mine');
  const boosted = (l: CitadelLevel) => {
    if (mode === 'base') return { cost: l.cost as unknown as Record<string, number>, seconds: l.baseSeconds };
    const p = planCitadel([l], l.level - 1, l.level, {}, c.bonuses);
    return { cost: p.totals as Record<string, number>, seconds: l.baseSeconds === null ? null : p.netSeconds };
  };
  const p = planCitadel([], 0, 0, {}, c.bonuses);
  const on = (k: 'costReductionPct') => !c.bonuses.off?.[k];
  const speedPct = Math.round((p.speed - 1) * 1000) / 10;
  const cut = on('costReductionPct') ? c.bonuses.costReductionPct || 0 : 0;
  const flat = !c.bonuses.off?.flatCut && Object.values(c.bonuses.flatCut ?? {}).some(Boolean);
  const toggle = (
    <Row style={{ alignItems: 'center', marginTop: space.md, flexWrap: 'wrap' }}>
      <Chip label="With my boosts" active={mode === 'mine'} onPress={() => setMode('mine')} />
      <Chip label="Base" active={mode === 'base'} onPress={() => setMode('base')} />
      <Text style={[type.caption, { flex: 1, minWidth: 140 }]} onPress={() => router.push('/tools/citadel')}>{mode === 'mine' ? `Speed +${speedPct}%${cut ? ` · cost −${cut}%` : ''}${flat ? ' · flat cuts' : ''} · edit` : 'Before any boosts'}</Text>
    </Row>
  );
  return { boosted, toggle };
}

const resLabel = (k: string) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (x) => x.toUpperCase());

function CitadelView() {
  const myLevel = useAppStore((s) => s.citadel.from);
  const { boosted, toggle } = useBoosted();
  return (
    <>
      <SectionHeader title="Citadel levels" subtitle={myLevel >= CITADEL_MAX ? 'You have reached the highest Citadel level.' : `From your next level. Levels up to ${myLevel} are hidden.`} />
      {toggle}
      {[1, 11, 21, 31, 41].filter((t) => t + 9 > myLevel && t <= CITADEL_MAX).map((t) => { const from = Math.max(t, myLevel + 1); return (
        <CollapsibleSection key={t} title={`Citadel ${from}–${Math.min(t + 9, CITADEL_MAX)}`} initiallyOpen={myLevel + 1 >= t && myLevel + 1 <= t + 9}>
      {citadelLevels.filter((l) => l.level >= from && l.level <= t + 9).map((l) => (
        <Accordion key={l.level} title={`Citadel ${l.level}${l.level === myLevel + 1 ? ' · next' : ''}`} subtitle={[l.unlocks.length ? `Unlocks ${l.unlocks.join(', ')}` : l.requires.map((r) => `${r.building} ${r.level}`).join(' · ') || 'Starting level', (() => { const x = boosted(l).seconds; return x ? formatDurationShort(x) : null; })()].filter(Boolean).join(' · ')} accent={l.unlocks.length ? palette.gold : undefined}>
          {l.requires.length ? (
            <>
              <Text style={[type.caption, { marginBottom: 4 }]}>Requires</Text>
              {l.requires.map((r) => <Text key={r.building} style={type.body}>{r.building} Lv. {r.level}</Text>)}
            </>
          ) : null}
          {citadelEffects[l.level] ? <Text style={[type.body, { marginTop: space.sm }]}>{`Troop Cap ${fmt(citadelEffects[l.level]!.troopCap)} · Medical Tent Capacity ${fmt(citadelEffects[l.level]!.tentCap)} · Power ${fmt(citadelEffects[l.level]!.power)}`}</Text> : null}
          {!Object.values(l.cost).some(Boolean) ? <Text style={[type.caption, { marginTop: space.sm }]}>Requirements and costs not recorded yet.</Text> : null}
          {(() => { const x = boosted(l); return (<>
          <Text style={[type.caption, { marginTop: space.md, marginBottom: 4 }]}>Cost · time {x.seconds === null ? 'unknown' : formatDurationShort(x.seconds)}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {Object.entries(x.cost).filter(([, v]) => v).map(([k, v]) => <Stat key={k} label={resLabel(k)} value={fmt(v as number)} />)}
          </View></>); })()}
        </Accordion>
      ))}
        </CollapsibleSection>
      ); })}
      <ConfidenceNote confidence="community" />
      <SectionHeader title="Buildings" />
      <BuildingCosts boosted={boosted} />
      <CollapsibleSection title="Building directory" initiallyOpen={false}>
      {buildings.map((b) => (
        <Card key={b.id} style={{ padding: space.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={type.heading}>{b.name}</Text>
            <Text style={type.numberSmall}>Citadel {b.unlockCitadel}+</Text>
          </Row>
          <Text style={type.bodySecondary}>{b.purpose}</Text>
          {b.gloryStat ? <Text style={[type.caption, { color: palette.gold, marginTop: 2 }]}>Glory: {b.gloryStat}</Text> : null}
        </Card>
      ))}
      </CollapsibleSection>
    </>
  );
}

/** Per-building upgrade costs from the wiki, shown with or without the player's boosts. */
function BuildingCosts({ boosted }: { boosted: (l: CitadelLevel) => { cost: Record<string, number>; seconds: number | null } }) {
  const list = buildings.filter((b) => buildingCosts[b.id]?.length);
  const [id, setId] = useState(list[0]?.id ?? '');
  const mine = useAppStore((s) => s.citadel.buildingLevels?.[id]);
  const [all, setAll] = useState(false);
  const rows = (buildingCosts[id] ?? []).filter((r) => all || mine === undefined || r.level > mine);
  const asLevel = (r: (typeof rows)[number]): CitadelLevel => ({ level: r.level, requires: [], cost: { food: 0, wood: 0, stone: 0, iron: 0, ...r.cost }, baseSeconds: r.seconds, unlocks: [], confidence: 'community' });
  return (
    <CollapsibleSection title="Building costs" subtitle="Every building, level by level" initiallyOpen={false}>
      <ChipRow>{list.map((b) => <Chip key={b.id} label={b.name} active={b.id === id} onPress={() => setId(b.id)} />)}</ChipRow>
      {mine !== undefined ? <Row style={{ alignItems: 'center' }}><Text style={[type.caption, { flex: 1 }]}>{all ? 'Showing every level.' : `Your level ${mine}. Showing the levels after it.`}</Text><Chip label={all ? 'Hide built' : 'Show all'} active={all} onPress={() => setAll(!all)} /></Row> : null}
      {[1, 11, 21, 31, 41].map((t) => {
        const part = rows.filter((r) => r.level >= t && r.level <= t + 9);
        if (!part.length) return null;
        return (
          <CollapsibleSection key={`${id}-${t}`} title={`Lv. ${part[0]!.level}–${Math.min(t + 9, 45)}`} initiallyOpen={!all && mine !== undefined && part[0] === rows[0]}>
            {part.map((r) => { const x = boosted(asLevel(r)); return (
              <Accordion key={r.level} title={`Lv. ${r.level}`} subtitle={[x.seconds === null ? null : formatDurationShort(x.seconds), r.requires].filter(Boolean).join(' · ')}>
                {r.requires ? <Text style={type.body}>Requires {r.requires}</Text> : <Text style={type.caption}>Requirements not listed on the wiki for this level.</Text>}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.sm }}>
                  {Object.entries(x.cost).filter(([, v]) => v).map(([k, v]) => <Stat key={k} label={resLabel(k)} value={fmt(v)} />)}
                </View>
              </Accordion>
            ); })}
          </CollapsibleSection>
        );
      })}
      <Text style={[type.caption, { marginTop: space.sm }]}>Source: Puzzles & Chaos wiki building pages (checked Dec 2026); Lv. 36–45 from a player cost calculator. Infantry, Archer, Cavalry Camps and Vehicle Workshop share one cost table.</Text>
    </CollapsibleSection>
  );
}

function GearView({ focus }: { focus: TroopFocus }) {
  const rows = useMemo(() => upgradeTable('gear'), []);
  return (
    <>
      <CollapsibleSection title="Gear stat mapping" subtitle="6 slots with asymmetric ATK / DEF-HP lines">
      {gearSlots.map((g) => {
        const hl = focus !== 'All' && (g.attack === focus || g.defense === focus);
        return (
          <Card key={g.slot} style={{ padding: space.md, opacity: focus === 'All' || hl ? 1 : 0.5 }} accent={hl ? troopColors[focus] : undefined}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={type.heading}>{g.slot}</Text>
              {g.attack === focus ? <Badge label="Your ATK slot" color={troopColors[focus]} /> : null}
            </Row>
            <Row style={{ marginTop: 6 }}>
              <TroopEmblem type={g.attack} size={16} /><Text style={type.body}>{g.attack} ATK</Text>
              <Text style={type.caption}>·</Text>
              <TroopEmblem type={g.defense} size={16} /><Text style={type.body}>{g.defense} DEF / HP</Text>
            </Row>
          </Card>
        );
      })}
      </CollapsibleSection>
      <CollapsibleSection title="Upgrade stages" initiallyOpen={false}>
      {gearStages.map((s) => (
        <Card key={s.name} style={{ padding: space.md }}>
          <Row style={{ justifyContent: 'space-between' }}><Text style={type.heading}>{s.name}</Text><Badge label={s.material} color={palette.cyan} /></Row>
          <Text style={[type.bodySecondary, { marginTop: 4 }]}>{s.description}</Text>
        </Card>
      ))}
      </CollapsibleSection>
      <CollapsibleSection title="Your gear and costs" initiallyOpen={false}>
      <CostTable rows={rows} kind="gear" unit="lowest gear piece" />
      </CollapsibleSection>
    </>
  );
}

function RunesView({ focus }: { focus: TroopFocus }) {
  const rows = useMemo(() => upgradeTable('rune'), []);
  return (
    <>
      <CollapsibleSection title="Rune types" subtitle="4 types · up to 6 sets of 4 runes · Weapon Forge Lv. 8" initiallyOpen={false}>
      {runeSets.map((r) => (
        <Card key={r.name} style={{ padding: space.md, opacity: relevant(focus, r.focus) ? 1 : 0.5 }} accent={relevant(focus, r.focus) && focus !== 'All' ? troopColors[r.focus] : undefined}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={type.heading}>{r.name}</Text>
            <Row gap={4}><TroopEmblem type={r.focus} size={16} /><Text style={type.caption}>{r.focus}</Text></Row>
          </Row>
          <Text style={[type.bodySecondary, { marginTop: 4 }]}>{r.stats.join(' · ')}</Text>
        </Card>
      ))}
      {runeExtras.map((x) => (
        <Card key={x.name} style={{ padding: space.md }}><Text style={type.heading}>{x.name}</Text><Text style={type.bodySecondary}>{x.detail}</Text></Card>
      ))}
      </CollapsibleSection>
      <CollapsibleSection title="Your runes and costs" initiallyOpen={false}>
      <CostTable rows={rows} kind="rune" unit="lowest rune" />
      </CollapsibleSection>
    </>
  );
}

function TotemsView({ focus }: { focus: TroopFocus }) {
  const rows = useMemo(() => upgradeTable('totem'), []);
  const col = focus === 'Infantry' ? 'bear' : focus === 'Archer' ? 'eagle' : focus === 'Cavalry' ? 'wolf' : null;
  return (
    <>
      <CollapsibleSection title="Totem sets I–V" subtitle="Weapon Forge Lv. 16–31 · Bear (Inf) · Eagle (Arch) · Wolf (Cav)" initiallyOpen={false}>
      <Table
        rows={totemSets}
        columns={[
          { key: 's', title: 'Set', flex: 0.5, render: (r) => r.set },
          { key: 'f', title: 'Forge', flex: 0.6, render: (r) => `Lv. ${r.forgeLevel}` },
          { key: 'b', title: 'Bear', render: (r) => r.bear, color: () => (col === 'bear' ? troopColors.Infantry : undefined) },
          { key: 'e', title: 'Eagle', render: (r) => r.eagle, color: () => (col === 'eagle' ? troopColors.Archer : undefined) },
          { key: 'w', title: 'Wolf', render: (r) => r.wolf, color: () => (col === 'wolf' ? troopColors.Cavalry : undefined) },
        ]}
      />
      <Text style={[type.caption, { marginTop: space.sm }]}>Weapon Forge unlocks (in-game): totem sets at Lv. 16, 20, 22, 30 and 31; holystone sets at Lv. 25, 27, 29 and 31; runes at Lv. 8 and troop runes at Lv. 15.</Text>
      </CollapsibleSection>
      <CollapsibleSection title="Totem bonuses" initiallyOpen={false}>
      <Card>{totemEnergyTiers.map((t) => <Text key={t} style={[type.body, { marginBottom: 4 }]}>{t}</Text>)}</Card>
      </CollapsibleSection>
      <CollapsibleSection title="Your totems and costs" initiallyOpen={false}>
      <CostTable rows={rows} kind="totem" unit="lowest totem" />
      </CollapsibleSection>
    </>
  );
}

function HolystonesView() {
  const rows = useMemo(() => upgradeTable('holystone'), []);
  return (
    <>
      <CollapsibleSection title="Holystone sets I–IV" subtitle="Weapon Forge Lv. 25–31 · unit + troop dual scaling" initiallyOpen={false}>
      <Table
        rows={holystoneSets}
        columns={[
          { key: 's', title: 'Set', flex: 0.5, render: (r) => r.set },
          { key: 'f', title: 'Forge', flex: 0.6, render: (r) => `Lv. ${r.forgeLevel}` },
          { key: 'u', title: 'Unit stat', render: (r) => r.unitStat },
          { key: 't', title: 'Troop stat', render: (r) => r.troopStat },
        ]}
      />
      <Card>{holystoneNotes.map((n) => <Text key={n} style={[type.bodySecondary, { marginBottom: 4 }]}>{n}</Text>)}</Card>
      </CollapsibleSection>
      <CollapsibleSection title="Your holystones and costs" initiallyOpen={false}>
      <CostTable rows={rows} kind="holystone" unit="lowest holystone" />
      </CollapsibleSection>
    </>
  );
}

function DragonView({ focus }: { focus: TroopFocus }) {
  const lair = useAppStore((s) => s.citadel.buildingLevels?.['dragon-lair']);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const total = dragonExpItems.reduce((s, i) => s + (counts[i.name] ?? 0) * i.exp, 0);
  return (
    <>
      <CollapsibleSection title="Draconic Stones" subtitle="Dragon Lv. 30 / 40 / 50 unlocks">
      {draconicStones.map((d) => (
        <Card key={d.name} style={{ padding: space.md, opacity: relevant(focus, d.focus) ? 1 : 0.5 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={type.heading}>{d.name}</Text>
            <Badge label={`Dragon Lv. ${d.dragonLevel}`} color={d.dragonLevel === 50 ? palette.gold : palette.cyan} />
          </Row>
          <Text style={type.bodySecondary}>{d.effect}</Text>
        </Card>
      ))}
      </CollapsibleSection>
      <CollapsibleSection title="Holy Water & shard EXP worth" initiallyOpen={false}>
      <Card>
        {dragonExpItems.map((i) => (
          <Row key={i.name} style={{ marginBottom: space.sm }}>
            <View style={{ flex: 1 }}><Text style={type.body}>{i.name}</Text><Text style={type.caption}>{fmtFull(i.exp)} EXP</Text></View>
            <NumberField value={counts[i.name] ?? 0} onChange={(n) => setCounts({ ...counts, [i.name]: n })} width={100} />
          </Row>
        ))}
        <Stat label="Total Dragon EXP" value={fmtFull(total)} color={palette.cyan} />
      </Card>
      </CollapsibleSection>
      <CollapsibleSection title="Dragon's Lair cost reduction" subtitle="Unlocks at Chapter 4 · per-level values not verified" initiallyOpen={false}>
      <Accordion title={lair ? `Lair Lv. ${lair + 1}–40` : 'Lair Lv. 1–40'} subtitle={lair ? `Your Lair is Lv. ${lair} (from My Buildings)` : '-0.5% to -20%'}>
        <Table rows={dragonLair.filter((r) => r.level > (lair ?? 0))} columns={[
          { key: 'l', title: 'Lair Lv', render: (r) => String(r.level) },
          { key: 'm', title: 'Military', align: 'right', render: (r) => `-${r.militaryReduction.toFixed(1)}%` },
          { key: 'c', title: 'Civil', align: 'right', render: (r) => `-${r.civilReduction.toFixed(1)}%` },
        ]} />
      </Accordion>
      </CollapsibleSection>
    </>
  );
}

function GloryView({ focus }: { focus: TroopFocus }) {
  const rows = [...gloryBuildings].sort((a, b) => Number(relevant(focus, b.focus) && b.focus !== 'All') - Number(relevant(focus, a.focus) && a.focus !== 'All'));
  return (
    <>
      <CollapsibleSection title="Building Glory levels" subtitle="Unlock at building Lv. 15 · Marks of Glory" initiallyOpen={false}>
      {rows.map((g) => (
        <Card key={g.building} style={{ padding: space.md, opacity: relevant(focus, g.focus) ? 1 : 0.5 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={type.heading}>{g.building}</Text>
            {g.verified === false ? (
              <Badge label={g.stat} color={palette.textMuted} />
            ) : (
              <Row gap={4}><TroopEmblem type={g.focus} size={16} /><Text style={[type.body, { color: troopColors[g.focus] }]}>{g.stat}</Text></Row>
            )}
          </Row>
        </Card>
      ))}
      </CollapsibleSection>
    </>
  );
}
