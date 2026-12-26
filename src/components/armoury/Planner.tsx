/** Upgrade Planner (draft what-if targets, saved plans, comparison) and the optional material inventory. */
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Archive, Copy, Pencil, Star, Trash2 } from 'lucide-react-native';
import { palette, radius, space, tint, type } from '@/theme';
import { Badge, Button, Card, Chip, hapticSuccess } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { parseNumberText } from '@/lib/numberText';
import { fmtFull } from '@/lib/calculators';
import {
  ALL_PIECES, KINDS, KIND_LABEL, MATERIALS, PIECE_BY_KEY, PLAN_LIMITS, STAR_START, STAR_TOP, clearInv, createPlan, dataTop, deletePlan, duplicatePlan,
  isRelevant, materialName, planProgress, scopeNeed, setActivePlan, setInv, targetFor, updatePlan,
  type ArmouryPlan, type EquipKind, type PlanTarget,
} from '@/lib/armoury';
import { ArmHeading, LevelBox, MaterialCards, useEquip, useNum } from './parts';
import type { TroopFocus } from '@/types/game';

export type PlannerTab = 'plan' | 'saved' | 'inventory';
export function PlannerPage({ focus, wide, tab, setTab }: { focus: TroopFocus; wide: boolean; tab: PlannerTab; setTab: (t: PlannerTab) => void }) {
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: space.sm }}>
        <Chip label="Plan an upgrade" active={tab === 'plan'} onPress={() => setTab('plan')} color={palette.amethyst} />
        <Chip label="Saved plans" active={tab === 'saved'} onPress={() => setTab('saved')} color={palette.amethyst} />
        <Chip label="Material inventory" active={tab === 'inventory'} onPress={() => setTab('inventory')} color={palette.amethyst} />
      </View>
      {tab === 'plan' ? <DraftPlanner focus={focus} wide={wide} onSaved={() => setTab('saved')} /> : tab === 'saved' ? <SavedPlans /> : <Inventory />}
    </View>
  );
}

/** Step 1 select pieces · Step 2 choose targets · Step 3 review materials · Step 4 save. Nothing here touches recorded levels. */
function DraftPlanner({ focus, wide, onSaved, start }: { focus: TroopFocus; wide: boolean; onSaved: () => void; start?: ArmouryPlan }) {
  const e = useEquip();
  const update = useAppStore((s) => s.updateArmouryPlans);
  const [kinds, setKinds] = useState<EquipKind[]>(['gear']);
  const [sel, setSel] = useState<Record<string, boolean>>(() => Object.fromEntries(Object.keys(start?.targets ?? {}).map((k) => [k, true])));
  const [targets, setTargets] = useState<Record<string, PlanTarget>>(start?.targets ?? {});
  const [all, setAll] = useState('');
  const [name, setName] = useState(start?.name ?? '');
  const visible = ALL_PIECES.filter((p) => kinds.includes(p.kind));
  const chosen = Object.keys(sel).filter((k) => sel[k]);
  const tgt = (k: string) => targets[k]?.lv ?? targetFor(PIECE_BY_KEY[k]!, e).lv;
  const plan: ArmouryPlan = useMemo(() => ({ id: 'draft', name: 'Draft', created: 0, updated: 0, targets: Object.fromEntries(chosen.map((k) => [k, { lv: tgt(k), ...(targets[k]?.st !== undefined ? { st: targets[k]!.st } : {}) }])) }), [chosen.join(','), targets, e]); // eslint-disable-line react-hooks/exhaustive-deps
  const need = useMemo(() => scopeNeed(chosen, e, plan), [chosen.join(','), e, plan]); // eslint-disable-line react-hooks/exhaustive-deps
  const setT = (k: string, patch: PlanTarget) => setTargets((t) => ({ ...t, [k]: { ...t[k], ...patch } }));
  const toggle = (k: string) => setSel((s) => ({ ...s, [k]: !s[k] }));
  const pick = (f: (k: string) => boolean) => setSel((s) => { const o = { ...s }; for (const p of visible) o[p.key] = f(p.key); return o; });
  const save = () => {
    update(createPlan(name || `Plan · ${kinds.map((k) => KIND_LABEL[k]).join(' + ')}`, plan.targets));
    hapticSuccess(); onSaved();
  };
  return (
    <View>
      <ArmHeading>Step 1 · Select equipment</ArmHeading>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {KINDS.map((k) => <Chip key={k} label={KIND_LABEL[k]} active={kinds.includes(k)} onPress={() => setKinds((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]))} />)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
        <Chip label="Select all shown" onPress={() => pick(() => true)} />
        <Chip label={focus === 'All' ? 'Select relevant (pick a troop type)' : `Select ${focus} pieces`} onPress={() => focus !== 'All' && pick((k) => isRelevant(PIECE_BY_KEY[k]!, focus))} />
        <Chip label="Select none" onPress={() => pick(() => false)} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
        {visible.map((p) => {
          const on = !!sel[p.key]; const lv = e.levels?.[p.key];
          return (
            <Pressable key={p.key} onPress={() => toggle(p.key)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={p.name}
              style={{ paddingHorizontal: 8, paddingVertical: 6, borderRadius: radius.sm, borderWidth: 1, borderColor: on ? palette.amethyst : palette.border, backgroundColor: on ? palette.amethystDim : palette.surface }}>
              <Text style={[type.caption, { color: on ? palette.text : palette.textSecondary, fontWeight: on ? '700' : '400' }]}>{`${on ? '✓ ' : ''}${p.kind === 'gear' ? p.item : p.name.replace(' rune', '').replace(' totem', '').replace(' holystone', '')} ${lv === undefined ? '(–)' : `+${lv}`}`}</Text>
            </Pressable>
          );
        })}
      </View>

      {chosen.length ? <>
        <ArmHeading>Step 2 · Choose target levels</ArmHeading>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <TextInput value={all} onChangeText={(t) => setAll(t.replace(/[^0-9]/g, ''))} keyboardType="number-pad" placeholder="Lv" placeholderTextColor={palette.textMuted} accessibilityLabel="Target level for every selected piece"
            style={{ width: 60, borderWidth: 1, borderColor: palette.border, borderRadius: 8, paddingVertical: 6, color: palette.text, backgroundColor: palette.surface, textAlign: 'center' }} />
          <Chip label={`Set ${chosen.length} selected`} onPress={() => { const x = parseInt(all, 10); if (!Number.isNaN(x)) setTargets((t) => { const o = { ...t }; for (const k of chosen) o[k] = { ...o[k], lv: Math.min(dataTop(PIECE_BY_KEY[k]!.kind), x) }; return o; }); }} />
          <Chip label="+1 selected" onPress={() => setTargets((t) => { const o = { ...t }; for (const k of chosen) o[k] = { ...o[k], lv: Math.min(dataTop(PIECE_BY_KEY[k]!.kind), Math.max(tgt(k), (e.levels?.[k] ?? 0)) + 1) }; return o; })} />
          <Chip label="Reset draft" onPress={() => setTargets({})} />
        </View>
        <View style={{ marginTop: space.sm }}>
          <View style={{ flexDirection: 'row', paddingVertical: 4 }}>
            <Text style={[type.caption, { flex: 2 }]}>Piece</Text><Text style={[type.caption, { flex: 1, textAlign: 'center' }]}>Current</Text><Text style={[type.caption, { flex: 1, textAlign: 'center' }]}>Planned</Text><Text style={[type.caption, { flex: 1, textAlign: 'center' }]}>Planned ★</Text>
          </View>
          {chosen.map((k) => {
            const p = PIECE_BY_KEY[k]!; const lv = e.levels?.[k]; const st = e.stars?.[k]; const ts = targets[k]?.st;
            return (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4, borderTopWidth: 1, borderTopColor: palette.border, gap: 6 }}>
                <Text style={[type.body, { flex: 2 }]} numberOfLines={1}>{p.kind === 'gear' ? p.item : p.name}</Text>
                <Text style={[type.body, { flex: 1, textAlign: 'center', color: lv === undefined ? palette.textMuted : palette.text }]} noTranslate>{lv === undefined ? 'not entered' : `+${lv}${st ? ` ${st}★` : ''}`}</Text>
                <LevelBox value={tgt(k)} onChange={(lv) => setT(k, { lv })} label={`${p.name} planned`} max={dataTop(p.kind)} highlight={palette.amethystLine} />
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                  <Pressable onPress={() => setT(k, { st: ts === undefined ? undefined : ts - 1 < STAR_START[p.kind] ? undefined : ts - 1 })} hitSlop={6} accessibilityLabel={`${p.name}: planned stars one less`}><Text style={[type.heading, { paddingHorizontal: 6, color: palette.textSecondary }]}>−</Text></Pressable>
                  <Text style={[type.caption, { color: ts ? palette.warning : palette.textMuted }]}>{ts ? `${ts}★` : '—'}</Text>
                  <Pressable onPress={() => setT(k, { st: Math.min(STAR_TOP, ts === undefined ? Math.max(STAR_START[p.kind], (st ?? STAR_START[p.kind]) + 1) : ts + 1) })} hitSlop={6} accessibilityLabel={`${p.name}: planned stars one more`}><Text style={[type.heading, { paddingHorizontal: 6, color: palette.textSecondary }]}>+</Text></Pressable>
                </View>
              </View>
            );
          })}
        </View>
        <Text style={[type.caption, { marginTop: 4 }]}>Planned equipment only. Your recorded levels and stars are not changed by planning.</Text>

        <ArmHeading>Step 3 · Review materials</ArmHeading>
        <Card style={{ padding: space.md }}>
          <MaterialCards bill={need.bill} unknownCosts={need.unknownCosts} estimate={need.estimate} scope={`draft plan · ${chosen.length} pieces`} empty="Every selected piece already meets its planned target." />
          {need.untracked.length ? <Text style={[type.caption, { color: palette.warning, marginTop: 6 }]}>{`${need.untracked.length} selected piece${need.untracked.length === 1 ? ' has' : 's have'} no recorded level and ${need.untracked.length === 1 ? 'is' : 'are'} not counted.`}</Text> : null}
          {wide ? null : null}
        </Card>

        <ArmHeading>Step 4 · Save the plan</ArmHeading>
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextInput value={name} onChangeText={(t) => setName(t.slice(0, PLAN_LIMITS.name))} placeholder="Plan name, e.g. Cavalry Development" placeholderTextColor={palette.textMuted} accessibilityLabel="Plan name"
            style={{ flex: 1, minWidth: 200, borderWidth: 1, borderColor: palette.border, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10, color: palette.text, backgroundColor: palette.surface }} />
          <Button label="Save plan" onPress={save} />
        </View>
      </> : <Text style={[type.bodySecondary, { marginTop: space.sm }]}>Select at least one piece to plan.</Text>}
    </View>
  );
}

function SavedPlans() {
  const e = useEquip();
  const s = useAppStore((x) => x.armouryPlans);
  const update = useAppStore((x) => x.updateArmouryPlans);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [compare, setCompare] = useState<string[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const n = useNum();
  const list = (s?.plans ?? []).filter((p) => !!p.archived === showArchived);
  if (!s?.plans.length) return <Card style={{ padding: space.md, marginTop: space.md }}><Text style={type.heading}>No saved plans yet</Text><Text style={type.bodySecondary}>Plan an upgrade and save it to track it here. Plans use your current levels, so they update as you record upgrades.</Text></Card>;
  const cmp = compare.map((id) => s.plans.find((p) => p.id === id)).filter((p): p is ArmouryPlan => !!p);
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: space.sm }}>
        <Chip label="Current plans" active={!showArchived} onPress={() => setShowArchived(false)} />
        <Chip label="Archived" active={showArchived} onPress={() => setShowArchived(true)} />
      </View>
      {list.map((p) => {
        const pr = planProgress(p, e); const need = scopeNeed(Object.keys(p.targets), e, p); const active = s.active === p.id;
        return (
          <Card key={p.id} style={{ padding: space.md, marginTop: space.sm }} accent={active ? palette.amethyst : undefined}>
            {renaming === p.id ? (
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TextInput value={text} onChangeText={setText} autoFocus accessibilityLabel="New plan name" style={{ flex: 1, borderWidth: 1, borderColor: palette.border, borderRadius: 8, paddingHorizontal: 8, color: palette.text }} />
                <Button compact label="Rename" onPress={() => { update(updatePlan(p.id, { name: text })); setRenaming(null); }} />
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[type.heading, { flex: 1 }]}>{p.name}</Text>
                {active ? <Badge label="Active" color={palette.amethyst} /> : null}
                {pr.done ? <Badge label="All targets reached" color={palette.success} /> : null}
              </View>
            )}
            <Text style={[type.caption, { marginTop: 2 }]}>{`${pr.met} of ${pr.total} pieces at their planned target${pr.unknown ? ` · ${pr.unknown} without a recorded level` : ''}`}</Text>
            <View style={{ height: 5, borderRadius: 3, backgroundColor: palette.border, marginTop: 4, overflow: 'hidden' }}><View style={{ width: `${pr.total ? Math.round((pr.met / pr.total) * 100) : 0}%`, height: 5, backgroundColor: pr.done ? palette.success : palette.amethyst }} /></View>
            <Text style={[type.caption, { marginTop: 4 }]} numberOfLines={3}>{Object.entries(need.bill).length ? `Still needed: ${Object.entries(need.bill).map(([k, v]) => `${n(v)} ${materialName(k)}`).join(' · ')}` : 'Nothing left to pay for.'}{need.unknownCosts ? ` (+${need.unknownCosts} unrecorded steps)` : ''}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
              {!p.archived ? <Chip label={active ? 'Stop using as target' : 'Use as active target'} active={active} color={palette.amethyst} leading={<Star size={13} color={active ? palette.amethyst : palette.textSecondary} />}
                onPress={() => {
                  if (active) { update(setActivePlan(undefined)); return; }
                  const changed = Object.keys(p.targets).length;
                  Alert.alert(`Use “${p.name}” as your target?`, `${changed} piece${changed === 1 ? '' : 's'} will use this plan's targets instead of the category goals. Your category goals and recorded levels are not changed, and you can switch back at any time.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Use plan', onPress: () => update(setActivePlan(p.id)) }]);
                }} /> : null}
              <Chip label="Rename" leading={<Pencil size={13} color={palette.textSecondary} />} onPress={() => { setRenaming(p.id); setText(p.name); }} />
              <Chip label="Duplicate" leading={<Copy size={13} color={palette.textSecondary} />} onPress={() => update(duplicatePlan(p.id))} />
              <Chip label={p.archived ? 'Restore' : 'Archive'} leading={<Archive size={13} color={palette.textSecondary} />} onPress={() => update(updatePlan(p.id, { archived: !p.archived }))} />
              <Chip label={compare.includes(p.id) ? 'Comparing' : 'Compare'} active={compare.includes(p.id)} onPress={() => setCompare((c) => (c.includes(p.id) ? c.filter((x) => x !== p.id) : [...c, p.id].slice(-2)))} />
              <Chip label="Delete" color={palette.danger} leading={<Trash2 size={13} color={palette.danger} />} onPress={() => Alert.alert(`Delete “${p.name}”?`, 'The plan is removed from this profile. Your recorded equipment is not affected.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => update(deletePlan(p.id)) }])} />
            </View>
          </Card>
        );
      })}
      {cmp.length === 2 ? <PlanCompare a={cmp[0]!} b={cmp[1]!} /> : compare.length === 1 ? <Text style={[type.caption, { marginTop: space.sm }]}>Pick one more plan to compare.</Text> : null}
    </View>
  );
}

function PlanCompare({ a, b }: { a: ArmouryPlan; b: ArmouryPlan }) {
  const e = useEquip();
  const A = scopeNeed(Object.keys(a.targets), e, a); const B = scopeNeed(Object.keys(b.targets), e, b);
  const ids = [...new Set([...Object.keys(A.bill), ...Object.keys(B.bill)])];
  return (
    <Card style={{ padding: space.md, marginTop: space.md }} accent={palette.amethyst}>
      <Text style={type.heading}>Plan comparison · still needed</Text>
      <View style={{ flexDirection: 'row', marginTop: 6 }}><Text style={[type.caption, { flex: 2 }]}>Material</Text><Text style={[type.caption, { flex: 1, textAlign: 'right' }]} numberOfLines={1}>{a.name}</Text><Text style={[type.caption, { flex: 1, textAlign: 'right' }]} numberOfLines={1}>{b.name}</Text></View>
      {ids.map((id) => <View key={id} style={{ flexDirection: 'row', paddingVertical: 3, borderTopWidth: 1, borderTopColor: palette.border }}><Text style={[type.body, { flex: 2 }]}>{materialName(id)}</Text><Text style={[type.body, { flex: 1, textAlign: 'right' }]} noTranslate>{fmtFull(A.bill[id] ?? 0)}</Text><Text style={[type.body, { flex: 1, textAlign: 'right' }]} noTranslate>{fmtFull(B.bill[id] ?? 0)}</Text></View>)}
      <Text style={[type.caption, { marginTop: 4 }]}>{`Pieces: ${Object.keys(a.targets).length} vs ${Object.keys(b.targets).length} · unrecorded steps: ${A.unknownCosts} vs ${B.unknownCosts}`}</Text>
    </Card>
  );
}

/** Optional inventory. A blank box is "unknown"; typing 0 records a confirmed zero. Nothing is ever deducted automatically. */
export function Inventory() {
  const inv = useAppStore((s) => s.armouryInventory);
  const op = useAppStore((s) => s.updateArmouryInventory);
  const prefs = useAppStore((s) => s.armouryPrefs);
  const setPrefs = useAppStore((s) => s.setArmouryPrefs);
  const [bulk, setBulk] = useState<Record<string, string>>({});
  const bulkCount = Object.keys(bulk).length;
  const bad = (t?: string) => !!t?.trim() && parseNumberText(t) === null;
  const wrong = Object.values(bulk).some(bad);
  return (
    <View>
      <ArmHeading>Material inventory</ArmHeading>
      <Text style={type.caption}>Optional. Type what you hold from your in-game bag. Frozen Codex does not connect to your game account and never changes these numbers by itself. Blank means not entered; 0 means you have none.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
        <Chip label={prefs?.hideInventory ? 'Inventory hidden from totals' : 'Use inventory in totals'} active={!prefs?.hideInventory} onPress={() => setPrefs({ hideInventory: !prefs?.hideInventory })} />
        <Chip label="Clear inventory" color={palette.danger} onPress={() => Alert.alert('Clear the material inventory?', 'Every amount you typed for this profile is removed. Equipment levels and plans are not affected.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: () => op(clearInv) }])} />
      </View>
      {KINDS.map((k) => (
        <View key={k} style={{ marginTop: space.md }}>
          <Text style={[type.caption, { color: palette.amethyst, fontWeight: '800', letterSpacing: 0.6 }]}>{KIND_LABEL[k].toUpperCase()}</Text>
          {MATERIALS.filter((m) => m.kind === k).map((m) => {
            const cur = inv?.[m.id];
            const v = bulk[m.id] ?? (cur ? String(cur.n) : '');
            return (
              <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: palette.border }}>
                <View style={{ flex: 1 }}>
                  <Text style={type.body}>{m.name}</Text>
                  <Text style={[type.caption, { fontSize: 11 }]}>{cur ? `Updated ${new Date(cur.t).toLocaleDateString()}` : 'Not entered'}</Text>
                </View>
                <TextInput value={v} onChangeText={(t) => setBulk((b) => ({ ...b, [m.id]: t }))} keyboardType="numbers-and-punctuation" placeholder="—" placeholderTextColor={palette.textMuted} accessibilityLabel={`${m.name} owned`}
                  style={{ width: 130, borderWidth: 1, borderColor: bad(bulk[m.id]) ? palette.danger : bulk[m.id] !== undefined ? palette.amethyst : palette.border, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 8, color: palette.text, backgroundColor: palette.surface, textAlign: 'right' }} />
              </View>
            );
          })}
        </View>
      ))}
      {wrong ? <Text style={[type.caption, { marginTop: space.sm, color: palette.danger }]}>Whole numbers only (1.5K, 2M also work). Fix the red box to save.</Text> : null}
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
        <View style={{ flex: 1 }}><Button label={bulkCount ? `Save ${bulkCount} change${bulkCount === 1 ? '' : 's'}` : 'No changes'} disabled={!bulkCount || wrong} onPress={() => { let o = (x: typeof inv) => x; for (const [id, t] of Object.entries(bulk)) { const prev = o; const f = setInv(id, t.trim() === '' ? undefined : parseNumberText(t) ?? undefined); o = (x) => f(prev(x)); } op(o); setBulk({}); hapticSuccess(); }} /></View>
        <View style={{ flex: 1 }}><Button variant="secondary" label="Discard" disabled={!bulkCount} onPress={() => setBulk({})} /></View>
      </View>
      <View style={{ height: space.md, backgroundColor: tint(palette.amethyst, 0) }} />
    </View>
  );
}
