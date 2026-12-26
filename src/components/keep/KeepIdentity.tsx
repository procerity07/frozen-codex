import { displayName } from '@/lib/kingdom';
/** Kingdom identity over the castle banner, and the editor for it (every field optional). */
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Castle, Crown, Flower2, Pencil, Shield, TowerControl } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAppStore } from '@/store/useAppStore';
import { palette, space, type } from '@/theme';
import { BottomSheet, Button, Chip, ChipRow, Field } from '@/components/ui';
import { AvatarPicker, ProfileAvatar } from '@/components/domain/ProfileAvatar';
import { CITADEL_MAX } from '@/data/seed';
import { parseNumberText } from '@/lib/numberText';
import { CRESTS, FRAMES, TITLES, unlockedCosmetics } from '@/lib/keep/achievements';
import { useKeep, useCitadelLevel } from './useKeepData';

export const CREST_ICON: Record<string, LucideIcon> = { '': Shield, tower: TowerControl, crown: Crown, rose: Flower2 };
export const FRAME_COLOR: Record<string, string> = { '': '#C9A45C66', gold: '#E2B85C', legend: '#7FD3F0' };
export const fmtPower = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n.toLocaleString('en-US'));

export function useDisplayName(): string {
  const lord = useAppStore((s) => s.realm.lordName);
  const prof = useAppStore((s) => s.profiles.find((p) => p.id === s.activeProfile)?.name ?? '');
  // Default names like "Profile 1" read as a placeholder in the banner; the profile switcher still shows them.
  return lord || displayName(prof) || 'Commander';
}

export function KeepIdentity({ compact, onEdit }: { compact: boolean; onEdit: () => void }) {
  const keep = useKeep();
  const name = useDisplayName();
  const realm = useAppStore((s) => s.realm.number);
  const citadel = useCitadelLevel();
  const have = useAppStore((s) => s.trophies);
  const cos = unlockedCosmetics(have ?? {});
  const title = cos.titles.includes(keep.title) ? TITLES[keep.title] : '';
  const crest = cos.crests.includes(keep.crest) ? keep.crest : '';
  const frame = cos.frames.includes(keep.frame) ? keep.frame : '';
  const Crest = CREST_ICON[crest] ?? Shield;
  const size = compact ? 56 : 84;
  const facts = [realm ? `Kingdom #${realm}` : null, keep.allianceTag || keep.allianceName ? `${keep.allianceTag ? `[${keep.allianceTag}] ` : ''}${keep.allianceName}`.trim() : null].filter(Boolean) as string[];
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end', padding: compact ? space.md : space.lg }}>
      <Text style={[type.caption, { color: palette.gold, letterSpacing: 2, fontWeight: '700' }]} accessibilityRole="header">THE ROYAL KEEP</Text>
      {compact ? null : <Text style={[type.caption, { color: '#D9CFB8', marginBottom: space.sm }]}>Your Kingdom. Your Progress. Your Legacy.</Text>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: compact ? 4 : 0 }}>
        <View style={{ borderRadius: size, padding: 3, borderWidth: 2, borderColor: FRAME_COLOR[frame] ?? FRAME_COLOR[''] }}><ProfileAvatar size={size} /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Crest size={compact ? 16 : 18} color={palette.gold} accessibilityLabel="Heraldic crest" />
            <Text style={[compact ? type.heading : type.title, { color: '#F6EEDB', flexShrink: 1 }]} numberOfLines={1}>{name}</Text>
          </View>
          {title ? <Text style={[type.caption, { color: palette.gold, fontStyle: 'italic' }]} numberOfLines={1}>{title}</Text> : null}
          <Text style={[type.caption, { color: '#D9CFB8' }]} numberOfLines={2}>
            {[citadel !== null ? `Citadel ${citadel}` : 'Citadel not set', keep.power !== null ? `Power ${fmtPower(keep.power)}` : null, ...facts].filter(Boolean).join(' · ')}
          </Text>
        </View>
        <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel="Edit kingdom profile" hitSlop={6}
          style={{ minHeight: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: palette.goldLine, backgroundColor: 'rgba(6,11,24,0.7)', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Pencil size={14} color={palette.gold} />{compact ? null : <Text style={[type.caption, { color: palette.gold, fontWeight: '600' }]}>Edit</Text>}
        </Pressable>
      </View>
    </View>
  );
}

const toNum = (t: string): number | null => parseNumberText(t);

export function KeepProfileEditor({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const keep = useKeep();
  const realm = useAppStore((s) => s.realm);
  const citadel = useCitadelLevel();
  const have = useAppStore((s) => s.trophies);
  const st = useAppStore.getState();
  const cos = unlockedCosmetics(have ?? {});
  const [avatar, setAvatar] = useState(false);
  const [profile] = useState(st.activeProfile);
  const [first, setFirst] = useState({ cit: citadel === null ? '' : String(citadel), pow: keep.power === null ? '' : String(keep.power) });
  const [cit, setCit] = useState(first.cit);
  const [pow, setPow] = useState(first.pow);
  const powErr = pow.trim() !== '' && toNum(pow) === null ? 'Enter a number, such as 245M' : '';
  // Also saved when a box is left, or the page is closed with Back.
  const save = () => {
    if (useAppStore.getState().activeProfile !== profile) return;
    const c = toNum(cit);
    // Only what was typed here is saved.
    if (cit !== first.cit && c !== null && c >= 1 && c <= CITADEL_MAX && c !== citadel) {
      const cur = useAppStore.getState().citadel;
      st.setCitadel({ from: Math.floor(c), levelSet: true, to: Math.max(cur.to, Math.min(CITADEL_MAX, Math.floor(c) + 1)) });
    }
    if (pow !== first.pow && !powErr) st.setKeep({ power: toNum(pow) }); // unclear text never replaces the saved number
    setFirst({ cit, pow: powErr ? first.pow : pow });
  };
  const latest = useRef(save);
  latest.current = save;
  useEffect(() => () => latest.current(), []);
  const close = () => { save(); onClose(); };
  const citErr = cit.trim() !== '' && (toNum(cit) === null || toNum(cit)! < 1 || toNum(cit)! > CITADEL_MAX) ? `Enter 1–${CITADEL_MAX}` : '';
  return (
    <BottomSheet visible={visible} onClose={close} title="Kingdom profile" subtitle="Every field is optional and stays on this device" heightRatio={0.9}>
      <View style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <ProfileAvatar size={64} />
          <Button compact variant="secondary" label="Choose hero portrait" onPress={() => setAvatar(true)} />
        </View>
        <AvatarPicker visible={avatar} onClose={() => setAvatar(false)} />
        <Field label="Lord name" value={realm.lordName} maxLength={60} onChangeText={(v) => st.setRealm({ lordName: v })} placeholder="As shown in game" />
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Field label="Kingdom number" value={realm.number} maxLength={20} keyboardType="number-pad" onChangeText={(v) => { const n = v.replace(/[^0-9]/g, ''); st.setRealm({ number: n, server: n }); }} />
          <Field label={`Citadel level${citErr ? ` (${citErr})` : ''}`} value={cit} keyboardType="number-pad" onChangeText={setCit} onBlur={save} placeholder="Not set" />
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <View style={{ width: 96 }}><Field label="Alliance tag" value={keep.allianceTag} maxLength={8} autoCapitalize="characters" onChangeText={(v) => st.setKeep({ allianceTag: v })} /></View>
          <Field label="Alliance name" value={keep.allianceName} maxLength={60} onChangeText={(v) => st.setKeep({ allianceName: v })} />
        </View>
        <Field label={`Power (from your Lord profile)${powErr ? ` · ${powErr}` : ''}`} value={pow} keyboardType="numbers-and-punctuation" onChangeText={setPow} onBlur={save} placeholder="Not entered" />
        <Picker label="Title" none="No title" options={cos.titles} names={TITLES} value={keep.title} onPick={(v) => st.setKeep({ title: v })} />
        <Picker label="Crest" none="Shield" options={cos.crests} names={CRESTS} value={keep.crest} onPick={(v) => st.setKeep({ crest: v })} />
        <Picker label="Portrait frame" none="Plain" options={cos.frames} names={FRAMES} value={keep.frame} onPick={(v) => st.setKeep({ frame: v })} />
        <Text style={type.caption}>Titles, crests and frames unlock with Kingdom achievements. They are Frozen Codex cosmetics, not in-game rewards.</Text>
        <Button label="Done" onPress={close} disabled={!!citErr || !!powErr} />
      </View>
    </BottomSheet>
  );
}

function Picker({ label, none, options, names, value, onPick }: { label: string; none: string; options: string[]; names: Record<string, string>; value: string; onPick: (v: string) => void }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={type.caption}>{label}{options.length ? '' : ' · unlock one with an achievement'}</Text>
      <ChipRow>
        <Chip label={none} active={!options.includes(value)} onPress={() => onPick('')} />
        {options.map((o) => <Chip key={o} label={names[o] ?? o} active={value === o} onPress={() => onPick(o)} />)}
      </ChipRow>
    </View>
  );
}

export { Castle as KeepIcon };
