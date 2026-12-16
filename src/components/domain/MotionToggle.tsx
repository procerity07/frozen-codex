/** Small pause/resume control for event scenes. Stores the choice for this device; works before the video loads. */
import { Pressable, View } from 'react-native';
import { Pause, Play } from 'lucide-react-native';
import { palette } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { motionLabel, toggleMotion } from '@/lib/sceneMotion';

export function MotionToggle({ playing, reduced, position, disabled }: { playing: boolean; reduced: boolean; position: 'bottom-right' | 'bottom-left'; disabled?: boolean }) {
  const pref = useAppStore((s) => s.eventMotion ?? 'auto');
  const set = useAppStore((s) => s.setEventMotion);
  if (disabled) return null;
  const Icon = playing ? Pause : Play;
  return (
    <View style={{ position: 'absolute', bottom: 8, [position === 'bottom-right' ? 'right' : 'left']: 8 }}>
      <Pressable onPress={() => set(toggleMotion(pref, reduced))} accessibilityRole="button" accessibilityLabel={motionLabel(playing)} hitSlop={8}
        style={({ pressed, focused }: { pressed: boolean; focused?: boolean }) => ({
          width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
          backgroundColor: pressed ? 'rgba(10,15,28,0.95)' : 'rgba(10,15,28,0.72)', borderWidth: focused ? 2 : 1, borderColor: focused ? palette.cyan : palette.goldLine,
        })}>
        <Icon size={16} color={palette.gold} />
      </Pressable>
    </View>
  );
}
