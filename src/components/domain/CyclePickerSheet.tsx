/** The shared cycle-week sheet, opened from Home's banner or the Events week header. One instance in the tab layout. */
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui';
import { useUi } from '@/store/useUi';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { space, type } from '@/theme';
import { CycleWeekPicker } from './CycleWeekPicker';

/** Controlled use (event pages, which can open without the tab layout): pass visible/onClose; the player stays on the page. */
export function CyclePickerSheet({ visible, onClose }: { visible?: boolean; onClose?: () => void } = {}) {
  const shared = useUi((s) => s.cyclePicker);
  const setShared = useUi((s) => s.setCyclePicker);
  const local = visible !== undefined;
  const open = local ? visible : shared;
  const setOpen = (v: boolean) => { if (local) { if (!v) onClose?.(); } else setShared(v); };
  const confirmed = useAppStore((s) => s.cycleConfirmed);
  const confirm = useAppStore((s) => s.confirmCycle);
  const now = useNow(60_000);
  return (
    <BottomSheet visible={open} onClose={() => setOpen(false)} title="Event week" subtitle="Which week of the 4-week rotation your realm is in" heightRatio={0.7}>
      <View style={{ gap: space.sm }}>
        <CycleWeekPicker now={now} />
        <Text style={type.caption}>Saved on this device. A change here updates Home, Events and the recommendations together.</Text>
        <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
          {!confirmed ? <View style={{ flex: 1, minWidth: 140 }}><Button label="Confirm event week" onPress={() => { confirm(); setOpen(false); }} /></View> : null}
          {local ? <View style={{ flex: 1, minWidth: 140 }}><Button variant="secondary" label="Done" onPress={() => setOpen(false)} /></View>
            : <View style={{ flex: 1, minWidth: 140 }}><Button variant="secondary" label="Realm information" onPress={() => { setOpen(false); router.navigate('/'); }} /></View>}
        </View>
      </View>
    </BottomSheet>
  );
}
