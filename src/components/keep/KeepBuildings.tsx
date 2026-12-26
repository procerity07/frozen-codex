import { useEffectiveBuild } from '@/components/domain/BonusPanel';
/** The Road to Your Next Castle and The Royal Architect (building directory), both from the game's requirement data. */
import { memo, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AlertTriangle, CheckCircle2, ChevronRight, Circle, Lock, Minus, Plus, HelpCircle } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { parseNumberText } from '@/lib/numberText';
import { palette, radius, space, type } from '@/theme';
import { Badge, BottomSheet, Button, Chip, ChipRow, Field } from '@/components/ui';
import { TextAction } from '@/components/home/Section';
import { buildingCosts, buildings, citadelLevels, CITADEL_MAX } from '@/data/seed';
import { RESOURCE_KEYS, buildCostOf, buildSpeedPct, fmt, parseRequires, BUILDING_ID, type ResourceKey } from '@/lib/calculators';
import { formatDuration } from '@/lib/time';
import { RES_LABEL } from '@/components/domain/NextUpgrades';
import { overrideKey, roadPlan, type RoadStep, type StepStatus } from '@/lib/keep/roadPlan';
import { BUILDING_NAMES, useCitadelLevel } from './useKeepData';

const STATUS: Record<StepStatus, { label: string; color: string; Icon: typeof Circle }> = {
  complete: { label: 'Complete', color: palette.success, Icon: CheckCircle2 },
  ready: { label: 'Ready', color: palette.cyan, Icon: Circle },
  blocked: { label: 'Blocked', color: palette.textMuted, Icon: Lock },
  missing: { label: 'Missing information', color: palette.warning, Icon: HelpCircle },
};
const dur = (s: number) => formatDuration(s * 1000);

export function usePlan(target: number) {
  const citadel = useCitadelLevel();
  const bl = useAppStore((s) => s.citadel.buildingLevels);
  const bonuses = useEffectiveBuild().bonuses;
  const overrides = useAppStore((s) => s.keepOverrides);
  return useMemo(() => roadPlan({ levels: citadelLevels, costs: buildingCosts, names: BUILDING_NAMES, citadel, buildingLevels: bl, target, bonuses, overrides }), [citadel, bl, bonuses, overrides, target]);
}

/** Starts again when the profile or its saved target changes. */
export const RoadToNextCastle = memo(function RoadToNextCastle() {
  const profile = useAppStore((s) => s.activeProfile);
  const to = useAppStore((s) => s.citadel.to);
  return <Road key={`${profile}:${to}`} />;
});

function Road() {
  const citadel = useCitadelLevel();
  const saved = useAppStore((s) => s.citadel.to);
  const min = (citadel ?? 0) + 1;
  const [target, setTarget] = useState(() => Math.min(CITADEL_MAX, Math.max(min, saved || min)));
  const t = Math.min(CITADEL_MAX, Math.max(min, target));
  const plan = usePlan(t);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<RoadStep | null>(null);
  const setCitadel = useAppStore((s) => s.setCitadel);
  if (citadel === null) {
    return (
      <View style={{ gap: space.sm }}>
        <Text style={type.bodySecondary}>Enter your Citadel level to see every upgrade between you and your next castle, in order.</Text>
        <Button compact label="Set Citadel level" onPress={() => router.push('/tools/citadel')} />
      </View>
    );
  }
  if (citadel >= CITADEL_MAX) return <Text style={type.bodySecondary}>Your Citadel is at the highest level in the game ({CITADEL_MAX}).</Text>;
  const steps = plan.steps.filter((s) => s.status !== 'complete');
  const done = plan.steps.filter((s) => s.status === 'complete');
  const shown = all ? steps : steps.slice(0, 5);
  const totals = RESOURCE_KEYS.filter((k) => plan.totals[k] > 0);
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
        <Text style={type.caption}>Target</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Lower target" disabled={t <= min} onPress={() => setTarget(t - 1)} style={stepBtn}><Minus size={14} color={palette.text} /></Pressable>
        <Text style={[type.heading, { color: palette.gold, minWidth: 92, textAlign: 'center' }]} accessibilityLiveRegion="polite">Citadel {t}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Raise target" disabled={t >= CITADEL_MAX} onPress={() => setTarget(t + 1)} style={stepBtn}><Plus size={14} color={palette.text} /></Pressable>
        <Text style={type.caption}>{steps.length} upgrade{steps.length === 1 ? '' : 's'} · {done.length} requirement{done.length === 1 ? '' : 's'} already met</Text>
      </View>
      <View style={{ gap: 2 }}>
        {shown.map((s, i) => <StepRow key={s.key} s={s} n={i + 1} onPress={() => setOpen(s)} />)}
        {steps.length > 5 ? <TextAction label={all ? 'Show fewer' : `Show all ${steps.length} steps`} onPress={() => setAll(!all)} /> : null}
      </View>
      <View style={{ padding: space.sm, borderRadius: radius.md, backgroundColor: palette.bg, borderWidth: 1, borderColor: palette.border, gap: 4 }}>
        <Text style={[type.caption, { fontWeight: '700' }]}>{plan.partial ? 'Known total so far (at least)' : 'Total remaining'}</Text>
        <Text style={type.body}>{totals.length ? totals.map((k) => `${RES_LABEL[k] ?? k} ${fmt(plan.totals[k])}`).join(' · ') : 'No costs known yet'}</Text>
        <Text style={type.caption}>Build time {plan.unknownTimes ? 'at least ' : ''}{dur(plan.seconds)} if done one after another on a single queue; a second builder queue can shorten it.</Text>
        <Text style={type.caption}>{plan.usesActual ? 'Includes in-game values you entered. ' : ''}{plan.usesAdjusted ? 'Base costs have your cost cuts and speed bonuses applied once.' : 'Base costs: no cost cuts or speed bonuses entered.'}</Text>
        {plan.partialReasons.map((r) => <Text key={r} style={[type.caption, { color: palette.warning }]}>• {r}</Text>)}
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        {/* Resumes the Citadel Planner at the target chosen here; bonuses are edited in that planner's own panel. */}
        <Button compact label="Continue planning" onPress={() => { setCitadel({ to: t }); router.push('/tools/citadel'); }} />
      </View>
      <StepSheet step={open} onClose={() => setOpen(null)} />
    </View>
  );
}
const stepBtn = { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: palette.border, alignItems: 'center' as const, justifyContent: 'center' as const };

function StepRow({ s, n, onPress }: { s: RoadStep; n: number; onPress: () => void }) {
  const st = STATUS[s.status];
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Step ${n}: ${s.name} level ${s.level}, ${st.label}. Show calculation`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: palette.border }}>
      <Text style={[type.caption, { width: 22, textAlign: 'right' }]}>{n}</Text>
      <st.Icon size={16} color={st.color} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={type.body} numberOfLines={1}>{s.name} <Text style={{ color: palette.gold }}>Lv. {s.level}</Text></Text>
        <Text style={[type.caption, { fontSize: 11 }]} numberOfLines={1}>{st.label} · for {s.forWhat}{s.seconds !== null ? ` · ${dur(s.seconds)}` : ''}{s.noData ? ' · no cost data' : ''}</Text>
      </View>
      <ChevronRight size={16} color={palette.textMuted} />
    </Pressable>
  );
}

/** Calculation breakdown for one upgrade, with the player's own in-game values (scoped to this building, level and resource). */
function StepSheet({ step, onClose }: { step: RoadStep | null; onClose: () => void }) {
  const overrides = useAppStore((s) => s.keepOverrides);
  const bonuses = useEffectiveBuild().bonuses;
  const set = useAppStore((s) => s.setKeepOverride);
  const [edit, setEdit] = useState<{ k: ResourceKey | 'seconds'; v: string; note: string } | null>(null);
  if (!step) return null;
  const row = step.building === 'citadel' ? null : (buildingCosts[step.building] ?? []).find((r) => r.level === step.level);
  const cit = step.building === 'citadel' ? citadelLevels.find((l) => l.level === step.level) : null;
  const base = (k: ResourceKey) => (cit ? (cit.cost as unknown as Record<string, number>)[k] : row?.cost[k]) ?? 0;
  const baseSec = cit ? cit.baseSeconds : row?.seconds ?? null;
  const keys = RESOURCE_KEYS.filter((k) => base(k) > 0 || overrides[overrideKey(step.building, step.level, k)]);
  const speed = 1 + buildSpeedPct(bonuses) / 100;
  const line = (k: ResourceKey | 'seconds', label: string, b: number | null, adj: number | null, show: (n: number) => string) => {
    const o = overrides[overrideKey(step.building, step.level, k)];
    return (
      <View key={k} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: palette.border, gap: 2 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}>
          <Text style={type.body}>{label}</Text>
          <Text style={[type.body, { color: o ? palette.gold : palette.text }]}>{o ? show(o.v) : adj !== null ? show(adj) : 'Unknown'}</Text>
        </View>
        <Text style={type.caption}>{o ? `Your in-game value (${o.at.slice(0, 10)})${o.note ? ` · ${o.note}` : ''}` : b === null ? 'No verified base value yet' : adj !== b ? `Base ${show(b)}, your bonuses applied once` : `Base value`}</Text>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <TextAction label={o ? 'Change my value' : 'Enter in-game value'} onPress={() => setEdit({ k, v: o ? String(o.v) : '', note: o?.note ?? '' })} />
          {o ? <TextAction label="Reset to calculated" onPress={() => set(overrideKey(step.building, step.level, k), null)} /> : null}
        </View>
      </View>
    );
  };
  return (
    <BottomSheet visible onClose={() => { setEdit(null); onClose(); }} title={`${step.name} Lv. ${step.level}`} subtitle={`${STATUS[step.status].label} · for ${step.forWhat}`} heightRatio={0.85}>
      {step.status === 'missing' ? (
        <View style={{ gap: space.sm }}>
          <Text style={type.bodySecondary}>Your {step.name} level isn't entered, so the upgrades it needs can't be counted. It must reach Lv. {step.level}.</Text>
          <Button compact label="Set building levels" onPress={() => { onClose(); router.push('/tools/buildings'); }} />
        </View>
      ) : (
        <View>
          {step.needs.length ? <Text style={[type.caption, { marginBottom: space.sm }]}>Needs: {step.needs.map((n) => `${n.building === 'citadel' ? 'Citadel' : BUILDING_NAMES[n.building] ?? n.building} Lv. ${n.level}`).join(', ')}</Text> : null}
          {keys.map((k) => line(k, RES_LABEL[k] ?? k, base(k) || null, base(k) ? buildCostOf(base(k), k, bonuses) : null, fmt))}
          {line('seconds', 'Build time', baseSec, baseSec === null ? null : baseSec / speed, dur)}
          {!keys.length ? <Text style={[type.caption, { color: palette.warning, marginTop: space.sm }]}>No resource cost data for this level yet. You can add it from Build the Codex with a screenshot.</Text> : null}
          <Text style={[type.caption, { marginTop: space.sm }]}>Values you enter apply only to this upgrade on this profile and replace the calculation (no bonuses are applied on top). Shared game data is never changed.</Text>
          {!keys.length ? <View style={{ marginTop: space.sm }}><Button compact variant="secondary" label="Build the Codex" onPress={() => { onClose(); router.push('/tools/build-the-codex'); }} /></View> : null}
        </View>
      )}
      {edit ? (
        <View style={{ gap: space.sm, marginTop: space.md, padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: palette.goldLine }}>
          <Field label={edit.k === 'seconds' ? 'Build time shown in game (seconds)' : `${RES_LABEL[edit.k] ?? edit.k} shown in game`} keyboardType="numbers-and-punctuation" value={edit.v} onChangeText={(v) => setEdit({ ...edit, v })} />
          {edit.v.trim() !== '' && parseNumberText(edit.v) === null ? <Text style={[type.caption, { color: palette.danger }]}>Whole numbers only (1.5K, 2M also work).</Text> : null}
          <Field label="Note (optional)" value={edit.note} maxLength={200} onChangeText={(note) => setEdit({ ...edit, note })} />
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}><Button compact variant="secondary" label="Cancel" onPress={() => setEdit(null)} /></View>
            <View style={{ flex: 1 }}><Button compact label="Save" disabled={parseNumberText(edit.v) === null} onPress={() => { set(overrideKey(step.building, step.level, edit.k), { v: parseNumberText(edit.v) ?? 0, note: edit.note.trim() || undefined, at: new Date().toISOString() }); setEdit(null); }} /></View>
          </View>
        </View>
      ) : null}
    </BottomSheet>
  );
}

type Filter = 'all' | 'ready' | 'required' | 'below' | 'at' | 'missing';
type Sort = 'name' | 'level' | 'required' | 'ready' | 'closest';
const FILTERS: [Filter, string][] = [['all', 'All'], ['ready', 'Ready to upgrade'], ['required', 'Needed for next Citadel'], ['below', 'Below target'], ['at', 'At target'], ['missing', 'Missing information']];
const SORTS: [Sort, string][] = [['required', 'Needed first'], ['name', 'A–Z'], ['level', 'Level'], ['ready', 'Readiness'], ['closest', 'Closest to target']];

/** The Royal Architect: every building with its level, its target for the next Citadel, the next upgrade and readiness. */
export const BuildingDirectory = memo(function BuildingDirectory({ limit }: { limit?: number }) {
  const citadel = useCitadelLevel();
  const bl = useAppStore((s) => s.citadel.buildingLevels);
  const bonuses = useEffectiveBuild().bonuses;
  const setCitadel = useAppStore((s) => s.setCitadel);
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('required');
  const [editing, setEditing] = useState(false);
  const [all, setAll] = useState(false);
  const next = citadel !== null ? citadelLevels.find((l) => l.level === citadel + 1) : undefined;
  const speed = 1 + buildSpeedPct(bonuses) / 100;
  const rows = useMemo(() => buildings.filter((b) => b.id !== 'citadel').map((b) => {
    const lv = bl?.[b.id];
    const reqTo = next?.requires.find((r) => BUILDING_ID[r.building] === b.id)?.level;
    const nr = lv !== undefined ? (buildingCosts[b.id] ?? []).find((r) => r.level === lv + 1) : undefined;
    const needs = parseRequires(nr?.requires).map((q) => ({ id: q.name === 'Citadel' ? 'citadel' : BUILDING_ID[q.name] ?? '', name: q.name, level: q.level }));
    const met = needs.every((q) => (q.id === 'citadel' ? (citadel ?? -1) : bl?.[q.id] ?? -1) >= q.level);
    const cost = nr ? Object.entries(nr.cost).filter(([, v]) => v).map(([k, v]) => `${RES_LABEL[k] ?? k} ${fmt(buildCostOf(v, k, bonuses))}`).join(' · ') : '';
    const over = lv !== undefined && citadel !== null && lv > citadel;
    return { b, lv, reqTo, nr, needs, ready: lv !== undefined && !!nr && met, cost, secs: nr?.seconds != null ? nr.seconds / speed : null, over };
  }), [bl, citadel, bonuses, next, speed]);
  const list = rows.filter((r) => filter === 'all' ? true : filter === 'ready' ? r.ready : filter === 'required' ? r.reqTo !== undefined && (r.lv ?? -1) < r.reqTo : filter === 'below' ? r.reqTo !== undefined && r.lv !== undefined && r.lv < r.reqTo : filter === 'at' ? r.reqTo !== undefined && r.lv !== undefined && r.lv >= r.reqTo : r.lv === undefined)
    .sort((a, c) => {
      const req = (r: typeof a) => (r.reqTo !== undefined && (r.lv ?? -1) < r.reqTo ? 0 : 1);
      if (sort === 'name') return a.b.name.localeCompare(c.b.name);
      if (sort === 'level') return (c.lv ?? -1) - (a.lv ?? -1);
      if (sort === 'ready') return Number(c.ready) - Number(a.ready) || a.b.name.localeCompare(c.b.name);
      if (sort === 'closest') return ((a.reqTo ?? 99) - (a.lv ?? 0)) - ((c.reqTo ?? 99) - (c.lv ?? 0));
      return req(a) - req(c) || a.b.name.localeCompare(c.b.name);
    });
  const shown = all || editing || !limit ? list : list.slice(0, limit);
  const setLv = (id: string, v: number) => setCitadel({ buildingLevels: { ...(bl ?? {}), [id]: Math.max(0, Math.min(CITADEL_MAX, v)) } });
  return (
    <View style={{ gap: space.sm }}>
      <ChipRow>{FILTERS.map(([k, l]) => <Chip key={k} label={l} active={filter === k} onPress={() => setFilter(k)} />)}</ChipRow>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }}>
        <Text style={type.caption}>Sort</Text>
        {SORTS.map(([k, l]) => <Chip key={k} label={l} active={sort === k} onPress={() => setSort(k)} />)}
        <View style={{ flex: 1 }} />
        <Button compact variant={editing ? 'primary' : 'secondary'} label={editing ? 'Done editing' : 'Edit levels'} onPress={() => setEditing(!editing)} />
      </View>
      {!list.length ? <Text style={type.caption}>No buildings match this filter.</Text> : null}
      {shown.map((r) => (
        <View key={r.b.id} style={{ paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: palette.border, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Text style={[type.body, { flex: 1, fontWeight: '600' }]} numberOfLines={1}>{r.b.name}</Text>
            {editing ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Lower ${r.b.name}`} onPress={() => setLv(r.b.id, (r.lv ?? 1) - 1)} style={stepBtn}><Minus size={14} color={palette.text} /></Pressable>
                <Text style={[type.heading, { minWidth: 34, textAlign: 'center' }]}>{r.lv ?? '–'}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`Raise ${r.b.name}`} onPress={() => setLv(r.b.id, (r.lv ?? 0) + 1)} style={stepBtn}><Plus size={14} color={palette.text} /></Pressable>
              </View>
            ) : (
              <Text style={[type.body, { color: r.lv === undefined ? palette.textMuted : palette.text }]}>{r.lv === undefined ? 'Not entered' : `Lv. ${r.lv}`}{r.reqTo !== undefined ? <Text style={{ color: palette.gold }}>{` → ${r.reqTo}`}</Text> : null}</Text>
            )}
            {r.lv !== undefined && r.reqTo !== undefined && r.lv >= r.reqTo ? <Badge label="At target" color={palette.success} /> : r.ready ? <Badge label="Ready" color={palette.cyan} /> : null}
          </View>
          {r.over ? <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><AlertTriangle size={12} color={palette.warning} /><Text style={[type.caption, { color: palette.warning, flex: 1 }]}>Higher than your Citadel ({citadel}). Buildings can't pass the Citadel; check either level.</Text></View> : null}
          {!editing && r.nr ? <Text style={[type.caption, { fontSize: 11 }]} numberOfLines={2}>Next Lv. {r.nr.level}: {r.cost || 'cost unknown'}{r.secs !== null ? ` · ${dur(r.secs)}` : ''}{r.needs.length ? ` · needs ${r.needs.map((q) => `${q.name} ${q.level}`).join(', ')}` : ''}</Text> : null}
          {!editing && r.lv !== undefined && !r.nr && r.lv < r.b.maxLevel ? <Text style={[type.caption, { fontSize: 11 }]}>No data for Lv. {r.lv + 1} yet.</Text> : null}
        </View>
      ))}
      {limit && list.length > limit && !editing ? <TextAction label={all ? 'Show fewer' : `All ${list.length} buildings`} onPress={() => setAll(!all)} /> : null}
      <Text style={type.caption}>Levels are only changed when you change them. Your bonuses apply once to the costs shown.</Text>
    </View>
  );
});
