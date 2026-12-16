/** Static poster thumbnail for event lists, calendars and search. Never loads video. Renders nothing for events without a scene. */
import { Image, View } from 'react-native';
import { sceneFor } from '@/lib/eventScenes';
import { radius } from '@/theme';
import { SCENE_POSTERS } from './eventSceneAssets';

export function EventPoster({ eventId, width = 72 }: { eventId: string; width?: number }) {
  const stem = sceneFor(eventId);
  if (!stem) return null;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ width, height: Math.round((width * 360) / 864), borderRadius: radius.sm, overflow: 'hidden' }}>
      <Image source={SCENE_POSTERS[stem]} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
    </View>
  );
}
