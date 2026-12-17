/** Static poster thumbnail for event lists, calendars and search. Never loads video. Renders nothing for events without a scene. */
import { Image, View } from 'react-native';
import { sceneFor } from '@/lib/eventScenes';
import { CalendarDays } from 'lucide-react-native';
import { palette, radius } from '@/theme';
import { SCENE_POSTERS } from './eventSceneAssets';

export function EventPoster({ eventId, width = 72, height, fallback }: { eventId: string; width?: number; height?: number; fallback?: boolean }) {
  const stem = sceneFor(eventId);
  const h = height ?? Math.round((width * 360) / 864);
  // With `fallback`, events without a scene keep the same footprint so rows stay aligned.
  if (!stem) return fallback ? <View accessible={false} style={{ width, height: h, borderRadius: radius.sm, backgroundColor: palette.bg, borderWidth: 1, borderColor: palette.border, alignItems: 'center', justifyContent: 'center' }}><CalendarDays size={16} color={palette.textMuted} /></View> : null;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ width, height: h, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: palette.bg }}>
      <Image source={SCENE_POSTERS[stem]} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
    </View>
  );
}
