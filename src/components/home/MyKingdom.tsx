/** My Kingdom: the primary development goal in detail, pinned goals in brief, and when castle data was last updated. */
import { KeepLink } from '@/components/keep/KeepLink';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowDown, ArrowUp, Castle, CheckCircle2, CircleAlert, CircleHelp, Pin, PinOff, Star } from 'lucide-react-native';
import { citadelLevels } from '@/data/seed';
import { useAppStore } from '@/store/useAppStore';
import { MAX_PINNED_GOALS, move, normaliseLayout, orderGoals, toggleIn } from '@/lib/homeLayout';
import { BASIS_TEXT, citadelReadiness } from '@/lib/homeKingdom';
import { ago } from '@/store/useRecentTools';
import { useGoalRows, type GoalRow } from '@/components/domain/GoalsCard';
import { UpdateCastle } from '@/components/domain/UpdateCastle';
import { RES_LABEL } from '@/components/domain/NextUpgrades';
import { Button, ProgressBar } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';
import { Empty, Section, TextAction } from './Section';
import { CODEX_SPOT } from '@/components/domain/codexArt';

const n = (v: number) => v.toLocaleString('en-US');

export function MyKingdom({ compact }: { compact?: boolean }) {
  const goals = useGoalRows();
  const layout = normaliseLayout(useAppStore((x) => x.homeLayout));
  const setLayout = useAppStore((x) => x.setHomeLayout);
  const inv = useAppStore((x) => x.armouryInventory);
  const [all, setAll] = useState(false);
  const ordered = orderGoals(goals, layout);
  const primary = ordered[0];
  const rest = ordered.slice(1);
  const pinnedRest = rest.filter((g) => layout.pinnedGoals.includes(g.key));
  const others = rest.filter((g) => !layout.pinnedGoals.includes(g.key));
  const secondary = all ? [...pinnedRest, ...others] : compact ? pinnedRest : [...pinnedRest, ...others].slice(0, Math.max(2, pinnedRest.length));
  // Only real timestamps: equipment materials carry one per entry; other castle data has none.
  const invAt = Object.values(inv ?? {}).reduce((m, v) => Math.max(m, v?.t ?? 0), 0);
  // Shown once a goal is set; until then the space goes to today's sections (goals are set in The Royal Keep).
  if (!goals.length) return null;
  return (
    <Section id="kingdom" title="My Kingdom" icon={Castle} summary={primary ? primary.title : 'No goals set yet'} art={primary ? undefined : CODEX_SPOT.myKingdom}>
      <KeepLink label="Manage goals in The Royal Keep" />
      {!primary ? (
        <>
          <Empty text="Set a goal to track it here: a Citadel target, equipment levels or a hero to upgrade." />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs }}>
            <Button compact label="Citadel target" onPress={() => router.push('/tools/citadel')} />
            <Button compact variant="secondary" label="Equipment goals" onPress={() => router.push('/progression?view=Equipment' as never)} />
          </View>
        </>
      ) : <Primary goal={primary} />}
      {secondary.map((g) => (
        <GoalLine key={g.key} g={g} pinned={layout.pinnedGoals.includes(g.key)}
          onPrimary={() => setLayout({ primaryGoal: g.key })}
          onPin={() => setLayout({ pinnedGoals: layout.pinnedGoals.includes(g.key) ? layout.pinnedGoals.filter((k) => k !== g.key) : toggleIn(layout.pinnedGoals, g.key, true).slice(-MAX_PINNED_GOALS) })}
          onMove={(by) => setLayout({ pinnedGoals: move(layout.pinnedGoals, g.key, by) })} />
      ))}
      {rest.length > secondary.length || all ? <TextAction label={all ? 'Show fewer goals' : `All goals (${ordered.length})`} onPress={() => setAll(!all)} /> : null}
      <Text style={[type.caption, { marginTop: space.sm, color: palette.textMuted }]}>
        {`Castle details are entered by you, not synced from the game.${invAt ? ` Equipment materials updated ${ago(invAt).toLowerCase()}.` : ''}`}
      </Text>
      <UpdateCastle />
    </Section>
  );
}

function Primary({ goal }: { goal: GoalRow }) {
  const c0 = useAppStore((x) => x.citadel);
  const ignore = useAppStore((x) => x.resourceUse === 'ignore');
  const c = useMemo(() => (ignore ? { ...c0, owned: {} } : c0), [c0, ignore]);
  const r = useMemo(() => (goal.kind === 'citadel' ? citadelReadiness(citadelLevels, c) : null), [goal.kind, c]);
  return (
    <View style={{ padding: space.sm, borderRadius: radius.md, backgroundColor: palette.bg, borderWidth: 1, borderColor: palette.goldLine }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Star size={13} color={palette.gold} fill={palette.gold} />
        <Text style={[type.caption, { color: palette.gold, fontWeight: '700' }]}>PRIMARY GOAL</Text>
      </View>
      <Text style={[type.heading, { marginTop: 2 }]}>{goal.title}</Text>
      <Text style={type.caption}>{goal.detail}</Text>
      {goal.ratio !== null ? <View style={{ marginTop: 6 }}><ProgressBar ratio={goal.ratio} color={goal.ratio >= 1 ? palette.success : palette.gold} /></View> : null}
      {r ? (
        <View style={{ marginTop: space.sm, gap: 2 }}>
          <Text style={[type.caption, { fontWeight: '700', color: palette.text }]}>{`Next: Citadel ${r.next}`}</Text>
          {r.buildings.map((b) => (
            <Row3 key={b.name} ok={b.have === undefined ? null : b.met} text={`${b.name} Lv. ${b.need}`} value={b.have === undefined ? 'not entered' : `yours Lv. ${b.have}`} />
          ))}
          {r.resources.map((x) => (
            <Row3 key={x.key} ok={x.have === undefined ? null : x.short === 0} text={`${RES_LABEL[x.key] ?? x.key} ${n(x.need)}`} value={x.have === undefined ? 'amount not entered' : x.short ? `${n(x.short)} short` : 'enough'} />
          ))}
          <Text style={[type.caption, { marginTop: 4 }]}>{BASIS_TEXT[r.basis]}</Text>
          <Text style={[type.caption, { fontWeight: '700', color: r.status === 'ready' ? palette.success : r.status === 'not-ready' ? palette.gold : palette.textSecondary }]}>
            {r.status === 'ready' ? 'Ready to upgrade, based on what you entered.' : r.status === 'not-ready' ? 'Not ready yet.' : `Can't confirm it's ready. ${r.reasons.join(' ')}`}
          </Text>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        <Button compact variant="gold" label="Continue planning" onPress={() => router.push(goal.href)} />
        <Button compact variant="secondary" label="Update levels" onPress={() => router.push(goal.kind === 'hero' ? '/tools/roster-setup' : goal.kind === 'equipment' ? '/tools/scan-equipment' : '/tools/buildings')} />
      </View>
    </View>
  );
}

/** Status shown by icon and words, not colour alone. */
function Row3({ ok, text, value }: { ok: boolean | null; text: string; value: string }) {
  const Icon = ok === null ? CircleHelp : ok ? CheckCircle2 : CircleAlert;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Icon size={13} color={ok === null ? palette.textMuted : ok ? palette.success : palette.gold} />
      <Text style={[type.caption, { flex: 1, color: palette.text }]} numberOfLines={1}>{text}</Text>
      <Text style={type.caption}>{value}</Text>
    </View>
  );
}

function GoalLine({ g, pinned, onPrimary, onPin, onMove }: { g: GoalRow; pinned: boolean; onPrimary: () => void; onPin: () => void; onMove: (by: -1 | 1) => void }) {
  const Btn = ({ icon: I, label, on }: { icon: typeof Pin; label: string; on: () => void }) => (
    <Pressable onPress={on} accessibilityRole="button" accessibilityLabel={`${label}: ${g.title}`} hitSlop={6} style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}><I size={14} color={palette.textSecondary} /></Pressable>
  );
  return (
    <View style={{ paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: palette.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable style={{ flex: 1, minWidth: 0 }} onPress={() => router.push(g.href)} accessibilityRole="link">
          <Text style={[type.body, { fontWeight: '600' }]} numberOfLines={1}>{g.title}</Text>
          <Text style={type.caption} numberOfLines={1}>{g.detail}</Text>
        </Pressable>
        <Btn icon={Star} label="Make primary goal" on={onPrimary} />
        <Btn icon={pinned ? PinOff : Pin} label={pinned ? 'Unpin goal' : 'Pin goal'} on={onPin} />
        {pinned ? <><Btn icon={ArrowUp} label="Move up" on={() => onMove(-1)} /><Btn icon={ArrowDown} label="Move down" on={() => onMove(1)} /></> : null}
      </View>
      {g.ratio !== null ? <View style={{ marginTop: 4 }}><ProgressBar ratio={g.ratio} height={4} color={g.ratio >= 1 ? palette.success : g.color} /></View> : null}
    </View>
  );
}
