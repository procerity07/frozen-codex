/** The Royal Court: a featured hero and up to four favourites, chosen by the player (never ranked by the app). */
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Crown, Plus } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { palette, radius, space, type } from '@/theme';
import { BottomSheet, Button, Field, ProgressBar } from '@/components/ui';
import { HeroPortrait } from '@/components/domain/HeroPortrait';
import { heroes } from '@/data/seed';
import { enhancementLabel } from '@/lib/roster';
import { HERO_TOTAL, useKeep } from './useKeepData';
import { FRAME_COLOR } from './KeepIdentity';

export function RoyalCourt({ wide }: { wide: boolean }) {
  const keep = useKeep();
  const roster = useAppStore((s) => s.roster);
  const setKeep = useAppStore((s) => s.setKeep);
  const [pick, setPick] = useState<number | null>(null);
  const court = keep.court.map((id) => heroes.find((h) => h.id === id)).filter((h): h is (typeof heroes)[number] => !!h);
  const featured = court[0];
  const owned = Object.keys(roster).length;
  const e = featured ? roster[featured.id] : undefined;
  const choose = (slot: number, id: string | null) => {
    const next = [...keep.court];
    if (id === null) next.splice(slot, 1); else { const dup = next.indexOf(id); if (dup >= 0) next.splice(dup, 1); next.splice(Math.min(slot, next.length), slot < next.length ? 1 : 0, id); }
    setKeep({ court: next.slice(0, 5) }); setPick(null);
  };
  const big = wide ? 112 : 96;
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        <Pressable onPress={() => (featured ? router.push(`/hero/${featured.id}` as Href) : setPick(0))} accessibilityRole="button" accessibilityLabel={featured ? `Featured hero ${featured.name}. Open hero` : 'Choose a featured hero'}
          style={{ borderRadius: radius.lg, padding: 3, borderWidth: 2, borderColor: FRAME_COLOR[keep.frame] ?? palette.goldLine }}>
          {featured ? <HeroPortrait hero={featured} size={big} emblem={false} /> : <View style={{ width: big, height: big, alignItems: 'center', justifyContent: 'center' }}><Crown size={28} color={palette.textMuted} /><Text style={type.caption}>Choose</Text></View>}
        </Pressable>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text style={[type.caption, { color: palette.gold, fontWeight: '700', letterSpacing: 1 }]}>FEATURED HERO</Text>
          <Text style={type.heading} numberOfLines={1}>{featured ? featured.name : 'None chosen'}</Text>
          {featured ? <Text style={type.caption}>{e ? `${e.stars}★ · ${enhancementLabel(e.enhancement)} · Lv ${e.level}${featured.rarity >= 5 ? ` · Bond ${e.bond}` : ''}` : 'Not in your heroes yet'}</Text> : <Text style={type.caption}>Pick any hero to stand at the head of your court. Your roster is not changed.</Text>}
          {featured ? <Pressable onPress={() => setPick(0)} accessibilityRole="button"><Text style={[type.caption, { color: palette.cyan }]}>Change featured hero</Text></Pressable> : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        {[1, 2, 3, 4].map((slot) => {
          const h = court[slot];
          return (
            <Pressable key={slot} onPress={() => setPick(slot)} accessibilityRole="button" accessibilityLabel={h ? `Favourite ${slot}: ${h.name}. Change` : `Add favourite hero ${slot}`}
              style={{ alignItems: 'center', width: 64, gap: 2 }}>
              {h ? <HeroPortrait hero={h} size={56} emblem={false} shape="circle" /> : <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 1, borderStyle: 'dashed', borderColor: palette.border, alignItems: 'center', justifyContent: 'center' }}><Plus size={18} color={palette.textMuted} /></View>}
              <Text style={[type.caption, { fontSize: 10 }]} numberOfLines={1}>{h ? h.name : 'Add'}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ gap: 2 }}>
        <Text style={type.caption}>{owned} of {HERO_TOTAL} heroes collected ({Math.round((owned / HERO_TOTAL) * 100)}%)</Text>
        <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: HERO_TOTAL, now: owned }}><ProgressBar ratio={owned / HERO_TOTAL} color={palette.gold} height={4} /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        <Button compact variant="secondary" label="My Heroes" onPress={() => router.push('/heroes?view=Mine' as Href)} />
        <Button compact variant="secondary" label="Update heroes" onPress={() => router.push('/tools/roster-setup')} />
        <Button compact variant="secondary" label="Bonds" onPress={() => router.push('/heroes?view=Reference' as Href)} />
      </View>
      {pick !== null ? <CourtPicker slot={pick} current={keep.court[pick] ?? null} onPick={(id) => choose(pick, id)} onClose={() => setPick(null)} /> : null}
    </View>
  );
}

function CourtPicker({ slot, current, onPick, onClose }: { slot: number; current: string | null; onPick: (id: string | null) => void; onClose: () => void }) {
  const roster = useAppStore((s) => s.roster);
  const [q, setQ] = useState('');
  const [mine, setMine] = useState(true);
  const list = useMemo(() => heroes.filter((h) => (!mine || roster[h.id]) && (!q || h.name.toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.name.localeCompare(b.name)), [q, mine, roster]);
  return (
    <BottomSheet visible onClose={onClose} title={slot === 0 ? 'Featured hero' : `Favourite ${slot}`} subtitle="Only changes your showcase" heightRatio={0.85}>
      <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', marginBottom: space.sm }}>
        <Field placeholder="Search heroes" value={q} onChangeText={setQ} />
        <Pressable onPress={() => setMine(!mine)} accessibilityRole="switch" accessibilityState={{ checked: mine }} style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 20, borderWidth: 1, borderColor: mine ? palette.gold : palette.border }}>
          <Text style={[type.caption, { color: mine ? palette.gold : palette.textSecondary }]}>My heroes only</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {list.map((h) => (
          <Pressable key={h.id} onPress={() => onPick(h.id)} accessibilityRole="radio" accessibilityState={{ checked: current === h.id }} accessibilityLabel={h.name}
            style={{ width: 68, alignItems: 'center', padding: 2, borderRadius: radius.md, borderWidth: 2, borderColor: current === h.id ? palette.gold : 'transparent' }}>
            <HeroPortrait hero={h} size={56} emblem={false} shape="circle" />
            <Text style={[type.caption, { fontSize: 10 }]} numberOfLines={1}>{h.name}</Text>
          </Pressable>
        ))}
        {!list.length ? <Text style={type.caption}>{mine ? 'No owned heroes match. Turn off "My heroes only" to choose any hero.' : 'No hero matches.'}</Text> : null}
      </View>
      {current ? <View style={{ marginTop: space.md }}><Button variant="secondary" label="Remove from court" onPress={() => onPick(null)} /></View> : null}
    </BottomSheet>
  );
}
