import { View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Segmented } from '@/components/ui';
import { space } from '@/theme';

type DevView = 'citadel' | 'buildings' | 'reference';
const HREF: Record<DevView, Href> = {
  citadel: '/tools/citadel',
  buildings: '/tools/buildings',
  reference: '/progression?view=Citadel%20%26%20Buildings' as Href,
};

/** Kingdom Development: one planner across three screens that share the same stored levels and calculations.
 *  replace() keeps Back from cycling through the views. */
export function DevTabs({ current }: { current: DevView }) {
  return (
    <View style={{ marginBottom: space.sm }}>
      <Segmented options={['citadel', 'buildings', 'reference'] as const} value={current} onChange={(v) => { if (v !== current) router.replace(HREF[v]); }} labels={{ citadel: 'Citadel', buildings: 'Buildings', reference: 'Reference' }} />
    </View>
  );
}
