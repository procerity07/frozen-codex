import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useDesktop } from '@/lib/layout';
import { space } from '@/theme';

/** Calculator workspace: inputs on the left and results on the right on desktop, one under the other on phones. */
export function Split({ left, right }: { left: ReactNode; right: ReactNode }) {
  const desktop = useDesktop();
  if (!desktop) return <>{left}{right}</>;
  return (
    <View style={{ flexDirection: 'row', gap: space.lg, alignItems: 'flex-start' }}>
      <View style={{ flex: 1, minWidth: 0 }}>{left}</View>
      <View style={{ flex: 1, minWidth: 0 }}>{right}</View>
    </View>
  );
}
