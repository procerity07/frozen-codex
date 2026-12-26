import { memo, useState } from 'react';
import { useDesktop } from '@/lib/layout';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ProfileSwitcher } from '@/components/domain/ProfileSwitcher';
import { SettingsButton } from '@/components/domain/SettingsButton';
import { Linking, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Clock, Heart, RotateCcw, Search } from 'lucide-react-native';
import { router } from 'expo-router';
import { palette, radius, space, troopColors, type } from '@/theme';
import type { TroopFocus } from '@/types/game';
import { cycleForDate, formatDuration, msUntilUtcMidnight, utcClock } from '@/lib/time';
import { useAppStore } from '@/store/useAppStore';
import { useUi } from '@/store/useUi';
import { useNow } from '@/store/useNow';
import { TroopEmblem, haptic } from '@/components/ui';

const FOCI: TroopFocus[] = ['Infantry', 'Cavalry', 'Archer', 'All'];

function CommanderBarImpl() {
  const insets = useSafeAreaInsets();
  const now = useNow(1000);
  const focus = useAppStore((s) => s.troopFocus);
  const setFocus = useAppStore((s) => s.setTroopFocus);
  const anchor = useAppStore((s) => s.aceLordAnchorWeek);
  const cycle = cycleForDate(now, anchor);
  const desktop = useDesktop();
  const [profOpen, setProfOpen] = useState(false);
  const profName = useAppStore((s) => s.profiles.find((p) => p.id === s.activeProfile)?.name);
  // Home's banner already shows the reset and cycle: keep their space (no jumping) but hide them while it's visible.
  const dup = useUi((s) => s.homeBannerVisible);
  const width = useWindowDimensions().width;
  const narrow = width < 375;
  // Room for the Settings cog on phones: drop the small "server" / "reset" captions under 420 px.
  const tight = !desktop && width < 420;
  const folded = useUi((s) => s.barCompact) && !desktop;
  const hide = dup ? { opacity: 0 } : null;
  const a11yHide = dup ? { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const, 'aria-hidden': true } : {};

  return (
    <View style={[st.wrap, { paddingTop: insets.top + space.sm }]}>
      <View style={[st.topRow, narrow && { gap: 6 }]}>
        <View style={st.clockBlock}>
          {narrow ? null : <Clock size={14} color={palette.cyan} />}
          <Text style={[st.clock, narrow && { fontSize: 15 }]} accessibilityLabel="Server time UTC">{utcClock(now)}</Text>
          {narrow || folded || tight ? null : <Text style={st.utc}>server</Text>}
        </View>
        <View style={[st.resetBlock, hide]} {...a11yHide}>
          {narrow ? null : <RotateCcw size={13} color={palette.gold} />}
          <Text style={st.reset} accessibilityLabel="Time until daily reset">{formatDuration(msUntilUtcMidnight(now))}</Text>
          {narrow || folded || tight ? null : <Text style={st.utc}>reset</Text>}
        </View>
        {desktop && profName ? (
          <Pressable onPress={() => setProfOpen(true)} accessibilityRole="button" accessibilityLabel={`Profile: ${profName}. Switch profile`} style={st.cycle}>
            <Text style={[st.cycleText, { color: palette.text }]} numberOfLines={1}>{profName}</Text>
          </Pressable>
        ) : null}
        <BottomSheet visible={profOpen} onClose={() => setProfOpen(false)} title="Profiles" heightRatio={0.6}><ProfileSwitcher /></BottomSheet>
        <Pressable onPress={() => { haptic(); router.push('/tools/search'); }} accessibilityRole="button" accessibilityLabel="Search everything" hitSlop={8} style={st.searchBtn}>
          <Search size={16} color={palette.cyan} />
        </Pressable>
        {/* Website only, where there's room: a small, labelled way to leave a tip (never pushes Settings off a phone screen). */}
        {Platform.OS === 'web' && width >= 520 ? (
          <Pressable onPress={() => { Linking.openURL('https://ko-fi.com/frozencodex').catch(() => undefined); }} accessibilityRole="link" accessibilityLabel="Support Frozen Codex on Ko-fi" hitSlop={8} style={st.kofi}>
            <Heart size={12} color={palette.textSecondary} />
            <Text style={st.kofiText}>Support on Ko-fi</Text>
          </Pressable>
        ) : null}
        {folded ? (
          <Pressable onPress={() => useUi.getState().setBarCompact(false)} accessibilityRole="button" accessibilityLabel={`Troop focus: ${focus}. Show troop choices`} style={[st.mini, { borderColor: troopColors[focus] }]}>
            <TroopEmblem type={focus} size={14} />
          </Pressable>
        ) : null}
        {/* Phones, once the troop row has folded into its round button: no room for both this and Settings. */}
        {folded && tight ? null : <View style={[st.cycle, { borderColor: cycle === 'Ace Lord' ? palette.goldLine : palette.cyanLine }, hide]} {...a11yHide}>
          <Text style={[st.cycleText, { color: cycle === 'Ace Lord' ? palette.gold : palette.cyan }]} numberOfLines={1}>{cycle}</Text>
        </View>}
        {/* Phones only: the desktop sidebar has its own Settings link. */}
        {desktop ? null : <SettingsButton />}
      </View>
      {folded ? null : <View style={st.focusRow} accessibilityRole="radiogroup" accessibilityLabel="Main troop focus">
        {FOCI.map((f) => {
          const active = f === focus;
          return (
            <Pressable
              key={f}
              onPress={() => { haptic(); setFocus(f); }}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              style={[st.focus, active && { borderColor: troopColors[f], backgroundColor: palette.modal }]}
            >
              <TroopEmblem type={f} size={16} />
              <Text style={[st.focusText, active && { color: palette.text }]} numberOfLines={1}>{f}</Text>
            </Pressable>
          );
        })}
      </View>}
    </View>
  );
}

export const CommanderBar = memo(CommanderBarImpl);

const st = StyleSheet.create({
  mini: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  searchBtn: { padding: 6, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border },
  kofi: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: space.sm, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.border },
  kofiText: { fontSize: 11, fontWeight: '600', color: palette.textSecondary },
  wrap: { backgroundColor: palette.surface, paddingHorizontal: space.lg, paddingBottom: space.sm, borderBottomWidth: 1, borderBottomColor: palette.goldLine },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  clockBlock: { flexDirection: 'row', alignItems: 'center', gap: 6, flexGrow: 1, flexShrink: 0 },
  clock: { ...type.number, fontSize: 17 },
  utc: { ...type.caption, color: palette.textMuted },
  resetBlock: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  reset: { ...type.numberSmall, color: palette.gold, fontSize: 13 },
  cycle: { borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3, maxWidth: 96 },
  cycleText: { fontSize: 11, fontWeight: '700' },
  focusRow: { flexDirection: 'row', gap: 6, marginTop: space.sm },
  focus: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, height: 32, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.border },
  focusText: { fontSize: 12, fontWeight: '600', color: palette.textMuted },
});
