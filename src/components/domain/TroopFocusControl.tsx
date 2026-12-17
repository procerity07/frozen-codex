import { Text, View } from 'react-native';
import { useAppStore } from '@/store/useAppStore';
import { Chip, ChipRow, TroopEmblem, haptic } from '@/components/ui';
import { space, type } from '@/theme';
import type { TroopFocus } from '@/types/game';

const FOCI: TroopFocus[] = ['Infantry', 'Cavalry', 'Archer', 'All'];

/** Main troop type, shown only on screens where it changes the results. Edits the saved profile preference. */
export function TroopFocusControl({ label = 'Highlight for' }: { label?: string }) {
  const focus = useAppStore((s) => s.troopFocus);
  const set = useAppStore((s) => s.setTroopFocus);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap', marginTop: space.xs }} accessibilityRole="radiogroup" accessibilityLabel="Main troop type">
      <Text style={type.caption}>{label}</Text>
      <ChipRow>
        {FOCI.map((f) => <Chip key={f} label={f} active={focus === f} leading={<TroopEmblem type={f} size={14} />} onPress={() => { haptic(); set(f); }} />)}
      </ChipRow>
    </View>
  );
}
