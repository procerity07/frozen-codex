/** Builder, Tech and Training gear: the totals card and the sheet for choosing a piece. The slots themselves are drawn by LordInfo. */
import { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { BottomSheet, Button, Chip, haptic } from '@/components/ui';
import { palette, radius, space, tint, type } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { SET_GEAR, SET_GEAR_SLOTS, SET_GEAR_STARS, cutLines, gearCut, gearKey, pieceCut, pieceName, sameStars, setBonus, wornStars, type SetGearId, type SetGearSlot } from '@/lib/setGear';

/** Choose (or take off) the piece in one slot. */
export function SetGearSheet({ set, slot, onClose }: { set: SetGearId; slot: SetGearSlot | null; onClose: () => void }) {
  const worn = useAppStore((s) => s.citadel.setGear);
  const save = useAppStore((s) => s.setCitadel);
  const wear = (n?: number) => { const next = { ...worn }; if (n) next[gearKey(set, slot!)] = n; else delete next[gearKey(set, slot!)]; save({ setGear: next }); haptic(); onClose(); };
  const now = slot ? wornStars(worn, set, slot) : undefined;
  return (
    <BottomSheet visible={!!slot} onClose={onClose} title={slot ? `${SET_GEAR[set].name} gear: ${SET_GEAR[set].slots[slot].label}` : ''} subtitle="Choose the piece you have">
      {slot ? (
        <View style={{ gap: space.sm }}>
          {[...SET_GEAR_STARS].reverse().map((n) => (
            <Pressable key={n} onPress={() => wear(n)} accessibilityRole="button" accessibilityState={{ selected: now === n }}
              style={({ pressed }) => ({ padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: now === n ? palette.gold : palette.border, backgroundColor: now === n ? tint(palette.gold, 0.12) : palette.surface, opacity: pressed ? 0.8 : 1 })}>
              <Text style={[type.body, { fontWeight: '700' }]}>{`${n}★ ${pieceName(set, slot, n)}`}</Text>
              <Text style={[type.caption, { marginTop: 2 }]}>{cutLines(pieceCut(set, slot, n)).map(([k, v]) => `${k} ${v}`).join(' · ')}</Text>
            </Pressable>
          ))}
          {now ? <Button variant="secondary" label="Take it off" onPress={() => wear()} /> : null}
        </View>
      ) : null}
    </BottomSheet>
  );
}

const Line = ({ k, v }: { k: string; v: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.sm }}><Text style={type.bodySecondary}>{k}</Text><Text style={[type.body, { color: palette.success, flexShrink: 1, textAlign: 'right' }]}>{v}</Text></View>
);

/** What the worn pieces give, with a quick way to set all six. */
export function SetGearTotals({ set, footer }: { set: SetGearId; footer?: ReactNode }) {
  const worn = useAppStore((s) => s.citadel.setGear);
  const save = useAppStore((s) => s.setCitadel);
  const all = sameStars(worn, set);
  const total = cutLines(gearCut(worn, set));
  const bonus = setBonus(set, all);
  const setAll = (n: number) => { const next = { ...worn }; for (const s of SET_GEAR_SLOTS) if (n) next[gearKey(set, s)] = n; else delete next[gearKey(set, s)]; save({ setGear: next }); };
  return (
    <View>
      <Text style={[type.body, { fontWeight: '700', color: palette.gold }]}>{`${SET_GEAR[set].name} gear`}</Text>
      <Text style={[type.caption, { marginTop: 2 }]}>{`${SET_GEAR[set].about}. Set all six pieces at once:`}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        {[0, ...SET_GEAR_STARS].map((n) => <Chip key={n} label={n ? `${n}★` : 'None'} active={all === n} onPress={() => setAll(n)} />)}
      </View>
      {total.length ? <View style={{ marginTop: space.md, gap: 2 }}>{total.map(([k, v]) => <Line key={k} k={k} v={v} />)}</View> : null}
      {bonus.length ? <View style={{ marginTop: space.sm, gap: 2 }}><Text style={type.caption}>{`Extra for six ${all}★ pieces`}</Text>{bonus.map(([k, v]) => <Line key={k} k={k} v={v} />)}</View> : null}
      {footer}
      <Text style={[type.caption, { marginTop: space.sm }]}>{SET_GEAR[set].checked}</Text>
    </View>
  );
}

const USE: Record<SetGearId, { text: string; label: string; to: string }> = {
  build: { text: 'The Citadel planner doesn’t read this yet: type these cuts into its Cost reduction and Flat cut boxes.', label: 'Open Citadel planner', to: '/tools/citadel' },
  tech: { text: 'The Research planner uses this gear for its costs.', label: 'Open Research planner', to: '/tools/research' },
  train: { text: 'The Training Calculator doesn’t read this yet: add it to your training speed there.', label: 'Open Training Calculator', to: '/tools/training' },
};
export function SetGearUse({ set }: { set: SetGearId }) {
  const u = USE[set];
  return <View style={{ marginTop: space.md, gap: space.sm }}><Text style={type.caption}>{u.text}</Text><Button compact variant="secondary" label={u.label} onPress={() => router.push(u.to as never)} /></View>;
}
