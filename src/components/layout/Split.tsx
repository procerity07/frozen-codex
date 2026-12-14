import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useDesktop } from '@/lib/layout';
import { space } from '@/theme';

/** Calculator workspace: inputs on the left and results on the right on desktop, one under the other on phones.
 *  The same views are used at every width (only styles change), so resizing the window never resets what was typed. */
export function Split({ left, right }: { left: ReactNode; right: ReactNode }) {
  const desktop = useDesktop();
  const col = desktop ? { flex: 1, minWidth: 0 } : null;
  return (
    <View style={desktop ? { flexDirection: 'row', gap: space.lg, alignItems: 'flex-start' } : null}>
      <View style={col}>{left}</View>
      <View style={col}>{right}</View>
    </View>
  );
}
