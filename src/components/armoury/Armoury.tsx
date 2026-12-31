/**
 * THE ROYAL ARMOURY — Inspect. Plan. Upgrade.
 * Overview, Gear, Runes, Totems, Holystones, Draconic Stones and the Upgrade Planner. Reads and writes the existing equipment
 * keys (citadel.pieceLevels / pieceStars / equipGoals) and troopFocus; the original detailed calculators are
 * kept in full under "Detailed calculations" on every category page.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Boxes, Calculator, ChevronRight, LayoutGrid, ListChecks, Pencil, ScanLine, Table2, Undo2 } from 'lucide-react-native';
import { SpotArt } from '@/components/domain/SpotArt';
import { CODEX_SPOT } from '@/components/domain/codexArt';
import { palette, radius, space, tint, troopColors, type } from '@/theme';
import { BottomSheet, Badge, Button, Card, Chip, CollapsibleSection, TroopEmblem, haptic, hapticSuccess } from '@/components/ui';
import { RelatedGuides } from '@/components/library/RelatedGuides';
import { useAppStore } from '@/store/useAppStore';
import { useWebLayout } from '@/lib/layout';
import {
  ALL_PIECES, ARMOURY_SECTIONS, GEAR_LAYOUT, KINDS, KIND_LABEL, KIND_ROOM, PIECE_BY_KEY, bulkLevels, candidates, categorySummary, dataTop, groupsOf, isRelevant, itemsOf,
  overview, pieceState, piecesOf, recommendations, scopeNeed, targetFor, materialName,
  type ArmourySection, type EquipKind, type Piece,
} from '@/lib/armoury';
import { RUNE_NAMES } from '@/lib/equipFocus';
import { ArmouryBanner, KindEmblem, PieceArt } from './art';
import { Inspector } from './Inspector';
import { DraconicStonesPage } from './Draconic';
import { LordInfo } from './LordInfo';
import { Inventory, PlannerPage, type PlannerTab } from './Planner';
import { ArmHeading, EventOpportunities, LevelBox, MaterialCards, PieceTile, Progress, StarControl, troopTint, useActivePlan, useEquip, useNum } from './parts';
import type { TroopFocus } from '@/types/game';

const SECTION_LABEL: Record<ArmourySection, string> = { overview: 'Overview', gear: 'Gear', rune: 'Runes', totem: 'Totems', holystone: 'Holystones', draconic: 'Draconic Stones', planner: 'Upgrade Planner' };
const scan = (kind?: EquipKind) => router.push((kind ? `/tools/scan-equipment?kind=${kind}` : '/tools/scan-equipment') as never);

export function RoyalArmoury({ detailed, initial, gearSet }: { detailed: (kind: EquipKind) => ReactNode; initial?: string; /** Gear set to open on: build, tech or train. */ gearSet?: string }) {
  const prefs = useAppStore((s) => s.armouryPrefs);
  const setPrefs = useAppStore((s) => s.setArmouryPrefs);
  const layout = useWebLayout();
  const wide = layout === 'wide' || layout === 'compact';
  const saved: ArmourySection = (ARMOURY_SECTIONS as readonly string[]).includes(prefs?.section ?? '') ? (prefs!.section as ArmourySection) : 'gear';
  // Opens on Lord Info: the equipment tab used last, or Gear. Overview and the planner show once chosen here or by a link.
  const [chosen, setChosen] = useState(!!initial && (ARMOURY_SECTIONS as readonly string[]).includes(initial));
  const section: ArmourySection = !chosen && (saved === 'overview' || saved === 'planner') ? 'gear' : saved;
  useEffect(() => { if (initial && (ARMOURY_SECTIONS as readonly string[]).includes(initial)) setPrefs({ section: initial }); }, [initial]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (s: ArmourySection) => { haptic(); setChosen(true); setPrefs({ section: s }); };
  const [ptab, setPtab] = useState<PlannerTab>('plan');
  const [lordPiece, setLordPiece] = useState<string | null>(null);
  const lord = section === 'overview' || section === 'planner' ? null : section;
  const focus = useAppStore((s) => s.troopFocus);
  const body = (
    <>
      {section === 'overview' ? <Overview go={go} wide={wide} /> : null}
      {section === 'planner' ? <PlannerPage focus={focus} wide={wide} tab={ptab} setTab={setPtab} /> : null}
      {lord ? (
        <>
          <LordInfo section={lord} go={go} onPiece={setLordPiece} gearSet={gearSet} />
          <InspectorSheet open={lordPiece} onClose={() => setLordPiece(null)} order={lord === 'draconic' ? [] : piecesOf(lord).map((p) => p.key)} onSelect={setLordPiece} />
          <View style={{ marginTop: space.md }}>
            <CollapsibleSection title={lord === 'draconic' ? 'All stones and wiki numbers' : 'Levels, costs and planning'} subtitle={lord === 'draconic' ? 'Edit every stone in one list, with stats and costs' : 'Quick edit, targets, materials and detailed calculations'} icon={ListChecks} id={`armoury.lord.${lord}`} initiallyOpen={false}>
              {lord === 'draconic' ? <DraconicStonesPage wide={layout === 'wide'} /> : <CategoryPage kind={lord} wide={layout === 'wide'} detailed={detailed} />}
            </CollapsibleSection>
          </View>
        </>
      ) : null}
    </>
  );
  return (
    <View>
      {lord ? null : <Header section={section} />}
      {wide ? (
        <View style={{ flexDirection: 'row', gap: space.lg, alignItems: 'flex-start', marginTop: space.sm }}>
          <SideNav section={section} go={go} openInventory={() => { setPtab('inventory'); go('planner'); }} openSaved={() => { setPtab('saved'); go('planner'); }} />
          <View style={{ flex: 1, minWidth: 0 }}>{body}</View>
        </View>
      ) : (
        <>
          {lord ? null : <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: space.sm }}>
            {ARMOURY_SECTIONS.map((s) => <Chip key={s} label={SECTION_LABEL[s]} active={section === s} color={palette.amethyst} onPress={() => go(s)} />)}
          </ScrollView>}
          {body}
        </>
      )}
    </View>
  );
}

function Header({ section }: { section: ArmourySection }) {
  const focus = useAppStore((s) => s.troopFocus);
  const profile = useAppStore((s) => s.profiles.find((p) => p.id === s.activeProfile)?.name);
  const multi = useAppStore((s) => s.profiles.length > 1);
  const e = useEquip();
  const o = overview(e);
  const kind = (KINDS as string[]).includes(section) ? (section as EquipKind) : undefined;
  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: palette.amethystLine, marginTop: space.sm }}>
      <ArmouryBanner height={120} />
      <View style={{ padding: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, flexWrap: 'wrap' }}>
          <View style={{ flex: 1, minWidth: 200 }}>
            <Text style={[type.title, { color: palette.gold, fontFamily: 'Cinzel_700Bold', fontSize: 24 }]} accessibilityRole="header">The Royal Armoury</Text>
            <Text style={[type.caption, { color: palette.amethyst, fontStyle: 'italic' }]}>Inspect. Plan. Upgrade.</Text>
            <Text style={[type.caption, { color: palette.text, marginTop: 4 }]}>{`${o.entered} of ${o.total} pieces entered${multi && profile ? ` · ${profile}` : ''}`}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            <SpotArt source={CODEX_SPOT.royalArmoury} size={64} bg={palette.bg} minWindow={700} />
            <Button compact icon={ScanLine} label="Scan equipment" onPress={() => scan(kind)} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: space.xs, alignItems: 'center' }} accessible accessibilityLabel={`Troop focus: ${focus}. Change it with the troop bar at the top of the screen.`}>
          {focus !== 'All' ? <TroopEmblem type={focus} size={16} /> : null}
          <Text style={[type.caption, { color: troopTint(focus), fontWeight: '700' }]}>{focus === 'All' ? 'Troop focus: all types (pick one in the troop bar above for suggestions)' : `Troop focus: ${focus} · relevant pieces are highlighted`}</Text>
        </View>
      </View>
    </View>
  );
}

function SideNav({ section, go, openInventory, openSaved: setPtabSaved }: { section: ArmourySection; go: (s: ArmourySection) => void; openInventory: () => void; openSaved: () => void }) {
  const e = useEquip();
  const plans = useAppStore((s) => s.armouryPlans);
  const plan = useActivePlan();
  return (
    <View style={{ width: 220, gap: 4 }}>
      {ARMOURY_SECTIONS.map((s) => {
        const on = s === section;
        const k = (KINDS as string[]).includes(s) ? (s as EquipKind) : undefined;
        const sum = k ? piecesOf(k).filter((p) => e.levels?.[p.key] !== undefined).length : undefined;
        return (
          <Pressable key={s} onPress={() => go(s)} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={({ hovered }: { hovered?: boolean }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: radius.md, borderWidth: 1, borderColor: on ? palette.amethystLine : 'transparent', backgroundColor: on ? palette.amethystDim : hovered ? palette.surface : 'transparent' })}>
            {k ? <KindEmblem kind={k} size={28} /> : s === 'planner' ? <Calculator size={20} color={palette.amethyst} /> : <LayoutGrid size={20} color={palette.amethyst} />}
            <Text style={[type.body, { flex: 1, fontWeight: on ? '700' : '500', color: on ? palette.text : palette.textSecondary }]}>{SECTION_LABEL[s]}</Text>
            {k ? <Text style={[type.caption, { fontSize: 11 }]} noTranslate>{`${sum}/${piecesOf(k).length}`}</Text> : null}
          </Pressable>
        );
      })}
      <View style={{ height: 1, backgroundColor: palette.border, marginVertical: space.sm }} />
      <Text style={[type.caption, { color: palette.amethyst, fontWeight: '800', letterSpacing: 0.6 }]}>SAVED PLANS</Text>
      {plans?.plans.filter((p) => !p.archived).slice(0, 6).map((p) => <Text key={p.id} style={[type.caption, { color: p.id === plan?.id ? palette.text : palette.textSecondary }]} numberOfLines={1}>{`${p.id === plan?.id ? '★ ' : ''}${p.name}`}</Text>)}
      {!plans?.plans.length ? <Text style={type.caption}>None yet</Text> : null}
      <Pressable onPress={() => { setPtabSaved(); }}><Text style={[type.caption, { color: palette.cyan }]}>Open saved plans</Text></Pressable>
      <View style={{ height: 1, backgroundColor: palette.border, marginVertical: space.sm }} />
      <Pressable onPress={() => scan()}><Text style={[type.caption, { color: palette.cyan }]}>Scan equipment</Text></Pressable>
      <Pressable onPress={openInventory}><Text style={[type.caption, { color: palette.cyan }]}>Material inventory</Text></Pressable>
    </View>
  );
}

// ---------------------------------------------------------------- Overview

function Overview({ go, wide }: { go: (s: ArmourySection) => void; wide: boolean }) {
  const e = useEquip();
  const focus = useAppStore((s) => s.troopFocus);
  const plan = useActivePlan();
  const o = overview(e);
  const sums = useMemo(() => KINDS.map((k) => categorySummary(k, e, focus, plan)), [e, focus, plan]);
  const recs = useMemo(() => recommendations(e, focus), [e, focus]);
  const scopeKeys = plan ? Object.keys(plan.targets) : ALL_PIECES.filter((p) => isRelevant(p, focus)).map((p) => p.key);
  const need = useMemo(() => scopeNeed(scopeKeys, e, plan), [scopeKeys.join(','), e, plan]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState<string | null>(null);
  const n = useNum();
  if (!o.entered) {
    return (
      <Card style={{ padding: space.lg, marginTop: space.md, alignItems: 'center' }} accent={palette.amethyst}>
        <Text style={[type.title, { color: palette.gold, fontFamily: 'Cinzel_700Bold', textAlign: 'center' }]}>Welcome to the Royal Armoury</Text>
        <Text style={[type.bodySecondary, { textAlign: 'center', marginTop: 4, maxWidth: 460 }]}>Add your equipment to discover upgrade priorities and calculate the materials needed for your next goal.</Text>
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Button icon={ScanLine} label="Scan equipment" onPress={() => scan()} />
          <Button variant="secondary" icon={Pencil} label="Enter manually" onPress={() => go('gear')} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.lg, justifyContent: 'center' }}>
          {KINDS.map((k) => <Pressable key={k} onPress={() => go(k)} style={{ alignItems: 'center', width: 90 }}><KindEmblem kind={k} size={48} /><Text style={[type.caption, { marginTop: 4 }]}>{`${KIND_LABEL[k]} · ${piecesOf(k).length}`}</Text></Pressable>)}
        </View>
      </Card>
    );
  }
  const right = (
    <View style={{ gap: space.md }}>
      <Card style={{ padding: space.md }} accent={palette.amethyst}>
        <Text style={type.heading}>{plan ? `Active plan · ${plan.name}` : 'No active plan'}</Text>
        <Text style={[type.caption, { marginBottom: space.sm }]}>{plan ? 'Remaining requirements from your current levels.' : `Totals for ${focus === 'All' ? 'every' : `every ${focus}-relevant`} entered piece up to its category goal. Save a plan in the Upgrade Planner to track a specific goal.`}</Text>
        <MaterialCards bill={need.bill} unknownCosts={need.unknownCosts} estimate={need.estimate} scope={plan ? `plan · ${Object.keys(plan.targets).length} pieces` : focus === 'All' ? 'all equipment to category goals' : `${focus} focus to category goals`} />
        <View style={{ flexDirection: 'row', gap: 6, marginTop: space.sm }}><Button compact variant="ghost" icon={Calculator} label="Upgrade Planner" onPress={() => go('planner')} /></View>
      </Card>
    </View>
  );
  const missing = sums.filter((s) => s.entered < s.total);
  return (
    <View>
      <Card style={{ padding: space.md, marginTop: space.md }}>
        <Text style={type.heading}>Equipment tracking</Text>
        <Progress label="Information entered (pieces with a level ÷ all pieces)" value={o.entered} total={o.total} color={palette.cyan} />
        <Progress label="Pieces meeting their target (entered pieces only)" value={sums.reduce((t, s) => t + s.meeting, 0)} total={o.total} color={palette.success}
          note={`${o.total - o.entered} piece${o.total - o.entered === 1 ? ' is' : 's are'} not entered and not counted as any level. Reaching a target is not the same as the game's maximum, which the app does not know.`} />
      </Card>

      <ArmHeading>Your equipment</ArmHeading>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {sums.map((s) => <CategoryCard key={s.kind} s={s} onPress={() => go(s.kind)} onPiece={setOpen} />)}
      </View>

      <View style={wide ? { flexDirection: 'row', gap: space.lg, alignItems: 'flex-start' } : null}>
        <View style={{ flex: wide ? 1.3 : undefined, minWidth: 0 }}>
          <ArmHeading>Recommended next upgrade</ArmHeading>
          {focus === 'All' ? <Card style={{ padding: space.md }}><Text style={type.body}>Pick your main troop type in the header to get suggestions.</Text><Text style={type.caption}>Suggestions follow the app's existing rules for each troop type.</Text></Card>
            : !recs.length ? <Card style={{ padding: space.md }}><Text style={type.body}>Enter the levels of your {focus} pieces to get suggestions.</Text></Card>
            : recs.map((r) => {
              const p = PIECE_BY_KEY[r.key]!;
              const more = candidates(r.kind, e, focus, plan, 4).filter((x) => x.key !== r.key).slice(0, 2);
              return (
                <Pressable key={r.key} onPress={() => setOpen(r.key)} accessibilityRole="button" style={{ marginBottom: space.sm }}>
                  <Card style={{ padding: space.sm }} accent={palette.amethyst}>
                    <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
                      <PieceArt piece={p} size={48} />
                      <View style={{ flex: 1 }}>
                        <Text style={[type.caption, { color: palette.amethyst, fontWeight: '700' }]}>{KIND_LABEL[r.kind].toUpperCase()}</Text>
                        <Text style={[type.body, { fontWeight: '800' }]}>{`${p.kind === 'gear' ? p.item : p.name}  +${r.lv} → +${r.lv + 1}${r.st ? `  ·  ${r.st}★` : ''}`}</Text>
                        <Text style={[type.caption, { color: troopColors[focus as 'Infantry'] }]}>{r.why}</Text>
                        <Text style={type.caption}>{r.next.known ? `Next level: ${Object.entries(r.next.bill).map(([k, v]) => `${n(v)} ${materialName(k)}`).join(' · ')}` : 'Next level cost not recorded yet'}</Text>
                        {more.length ? <Text style={[type.caption, { fontSize: 11 }]}>{`Also low: ${more.map((m) => `${m.kind === 'gear' ? m.item : m.name} +${e.levels?.[m.key]}`).join(' · ')}`}</Text> : null}
                      </View>
                      <ChevronRight size={18} color={palette.textMuted} />
                    </View>
                    <Text style={[type.caption, { marginTop: 4 }]}>{`Rule: ${r.rule}`}</Text>
                  </Card>
                </Pressable>
              );
            })}
          {recs.length ? <Text style={[type.caption]}>These follow simple, fixed rules (lowest relevant piece first). They are a starting point, not a proven best order.</Text> : null}
          {missing.length ? <>
            <ArmHeading>Missing information</ArmHeading>
            {missing.map((s) => (
              <Pressable key={s.kind} onPress={() => go(s.kind)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
                <KindEmblem kind={s.kind} size={28} />
                <Text style={[type.body, { flex: 1 }]}>{`${KIND_LABEL[s.kind]}: ${s.total - s.entered} piece${s.total - s.entered === 1 ? '' : 's'} without a level`}</Text>
                <Pressable onPress={() => scan(s.kind)} hitSlop={6}><Text style={[type.caption, { color: palette.cyan }]}>Scan</Text></Pressable>
              </Pressable>
            ))}
            <Text style={type.caption}>Locked pieces can stay blank; blanks are never counted as level 0.</Text>
          </> : null}
        </View>
        <View style={{ flex: wide ? 1 : undefined, minWidth: 0, marginTop: wide ? space.lg + 30 : space.lg }}>{right}</View>
      </View>
      <InspectorSheet open={open} onClose={() => setOpen(null)} order={recs.map((r) => r.key)} onSelect={setOpen} />
    </View>
  );
}

function CategoryCard({ s, onPress, onPiece }: { s: ReturnType<typeof categorySummary>; onPress: () => void; onPiece: (k: string) => void }) {
  const nextP = s.next ? PIECE_BY_KEY[s.next.key] : undefined;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${KIND_LABEL[s.kind]}: ${s.entered} of ${s.total} entered, ${s.meeting} at target`}
      style={({ hovered }: { hovered?: boolean }) => ({ flexGrow: 1, flexBasis: 230, padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: hovered ? palette.amethystLine : palette.border, backgroundColor: palette.surface })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <KindEmblem kind={s.kind} size={46} />
        <View style={{ flex: 1 }}>
          <Text style={[type.heading, { color: palette.gold, fontFamily: 'Cinzel_700Bold' }]}>{KIND_LABEL[s.kind]}</Text>
          <Text style={type.caption}>{KIND_ROOM[s.kind]}</Text>
        </View>
        {s.entered < s.total ? <Badge label={`${s.total - s.entered} missing`} color={palette.warning} /> : <Badge label="All entered" color={palette.success} />}
      </View>
      <Text style={[type.caption, { marginTop: space.sm, color: palette.text }]} noTranslate>{`${s.entered}/${s.total} entered${s.low !== undefined ? ` · Lv. ${s.low}${s.high !== s.low ? `–${s.high}` : ''}` : ''} · goal Lv. ${s.goal}`}</Text>
      <Progress label="At target" value={s.meeting} total={s.total} color={palette.success} />
      {nextP ? <Pressable onPress={() => onPiece(nextP.key)} style={{ marginTop: 6 }}><Text style={[type.caption, { color: palette.amethyst }]} numberOfLines={1}>{`Next: ${nextP.kind === 'gear' ? nextP.item : nextP.name} · ${s.next!.why}`}</Text></Pressable> : null}
    </Pressable>
  );
}

// ---------------------------------------------------------------- Category pages

function CategoryPage({ kind, wide, detailed }: { kind: EquipKind; wide: boolean; detailed: (k: EquipKind) => ReactNode }) {
  const e = useEquip();
  const focus = useAppStore((s) => s.troopFocus);
  const prefs = useAppStore((s) => s.armouryPrefs);
  const setPrefs = useAppStore((s) => s.setArmouryPrefs);
  const plan = useActivePlan();
  const [sel, setSel] = useState<string | null>(null);
  const [belowOnly, setBelowOnly] = useState(false);
  useEffect(() => setSel(null), [kind]);
  const view = prefs?.view ?? 'visual';
  const relevantOnly = !!prefs?.relevantOnly && focus !== 'All';
  const s = categorySummary(kind, e, focus, plan);
  const keep = (p: Piece) => (!relevantOnly || isRelevant(p, focus)) && (!belowOnly || pieceState(p, e, plan) !== 'reached');
  const order = piecesOf(kind).filter(keep).map((p) => p.key);
  const scopeKeys = piecesOf(kind).filter((p) => focus === 'All' || isRelevant(p, focus)).map((p) => p.key);
  const need = useMemo(() => scopeNeed(scopeKeys, e, plan), [scopeKeys.join(','), e, plan]); // eslint-disable-line react-hooks/exhaustive-deps
  const hidden = piecesOf(kind).length - order.length;
  const grid = view === 'visual'
    ? <VisualGrid kind={kind} keep={keep} focus={focus} sel={sel} onSel={setSel} recommended={s.next?.key} />
    : <QuickEdit kind={kind} keep={keep} focus={focus} />;
  const inspector = sel ? <Inspector pieceKey={sel} order={order} onSelect={setSel} onClose={() => setSel(null)} wide={wide} /> : null;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md }}>
        <KindEmblem kind={kind} size={40} />
        <View style={{ flex: 1 }}>
          <Text style={[type.title, { color: palette.gold, fontFamily: 'Cinzel_700Bold' }]}>{KIND_ROOM[kind]}</Text>
          <Text style={type.caption} noTranslate>{`${s.entered}/${s.total} entered · ${s.meeting} at target · goal Lv. ${s.goal}${plan ? ` (plan “${plan.name}” overrides for its pieces)` : ''}`}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
        <Chip label="Visual" active={view === 'visual'} leading={<LayoutGrid size={13} color={view === 'visual' ? palette.cyan : palette.textSecondary} />} onPress={() => setPrefs({ view: 'visual' })} />
        <Chip label="Quick edit" active={view === 'quick'} leading={<Table2 size={13} color={view === 'quick' ? palette.cyan : palette.textSecondary} />} onPress={() => setPrefs({ view: 'quick' })} />
        {focus !== 'All' ? <Chip label={relevantOnly ? `${focus} pieces only` : 'All pieces'} active={relevantOnly} color={troopTint(focus)} onPress={() => setPrefs({ relevantOnly: !relevantOnly })} /> : null}
        <Chip label="Below target only" active={belowOnly} onPress={() => setBelowOnly(!belowOnly)} />
        <Chip label="Scan" leading={<ScanLine size={13} color={palette.textSecondary} />} onPress={() => scan(kind)} />
      </View>
      {hidden ? <Text style={[type.caption, { marginTop: 4 }]}>{`${hidden} piece${hidden === 1 ? ' is' : 's are'} hidden by the filters above.`} <Text style={{ color: palette.cyan }} onPress={() => { setBelowOnly(false); setPrefs({ relevantOnly: false }); }}>Show all</Text></Text> : null}
      {kind === 'rune' ? <Text style={[type.caption, { marginTop: 4 }]}>Troop runes help every troop type and use their own Troop Rune Essence.</Text> : null}
      {kind === 'holystone' ? <Text style={[type.caption, { marginTop: 4 }]}>Holystones help every troop type, so they stay shown for every focus.</Text> : null}

      {wide ? (
        <View style={{ flexDirection: 'row', gap: space.lg, alignItems: 'flex-start', marginTop: space.sm }}>
          <View style={{ flex: 1.2, minWidth: 0 }}>{grid}</View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Card style={{ padding: space.md }} accent={sel ? palette.cyan : palette.amethyst}>
              {inspector ?? <>
                <Text style={type.heading}>{`${KIND_LABEL[kind]} requirements`}</Text>
                <Text style={[type.caption, { marginBottom: space.sm }]}>Select a piece to inspect it. Totals update as you edit.</Text>
                <MaterialCards bill={need.bill} unknownCosts={need.unknownCosts} estimate={need.estimate} scope={focus === 'All' ? `all ${KIND_LABEL[kind].toLowerCase()} to target` : `${focus}-relevant ${KIND_LABEL[kind].toLowerCase()} to target`} />
              </>}
            </Card>
          </View>
        </View>
      ) : (
        <>
          <View style={{ marginTop: space.sm }}>{grid}</View>
          <Card style={{ padding: space.md, marginTop: space.md }}>
            <Text style={type.heading}>{`${KIND_LABEL[kind]} requirements`}</Text>
            <MaterialCards bill={need.bill} unknownCosts={need.unknownCosts} estimate={need.estimate} scope={focus === 'All' ? `all ${KIND_LABEL[kind].toLowerCase()} to target` : `${focus}-relevant ${KIND_LABEL[kind].toLowerCase()} to target`} />
          </Card>
          <BottomSheet visible={!!sel} onClose={() => setSel(null)} title={sel ? PIECE_BY_KEY[sel]!.name : ''} heightRatio={0.9}>{inspector}</BottomSheet>
        </>
      )}

      <CollapsibleSection title="Detailed calculations" subtitle="Goals, levels and stars, bulk editing, star promotion, cost tables and sources" icon={ListChecks} id={`armoury.detail.${kind}`} initiallyOpen={false}>
        {detailed(kind)}
      </CollapsibleSection>
      <CollapsibleSection title="Event opportunities" subtitle="Days when these materials may score" icon={Boxes} initiallyOpen={false}>
        <EventOpportunities kind={kind} />
      </CollapsibleSection>
      <RelatedGuides tool="equipment" title="Related community guides" />
    </View>
  );
}

/** Gear on an armour stand; sets as rows of slots for runes, totems and holystones. */
function VisualGrid({ kind, keep, focus, sel, onSel, recommended }: { kind: EquipKind; keep: (p: Piece) => boolean; focus: TroopFocus; sel: string | null; onSel: (k: string) => void; recommended?: string }) {
  const e = useEquip();
  const plan = useActivePlan();
  const tile = (p: Piece) => <PieceTile key={p.key} p={p} e={e} plan={plan} focus={focus} recommended={p.key === recommended} selected={sel === p.key} onPress={() => onSel(p.key)} compact={kind !== 'gear'} />;
  if (kind === 'gear') {
    const rows = [0, 1, 2].map((r) => GEAR_LAYOUT.filter((g) => g.row === r));
    return (
      <View style={{ padding: space.sm, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.border, backgroundColor: tint(palette.amethyst, 0.04) }}>
        {rows.map((row, ri) => (
          <View key={ri} style={{ flexDirection: 'row', gap: space.sm, marginBottom: space.sm }}>
            {[0, 1, 2].map((c) => {
              const g = row.find((x) => x.col === c);
              const p = g ? PIECE_BY_KEY[`gear.Gear.${g.item}`] : undefined;
              return <View key={c} style={{ flex: 1, minWidth: 0 }}>{p && keep(p) ? tile(p) : <View />}</View>;
            })}
          </View>
        ))}
      </View>
    );
  }
  const items = itemsOf(kind);
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 4 }}>
        <View style={{ width: 44 }} />
        {items.map((i) => {
          const label = kind === 'rune' ? RUNE_NAMES[Number(i) - 1]! : i;
          const sample = PIECE_BY_KEY[`${kind}.${groupsOf(kind)[0]}.${i}`]!;
          const on = focus !== 'All' && isRelevant(sample, focus);
          return <Text key={i} style={[type.caption, { flex: 1, textAlign: 'center', fontWeight: '800', color: on ? troopTint(focus) : palette.textSecondary }]} numberOfLines={1}>{`${label}${kind === 'totem' ? ` · ${({ Bear: 'Inf', Eagle: 'Arc', Wolf: 'Cav' } as Record<string, string>)[i]}` : ''}`}</Text>;
        })}
      </View>
      {groupsOf(kind).map((g) => {
        const ps = items.map((i) => PIECE_BY_KEY[`${kind}.${g}.${i}`]!).filter(keep);
        if (!ps.length) return null;
        const set = ps.map((p) => e.levels?.[p.key]).filter((v): v is number => v !== undefined);
        return (
          <View key={g} style={{ flexDirection: 'row', gap: 6, marginBottom: 6, alignItems: 'stretch' }}>
            <View style={{ width: 44, justifyContent: 'center' }}>
              <Text style={[type.caption, { fontWeight: '800', color: palette.text }]}>{g.replace('Set ', '')}</Text>
              <Text style={[type.caption, { fontSize: 10 }]}>{set.length ? `low ${Math.min(...set)}` : '—'}</Text>
            </View>
            {items.map((i) => { const p = PIECE_BY_KEY[`${kind}.${g}.${i}`]!; return keep(p) ? tile(p) : <View key={i} style={{ flex: 1 }} />; })}
          </View>
        );
      })}
    </View>
  );
}

/** Quick Edit: every level and star in a compact grid, plus bulk tools with a preview and one-step undo. */
function QuickEdit({ kind, keep, focus }: { kind: EquipKind; keep: (p: Piece) => boolean; focus: TroopFocus }) {
  const c = useAppStore((s) => s.citadel);
  const setCitadel = useAppStore((s) => s.setCitadel);
  const [undo, setUndo] = useState<{ levels?: Record<string, number>; stars?: Record<string, number>; what: string } | null>(null);
  const [val, setVal] = useState('');
  const top = dataTop(kind);
  const setLv = (k: string, v: number | undefined) => { const n = { ...c.pieceLevels }; if (v === undefined) delete n[k]; else n[k] = v; setCitadel({ pieceLevels: n }); };
  const setSt = (k: string, v: number | undefined) => { const n = { ...c.pieceStars }; if (v === undefined) delete n[k]; else n[k] = v; setCitadel({ pieceStars: n }); };
  const shown = piecesOf(kind).filter(keep);
  const rel = shown.filter((p) => focus === 'All' || isRelevant(p, focus));
  const apply = (what: string, keys: string[], f: (cur: number | undefined, p: Piece) => number | undefined) => {
    const r = bulkLevels(c.pieceLevels, keys, f);
    if (!r.changed.length) { Alert.alert('Nothing to change', 'No piece would change.'); return; }
    const list = r.changed.slice(0, 8).map((k) => { const p = PIECE_BY_KEY[k]!; return `${p.kind === 'gear' ? p.item : p.name}: ${c.pieceLevels?.[k] ?? '–'} → ${r.levels[k] ?? '–'}`; }).join('\n');
    Alert.alert(`${what}?`, `${r.changed.length} piece${r.changed.length === 1 ? '' : 's'} will change:\n${list}${r.changed.length > 8 ? `\n…and ${r.changed.length - 8} more` : ''}\n\nOnly ${KIND_LABEL[kind]} on this profile are affected. You can undo this once.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Apply', onPress: () => { setUndo({ levels: c.pieceLevels, stars: c.pieceStars, what }); setCitadel({ pieceLevels: r.levels }); hapticSuccess(); } },
    ]);
  };
  const x = parseInt(val, 10);
  const items = itemsOf(kind);
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 6, marginBottom: 4 }}>
        {kind !== 'gear' ? <View style={{ width: 44 }} /> : null}
        {kind === 'gear' ? null : items.map((i) => <Text key={i} style={[type.caption, { flex: 1, textAlign: 'center', fontWeight: '700' }]} numberOfLines={1}>{kind === 'rune' ? RUNE_NAMES[Number(i) - 1] : i}</Text>)}
      </View>
      {kind === 'gear' ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {shown.map((p) => (
            <View key={p.key} style={{ width: '31%', minWidth: 90 }}>
              <Text style={[type.caption, { textAlign: 'center', color: focus !== 'All' && isRelevant(p, focus) ? troopTint(focus) : palette.textSecondary, fontWeight: '700' }]}>{p.item}</Text>
              <View style={{ flexDirection: 'row' }}><LevelBox value={c.pieceLevels?.[p.key]} onChange={(v) => setLv(p.key, v)} label={p.name} max={top} highlight={pieceState(p, { levels: c.pieceLevels, stars: c.pieceStars, goals: c.equipGoals }) === 'reached' ? palette.success : undefined} /></View>
              <StarControl kind={kind} value={c.pieceStars?.[p.key]} onChange={(v) => setSt(p.key, v)} label={p.name} />
            </View>
          ))}
        </View>
      ) : groupsOf(kind).map((g) => {
        const ps = items.map((i) => PIECE_BY_KEY[`${kind}.${g}.${i}`]!);
        if (!ps.some(keep)) return null;
        return (
          <View key={g} style={{ flexDirection: 'row', gap: 6, marginBottom: 6, alignItems: 'flex-start' }}>
            <Text style={[type.caption, { width: 44, paddingTop: 8, fontWeight: '700' }]}>{g}</Text>
            {ps.map((p) => keep(p) ? (
              <View key={p.key} style={{ flex: 1, minWidth: 0, opacity: focus === 'All' || isRelevant(p, focus) ? 1 : 0.5 }}>
                <View style={{ flexDirection: 'row' }}><LevelBox value={c.pieceLevels?.[p.key]} onChange={(v) => setLv(p.key, v)} label={p.name} max={top} /></View>
                <StarControl kind={kind} value={c.pieceStars?.[p.key]} onChange={(v) => setSt(p.key, v)} label={p.name} />
              </View>
            ) : <View key={p.key} style={{ flex: 1 }} />)}
          </View>
        );
      })}
      <Card style={{ padding: space.sm, marginTop: space.sm }}>
        <Text style={[type.caption, { fontWeight: '700', color: palette.text }]}>Bulk edit · {KIND_LABEL[kind]} shown above</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginTop: 4 }}>
          <View style={{ width: 60, flexDirection: 'row' }}><LevelBox value={Number.isNaN(x) ? undefined : x} onChange={(v) => setVal(v === undefined ? '' : String(v))} label="Bulk" max={top} /></View>
          <Chip label="Set shown" onPress={() => !Number.isNaN(x) && apply(`Set ${shown.length} pieces to ${x}`, shown.map((p) => p.key), () => x)} />
          <Chip label="Fill blanks only" onPress={() => !Number.isNaN(x) && apply(`Fill blank pieces with ${x}`, shown.map((p) => p.key), (cur) => (cur === undefined ? x : cur))} />
          {focus !== 'All' ? <Chip label={`Set ${focus} pieces`} color={troopTint(focus)} onPress={() => !Number.isNaN(x) && apply(`Set ${focus} pieces to ${x}`, rel.map((p) => p.key), () => x)} /> : null}
          <Chip label="+1 shown" onPress={() => apply('Raise shown pieces by 1', shown.map((p) => p.key), (cur) => (cur === undefined ? undefined : cur + 1))} />
          <Chip label="−1 shown" onPress={() => apply('Lower shown pieces by 1', shown.map((p) => p.key), (cur) => (cur === undefined ? undefined : cur - 1))} />
          <Chip label="Clear shown" color={palette.danger} onPress={() => apply('Clear shown levels', shown.map((p) => p.key), () => undefined)} />
        </View>
        {undo ? <Pressable onPress={() => { setCitadel({ pieceLevels: undo.levels ?? {}, pieceStars: undo.stars ?? {} }); setUndo(null); hapticSuccess(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }} accessibilityRole="button">
          <Undo2 size={14} color={palette.cyan} /><Text style={[type.caption, { color: palette.cyan }]}>{`Undo “${undo.what}”`}</Text>
        </Pressable> : null}
        <Text style={[type.caption, { marginTop: 4 }]}>Blank = not entered. Levels stop at the top of the recorded data (Lv. {top}), which is not a confirmed in-game maximum. Set-all stars and star costs are under Detailed calculations.</Text>
      </Card>
    </View>
  );
}

function InspectorSheet({ open, onClose, order, onSelect }: { open: string | null; onClose: () => void; order: string[]; onSelect: (k: string) => void }) {
  const layout = useWebLayout();
  const wide = layout === 'wide' || layout === 'compact';
  return (
    <BottomSheet visible={!!open} onClose={onClose} title={open ? PIECE_BY_KEY[open]!.name : ''} heightRatio={0.9}>
      {open ? <Inspector pieceKey={open} order={order} onSelect={onSelect} onClose={onClose} wide={wide} /> : null}
    </BottomSheet>
  );
}

export { Inventory, targetFor };
