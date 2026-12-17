/** The profile's chosen hero portrait (falls back to the troop emblem) and the picker to choose it. */
import { useMemo, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { heroes } from '@/data/seed';
import { useAppStore } from '@/store/useAppStore';
import { palette, radius, space, type } from '@/theme';
import { BottomSheet, Button, Field, TroopEmblem } from '@/components/ui';
import { HeroPortrait } from '@/components/domain/HeroPortrait';

/** The hero for an avatar id, or null when the id is not a known hero (never borrows another portrait). */
export const avatarHeroFor = (id: string | null | undefined) => (id ? heroes.find((h) => h.id === id) ?? null : null);

export function ProfileAvatar({ size = 40 }: { size?: number }) {
  const id = useAppStore((s) => s.avatarHero);
  const focus = useAppStore((s) => s.troopFocus);
  const hero = avatarHeroFor(id);
  if (hero) return <HeroPortrait hero={hero} size={size} emblem={false} shape="circle" />;
  return (
    <View accessibilityLabel="Profile emblem" style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: palette.goldLine, backgroundColor: palette.surface, alignItems: 'center', justifyContent: 'center' }}>
      <TroopEmblem type={focus} size={Math.round(size * 0.55)} />
    </View>
  );
}

export function AvatarPicker({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const current = useAppStore((s) => s.avatarHero);
  const setAvatar = useAppStore((s) => s.setAvatarHero);
  const [q, setQ] = useState('');
  const [pick, setPick] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return [...heroes].filter((h) => !t || h.name.toLowerCase().includes(t)).sort((a, b) => a.name.localeCompare(b.name));
  }, [q]);
  const chosen = avatarHeroFor(pick ?? current);
  const cell = width < 400 ? 64 : 72;
  const close = () => { setPick(null); setQ(''); onClose(); };
  return (
    <BottomSheet visible={visible} onClose={close} title="Choose avatar" subtitle="Shown for this profile only" heightRatio={0.85}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.md }}>
        {chosen ? <HeroPortrait hero={chosen} size={72} emblem={false} shape="circle" /> : <ProfileAvatar size={72} />}
        <View style={{ flex: 1 }}>
          <Text style={type.heading}>{chosen ? chosen.name : 'Troop emblem'}</Text>
          <Text style={type.caption}>{chosen ? 'Preview' : 'No hero chosen; your troop emblem is used.'}</Text>
        </View>
      </View>
      <Field placeholder="Search heroes" value={q} onChangeText={setQ} accessibilityLabel="Search heroes" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginVertical: space.md }}>
        {list.map((h) => {
          const on = (pick ?? current) === h.id;
          return (
            <Pressable key={h.id} onPress={() => setPick(h.id)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={h.name}
              style={{ width: cell, alignItems: 'center', gap: 2, padding: 2, borderRadius: radius.md, borderWidth: 2, borderColor: on ? palette.gold : 'transparent' }}>
              <HeroPortrait hero={h} size={cell - 12} emblem={false} shape="circle" />
              <Text style={[type.caption, { fontSize: 10, textAlign: 'center' }]} numberOfLines={1}>{h.name}</Text>
            </Pressable>
          );
        })}
        {!list.length ? <Text style={type.caption}>No hero matches “{q}”.</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}><Button variant="secondary" label="Use troop emblem" onPress={() => { setAvatar(null); close(); }} /></View>
        <View style={{ flex: 1 }}><Button label="Save" disabled={!pick} onPress={() => { setAvatar(pick); close(); }} /></View>
      </View>
    </BottomSheet>
  );
}
