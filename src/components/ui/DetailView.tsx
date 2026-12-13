import { useState, type ReactNode } from 'react';
import { LayoutAnimation, Pressable, Text, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { palette, space, type } from '@/theme';
import { useAppStore } from '@/store/useAppStore';
import { haptic } from './primitives';
import { FadeView } from './Motion';

export type DetailMode = 'essential' | 'advanced';

/** Essential / Advanced switch for one screen. Starts on the player's Display setting; switching here only
 *  changes this screen. */
export function ModeTabs({ mode, onChange }: { mode: DetailMode; onChange: (m: DetailMode) => void }) {
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignSelf: 'flex-start', gap: 4, padding: 3, borderRadius: 999, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, marginBottom: space.sm }}>
      {(['essential', 'advanced'] as const).map((m) => {
        const on = mode === m;
        return (
          <Pressable key={m} accessibilityRole="tab" accessibilityState={{ selected: on }} hitSlop={4}
            onPress={() => { if (!on) { haptic(); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); onChange(m); } }}
            style={{ paddingVertical: 7, paddingHorizontal: 16, borderRadius: 999, backgroundColor: on ? palette.modal : 'transparent', borderWidth: on ? 1 : 0, borderColor: palette.goldLine }}>
            <Text style={[type.body, { fontWeight: on ? '700' : '500', color: on ? palette.gold : palette.textSecondary }]}>{m === 'essential' ? 'Essential' : 'Advanced'}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Same screen for both kinds of player: `essential` always shows; `advanced` adds the detailed tables and extra
 * controls. In Essential a "Show advanced options" link switches over. Warnings, totals and missing-data notes
 * belong in `essential` so they show in both.
 */
export function DetailView({ essential, advanced, advancedLabel = 'Show advanced options', mode: outer, onModeChange }: { essential: ReactNode; advanced: ReactNode; advancedLabel?: string; mode?: DetailMode; onModeChange?: (m: DetailMode) => void }) {
  const pref = useAppStore((s) => s.displayMode ?? 'essential');
  const [own, setOwn] = useState<DetailMode>(pref);
  // When the screen already has its own tabs it passes mode in, and no second set is drawn here.
  const mode = outer ?? own;
  const setMode = outer && onModeChange ? onModeChange : setOwn;
  return (
    <View>
      {outer ? null : <ModeTabs mode={mode} onChange={setMode} />}
      {essential}
      {mode === 'advanced' ? <FadeView>{advanced}</FadeView> : (
        <Pressable accessibilityRole="button" onPress={() => { haptic(); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setMode('advanced'); }}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.sm, paddingHorizontal: 4 }}>
          <Text style={[type.body, { color: palette.cyan }]}>{advancedLabel}</Text>
          <ChevronDown size={18} color={palette.cyan} />
        </Pressable>
      )}
    </View>
  );
}

/** Mode state for screens that need Essential/Advanced in several places. Starts on the Display setting. */
export function useDetailMode() {
  const pref = useAppStore((s) => s.displayMode ?? 'essential');
  return useState<DetailMode>(pref);
}

/** "Show advanced options" link used in Essential mode. */
export function AdvancedLink({ label = 'Show advanced options', onPress }: { label?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => { haptic(); LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); onPress(); }}
      style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.sm, paddingHorizontal: 4 }}>
      <Text style={[type.body, { color: palette.cyan }]}>{label}</Text>
      <ChevronDown size={18} color={palette.cyan} />
    </Pressable>
  );
}
