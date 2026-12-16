/** The equipment inspector: edit one piece (draft until saved), see its target, next step, path and affordability. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight, ListPlus, X } from 'lucide-react-native';
import { palette, radius, space, type } from '@/theme';
import { Badge, Button, hapticSuccess } from '@/components/ui';
import { SendInfo } from '@/components/domain/SendInfo';
import { useAppStore } from '@/store/useAppStore';
import {
  COST_CONFIDENCE, PIECE_BY_KEY, STAR_START, affordability, dataTop, materialName, pathCost, targetFor, updatePlan, createPlan,
  type Piece, type ArmouryPlan,
} from '@/lib/armoury';
import { PieceArt } from './art';
import { LevelBox, MaterialCards, StarControl, UpgradePath, troopLine, useActivePlan, useEquip, useNum } from './parts';

const AFFORD_TEXT: Record<string, [string, string]> = {
  target: ['Target reached', palette.success], top: ['Top of the recorded data', palette.textSecondary], 'unknown-level': ['Enter the level first', palette.warning],
  'cost-unknown': ['Next cost not recorded yet', palette.warning], 'inventory-incomplete': ['Enter your materials to check', palette.textSecondary],
  ready: ['Ready to upgrade', palette.success], missing: ['Missing materials', palette.danger],
};

export function Inspector({ pieceKey, order, onSelect, onClose, wide }: { pieceKey: string; order: string[]; onSelect: (k: string) => void; onClose: () => void; wide?: boolean }) {
  const p = PIECE_BY_KEY[pieceKey]!;
  const e = useEquip();
  const plan = useActivePlan();
  const inv = useAppStore((s) => s.armouryInventory);
  const hideInv = useAppStore((s) => s.armouryPrefs?.hideInventory ?? false);
  const setCitadel = useAppStore((s) => s.setCitadel);
  const updatePlans = useAppStore((s) => s.updateArmouryPlans);
  const n = useNum();
  const [lv, setLv] = useState<number | undefined>(e.levels?.[p.key]);
  const [st, setSt] = useState<number | undefined>(e.stars?.[p.key]);
  const [saved, setSaved] = useState(false);
  useEffect(() => { setLv(e.levels?.[p.key]); setSt(e.stars?.[p.key]); setSaved(false); }, [p.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = lv !== e.levels?.[p.key] || st !== e.stars?.[p.key];
  const draft = useMemo(() => ({ ...e, levels: { ...e.levels, ...(lv === undefined ? {} : { [p.key]: lv }) }, stars: { ...e.stars, ...(st === undefined ? {} : { [p.key]: st }) } }), [e, lv, st, p.key]);
  const t = targetFor(p, draft, plan);
  const cost = useMemo(() => (lv === undefined ? null : pathCost(p, lv, Math.max(lv, t.lv), t.st !== undefined && st !== undefined && t.st > st ? st : undefined, t.st !== undefined && st !== undefined && t.st > st ? t.st : undefined)), [p, lv, st, t.lv, t.st]);
  const af = affordability(p, draft, hideInv ? {} : inv, plan);
  const idx = order.indexOf(p.key);
  const save = () => {
    const L = { ...e.levels }; const S = { ...e.stars };
    if (lv === undefined) delete L[p.key]; else L[p.key] = lv;
    if (st === undefined) delete S[p.key]; else S[p.key] = st;
    setCitadel({ pieceLevels: L, pieceStars: S }); hapticSuccess(); setSaved(true);
  };
  const addToPlan = () => {
    const target = { lv: Math.min(dataTop(p.kind), Math.max(t.lv, (lv ?? 0) + 1)) };
    if (plan) updatePlans(updatePlan(plan.id, { targets: { ...plan.targets, [p.key]: { ...plan.targets[p.key], ...target } } }));
    else updatePlans((s) => { const id = `p${Date.now().toString(36)}`; const next = createPlan('My equipment plan', { [p.key]: target }, id)(s); return { ...next, active: id }; });
    hapticSuccess();
  };
  const unknownSteps = cost ? cost.unknownLevels.length + cost.unknownStars.length : 0;
  const [codex, setCodex] = useState(false);
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <PieceArt piece={p} size={wide ? 72 : 64} dim={lv === undefined} />
        <View style={{ flex: 1 }}>
          <Text style={[type.title, { color: palette.gold, fontFamily: 'Cinzel_700Bold' }]}>{p.kind === 'gear' ? p.item : p.name}</Text>
          <Text style={type.caption}>{`Helps: ${troopLine(p)}`}</Text>
          <Text style={type.caption}>{t.from === 'plan' ? `Target from plan “${plan?.name}”` : 'Target from the category goal'}</Text>
        </View>
        {wide ? <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close inspector" hitSlop={8}><X size={20} color={palette.textSecondary} /></Pressable> : null}
      </View>

      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
        <View style={{ flex: 1 }}>
          <Text style={type.caption}>Current level</Text>
          <View style={{ flexDirection: 'row', marginTop: 2 }}><LevelBox value={lv} onChange={setLv} label={p.name} max={dataTop(p.kind)} /></View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={type.caption}>{`Stars (${STAR_START[p.kind]}★ and up)`}</Text>
          <StarControl kind={p.kind} value={st} onChange={setSt} label={p.name} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={type.caption}>Target</Text>
          <Text style={[type.title, { color: palette.text }]} noTranslate>{`+${t.lv}${t.st ? `  ${t.st}★` : ''}`}</Text>
          <Text style={type.caption}>{lv === undefined ? 'Level not entered' : lv >= t.lv ? 'Reached' : `${t.lv - lv} level${t.lv - lv === 1 ? '' : 's'} to go`}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
        <View style={{ flex: 1 }}><Button label={saved && !dirty ? 'Saved' : 'Save'} onPress={save} disabled={!dirty} /></View>
        <View style={{ flex: 1 }}><Button variant="secondary" label="Cancel" onPress={() => { setLv(e.levels?.[p.key]); setSt(e.stars?.[p.key]); }} disabled={!dirty} /></View>
      </View>
      {dirty ? <Text style={[type.caption, { color: palette.warning, marginTop: 4 }]}>Draft: the numbers below use these values. Your recorded equipment changes only when you press Save.</Text> : null}

      <View style={{ marginTop: space.md, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={[type.heading]}>Next upgrade</Text>
          <Badge label={AFFORD_TEXT[af.status]![0]} color={AFFORD_TEXT[af.status]![1]} />
        </View>
        {af.next ? <Text style={[type.body, { marginTop: 4 }]}>{af.next.known ? `+${af.next.level}: ${Object.entries(af.next.bill).map(([k, v]) => `${n(v)} ${materialName(k)}`).join(' · ')}` : `+${af.next.level}: cost not recorded yet`}</Text> : null}
        {Object.keys(af.short).length ? <Text style={[type.caption, { color: palette.danger }]}>{`Short: ${Object.entries(af.short).map(([k, v]) => `${n(v)} ${materialName(k)}`).join(' · ')}`}</Text> : null}
        {af.reach !== undefined && lv !== undefined && af.reach > lv ? <Text style={[type.caption, { marginTop: 2 }]}>{`With what you entered, this piece alone could reach +${af.reach}. Other pieces share the same materials, so not every upgrade shown as ready can be done together.`}</Text> : null}
      </View>

      {cost ? (
        <View style={{ marginTop: space.md }}>
          <Text style={type.heading}>{`Total to target (+${lv} → +${Math.max(lv!, t.lv)})`}</Text>
          <View style={{ marginTop: 4 }}><MaterialCards bill={cost.bill} unknownCosts={unknownSteps} estimate={cost.estimate} scope="this piece" /></View>
          <Text style={[type.heading, { marginTop: space.md, marginBottom: 6 }]}>Upgrade path</Text>
          <UpgradePath p={p} cost={cost} from={lv!} to={Math.max(lv!, t.lv)} horizontal={wide} />
          <Text style={[type.caption, { marginTop: 4 }]}>{`Source: ${COST_CONFIDENCE[p.kind] === 'estimate' ? 'rough estimate, not read from the game' : 'community-supplied Essence table'}; star costs from in-game Ascend screens. Levels with no recorded cost are shown as unknown, never guessed.`}</Text>
        </View>
      ) : <Text style={[type.bodySecondary, { marginTop: space.md }]}>Enter this piece's level (or scan Lord Info) to see its costs.</Text>}

      {cost && (unknownSteps || cost.estimate) ? (
        <View style={{ marginTop: space.md, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: palette.amethystLine }}>
          <Text style={[type.caption, { color: palette.amethyst, fontWeight: '800', letterSpacing: 0.6 }]}>HELP COMPLETE THE CODEX</Text>
          <Text style={[type.caption, { marginTop: 2 }]}>{cost.estimate ? 'These upgrade costs are estimated.' : 'Some of these upgrade costs have not been confirmed yet.'} If you can see this upgrade in game, a screenshot of its Enhance or Ascend screen helps every player. Optional.</Text>
          {codex ? <SendInfo page="Royal Armoury" bonus={{ context: 'unsure' }} prefix={`Equipment cost: ${p.kind} · ${p.name} · current +${lv}${st ? ` ${st}★` : ''} · target +${t.lv}${t.st ? ` ${t.st}★` : ''} · missing: ${cost.unknownLevels.length ? `Essence for +${cost.unknownLevels.join(', +')}` : ''}${cost.unknownStars.length ? ` star steps from ${cost.unknownStars.join(', ')}★` : ''}${cost.estimate && !unknownSteps ? 'confirm estimated Essence' : ''}`} onDone={() => setCodex(false)} />
            : <View style={{ marginTop: 6, alignSelf: 'flex-start' }}><Button compact variant="ghost" label="Submit equipment information" onPress={() => setCodex(true)} /></View>}
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md, alignItems: 'center' }}>
        <Pressable disabled={idx <= 0} onPress={() => onSelect(order[idx - 1]!)} accessibilityRole="button" accessibilityLabel="Previous piece" style={{ flexDirection: 'row', alignItems: 'center', opacity: idx <= 0 ? 0.3 : 1, padding: 8 }}><ChevronLeft size={18} color={palette.cyan} /><Text style={[type.body, { color: palette.cyan }]}>Previous</Text></Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}><Button compact variant="ghost" icon={ListPlus} label={plan ? 'Add to active plan' : 'Start a plan with this'} onPress={addToPlan} disabled={lv !== undefined && lv >= dataTop(p.kind)} /></View>
        <Pressable disabled={idx >= order.length - 1} onPress={() => onSelect(order[idx + 1]!)} accessibilityRole="button" accessibilityLabel="Next piece" style={{ flexDirection: 'row', alignItems: 'center', opacity: idx >= order.length - 1 ? 0.3 : 1, padding: 8 }}><Text style={[type.body, { color: palette.cyan }]}>Next</Text><ChevronRight size={18} color={palette.cyan} /></Pressable>
      </View>
    </View>
  );
}
export type { Piece, ArmouryPlan };
