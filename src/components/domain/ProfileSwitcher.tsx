import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { ChevronDown, Plus, Trash2, Users } from 'lucide-react-native';
import { BottomSheet, Button, Chip, ChipRow, Field, haptic } from '@/components/ui';
import { MAX_PROFILES, useAppStore } from '@/store/useAppStore';
import { palette, space, type } from '@/theme';

/** Several game accounts on one device. Each profile keeps its own heroes, Citadel, stats and so on. */
export function ProfileSwitcher() {
  const profiles = useAppStore((s) => s.profiles);
  const active = useAppStore((s) => s.activeProfile);
  const { addProfile, renameProfile, removeProfile, switchProfile } = useAppStore.getState();
  const current = profiles.find((p) => p.id === active) ?? profiles[0]!;
  const [newName, setNewName] = useState('');
  const [rename, setRename] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  return (
    <>
    <Pressable onPress={() => { haptic(); setOpen(true); }} accessibilityRole="button" accessibilityLabel={`Profile: ${current.name}. Change profile`} hitSlop={10}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 20, borderWidth: 1, borderColor: palette.border, maxWidth: 220 }, pressed && { opacity: 0.7 }]}>
      <Users size={16} color={palette.cyan} />
      <Text style={[type.caption, { color: palette.cyan, flexShrink: 1 }]} numberOfLines={1}>{current.name}</Text>
      <ChevronDown size={14} color={palette.cyan} />
    </Pressable>
    <BottomSheet visible={open} onClose={() => setOpen(false)} title="Profiles" heightRatio={0.7}>
      <Text style={[type.caption, { marginBottom: space.sm }]}>One profile per game account. Each keeps its own heroes, curios, Soulfice, Citadel, stats, speedups, bag, checklist and calculators. Settings, alerts and reminders are shared by all profiles.</Text>
      <ChipRow>
        {profiles.map((p) => (
          <Chip key={p.id} label={p.name} active={p.id === active} onPress={() => { switchProfile(p.id); setRename(null); setOpen(false); }} />
        ))}
      </ChipRow>

      <Text style={[type.label, { marginTop: space.md }]}>Name of this profile</Text>
      <Field value={rename ?? current.name} onChangeText={setRename} onBlur={() => { if (rename !== null) { renameProfile(current.id, rename); setRename(null); } }} placeholder="e.g. your in-game name" />

      <Text style={[type.label, { marginTop: space.sm }]}>Add a profile ({profiles.length} of {MAX_PROFILES})</Text>
      {profiles.length < MAX_PROFILES ? (<>
        <Field value={newName} onChangeText={setNewName} placeholder={`Profile ${profiles.length + 1}`} />
        <Button icon={Plus} label="Add and switch to it" onPress={() => { haptic(); switchProfile(addProfile(newName)); setNewName(''); setRename(null); }} />
      </>) : <Text style={type.caption}>Delete a profile to add another.</Text>}
      {profiles.length > 1 ? (
        <View style={{ marginTop: space.sm }}>
          <Button icon={Trash2} variant="ghost" label={`Delete "${current.name}"`} onPress={() => {
            Alert.alert(`Delete "${current.name}"?`, 'Everything saved in this profile is removed from this device. Copy its code or export a backup first if you want to keep it.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Delete', style: 'destructive', onPress: () => { removeProfile(current.id); setRename(null); } },
            ]);
          }} />
        </View>
      ) : null}
    </BottomSheet>
    </>
  );
}
