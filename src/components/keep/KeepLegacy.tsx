/** Kingdom achievements (Trophy Room), the Royal Chronicle and progression charts. Cosmetic only; no in-game rewards. */
import { memo, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import Svg, { Circle as SvgCircle, Polyline } from 'react-native-svg';
import { Award, Lock, Pin } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { palette, radius, space, type } from '@/theme';
import { BottomSheet, Button, Chip, ChipRow, ProgressBar } from '@/components/ui';
import { TextAction } from '@/components/home/Section';
import { CRESTS, FRAMES, TITLES, TROPHIES } from '@/lib/keep/achievements';
import { groupByDay } from '@/lib/keep/chronicle';
import { chartable, heroGrowth, series, type Point, type Range } from '@/lib/keep/stats';
import type { ChronEvent, ChronKind } from '@/lib/keep/types';
import { useKeep, useKeepFacts } from './useKeepData';

export const TrophyRoom = memo(function TrophyRoom({ preview }: { preview?: boolean }) {
  const have = useAppStore((s) => s.trophies) ?? {};
  const facts = useKeepFacts();
  const keep = useKeep();
  const setKeep = useAppStore((s) => s.setKeep);
  const [open, setOpen] = useState(false);
  const earned = TROPHIES.filter((t) => have[t.id]);
  const pinned = keep.pinned.map((id) => TROPHIES.find((t) => t.id === id)).filter((t): t is (typeof TROPHIES)[number] => !!t && !!have[t.id]);
  const list = (all: boolean) => (all ? TROPHIES : pinned.length ? pinned : earned.slice(-3).reverse());
  const pin = (id: string) => setKeep({ pinned: keep.pinned.includes(id) ? keep.pinned.filter((x) => x !== id) : [...keep.pinned, id].slice(-3) });
  const card = (t: (typeof TROPHIES)[number], full: boolean) => {
    const h = have[t.id]; const p = t.progress(facts);
    const reward = t.reward ? [t.reward.title ? `Title: ${TITLES[t.reward.title]}` : '', t.reward.crest ? `Crest: ${CRESTS[t.reward.crest]}` : '', t.reward.frame ? `Frame: ${FRAMES[t.reward.frame]}` : ''].filter(Boolean).join(' · ') : '';
    return (
      <View key={t.id} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: palette.border, opacity: h ? 1 : 0.75 }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: h ? 'rgba(226,184,92,0.16)' : palette.bg, borderWidth: 1, borderColor: h ? palette.goldLine : palette.border }}>
          {h ? <Award size={16} color={palette.gold} /> : <Lock size={14} color={palette.textMuted} />}
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={[type.body, { fontWeight: '600', color: h ? palette.text : palette.textSecondary }]}>{t.name}</Text>
          <Text style={type.caption}>{t.description}</Text>
          {h ? <Text style={[type.caption, { color: palette.success }]}>{h.found ? `Recognised ${h.at.slice(0, 10)} (already met when first checked)` : `Earned ${h.at.slice(0, 10)}`}</Text>
            : p ? <View style={{ gap: 2 }}><Text style={type.caption}>{p.have} / {p.need}</Text><ProgressBar ratio={p.need ? p.have / p.need : 0} color={palette.gold} height={3} /></View> : <Text style={type.caption}>Not yet</Text>}
          {full && reward ? <Text style={[type.caption, { color: palette.gold }]}>Unlocks {reward}</Text> : null}
        </View>
        {full && h ? <Pressable onPress={() => pin(t.id)} accessibilityRole="button" accessibilityLabel={keep.pinned.includes(t.id) ? `Unpin ${t.name}` : `Pin ${t.name}`} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}><Pin size={14} color={keep.pinned.includes(t.id) ? palette.gold : palette.textMuted} /></Pressable> : null}
      </View>
    );
  };
  return (
    <View>
      <Text style={type.caption}>{earned.length} of {TROPHIES.length} earned · Frozen Codex milestones, not in-game rewards</Text>
      {preview ? list(false).map((t) => card(t, false)) : null}
      {preview && !earned.length ? <Text style={[type.caption, { marginTop: 4 }]}>Your first achievement arrives as soon as you name your kingdom or enter your Citadel level.</Text> : null}
      <TextAction label="Open the Trophy Room" onPress={() => setOpen(true)} />
      {open ? (
        <BottomSheet visible onClose={() => setOpen(false)} title="The Trophy Room" subtitle="Pin up to three · choose titles, crests and frames in Edit profile" heightRatio={0.9}>
          {TROPHIES.map((t) => card(t, true))}
        </BottomSheet>
      ) : null}
    </View>
  );
});

const KIND_GROUP: Record<string, ChronKind[]> = { All: [], Castle: ['citadel'], Buildings: ['building'], Heroes: ['hero', 'hero-stars', 'hero-enh'], Goals: ['goal'], Achievements: ['achievement'], Power: ['power'] };
const PAGE = 40;
const fmtDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const RoyalChronicle = memo(function RoyalChronicle() {
  const list = useAppStore((s) => s.chronicle) ?? [];
  const clear = useAppStore((s) => s.clearChronicle);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState('All');
  const [n, setN] = useState(PAGE);
  const filtered = f === 'All' ? list : list.filter((e) => KIND_GROUP[f]!.includes(e.kind));
  const row = (e: ChronEvent) => (
    <Pressable key={e.id} disabled={!e.href} onPress={() => e.href && router.push(e.href as Href)} accessibilityRole={e.href ? 'link' : undefined}
      style={{ flexDirection: 'row', gap: space.sm, paddingVertical: 5, alignItems: 'center' }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: e.correction ? palette.textMuted : e.kind === 'achievement' ? palette.gold : palette.cyan }} />
      <Text style={[type.body, { flex: 1, color: e.correction ? palette.textSecondary : palette.text }]}>{e.text}{e.correction ? ' (correction)' : ''}</Text>
      <Text style={type.caption}>{new Date(e.at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</Text>
    </Pressable>
  );
  const doClear = () => {
    const ok = () => { clear(); setOpen(false); };
    if (Platform.OS === 'web') { if (window.confirm('Clear the Royal Chronicle for this profile? This cannot be undone.')) ok(); }
    else Alert.alert('Clear the Royal Chronicle?', 'All history entries for this profile are removed.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Clear', style: 'destructive', onPress: ok }]);
  };
  return (
    <View>
      {list.length ? list.slice(0, 4).map(row) : <Text style={type.caption}>Your kingdom's history starts now. Changes you confirm, like a new Citadel level or a new hero, are recorded here. Nothing from before is invented.</Text>}
      {list.length ? <TextAction label={`Open the full Chronicle (${list.length})`} onPress={() => setOpen(true)} /> : null}
      {open ? (
        <BottomSheet visible onClose={() => setOpen(false)} title="The Royal Chronicle" subtitle="This profile's recorded progress" heightRatio={0.9}>
          <ChipRow>{Object.keys(KIND_GROUP).map((k) => <Chip key={k} label={k} active={f === k} onPress={() => { setF(k); setN(PAGE); }} />)}</ChipRow>
          {groupByDay(filtered.slice(0, n)).map((g) => (
            <View key={g.day} style={{ marginTop: space.sm }}>
              <Text style={[type.caption, { color: palette.gold, fontWeight: '700' }]}>{fmtDay(g.day)}</Text>
              {g.items.map(row)}
            </View>
          ))}
          {!filtered.length ? <Text style={[type.caption, { marginTop: space.sm }]}>Nothing recorded in this category yet.</Text> : null}
          {filtered.length > n ? <TextAction label="Show older entries" onPress={() => setN(n + PAGE)} /> : null}
          <View style={{ marginTop: space.lg }}><Button variant="secondary" label="Clear history" onPress={doClear} /></View>
        </BottomSheet>
      ) : null}
    </View>
  );
});

export const KingdomStatistics = memo(function KingdomStatistics() {
  const list = useAppStore((s) => s.chronicle) ?? [];
  const [range, setRange] = useState<Range>(30);
  const now = Date.now();
  const sets = useMemo(() => [
    { key: 'citadel', label: 'Citadel level', pts: series(list, 'citadel', range, now), color: palette.gold },
    { key: 'power', label: 'Power', pts: series(list, 'power', range, now), color: palette.cyan },
    { key: 'heroes', label: 'Heroes added since tracking began', pts: heroGrowth(list, range, now), color: palette.success },
  ].filter((s) => chartable(s.pts)), [list, range]);
  return (
    <View style={{ gap: space.sm }}>
      <ChipRow>{([7, 30, 90, 0] as Range[]).map((r) => <Chip key={r} label={r ? `${r} days` : 'All time'} active={range === r} onPress={() => setRange(r)} />)}</ChipRow>
      {sets.length ? sets.map((s) => <Chart key={s.key} label={s.label} pts={s.pts} color={s.color} />)
        : <Text style={type.caption}>Charts appear once at least two changes are recorded in this period. They only use updates you make; nothing is filled in.</Text>}
    </View>
  );
});

function Chart({ label, pts, color }: { label: string; pts: Point[]; color: string }) {
  const [w, setW] = useState(300); const h = 80;
  const t0 = pts[0]!.t, t1 = pts[pts.length - 1]!.t, v0 = Math.min(...pts.map((p) => p.v)), v1 = Math.max(...pts.map((p) => p.v));
  const x = (t: number) => (t1 === t0 ? w / 2 : 6 + ((t - t0) / (t1 - t0)) * (w - 12));
  const y = (v: number) => (v1 === v0 ? h / 2 : h - 6 - ((v - v0) / (v1 - v0)) * (h - 12));
  const first = pts[0]!, last = pts[pts.length - 1]!;
  const summary = `${label}: from ${first.v.toLocaleString('en-US')} on ${new Date(first.t).toISOString().slice(0, 10)} to ${last.v.toLocaleString('en-US')} on ${new Date(last.t).toISOString().slice(0, 10)}, ${pts.length} recorded points.`;
  return (
    <View onLayout={(e) => setW(Math.max(120, e.nativeEvent.layout.width))} accessible accessibilityLabel={summary} style={{ padding: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border, gap: 4 }}>
      <Text style={[type.caption, { fontWeight: '700' }]}>{label}</Text>
      <Svg width={w} height={h}>
        <Polyline points={pts.map((p) => `${x(p.t)},${y(p.v)}`).join(' ')} fill="none" stroke={color} strokeWidth={2} />
        {pts.map((p, i) => <SvgCircle key={i} cx={x(p.t)} cy={y(p.v)} r={3} fill={color} />)}
      </Svg>
      <Text style={type.caption}>{summary}</Text>
    </View>
  );
}
