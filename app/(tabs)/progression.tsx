import { BonusPanel, useEffectiveBuild } from '@/components/domain/BonusPanel';
import { CodexAsk } from '@/components/domain/BuildTheCodex';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ascendCosts } from '@/data/seed/progression';
import { PIECES, RUNE_NAMES, SLOTS, TOTEM_TROOP, forTroop, pickFocus, pieceKey } from '@/lib/equipFocus';
import { Castle, Calculator, Feather, Gem, Pencil, ScanLine, Shield, Sparkles } from 'lucide-react-native';
import type { TroopFocus, UpgradeCostRow } from '@/types/game';
import {
  buildings, CITADEL_MAX, citadelEffects, citadelLevels, dragonExpItems, dragonLair, draconicStones, gearSlots, gearStages, gloryBuildings, holystoneNotes, holystoneSets, runeExtras, runeSets, ESSENCE_POINTS_NOTE, runeInGame, gearInGame,
  totemEnergyTiers, totemSets, upgradeTable, buildingCosts,
} from '@/data/seed';
import type { CitadelLevel } from '@/types/game';
import { palette, space, troopColors, type } from '@/theme';
import { Accordion, Badge, Button, Stepper, Card, Chip, ChipRow, CollapsibleSection, ConfidenceNote, DetailView, ModeTabs, useDetailMode, DetailModeContext, NumberField, Row, Screen, SectionHeader, Stat, Table, TroopEmblem, haptic } from '@/components/ui';
import { citadelIsSet } from '@/components/domain/MyAccount';
import { useAppStore } from '@/store/useAppStore';
import { BUILDING_ID, fmt, fmtFull, planCitadel } from '@/lib/calculators';
import { RES_LABEL, costLine } from '@/components/domain/NextUpgrades';
import { formatDurationShort } from '@/lib/time';

const VIEWS = ['Citadel & Buildings', 'Equipment', 'Dragon & Glory'] as const;
type View_ = (typeof VIEWS)[number];

const relevant = (focus: TroopFocus, f: TroopFocus | string) => focus === 'All' || f === focus || f === 'All';

export default function ProgressionScreen() {
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState<View_>('Citadel & Buildings');
  useEffect(() => { if (params.view && (VIEWS as readonly string[]).includes(params.view)) setView(params.view as View_); }, [params.view]);
  const focus = useAppStore((s) => s.troopFocus);
  return (
    <Screen scrollTop sticky={<View style={{ backgroundColor: palette.bg }}><ChipRow>{VIEWS.map((v) => <Chip key={v} label={v} active={v === view} onPress={() => setView(v)} />)}</ChipRow></View>}>
      {focus !== 'All' ? (
        <Row style={{ marginTop: space.xs }}><TroopEmblem type={focus} size={16} /><Text style={type.caption}>Highlighting upgrades for {focus} mains</Text></Row>
      ) : null}
      {view === 'Citadel & Buildings' && <DetailView essential={<MyProgressCard />} advanced={<CitadelView />} advancedLabel="Citadel levels, building costs and what each building does" />}
      {view === 'Equipment' && (
        <>
          <Text style={[type.caption, { marginTop: space.sm }]}>Open a section and follow the three steps: enter your equipment, choose a target level, see what it needs.</Text>
          <EquipSection title="Gear" icon={Shield} kind="gear"><GearView focus={focus} /></EquipSection>
          <EquipSection title="Runes" icon={Gem} kind="rune"><RunesView focus={focus} /></EquipSection>
          <EquipSection title="Totems" icon={Feather} kind="totem"><TotemsView focus={focus} /></EquipSection>
          <EquipSection title="Holystones" icon={Sparkles} kind="holystone"><HolystonesView /></EquipSection>
        </>
      )}
      {view === 'Dragon & Glory' && <DetailView essential={<DragonView focus={focus} part="essential" />} advanced={<><DragonView focus={focus} part="advanced" /><GloryView focus={focus} /></>} advancedLabel="Draconic Stones, Lair cost cuts and Building Glory" />}
      <CodexAsk records={view === 'Equipment' ? ['gear', 'rune', 'totem', 'holystone'] : view === 'Dragon & Glory' ? ['dragon', 'glory'] : ['citadel', 'buildings']} />
    </Screen>
  );
}

/** Upgrade costs from the level after yours (set with the stepper) to the top. */
function CostTable({ rows, kind, about }: { rows: UpgradeCostRow[]; kind: string; unit?: string; about?: ReactNode }) {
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
  const base = ascendCosts[kind]?.start ?? 3;
  const stepStar = (k: string, d: 1 | -1) => { const n = { ...c.pieceStars }; const cur = n[k]; const v = cur === undefined ? (d > 0 ? base : undefined) : cur + d; if (v === undefined || v < base) delete n[k]; else n[k] = Math.min(8, v); haptic(); setCitadel({ pieceStars: n }); };
  const box = (k: string, label: string, item: string, stars = true) => { const v = c.pieceLevels?.[k]; const on = forTroop(kind, item, focus); const st = c.pieceStars?.[k]; return (
    <View style={{ flex: 1, minWidth: 0, opacity: on ? 1 : 0.4 }}>
    <TextInput value={v === undefined ? '' : String(v)} onChangeText={(t) => setPiece(k, t)} keyboardType="number-pad" placeholder="–" placeholderTextColor={palette.textMuted} accessibilityLabel={`${label} level`} selectTextOnFocus
      style={{ flex: 1, minWidth: 0, borderWidth: 1, borderColor: v !== undefined && v >= top ? palette.success : focus !== 'All' && on ? troopColors[focus] : palette.border, borderRadius: 8, paddingVertical: 8, color: palette.text, backgroundColor: palette.surface, textAlign: 'center', fontWeight: '600' }} />
    {stars ? <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
      <Pressable onPress={() => stepStar(k, -1)} accessibilityRole="button" accessibilityLabel={`${label}: one star less`} hitSlop={4} style={({ pressed }) => ({ minWidth: 34, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: pressed ? palette.modal : 'transparent' })}><Text style={[type.heading, { color: palette.textSecondary }]}>−</Text></Pressable>
      <Text style={[type.caption, { color: st ? palette.warning : palette.textMuted, fontWeight: st ? '700' : '400' }]} accessibilityLabel={`${label} stars: ${st ?? 'not set'}`}>{st ? `${st}★` : '★'}</Text>
      <Pressable onPress={() => stepStar(k, 1)} accessibilityRole="button" accessibilityLabel={`${label}: one star more`} hitSlop={4} style={({ pressed }) => ({ minWidth: 34, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: pressed ? palette.modal : 'transparent' })}><Text style={[type.heading, { color: palette.textSecondary }]}>+</Text></Pressable>
    </View> : null}
    </View>
  ); };
  const groups = PIECES[kind]!;
  const grid = groups.length === 1;
  const [dm, setDm] = useDetailMode();
  const [editing, setEditing] = useState(false);
  const levelGrid = (stars: boolean) => (
    grid ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {groups[0]!.items.map((i) => (
              <View key={i} style={{ width: '31%' }}>
                <Text style={[type.caption, { textAlign: 'center' }, focus !== 'All' && forTroop(kind, i, focus) ? { color: troopColors[focus], fontWeight: '700' } : null]} numberOfLines={1}>{i}</Text>
                <View style={{ flexDirection: 'row' }}>{box(pieceKey(kind, groups[0]!.group, i), i, i, stars)}</View>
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
                {g.items.map((i) => <View key={i} style={{ flex: 1, flexDirection: 'row' }}>{box(pieceKey(kind, g.group, i), `${g.group} ${i}`, i, stars)}</View>)}
              </View>
            ))}
          </>
        )
  );
  return (
    <DetailModeContext.Provider value={dm}>
    <>
      <FocusNext kind={kind} />
      <ModeTabs mode={dm} onChange={setDm} />
      <DetailView mode={dm} onModeChange={setDm}
        essential={<>
      <Card style={{ padding: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={type.heading}>1 · Your current equipment</Text>
          <Badge label={`${have.length}/${keys.length} entered`} color={have.length === keys.length ? palette.success : palette.warning} />
        </View>
        <Row style={{ marginTop: space.xs, gap: space.xs }}>
          <View style={{ flex: 1 }}><Button label="Scan screenshot" icon={ScanLine} onPress={() => router.push('/tools/scan-equipment')} /></View>
          {dm === 'essential' ? <View style={{ flex: 1 }}><Button variant="secondary" label={editing ? 'Done' : 'Edit levels'} icon={Pencil} onPress={() => { haptic(); setEditing(!editing); }} /></View> : null}
        </Row>
        <Text style={[type.caption, { marginTop: 4 }]}>{dm === 'essential' ? 'Scan your Lord Info screenshots, or type each level from Lord Info.' : 'Scan your Lord Info screenshots, or type each level in "Levels and stars" below.'}</Text>
        {editing && dm === 'essential' ? <View style={{ marginTop: space.sm }}>{levelGrid(false)}</View> : null}
      </Card>
      <Card style={{ padding: space.md }}>
        <Text style={type.heading}>2 · Choose your target level</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.xs }}>
          {[...new Set([15, 20, 25, max])].filter((x) => x <= max && x >= mine).sort((a, b) => a - b).map((x) => (
            <Chip key={x} label={x === max ? `Lv. ${x} (max)` : `Lv. ${x}`} active={top === x} onPress={() => { haptic(); setCitadel({ equipGoals: { ...c.equipGoals, [kind]: x } }); }} />
          ))}
        </View>
        <Stepper label="Exact level" value={top} min={mine} max={max} onChange={(n) => setCitadel({ equipGoals: { ...c.equipGoals, [kind]: n } })} />
      </Card>
      <Card style={{ padding: space.md }} accent={have.length && mine < top ? palette.gold : palette.success}>
        <Text style={type.heading}>3 · Your upgrade requirements</Text>
        {!have.length ? <Text style={type.caption}>Enter your levels in step 1 to see the cost.</Text> : mine >= top ? <Text style={[type.body, { color: palette.success }]}>Every piece you entered is at the target.</Text> : (
          <>
            <Text style={[type.caption, { marginTop: 4 }]}>{`Total to bring ${have.filter((v) => v < top).length} pieces up to Lv. ${top}`}</Text>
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
        </>}
        advanced={<>
      <Card style={{ padding: space.md }}>
        <Text style={type.heading}>Levels and stars</Text>
        <Text style={[type.caption, { marginBottom: space.sm }]}>{`Copy each level from Lord Info and use − / + under each one to set its stars (${base}★–8★). Leave locked ones blank.${focus !== 'All' && kind !== 'holystone' ? ` Pieces for ${focus} are highlighted${kind === 'rune' ? ' (Troop runes help every type)' : ''}.` : ''}`}</Text>
        {levelGrid(true)}
      </Card>
      {bands.length ? <CollapsibleSection title="Detailed upgrade breakdown" subtitle={`Lv. ${mine + 1}–${top}`}>
      {bands.map((band, i) => (
        <Accordion key={band[0]!.level} title={`Levels ${band[0]!.level}–${band[band.length - 1]!.level}`} subtitle={`Essence total ${fmtFull(band.reduce((s, r) => s + r.essence, 0))}`} initiallyOpen={i === 0}>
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
      </CollapsibleSection> : null}
      <CollapsibleSection title="Bulk editing and star promotion" subtitle="Change many pieces at once, star costs">
        <Text style={[type.caption, { marginBottom: 4 }]}>Change all at once</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <TextInput value={fill} onChangeText={setFill} keyboardType="number-pad" placeholder="Lv" placeholderTextColor={palette.textMuted} accessibilityLabel="Set all to level" style={{ width: 56, borderWidth: 1, borderColor: palette.border, borderRadius: 8, paddingVertical: 6, color: palette.text, backgroundColor: palette.surface, textAlign: 'center' }} />
          <Chip label="Set all" onPress={() => { const x = parseInt(fill, 10); if (!Number.isNaN(x)) bulk(() => x); }} />
          <Chip label="+1 all" onPress={() => bulk((_, v) => (v === undefined ? undefined : v + 1))} />
          <Chip label="−1 all" onPress={() => bulk((_, v) => (v === undefined ? undefined : v - 1))} />
          <Chip label="Clear" onPress={() => { bulk(() => undefined); const n = { ...c.pieceStars }; for (const k of keys) delete n[k]; setCitadel({ pieceStars: n }); }} />
        </View>
        <Text style={[type.caption, { marginTop: space.sm, marginBottom: 4 }]}>Set all stars</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {[2, 3, 4, 5, 6, 7, 8].filter((x) => x >= base).map((x) => (
            <Chip key={x} label={`${x}★`} onPress={() => { const n = { ...c.pieceStars }; for (const k of keys) n[k] = x; haptic(); setCitadel({ pieceStars: n }); }} />
          ))}
        </View>
        <Text style={[type.caption, { marginTop: space.md, marginBottom: 4 }]}>Star promotion (Spinel + Crystal per star)</Text>
        {[2, 3, 4, 5, 6, 7].filter((f) => f >= base).map((f) => { const st = ascendCosts[kind]?.steps[f]; const mineN = keys.filter((k) => c.pieceStars?.[k] === f).length; return (
          <Text key={f} style={[type.body, { color: st ? palette.text : palette.textMuted }]}>{`${f}★ → ${f + 1}★: ${st ? `${st.spinel.toLocaleString()} Spinel${st.crystal ? ` + ${st.crystal} Crystal` : ''}` : 'not known yet'}${mineN ? `  · ${mineN} of yours` : ''}`}</Text>
        ); })}
        <Chip label="Build the Codex" onPress={() => router.push('/tools/build-the-codex')} />
      </CollapsibleSection>
      {about ? <CollapsibleSection title="Data sources and assumptions" initiallyOpen={false}>{about}</CollapsibleSection> : null}
        </>}
      />
      <ConfidenceNote confidence="estimate" />
    </>
    </DetailModeContext.Provider>
  );
}

/** Suggests which piece to raise next for the chosen troop type. */
function FocusNext({ kind }: { kind: string }) {
  const focus = useAppStore((s) => s.troopFocus);
  const c = useAppStore((s) => s.citadel);
  const { pick, why, rule } = pickFocus(kind, c.pieceLevels, c.pieceStars, focus);
  return (
    <Card style={{ padding: space.md }}>
      <Text style={type.heading}>Focus next</Text>
      {pick ? <Text style={[type.body, { marginTop: 4, color: focus !== 'All' ? troopColors[focus] : palette.text, fontWeight: '700' }]}>{`${pick.name} (+${pick.lv}${pick.st ? `, ${pick.st}★` : ''}) · ${why}`}</Text>
        : focus !== 'All' ? <Text style={[type.body, { marginTop: 4 }]}>Enter your levels below to get a suggestion.</Text> : null}
      <Text style={[type.caption, { marginTop: 4 }]}>{rule}</Text>
    </Card>
  );
}
/** Levels of the pieces that boost the chosen troop type. */
function trackedFor(kind: string, levels: Record<string, number> | undefined, focus: TroopFocus) {
  return PIECES[kind]!.flatMap((g) => g.items.filter((i) => forTroop(kind, i, focus)).map((i) => levels?.[pieceKey(kind, g.group, i)])).filter((v): v is number => v !== undefined);
}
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


function EquipSection({ title, icon, kind, children }: { title: string; icon: typeof Shield; kind: string; children: ReactNode }) {
  return <CollapsibleSection title={title} icon={icon} subtitle={useEquipLine(kind)} initiallyOpen={false}>{children}</CollapsibleSection>;
}

/** Collapsed-section subtitle: lowest level → goal and what the gap costs (for your troop type when one is picked). */
function useEquipLine(kind: string) {
  const c = useAppStore((s) => s.citadel);
  const focus = useAppStore((s) => s.troopFocus);
  const rows = upgradeTable(kind as 'gear');
  const max = rows.length ? rows[rows.length - 1]!.level : 0;
  const have = trackedLevels(kind, c.pieceLevels);
  if (!have.length) return 'Tap to enter your levels';
  const low = Math.min(...have);
  const goal = Math.max(low, Math.min(max, c.equipGoals?.[kind] ?? max));
  if (low >= goal) return `Lowest Lv. ${low} · goal Lv. ${goal} reached`;
  const mine = focus !== 'All' && kind !== 'holystone' ? trackedFor(kind, c.pieceLevels, focus) : have;
  return `Lowest Lv. ${low} → ${goal} · ${fmt(gapCost(rows, mine, goal).essence)} Essence${mine !== have ? ` (${focus})` : ''}`;
}

/** Your Citadel level, the next upgrade's requirements and what you're short of (uses the Citadel Planner inputs). */
function MyProgressCard() {
  const c = useAppStore((s) => s.citadel);
  const levels = c.buildingLevels ?? {};
  const next = citadelLevels.find((l) => l.level === c.from + 1);
  const eff = useEffectiveBuild().bonuses;
  const plan = useMemo(() => (next ? planCitadel(citadelLevels, c.from, c.from + 1, c.owned, eff) : null), [c, next, eff]);
  const short = plan ? (Object.entries(plan.deficit) as [string, number][]).filter(([, v]) => v > 0) : [];
  const haveOwned = Object.values(c.owned).some((v) => (v ?? 0) > 0);
  // Readiness for Citadel from → goal, as a plain status: buildings met, and resources only if the player entered
  // what they own. No combined percentage: plenty of one resource must never hide a shortage of another.
  const ready = useMemo(() => {
    if (c.to <= c.from) return null;
    const p = planCitadel(citadelLevels, c.from, c.to, c.owned, eff);
    const missing = (Object.entries(p.deficit) as [string, number][]).filter(([, v]) => v > 0);
    const req = new Map<string, number>();
    for (const l of citadelLevels) if (l.level > c.from && l.level <= c.to) for (const r of l.requires) { const id = BUILDING_ID[r.building]; if (id) req.set(id, Math.max(req.get(id) ?? 0, r.level)); }
    const known = [...req].every(([id]) => levels[id] !== undefined);
    const met = [...req].filter(([id, lv]) => (levels[id] ?? 0) >= lv).length;
    const bldOk = met === req.size;
    const status = (!bldOk && known) || (haveOwned && missing.length) ? 'not' : bldOk && known && haveOwned ? 'ready' : 'unknown';
    return { status, met, total: req.size, missing };
  }, [c, levels, haveOwned, eff]);
  const isSet = citadelIsSet(c);
  return (
    <Card accent={palette.success}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <View>
          <Text style={type.caption}>Your Citadel</Text>
          <Text style={[type.title, { color: isSet ? palette.success : palette.warning }]}>{!isSet ? 'Level not set' : next ? `Lv. ${c.from} → ${next.level}` : `Lv. ${c.from}`}</Text>
        </View>
        {isSet ? <Text style={type.caption}>{`Goal Lv. ${c.to}`}</Text> : null}
      </Row>
      {!isSet ? (
        <View style={{ marginTop: space.sm }}>
          <Text style={type.bodySecondary}>Set your Citadel level so costs and requirements match your castle. The numbers below use Lv. 15 as an example until then.</Text>
          <View style={{ marginTop: space.sm }}><Button compact label="Set your Citadel level" onPress={() => router.push('/tools/buildings')} /></View>
        </View>
      ) : ready ? (
        <View style={{ marginTop: space.xs }}>
          <Text style={[type.body, { fontWeight: '700', color: ready.status === 'ready' ? palette.success : ready.status === 'not' ? palette.warning : palette.textSecondary }]}>
            {ready.status === 'ready' ? `Ready for Lv. ${c.to}` : ready.status === 'not' ? `Not ready for Lv. ${c.to} yet` : `Ready for Lv. ${c.to}? Not known yet`}
          </Text>
          <Text style={[type.caption, { marginTop: 2 }]}>
            {[ready.total ? `Buildings ${ready.met}/${ready.total} met` : 'No building requirements', haveOwned ? (ready.missing.length ? `Missing ${ready.missing.map(([k, v]) => `${fmt(v)} ${RES_LABEL[k] ?? k}`).join(' · ')}` : 'All materials covered') : 'Materials not entered'].join(' · ')}
          </Text>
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
  const eff = useEffectiveBuild();
  const [mode, setMode] = useState<'mine' | 'base'>('mine');
  const boosted = (l: CitadelLevel) => {
    if (mode === 'base') return { cost: l.cost as unknown as Record<string, number>, seconds: l.baseSeconds };
    const p = planCitadel([l], l.level - 1, l.level, {}, eff.bonuses);
    return { cost: p.totals as Record<string, number>, seconds: l.baseSeconds === null ? null : p.netSeconds };
  };
  const speedPct = Math.round(eff.speed.total * 10) / 10;
  const cut = Math.max(0, ...Object.values(eff.cost.byResource ?? {}));
  const flat = Object.values(eff.flat).some(Boolean);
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
  const c = useAppStore((s) => s.citadel);
  const myLevel = c.from;
  const { boosted, toggle } = useBoosted();
  const [all, setAll] = useState(false);
  const goal = Math.max(myLevel + 1, c.to);
  const list = citadelLevels.filter((l) => l.level > myLevel && (all || l.level <= goal));
  return (
    <>
      <Text style={type.caption}>Set your Citadel in the Planner and your buildings in My Buildings. Everything below then starts from where you are.</Text>
      <CollapsibleSection title="Citadel levels" icon={Castle} subtitle={myLevel >= CITADEL_MAX ? 'Maxed' : `Lv. ${myLevel + 1}–${all ? CITADEL_MAX : goal}: what each level needs, costs and unlocks`} advanced>
        {toggle}
        {list.map((l) => (
          <Accordion key={l.level} title={`Citadel ${l.level}${l.level === myLevel + 1 ? ' · next' : ''}`} subtitle={[l.unlocks.length ? `Unlocks ${l.unlocks.join(', ')}` : null, (() => { const x = boosted(l).seconds; return x ? formatDurationShort(x) : null; })()].filter(Boolean).join(' · ') || undefined} accent={l.unlocks.length ? palette.gold : undefined}>
            {l.requires.length ? <Text style={type.body}>{`Needs ${l.requires.map((r) => `${r.building} Lv. ${r.level}`).join(', ')}`}</Text> : null}
            {(() => { const x = boosted(l); return x.cost && Object.values(x.cost).some(Boolean) ? <Text style={[type.body, { marginTop: 4 }]}>{`Costs ${costLine(x.cost)}`}</Text> : <Text style={[type.caption, { marginTop: 4 }]}>Cost not recorded yet.</Text>; })()}
            {citadelEffects[l.level] ? <Text style={[type.caption, { marginTop: 4 }]}>{`Gives Troop Cap ${fmt(citadelEffects[l.level]!.troopCap)} · Medical Tent ${fmt(citadelEffects[l.level]!.tentCap)} · Power ${fmt(citadelEffects[l.level]!.power)}`}</Text> : null}
          </Accordion>
        ))}
        {goal < CITADEL_MAX ? <Chip label={all ? `Only up to my goal (Lv. ${goal})` : `Show all to Lv. ${CITADEL_MAX}`} onPress={() => setAll(!all)} /> : null}
      </CollapsibleSection>
      <BuildingCosts boosted={boosted} toggle={toggle} />
      <CollapsibleSection title="What each building does" advanced>
        {buildings.map((b) => (
          <View key={b.id} style={{ marginBottom: space.sm }}>
            <Text style={type.body}><Text style={{ fontWeight: '700' }}>{b.name}</Text>{`  ·  from Citadel ${b.unlockCitadel}`}</Text>
            <Text style={type.caption}>{b.purpose}{b.gloryStat ? ` Glory: ${b.gloryStat}.` : ''}</Text>
          </View>
        ))}
      </CollapsibleSection>
      <ConfidenceNote confidence="community" />
    </>
  );
}

/** Per-building upgrade costs from the wiki, shown with or without the player's boosts. */
function BuildingCosts({ boosted, toggle }: { boosted: (l: CitadelLevel) => { cost: Record<string, number>; seconds: number | null }; toggle: ReactNode }) {
  const list = buildings.filter((b) => buildingCosts[b.id]?.length);
  const [id, setId] = useState(list[0]?.id ?? '');
  const mine = useAppStore((s) => s.citadel.buildingLevels?.[id]);
  const [more, setMore] = useState(false);
  const left = (buildingCosts[id] ?? []).filter((r) => mine === undefined || r.level > mine);
  const rows = more ? left : left.slice(0, 10);
  const asLevel = (r: (typeof rows)[number]): CitadelLevel => ({ level: r.level, requires: [], cost: { food: 0, wood: 0, stone: 0, iron: 0, ...r.cost }, baseSeconds: r.seconds, unlocks: [], confidence: 'community' });
  return (
    <CollapsibleSection title="Building levels" subtitle="Pick a building to see what its next levels need and cost" advanced>
      <ChipRow>{list.map((b) => <Chip key={b.id} label={b.name} active={b.id === id} onPress={() => { setId(b.id); setMore(false); }} />)}</ChipRow>
      {toggle}
      <Text style={[type.caption, { marginVertical: space.sm }]}>{mine !== undefined ? `Your level: ${mine} (from My Buildings).` : 'Set this building in My Buildings to skip the levels you have.'}</Text>
      {rows.map((r) => { const x = boosted(asLevel(r)); return (
        <Accordion key={`${id}-${r.level}`} title={`Lv. ${r.level}`} subtitle={x.seconds === null ? undefined : formatDurationShort(x.seconds)}>
          {r.requires ? <Text style={type.body}>{`Needs ${r.requires.replace(/,\s*/g, ', ')}`}</Text> : null}
          <Text style={[type.body, { marginTop: 4 }]}>{`Costs ${costLine(x.cost)}`}</Text>
        </Accordion>
      ); })}
      {left.length > 10 ? <Chip label={more ? 'Show fewer' : `Show all ${left.length} levels`} onPress={() => setMore(!more)} /> : null}
      {!left.length ? <Text style={[type.body, { color: palette.success }]}>Maxed.</Text> : null}
    </CollapsibleSection>
  );
}

function GearView({ focus }: { focus: TroopFocus }) {
  const rows = useMemo(() => upgradeTable('gear'), []);
  return (
    <CostTable rows={rows} kind="gear" about={(
      <>
        <Text style={[type.caption, { marginBottom: 4 }]}>Each slot gives ATK to one troop type and DEF / HP to another.</Text>
        <Table rows={gearSlots} columns={[
          { key: 's', title: 'Slot', render: (r) => r.slot },
          { key: 'a', title: 'ATK', render: (r) => r.attack, color: (r) => (r.attack === focus ? troopColors[focus as Exclude<TroopFocus, 'All'>] : undefined) },
          { key: 'd', title: 'DEF / HP', render: (r) => r.defense, color: (r) => (r.defense === focus ? troopColors[focus as Exclude<TroopFocus, 'All'>] : undefined) },
        ]} />
        <Text style={[type.caption, { marginTop: space.sm }]}>Each slot helps two troop types, so each type has 4 slots that help it. Gear comes from the Alliance shop, VIP levels and packs.</Text>
        <Text style={[type.caption, { marginTop: 4 }]}>{ESSENCE_POINTS_NOTE}</Text>
        {gearInGame.map((t) => <Text key={t} style={[type.caption, { marginTop: 4 }]}>{t}</Text>)}
        {gearStages.map((g) => <Text key={g.name} style={[type.caption, { marginTop: 4 }]}><Text style={{ fontWeight: '700', color: palette.text }}>{g.name}</Text>{` (${g.material}): ${g.description}`}</Text>)}
      </>
    )} />
  );
}

function RunesView({ focus }: { focus: TroopFocus }) {
  const rows = useMemo(() => upgradeTable('rune'), []);
  return (
    <CostTable rows={rows} kind="rune" about={(
      <>
        {runeSets.map((r) => <Text key={r.name} style={[type.body, { marginBottom: 2, opacity: relevant(focus, r.focus) ? 1 : 0.5 }]}>{`${r.name} rune → ${r.focus === 'All' ? 'every troop type' : r.focus}`}</Text>)}
        <Text style={[type.caption, { marginTop: space.sm }]}>6 sets of 4 runes. Unlocks at Weapon Forge Lv. 8; Troop runes at Lv. 15.</Text>
        <Text style={[type.caption, { marginTop: 4 }]}>{ESSENCE_POINTS_NOTE}</Text>
        {runeInGame.map((t) => <Text key={t} style={[type.caption, { marginTop: 4 }]}>{t}</Text>)}
      </>
    )} />
  );
}

function TotemsView(_: { focus: TroopFocus }) {
  const rows = useMemo(() => upgradeTable('totem'), []);
  return (
    <CostTable rows={rows} kind="totem" about={(
      <>
        <Text style={type.body}>Bear → Infantry · Eagle → Archer · Wolf → Cavalry</Text>
        <Text style={[type.caption, { marginTop: 4 }]}>{`Sets unlock at Weapon Forge Lv. ${totemSets.map((t) => t.forgeLevel).join(', ')} (Sets ${totemSets.map((t) => t.set).join(', ')}).`}</Text>
        <Text style={[type.caption, { marginTop: 4 }]}>{ESSENCE_POINTS_NOTE}</Text>
        {totemEnergyTiers.map((t) => <Text key={t} style={[type.caption, { marginTop: 4 }]}>{t}</Text>)}
      </>
    )} />
  );
}

function HolystonesView() {
  const rows = useMemo(() => upgradeTable('holystone'), []);
  return (
    <CostTable rows={rows} kind="holystone" about={(
      <>
        <Text style={type.body}>Each set has Strength, Eternal and Life holystones.</Text>
        <Text style={[type.caption, { marginTop: 4 }]}>{`Sets unlock at Weapon Forge Lv. ${holystoneSets.map((h) => h.forgeLevel).join(', ')} (Sets ${holystoneSets.map((h) => h.set).join(', ')}).`}</Text>
        {holystoneNotes.map((n) => <Text key={n} style={[type.caption, { marginTop: 4 }]}>{n}</Text>)}
      </>
    )} />
  );
}

function DragonView({ focus, part }: { focus: TroopFocus; part: 'essential' | 'advanced' }) {
  const lair = useAppStore((s) => s.citadel.buildingLevels?.['dragon-lair']);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const total = dragonExpItems.reduce((s, i) => s + (counts[i.name] ?? 0) * i.exp, 0);
  const lairRows = dragonLair.filter((r) => r.level >= (lair ?? 1));
  const lairRow = lair ? dragonLair.find((r) => r.level === lair) : undefined;
  const citadel = useAppStore((s) => s.citadel.from);
  if (part === 'essential') return (
    <>
      <Card accent={palette.cyan} style={{ marginTop: space.sm }}>
        <Text style={type.heading}>What do I need to know?</Text>
        <Text style={[type.body, { marginTop: 4 }]}>{lairRow ? `Your Dragon Lair (Lv. ${lair}) cuts build costs by ${lairRow.militaryReduction.toFixed(1)}% for military and ${lairRow.civilReduction.toFixed(1)}% for civil buildings.` : 'Your Dragon Lair cuts build costs. Set its level in My Buildings to see by how much.'}</Text>
        <Text style={[type.body, { marginTop: 4 }]}>{`Draconic Stones unlock at Dragon Lv. ${[...new Set(draconicStones.map((d) => d.dragonLevel))].join(', ')}. Building Glory starts once your Citadel and the building are Lv. 15${citadel ? (citadel >= 15 ? ' (your Citadel is there).' : ` (your Citadel is Lv. ${citadel}).`) : '.'}`}</Text>
        <Text style={[type.heading, { marginTop: space.md }]}>What should I do?</Text>
        <Text style={[type.body, { marginTop: 4 }]}>Count your Holy Water and dragon shards in the calculator below to see how much Dragon EXP they give.</Text>
        {!lair ? <View style={{ marginTop: space.sm }}><Button compact variant="secondary" icon={Castle} label="Set my Dragon Lair" onPress={() => router.push('/tools/buildings')} /></View> : null}
      </Card>
      <CollapsibleSection title="Dragon EXP calculator" subtitle={total ? `${fmtFull(total)} EXP from your items` : 'Enter your Holy Water and shards'} initiallyOpen={false}>
        {dragonExpItems.map((i) => (
          <Row key={i.name} style={{ marginBottom: space.sm }}>
            <View style={{ flex: 1 }}><Text style={type.body}>{i.name}</Text><Text style={type.caption}>{`${fmtFull(i.exp)} EXP each`}</Text></View>
            <NumberField value={counts[i.name] ?? 0} onChange={(n) => setCounts({ ...counts, [i.name]: n })} width={100} />
          </Row>
        ))}
        <Stat label="Total Dragon EXP" value={fmtFull(total)} color={palette.cyan} />
      </CollapsibleSection>
    </>
  );
  return (
    <>
      <CollapsibleSection title="Draconic Stones" subtitle="Unlock at Dragon Lv. 30, 40 and 50" advanced>
        {draconicStones.map((d) => (
          <View key={d.name} style={{ marginBottom: space.sm, opacity: relevant(focus, d.focus) ? 1 : 0.45 }}>
            <Text style={[type.body, { fontWeight: '700', color: focus !== 'All' && d.focus === focus ? troopColors[focus] : palette.text }]}>{`${d.name}  ·  Dragon Lv. ${d.dragonLevel}`}</Text>
            <Text style={type.caption}>{d.effect}</Text>
          </View>
        ))}
      </CollapsibleSection>
      <CollapsibleSection title="Dragon Lair cost cuts" subtitle={lair ? `Your Lair Lv. ${lair}: −${dragonLair.find((r) => r.level === lair)?.militaryReduction.toFixed(1) ?? '?'}% military · −${dragonLair.find((r) => r.level === lair)?.civilReduction.toFixed(1) ?? '?'}% civil` : 'Set your Lair in My Buildings'} advanced>
        <Text style={[type.caption, { marginBottom: 4 }]}>Each Lair level cuts build costs a little more. Values per level are not checked in-game yet.</Text>
        <Table rows={lairRows} columns={[
          { key: 'l', title: 'Lair Lv', render: (r) => (r.level === lair ? `${r.level} (you)` : String(r.level)) },
          { key: 'm', title: 'Military', align: 'right', render: (r) => `−${r.militaryReduction.toFixed(1)}%` },
          { key: 'c', title: 'Civil', align: 'right', render: (r) => `−${r.civilReduction.toFixed(1)}%` },
        ]} />
      </CollapsibleSection>
    </>
  );
}

function GloryView({ focus }: { focus: TroopFocus }) {
  const rows = [...gloryBuildings].sort((a, b) => Number(relevant(focus, b.focus) && b.focus !== 'All') - Number(relevant(focus, a.focus) && a.focus !== 'All'));
  return (
    <CollapsibleSection title="Building Glory" subtitle="Troop stats from buildings once Citadel and the building are Lv. 15" advanced>
      <Text style={[type.caption, { marginBottom: 4 }]}>Glory levels use Marks of Glory.{focus !== 'All' ? ` ${focus} buildings are listed first.` : ''}</Text>
      <Table rows={rows} columns={[
        { key: 'b', title: 'Building', render: (g) => g.building },
        { key: 's', title: 'Glory stat', render: (g) => (g.verified === false ? (g.stat === 'Not known' ? 'Not known yet' : `${g.stat} (not checked in-game)`) : g.stat), color: (g) => (g.verified === false ? palette.textMuted : focus !== 'All' && g.focus === focus ? troopColors[focus] : undefined) },
      ]} />
    </CollapsibleSection>
  );
}
