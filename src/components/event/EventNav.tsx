/** Stage selector, content tabs and the realm-week confirmation for event pages. */
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native';
import { CalendarSync } from 'lucide-react-native';
import { CyclePickerSheet } from '@/components/domain/CyclePickerSheet';
import { useAppStore } from '@/store/useAppStore';
import { TAB_LABEL, type EventTab } from '@/lib/eventCapabilities';
import { useDesktop } from '@/lib/layout';
import { haptic } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';
import { useEventCtx } from './parts';

/** Day or slot pills. Past, today, future and selected each look different; browsing never changes the schedule. */
export function StageNavigator() {
  const { caps, current, selected, setSelected, expected, live } = useEventCtx();
  const desktop = useDesktop();
  const ref = useRef<{ scrollTo: (o: { x: number; animated?: boolean }) => void } | null>(null);
  const xs = useRef<Record<string, number>>({});
  // Reveal the selected stage without the player scrolling for it.
  useEffect(() => {
    const x = selected ? xs.current[selected.key] : undefined;
    if (x != null) ref.current?.scrollTo({ x: Math.max(0, x - 24), animated: true });
  }, [selected?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!caps.stages.length) return null;
  const curN = current?.n ?? null;
  return (
    <View style={{ marginTop: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, gap: space.sm }}>
        <Text style={[type.caption, { color: palette.textSecondary, fontWeight: '700', letterSpacing: 0.8 }]}>{caps.stageKind === 'slot' ? 'TIME SLOTS (UTC)' : 'EVENT DAYS'}</Text>
        {current && selected && selected.key !== current.key ? (
          <Text onPress={() => setSelected(null)} accessibilityRole="button" style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>Return to today</Text>
        ) : null}
      </View>
      <ScrollView ref={ref as never} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={{ gap: 6, paddingRight: space.md }}>
        {caps.stages.map((s) => {
          const isSel = selected?.key === s.key;
          const isCur = current?.key === s.key;
          const past = live && curN != null && s.n < curN && caps.stageKind === 'day';
          const state = isCur ? (expected ? 'Today, expected' : 'Today') : past ? 'Earlier' : live ? 'Later' : '';
          return (
            <Pressable key={s.key} onLayout={(e: LayoutChangeEvent) => {
                xs.current[s.key] = e.nativeEvent.layout.x;
                // First layout: bring the selected stage into view.
                if (isSel) ref.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 24), animated: false });
              }}
              onPress={() => { haptic(); setSelected(s.key); }} accessibilityRole="tab" accessibilityState={{ selected: isSel }}
              accessibilityLabel={`${s.label}, ${s.short}${state ? `, ${state}` : ''}`}
              style={({ pressed }) => ({ minWidth: desktop ? 128 : 104, maxWidth: desktop ? 190 : 150, paddingVertical: 8, paddingHorizontal: 10, borderRadius: radius.md, borderWidth: 1,
                borderColor: isSel ? palette.gold : isCur ? palette.success : palette.border, backgroundColor: isSel ? palette.goldDim : palette.surface, opacity: pressed ? 0.8 : past && !isSel ? 0.62 : 1 })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[type.caption, { fontWeight: '800', color: isSel ? palette.gold : palette.text }]}>{s.label}</Text>
                {state ? <Text style={[type.caption, { fontSize: 10, color: isCur ? palette.success : palette.textMuted }]}>{isCur ? (expected ? 'TODAY?' : 'TODAY') : past ? 'PAST' : ''}</Text> : null}
              </View>
              <Text style={[type.caption, { color: palette.textSecondary }]} numberOfLines={2}>{s.weekday ? `${s.weekday} · ` : ''}{s.short}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Overview | Scoring | Rewards | Strategy | Planner, only those with content. Scrolls sideways on narrow phones. */
export function ContentTabs({ tabs, value, onChange }: { tabs: EventTab[]; value: EventTab; onChange: (t: EventTab) => void }) {
  const desktop = useDesktop();
  if (tabs.length < 2) return null;
  return (
    <View style={{ backgroundColor: palette.bg, paddingTop: 6, paddingBottom: 2, borderBottomWidth: 1, borderBottomColor: palette.border }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerStyle={{ gap: desktop ? space.lg : space.md, paddingHorizontal: 2, flexGrow: 1 }}>
        {tabs.map((t) => {
          const on = t === value;
          return (
            <Pressable key={t} onPress={() => { haptic(); onChange(t); }} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={TAB_LABEL[t]}
              style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}>
              <Text style={[type.body, { fontWeight: on ? '700' : '500', color: on ? palette.gold : palette.textSecondary }]}>{TAB_LABEL[t]}</Text>
              <View style={{ height: 2, marginTop: 6, borderRadius: 1, backgroundColor: on ? palette.gold : 'transparent' }} />
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Shown while this event's days depend on a realm week the player hasn't confirmed. Opens the shared week picker. */
export function CycleConfirm() {
  const { caps, expected } = useEventCtx();
  const [picker, setPicker] = useState(false);
  const confirm = useAppStore((s) => s.confirmCycle);
  if (!expected) return null;
  return (
    <View style={{ marginTop: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.lg, borderWidth: 1, borderColor: palette.goldLine, backgroundColor: palette.goldDim }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <CalendarSync size={16} color={palette.warning} />
        <Text style={[type.heading, { color: palette.warning, flex: 1 }]}>Confirm your event week</Text>
      </View>
      <Text style={[type.caption, { marginTop: 2, color: palette.text }]}>
        {caps.ev.rotationWeek ? 'Runs one week in four.' : `Runs in ${caps.ev.cycleWeek} weeks.`} Your realm may be on a different week, so days and times are expected until you confirm.
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
        <Pressable onPress={() => confirm()} accessibilityRole="button" style={{ minHeight: 36, paddingHorizontal: 12, justifyContent: 'center', borderRadius: radius.md, borderWidth: 1, borderColor: palette.gold, backgroundColor: palette.goldDim }}>
          <Text style={[type.caption, { color: palette.gold, fontWeight: '700' }]}>This week is right</Text>
        </Pressable>
        <Pressable onPress={() => setPicker(true)} accessibilityRole="button" style={{ minHeight: 36, paddingHorizontal: 12, justifyContent: 'center', borderRadius: radius.md, borderWidth: 1, borderColor: palette.cyanLine }}>
          <Text style={[type.caption, { color: palette.cyan, fontWeight: '700' }]}>Change week</Text>
        </Pressable>
      </View>
      {picker ? <CyclePickerSheet visible onClose={() => setPicker(false)} /> : null}
    </View>
  );
}
