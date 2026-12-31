import { parseNumberText } from '@/lib/numberText';
import { useAppStore } from '@/store/useAppStore';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { AnimatedFill, FadeInView } from './Motion';
import type { LucideIcon } from 'lucide-react-native';
import { palette, radius, space, tint, type } from '@/theme';
import type { Confidence } from '@/types/game';

/** Light tap feedback; off when the user turns vibration off in Settings. */
export const haptic = () => { if (useAppStore.getState().hapticsOn !== false) Haptics.selectionAsync().catch(() => undefined); };
/** Stronger "done" feedback, same setting. */
export const hapticSuccess = () => { if (useAppStore.getState().hapticsOn !== false) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined); };

export function Card({ children, style, accent }: { children: ReactNode; style?: StyleProp<ViewStyle>; accent?: string }) {
  return <FadeInView style={[s.card, accent ? { borderLeftWidth: 3, borderLeftColor: accent } : null, style]}>{children}</FadeInView>;
}

/** Android can measure a title slightly too narrow and then drop its last word, so there it gets two spare spaces. */
export function SectionHeader({ title, subtitle, icon: Icon, right }: { title: string; subtitle?: string; icon?: LucideIcon; right?: ReactNode }) {
  return (
    <View style={s.sectionHeader}>
      {Icon ? <View style={s.sectionIcon}><Icon size={16} color={palette.gold} strokeWidth={2} /></View> : <View style={s.sectionDiamond} />}
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Text style={[type.heading, { flexShrink: 1, paddingRight: 2 }]} textBreakStrategy="simple">{Platform.OS === 'android' ? `${title}  ` : title}</Text>
          <View style={s.sectionLine} />
        </View>
        {subtitle ? <Text style={[type.caption, { marginTop: 2 }]}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Chip({ label, active, onPress, color = palette.cyan, leading, disabled }: { label: string; active?: boolean; onPress?: () => void; color?: string; leading?: ReactNode; disabled?: boolean }) {
  return (
    <Pressable
      onPress={() => { haptic(); onPress?.(); }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active, ...(disabled ? { disabled } : {}) }}
      style={({ pressed }) => [s.chip, active && { backgroundColor: tint(color, 0.16), borderColor: color }, (pressed || disabled) && { opacity: 0.7 }]}
    >
      {leading}
      <Text style={[s.chipText, active && { color: palette.text }]}>{label}</Text>
    </Pressable>
  );
}

/** Website: lets a mouse drag the row sideways (and the wheel scroll it), without selecting text or tapping a chip by accident. */
function useMouseDragScroll(ref: { current: unknown }) {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = (ref.current as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.();
    if (!el) return;
    let startX = 0, startLeft = 0, down = false, moved = false;
    const onDown = (e: MouseEvent) => { if (e.button !== 0) return; down = true; moved = false; startX = e.clientX; startLeft = el.scrollLeft; };
    const onMove = (e: MouseEvent) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 5) moved = true;
      if (moved) { e.preventDefault(); el.scrollLeft = startLeft - dx; }
    };
    const onUp = () => { down = false; };
    // A drag ends with a click on the chip under the mouse: swallow it.
    const onClick = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      el.scrollLeft += e.deltaY; e.preventDefault();
    };
    el.style.userSelect = 'none';
    el.addEventListener('mousedown', onDown, true);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    el.addEventListener('click', onClick, true);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('mousedown', onDown, true); window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp); el.removeEventListener('click', onClick, true); el.removeEventListener('wheel', onWheel);
    };
  }, [ref]);
}

export function ChipRow({ children }: { children: ReactNode }) {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  useMouseDragScroll(ref);
  return (
    <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipRow}>
      {children}
    </ScrollView>
  );
}

export function Segmented<T extends string>({ options, value, onChange, labels }: { options: readonly T[]; value: T; onChange: (v: T) => void; labels?: Partial<Record<T, string>> }) {
  return (
    <View style={s.segment} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o === value;
        return (
          <Pressable key={o} onPress={() => { haptic(); onChange(o); }} style={[s.segmentItem, active && s.segmentActive]} accessibilityRole="tab" accessibilityState={{ selected: active }}>
            <Text numberOfLines={1} style={[s.segmentText, active && { color: palette.text }]}>{labels?.[o] ?? o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Button({ label, onPress, icon: Icon, variant = 'primary', disabled, compact }: { label: string; onPress: () => void; icon?: LucideIcon; variant?: 'primary' | 'secondary' | 'ghost' | 'gold'; disabled?: boolean; compact?: boolean }) {
  const bg = variant === 'primary' ? palette.cyan : variant === 'gold' ? palette.gold : variant === 'secondary' ? palette.modal : 'transparent';
  const fg = variant === 'primary' || variant === 'gold' ? palette.bg : palette.text;
  return (
    <Pressable
      disabled={disabled}
      onPress={() => { haptic(); onPress(); }}
      accessibilityRole="button"
      style={({ pressed }) => [s.button, compact && s.buttonCompact, { backgroundColor: bg }, variant === 'secondary' && { borderWidth: 1, borderColor: palette.borderStrong }, (pressed || disabled) && { opacity: disabled ? 0.4 : 0.85, transform: [{ scale: disabled ? 1 : 0.97 }] }]}
    >
      {Icon ? <Icon size={16} color={fg} strokeWidth={2.2} /> : null}
      <Text style={[s.buttonText, { color: fg, flexShrink: 1, minWidth: 0 }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({ icon: Icon, onPress, label, color = palette.textSecondary, active }: { icon: LucideIcon; onPress: () => void; label: string; color?: string; active?: boolean }) {
  return (
    <Pressable onPress={() => { haptic(); onPress(); }} accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={({ pressed }) => [s.iconBtn, active && { backgroundColor: palette.cyanDim, borderColor: palette.cyanLine }, pressed && { opacity: 0.6 }]}>
      <Icon size={18} color={active ? palette.cyan : color} strokeWidth={2} />
    </Pressable>
  );
}

export function Badge({ label, color = palette.textSecondary }: { label: string; color?: string }) {
  return (
    <View style={[s.badge, { backgroundColor: tint(color, 0.14), borderColor: tint(color, 0.4) }]}>
      <Text style={[s.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function Stat({ label, value, color = palette.text, align = 'left' }: { label: string; value: string; color?: string; align?: 'left' | 'right' }) {
  return (
    <View style={{ alignItems: align === 'right' ? 'flex-end' : 'flex-start' }}>
      <Text style={type.caption}>{label}</Text>
      <Text style={[type.number, { color, fontSize: 16 }]}>{value}</Text>
    </View>
  );
}

export function Row({ children, style, gap = space.sm }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.border, marginVertical: space.sm }} />;
}

export function Field(props: TextInputProps & { label?: string }) {
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 4, flex: 1, minWidth: 0 }}>
      {label ? <Text style={type.caption}>{label}</Text> : null}
      <TextInput accessibilityLabel={label || rest.placeholder} placeholderTextColor={palette.textMuted} style={[s.input, style]} selectionColor={palette.cyan} {...rest} />
    </View>
  );
}

/** Numeric input that keeps tabular alignment and clamps to >= 0. */
/** Number box. Keeps exactly what the player types while editing (so "0." or "2.5" can be typed), and checks it
 *  when they finish: blank means 0, and the value is held between `min` and `max`. */
/** Number box. Whole numbers by default (troops, resources, levels); pass `decimal` for bonuses such as 12.5%.
 *  `min` / `max` hold the value inside the field's valid range. */
export function NumberField({ label, name, value, onChange, onClear, suffix, width, min = 0, max = Number.MAX_SAFE_INTEGER, decimal = false, zero = false }: { label?: string; /** Read out by screen readers when there is no visible label. */ name?: string; /** Called instead of saving 0 when the box is emptied, for values where "not entered" differs from 0. */ onClear?: () => void; /** Leave undefined for something not entered yet: a typed 0 is then saved and shown. */ value: number | undefined; onChange: (n: number) => void; suffix?: string; width?: number; min?: number; max?: number; decimal?: boolean; /** Show a saved 0 as 0, where 0 and "not entered" mean different things. */ zero?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const read = (t: string) => parseNumberText(t, { decimal, negative: min < 0 });
  const bad = draft !== null && draft.trim() !== '' && read(draft) === null;
  const commit = () => {
    if (draft === null) return;
    if (draft.trim() === '' && value === undefined) { setDraft(null); return; } // still not entered
    if (draft.trim() === '' && onClear) { setDraft(null); onClear(); return; }
    // Blank means 0 (or the lowest allowed); text that isn't a clear number is dropped and the old value kept.
    const n = draft.trim() === '' ? Math.max(min, 0) : read(draft);
    setDraft(null);
    if (n === null) return;
    const v = clamp(n);
    if (v !== value) onChange(v);
  };
  return (
    <View style={{ gap: 4, flex: width ? undefined : 1, width, minWidth: 0 }}>
      {label ? <Text style={type.caption} numberOfLines={1}>{label}</Text> : null}
      <View style={s.numberWrap}>
        <TextInput
          accessibilityLabel={label ?? name}
          value={draft ?? (value || (zero && value === 0) ? String(value) : '')}
          onChangeText={(t) => {
            // Only the draft changes while typing; the saved value changes when you finish (leave the box or press
            // Done), and only if the text is a valid number. A half-typed or wrong entry never replaces it.
            setDraft(t);
          }}
          onBlur={commit}
          onSubmitEditing={commit}
          keyboardType={decimal ? 'decimal-pad' : 'numbers-and-punctuation'}
          placeholder={zero ? '–' : '0'}
          placeholderTextColor={palette.textMuted}
          selectionColor={palette.cyan}
          accessibilityHint={decimal ? 'Number, decimals allowed. 1.5K, 2M and 1B also work.' : 'Whole number. 1.5K, 2M and 1B also work.'}
          style={[s.input, s.numberInput, bad && { borderColor: palette.danger }]}
        />
        {suffix ? <Text style={s.suffix}>{suffix}</Text> : null}
      </View>
      {bad ? <Text style={[type.caption, { color: palette.danger }]} numberOfLines={2}>{decimal ? 'Not a number' : 'Whole numbers only'} (1.5K, 2M also work). {value === undefined ? '' : ` Until fixed, ${value.toLocaleString()} is kept.`}</Text> : null}
    </View>
  );
}

/** Compact −/+ control for small integer ranges (stars, enhancement, bond). */
export function Stepper({ label, value, min, max, onChange, format, step = 1 }: {
  label: string; value: number; min: number; max: number; onChange: (n: number) => void; format?: (n: number) => string; step?: number;
}) {
  const set = (n: number) => { const v = Math.min(max, Math.max(min, n)); if (v !== value) { haptic(); onChange(v); } };
  return (
    <View style={{ gap: 4, flex: 1 }}>
      <Text style={type.caption} numberOfLines={1}>{label}</Text>
      <View style={s.stepper}>
        <Pressable onPress={() => set(value - step)} disabled={value <= min} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Decrease ${label}`} style={[s.stepBtn, value <= min && { opacity: 0.35 }]}>
          <Text style={s.stepGlyph}>{'\u2212'}</Text>
        </Pressable>
        <Text style={[type.number, { flex: 1, textAlign: 'center' }]} numberOfLines={1}>{format ? format(value) : value}</Text>
        <Pressable onPress={() => set(value + step)} disabled={value >= max} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Increase ${label}`} style={[s.stepBtn, value >= max && { opacity: 0.35 }]}>
          <Text style={s.stepGlyph}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function ProgressBar({ ratio, color = palette.cyan, height = 6 }: { ratio: number; color?: string; height?: number }) {
  return (
    <View style={{ height, backgroundColor: palette.border, borderRadius: height, overflow: 'hidden' }}>
      <AnimatedFill ratio={ratio} color={color} height={height} />
    </View>
  );
}

export function ConfidenceNote({ confidence }: { confidence: Confidence }) {
  if (confidence === 'verified') return null;
  const text = confidence === 'community' ? 'Community-sourced data' : 'Estimated values — refresh via Settings › Updates & support';
  return (
    <Row gap={6} style={{ marginTop: space.sm }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: confidence === 'community' ? palette.cyan : palette.gold }} />
      <Text style={[type.caption, { color: palette.textMuted }]}>{text}</Text>
    </Row>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <View style={{ padding: space.xxl, alignItems: 'center', gap: 6 }}>
      <Text style={type.heading}>{title}</Text>
      {body ? <Text style={[type.bodySecondary, { textAlign: 'center' }]}>{body}</Text> : null}
    </View>
  );
}

export const s = StyleSheet.create({
  card: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderTopColor: palette.borderStrong, borderRadius: radius.lg, padding: space.lg, marginBottom: space.md, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.lg, marginBottom: space.sm },
  sectionIcon: { width: 28, height: 28, borderRadius: radius.sm, backgroundColor: palette.goldDim, borderWidth: 1, borderColor: palette.goldLine, alignItems: 'center', justifyContent: 'center' },
  sectionDiamond: { width: 9, height: 9, marginHorizontal: 4, transform: [{ rotate: '45deg' }], borderWidth: 1.5, borderColor: palette.gold },
  sectionLine: { flexGrow: 1, flexShrink: 0, minWidth: 16, height: 1, backgroundColor: palette.goldLine, opacity: 0.6 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, paddingHorizontal: 14, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.borderStrong, backgroundColor: palette.modal },
  chipText: { fontSize: 14, fontWeight: '600', color: palette.textSecondary },
  chipRow: { gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm },
  segment: { flexDirection: 'row', backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: 3 },
  segmentItem: { flex: 1, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm, paddingHorizontal: 4 },
  segmentActive: { backgroundColor: palette.modal, borderWidth: 1, borderColor: palette.cyanLine, borderBottomWidth: 2, borderBottomColor: palette.cyan },
  segmentText: { fontSize: 13, fontWeight: '600', color: palette.textMuted },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, paddingHorizontal: space.lg, borderRadius: radius.md, borderBottomWidth: 2, borderBottomColor: 'rgba(0,0,0,0.35)' },
  buttonCompact: { height: 36, paddingHorizontal: space.md },
  buttonText: { fontSize: 14, fontWeight: '700' },
  iconBtn: { width: 40, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, borderWidth: 1, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  input: { minWidth: 0, width: '100%', height: 42, backgroundColor: palette.bg, borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, paddingHorizontal: space.md, color: palette.text, fontSize: 14 },
  numberWrap: { flexDirection: 'row', alignItems: 'center', minWidth: 0 },
  numberInput: { flex: 1, minWidth: 0, width: undefined, fontVariant: ['tabular-nums'], textAlign: 'right' },
  suffix: { ...type.numberSmall, marginLeft: 6, color: palette.textMuted },
  stepper: { flexDirection: 'row', alignItems: 'center', height: 42, borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, backgroundColor: palette.bg },
  stepBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  stepGlyph: { fontSize: 20, fontWeight: '600', color: palette.cyan },
});
