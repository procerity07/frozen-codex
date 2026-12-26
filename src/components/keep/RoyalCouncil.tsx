/**
 * The Royal Council: every development goal in one list. Citadel, equipment and hero-wishlist goals come from the
 * existing planners; Royal Council goals are added here. The primary goal is the same one Home shows.
 */
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Archive, ArrowDown, ArrowUp, Check, Pencil, Pin, Plus, RotateCcw, Trash2 } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { parseNumberText } from '@/lib/numberText';
import { palette, radius, space, type } from '@/theme';
import { BottomSheet, Button, Chip, ChipRow, Field, ProgressBar } from '@/components/ui';
import { TextAction } from '@/components/home/Section';
import { useGoalRows, type GoalRow } from '@/components/domain/GoalsCard';
import { normaliseLayout, orderGoals } from '@/lib/homeLayout';
import { goalProgress, moveGoal, newGoalId } from '@/lib/keep/goals';
import type { KeepGoal, KeepGoalKind } from '@/lib/keep/types';
import { buildings, heroes } from '@/data/seed';

const confirm = (title: string, body: string, ok: () => void) => {
  if (Platform.OS === 'web') { if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${body}`)) ok(); return; }
  Alert.alert(title, body, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: ok }]);
};

export function RoyalCouncil({ limit = 5 }: { limit?: number }) {
  const rows = useGoalRows();
  const layout = normaliseLayout(useAppStore((s) => s.homeLayout));
  const setLayout = useAppStore((s) => s.setHomeLayout);
  const goals = useAppStore((s) => s.keepGoals) ?? [];
  const setGoals = useAppStore((s) => s.setKeepGoals);
  const [edit, setEdit] = useState<KeepGoal | 'new' | null>(null);
  const [all, setAll] = useState(false);
  const [archived, setArchived] = useState(false);
  const ordered = orderGoals(rows, layout);
  const primary = ordered.find((g) => g.key === layout.primaryGoal) ?? null;
  const rest = ordered.filter((g) => g !== primary);
  const shown = all ? rest : rest.slice(0, limit);
  const old = goals.filter((g) => g.archived || g.completed);
  const byKey = (key: string) => goals.find((g) => `k-${g.id}` === key);
  const update = (id: string, p: Partial<KeepGoal>) => setGoals(goals.map((g) => (g.id === id ? { ...g, ...p } : g)));
  return (
    <View style={{ gap: space.sm }}>
      {primary ? <GoalCard g={primary} primary keep={byKey(primary.key)} onPin={() => setLayout({ primaryGoal: '' })} onEdit={setEdit} update={update} onMove={() => undefined} /> : (
        <Text style={type.bodySecondary}>{ordered.length ? 'Pin a goal as your primary objective; it also leads My Kingdom on Home.' : 'No goals yet. Choose your first development target: a Citadel level, a building, a hero or anything you like.'}</Text>
      )}
      {shown.map((g) => <GoalCard key={g.key} g={g} keep={byKey(g.key)} onPin={() => setLayout({ primaryGoal: g.key })} onEdit={setEdit} update={update} onMove={(by) => setGoals(moveGoal(goals, g.key.slice(2), by))} />)}
      {rest.length > limit ? <TextAction label={all ? 'Show fewer' : `All goals (${ordered.length})`} onPress={() => setAll(!all)} /> : null}
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        <Button compact icon={Plus} label="Add goal" onPress={() => setEdit('new')} />
        <Button compact variant="secondary" label="Citadel target" onPress={() => router.push('/tools/citadel')} />
        <Button compact variant="secondary" label="Equipment goals" onPress={() => router.push('/progression?view=Equipment' as never)} />
      </View>
      {old.length ? <TextAction label={archived ? 'Hide completed and archived' : `Completed and archived (${old.length})`} onPress={() => setArchived(!archived)} /> : null}
      {archived ? old.map((g) => (
        <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4 }}>
          <Text style={[type.body, { flex: 1, color: palette.textSecondary }]} numberOfLines={1}>{g.name}</Text>
          <Text style={type.caption}>{g.completed ? `Done ${g.completed.slice(0, 10)}` : 'Archived'}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`Restore ${g.name}`} onPress={() => update(g.id, { archived: false, completed: undefined })} style={iconBtn}><RotateCcw size={14} color={palette.cyan} /></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${g.name}`} onPress={() => confirm('Remove goal?', `"${g.name}" will be removed from this profile.`, () => setGoals(goals.filter((x) => x.id !== g.id)))} style={iconBtn}><Trash2 size={14} color={palette.danger ?? '#F87171'} /></Pressable>
        </View>
      )) : null}
      {edit ? <GoalEditor goal={edit === 'new' ? null : edit} onClose={() => setEdit(null)} /> : null}
    </View>
  );
}
const iconBtn = { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: palette.border, alignItems: 'center' as const, justifyContent: 'center' as const };

function GoalCard({ g, primary, keep, onPin, onEdit, update, onMove }: { g: GoalRow; primary?: boolean; keep?: KeepGoal; onPin: () => void; onEdit: (g: KeepGoal) => void; update: (id: string, p: Partial<KeepGoal>) => void; onMove: (by: -1 | 1) => void }) {
  return (
    <View style={{ padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: primary ? palette.goldLine : palette.border, backgroundColor: primary ? palette.surface : 'transparent', gap: 4 }}>
      {primary ? <Text style={[type.caption, { color: palette.gold, fontWeight: '700', letterSpacing: 1 }]}>PRIMARY OBJECTIVE</Text> : null}
      <Pressable onPress={() => router.push(g.href)} accessibilityRole="link" accessibilityLabel={`${g.title}. ${g.detail}`}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <g.icon size={16} color={g.color} />
          <Text style={[primary ? type.heading : type.body, { flex: 1, fontWeight: '600' }]} numberOfLines={2}>{g.title}</Text>
          {keep ? <Text style={[type.caption, { color: keep.priority === 1 ? palette.gold : palette.textMuted }]}>{keep.priority === 1 ? 'High' : keep.priority === 3 ? 'Low' : ''}</Text> : null}
        </View>
        <Text style={type.caption} numberOfLines={2}>{g.detail}</Text>
      </Pressable>
      {g.ratio !== null ? <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(g.ratio * 100) }}><ProgressBar ratio={g.ratio} color={g.color} height={4} /></View> : null}
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        <Pressable onPress={onPin} accessibilityRole="button" accessibilityLabel={primary ? 'Unpin primary objective' : `Make ${g.title} the primary objective`} style={[iconBtn, primary && { borderColor: palette.gold }]}><Pin size={14} color={primary ? palette.gold : palette.textSecondary} /></Pressable>
        {keep ? <>
          {!primary ? <Pressable onPress={() => onMove(-1)} accessibilityRole="button" accessibilityLabel="Move up" style={iconBtn}><ArrowUp size={14} color={palette.textSecondary} /></Pressable> : null}
          {!primary ? <Pressable onPress={() => onMove(1)} accessibilityRole="button" accessibilityLabel="Move down" style={iconBtn}><ArrowDown size={14} color={palette.textSecondary} /></Pressable> : null}
          <Pressable onPress={() => onEdit(keep)} accessibilityRole="button" accessibilityLabel={`Edit ${keep.name}`} style={iconBtn}><Pencil size={14} color={palette.textSecondary} /></Pressable>
          <Pressable onPress={() => update(keep.id, { completed: new Date().toISOString() })} accessibilityRole="button" accessibilityLabel={`Mark ${keep.name} complete`} style={iconBtn}><Check size={14} color={palette.success} /></Pressable>
          <Pressable onPress={() => update(keep.id, { archived: true })} accessibilityRole="button" accessibilityLabel={`Archive ${keep.name}`} style={iconBtn}><Archive size={14} color={palette.textSecondary} /></Pressable>
        </> : <Text style={type.caption}>Set in its planner</Text>}
      </View>
      {keep?.notes ? <Text style={[type.caption, { fontStyle: 'italic' }]} numberOfLines={3}>{keep.notes}</Text> : null}
    </View>
  );
}

const KINDS: [KeepGoalKind, string][] = [['building', 'Building level'], ['hero-stars', 'Hero stars'], ['collection', 'Hero collection'], ['power', 'Power'], ['custom', 'Custom']];

function GoalEditor({ goal, onClose }: { goal: KeepGoal | null; onClose: () => void }) {
  const goals = useAppStore((s) => s.keepGoals) ?? [];
  const setGoals = useAppStore((s) => s.setKeepGoals);
  const roster = useAppStore((s) => s.roster);
  const bl = useAppStore((s) => s.citadel.buildingLevels);
  const power = useAppStore((s) => s.keep?.power ?? null);
  const [g, setG] = useState<KeepGoal>(() => goal ?? { id: newGoalId(Date.now()), kind: 'building', name: '', target: 0, priority: 2, created: new Date().toISOString() });
  const [q, setQ] = useState('');
  const [dl, setDl] = useState(goal?.deadline ?? '');
  const dlOk = dl === '' || (/^\d{4}-\d{2}-\d{2}$/.test(dl) && new Date(`${dl}T12:00:00Z`).toJSON()?.slice(0, 10) === dl);
  const [target, setTarget] = useState(g.target ? String(g.target) : '');
  const [current, setCurrent] = useState(g.current !== undefined ? String(g.current) : '');
  const bad = (t: string) => t.trim() !== '' && parseNumberText(t) === null;
  const refs = useMemo(() => (g.kind === 'building' ? buildings.filter((b) => b.id !== 'citadel').map((b) => ({ id: b.id, name: b.name, max: b.maxLevel }))
    : g.kind === 'hero-stars' ? heroes.filter((h) => !q || h.name.toLowerCase().includes(q.toLowerCase())).slice(0, 24).map((h) => ({ id: h.id, name: h.name, max: 10 })) : []), [g.kind, q]);
  const p = goalProgress(g, { buildings: bl, roster, owned: Object.keys(roster).length, power });
  const autoName = () => {
    if (g.kind === 'building') { const b = buildings.find((x) => x.id === g.ref); return b ? `${b.name} to Lv. ${g.target}` : ''; }
    if (g.kind === 'hero-stars') { const h = heroes.find((x) => x.id === g.ref); return h ? `${h.name} to ${g.target}★` : ''; }
    if (g.kind === 'collection') return `Collect ${g.target} heroes`;
    if (g.kind === 'power') return `Reach ${g.target.toLocaleString('en-US')} power`;
    return '';
  };
  const name = g.name.trim() || autoName();
  const ok = !!name && g.target > 0 && (g.kind === 'custom' || g.kind === 'collection' || g.kind === 'power' || !!g.ref);
  const save = () => { const out = { ...g, name, deadline: dl || undefined }; setGoals(goal ? goals.map((x) => (x.id === g.id ? out : x)) : [...goals, out]); onClose(); };
  return (
    <BottomSheet visible onClose={onClose} title={goal ? 'Edit goal' : 'New goal'} heightRatio={0.9}>
      <View style={{ gap: space.md }}>
        {goal ? null : <ChipRow>{KINDS.map(([k, l]) => <Chip key={k} label={l} active={g.kind === k} onPress={() => setG({ ...g, kind: k, ref: undefined })} />)}</ChipRow>}
        {g.kind === 'hero-stars' ? <Field placeholder="Search heroes" value={q} onChangeText={setQ} /> : null}
        {refs.length ? <ChipRow>{refs.map((r) => <Chip key={r.id} label={r.name} active={g.ref === r.id} onPress={() => setG({ ...g, ref: r.id })} />)}</ChipRow> : null}
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Field label={`Target${bad(target) ? ' · enter a number, such as 245M' : ''}`} keyboardType="numbers-and-punctuation" value={target} onChangeText={(t) => { setTarget(t); setG({ ...g, target: parseNumberText(t) ?? 0 }); }} />
          {g.kind === 'custom' ? <Field label={`Current${bad(current) ? ' · enter a number' : ''}`} keyboardType="numbers-and-punctuation" value={current} onChangeText={(t) => { setCurrent(t); setG({ ...g, current: parseNumberText(t) ?? undefined }); }} /> : null}
        </View>
        <Text style={type.caption}>{g.kind === 'custom' ? 'Update the current value yourself.' : p.current === null ? 'Current value: not entered yet (it updates when you enter it).' : `Current value from your data: ${p.current.toLocaleString('en-US')}`}</Text>
        <Field label="Name" placeholder={autoName() || 'e.g. Save 500 speedups'} value={g.name} maxLength={120} onChangeText={(t) => setG({ ...g, name: t })} />
        <View style={{ gap: 4 }}>
          <Text style={type.caption}>Priority</Text>
          <ChipRow>{([1, 2, 3] as const).map((n) => <Chip key={n} label={n === 1 ? 'High' : n === 2 ? 'Normal' : 'Low'} active={g.priority === n} onPress={() => setG({ ...g, priority: n })} />)}</ChipRow>
        </View>
        <Field label="Deadline (optional, YYYY-MM-DD)" value={dl} maxLength={10} onChangeText={setDl} placeholder="2027-02-01" />
        <Field label="Notes (optional)" value={g.notes ?? ''} maxLength={500} multiline onChangeText={(t) => setG({ ...g, notes: t || undefined })} />
        <Button label={goal ? 'Save goal' : 'Add goal'} disabled={!ok || !dlOk || bad(current)} onPress={save} />
      </View>
    </BottomSheet>
  );
}
