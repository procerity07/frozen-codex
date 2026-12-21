/**
 * Event banner: the event's existing scene artwork (decoration only, hidden from screen readers) with native text
 * and controls on a gradient where the contrast is: category, name, status, current stage, live countdown,
 * star and reminder. Times come from the shared nextRun schedule; only the countdown line ticks every second.
 * An id without a scene (e.g. added by a data update) gets a drawn banner, never a broken image.
 */
import { memo, type ReactNode } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Bell, BellOff, BellRing, Star } from 'lucide-react-native';
import type { GameEvent } from '@/types/game';
import { nextRun } from '@/lib/todayEvents';
import { formatDuration } from '@/lib/time';
import { sceneFor } from '@/lib/eventScenes';
import { useDesktop } from '@/lib/layout';
import { resolveStatus, localStamp, utcStamp } from '@/lib/eventStatus';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { palette, radius, space, type } from '@/theme';
import { EventScene } from './EventScene';

const PANEL = '#0B1222';
const RATIO = 864 / 360; // scene artwork
export const cycleLabel = (c: GameEvent['cycleWeek']) => (c === 'Both' ? 'Every week' : c === 'Random' ? 'Random' : `${c} Week`);
export const isWeb = Platform.OS === 'web';

export interface ReminderState { kind: 'on' | 'off' | 'needs-time' | 'web' | 'none'; onPress?: () => void; lead: number }

interface Props { ev: GameEvent; random: boolean; stageLine?: string; reminder: ReminderState; favourite: boolean; onFavourite: () => void; expected?: boolean; unconfirmed?: boolean }

/** Status pill + countdown. The only part of the page that re-renders every second. */
function Timing({ ev, random, expected, unconfirmed }: { ev: GameEvent; random: boolean; expected?: boolean; unconfirmed?: boolean }) {
  const now = useNow(1000);
  const al = useAppStore((s) => s.aceLordAnchorWeek);
  const rot = useAppStore((s) => s.rotationAnchorWeek);
  const times = useAppStore((s) => s.allianceTimes);
  const run = nextRun(ev, now, { aceLordAnchorWeek: al, rotationAnchorWeek: rot }, times);
  const st = resolveStatus(ev, run, now, { random });
  const tag = run ? (unconfirmed ? 'unconfirmed' : expected ? 'expected' : '') : '';
  const live = run?.status === 'live';
  const mono = { fontVariant: ['tabular-nums' as const] };
  const left = run ? formatDuration(Math.max(0, (live ? run.end : run.start).getTime() - now.getTime())) : '';
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        {/* Screen readers hear status changes, not every second of the countdown. */}
        <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, backgroundColor: st.dim, borderWidth: 1, borderColor: st.color }} accessibilityLiveRegion="polite" accessibilityLabel={`${st.label}${tag ? `, ${tag}` : ''}`}>
          <Text style={[type.caption, { fontWeight: '800', letterSpacing: 0.8, color: st.color }]}>{st.label.toUpperCase()}{tag ? ` · ${tag.toUpperCase()}` : ''}</Text>
        </View>
        {run ? <Text style={[type.body, mono, { color: palette.text, fontWeight: '700', fontSize: 17 }]} importantForAccessibility="no" accessibilityElementsHidden>{`${live ? 'Ends in' : 'Starts in'} ${left}`}</Text> : null}
      </View>
      {run ? (
        <Text style={[type.caption, mono, { marginTop: 2, color: palette.textSecondary }]}>
          {`${live ? 'Ends' : 'Starts'} ${localStamp(live ? run.end : run.start)} your time · ${utcStamp(live ? run.end : run.start)}${run.allianceTime ? " · your alliance's time" : ''}`}
        </Text>
      ) : st.note ? <Text style={[type.caption, { marginTop: 2, color: palette.textSecondary }]} numberOfLines={2}>{st.note}</Text> : null}
    </View>
  );
}

function IconAction({ label, onPress, active, children, tone = palette.gold }: { label: string; onPress?: () => void; active?: boolean; children: ReactNode; tone?: string }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!active, disabled: !onPress }} hitSlop={4}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 10, borderRadius: radius.md, borderWidth: 1,
        borderColor: active ? tone : palette.goldLine, backgroundColor: active ? palette.goldDim : palette.overlay, opacity: pressed ? 0.75 : !onPress ? 0.6 : 1 })}>
      {children}
    </Pressable>
  );
}

function Actions({ reminder: r, favourite, onFavourite }: Pick<Props, 'reminder' | 'favourite' | 'onFavourite'>) {
  const label = r.kind === 'on' ? 'Reminder on' : r.kind === 'needs-time' ? 'Set alliance time' : r.kind === 'web' ? 'Reminders: phone app' : `Remind me ${r.lead} min before`;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <IconAction label={favourite ? 'Starred. Tap to unstar' : 'Star this event'} onPress={onFavourite} active={favourite}>
        <Star size={16} color={palette.gold} fill={favourite ? palette.gold : 'transparent'} />
        <Text style={[type.caption, { color: palette.text, fontWeight: '700' }]}>{favourite ? 'Starred' : 'Star'}</Text>
      </IconAction>
      {r.kind !== 'none' ? (
        <IconAction label={r.kind === 'on' ? 'Reminder on. Tap to remove it' : label} onPress={r.onPress} active={r.kind === 'on'} tone={palette.success}>
          {r.kind === 'on' ? <BellRing size={16} color={palette.success} /> : r.kind === 'web' ? <BellOff size={16} color={palette.textSecondary} /> : <Bell size={16} color={palette.gold} />}
          <Text style={[type.caption, { color: palette.text, fontWeight: '700' }]}>{label}</Text>
        </IconAction>
      ) : null}
    </View>
  );
}

function Fade({ id, dir }: { id: string; dir: 'left' | 'bottom' }) {
  const h = dir === 'left';
  return (
    <Svg pointerEvents="none" style={h ? { position: 'absolute', top: 0, bottom: 0, left: 0, width: '62%', height: '100%' } : { position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: '70%' }} accessible={false}>
      <Defs>
        <LinearGradient id={id} x1="0" y1={h ? '0' : '1'} x2={h ? '1' : '0'} y2="0">
          <Stop offset="0" stopColor={PANEL} stopOpacity="0.94" />
          <Stop offset="0.55" stopColor={PANEL} stopOpacity="0.6" />
          <Stop offset="1" stopColor={PANEL} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

function Title({ ev, desktop }: { ev: GameEvent; desktop: boolean }) {
  return (
    <>
      <Text style={[type.caption, { color: palette.gold, letterSpacing: 1.2, fontWeight: '700' }]}>{`${ev.category} · ${cycleLabel(ev.cycleWeek)}`.toUpperCase()}</Text>
      <Text accessibilityRole="header" style={{ color: palette.gold, fontFamily: 'Cinzel_700Bold', fontSize: desktop ? 30 : 22, lineHeight: desktop ? 36 : 28, textShadowColor: palette.overlay, textShadowRadius: 6 }}>{ev.name}</Text>
    </>
  );
}

export const EventHeader = memo(function EventHeader(p: Props) {
  const stem = sceneFor(p.ev.id);
  const desktop = useDesktop();
  const art = stem
    ? <EventScene key={stem} stem={stem} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
    : <DrawnBackdrop />;
  if (desktop) {
    return (
      <View style={{ minHeight: 280, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: palette.goldLine, backgroundColor: PANEL, justifyContent: 'flex-end' }}>
        {art}
        <Fade id={`evl-${p.ev.id}`} dir="left" />
        <View style={{ maxWidth: 620, padding: space.lg, gap: 8 }}>
          <Title ev={p.ev} desktop />
          <Timing ev={p.ev} random={p.random} expected={p.expected} unconfirmed={p.unconfirmed} />
          {p.stageLine ? <Text style={[type.body, { color: palette.text, fontWeight: '600' }]}>{p.stageLine}</Text> : null}
          <Actions {...p} />
        </View>
      </View>
    );
  }
  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: palette.goldLine, backgroundColor: PANEL }}>
      <View style={{ width: '100%', aspectRatio: RATIO, minHeight: 160, maxHeight: 220, justifyContent: 'flex-end' }}>
        {art}
        <Fade id={`evb-${p.ev.id}`} dir="bottom" />
        {/* Right padding keeps the title clear of the scene's play/pause control. */}
        <View style={{ paddingLeft: space.md, paddingRight: 52, paddingBottom: space.sm }}><Title ev={p.ev} desktop={false} /></View>
      </View>
      <View style={{ paddingHorizontal: space.md, paddingBottom: space.md, paddingTop: space.xs, gap: 8 }}>
        <Timing ev={p.ev} random={p.random} expected={p.expected} unconfirmed={p.unconfirmed} />
        {p.stageLine ? <Text style={[type.body, { color: palette.text, fontWeight: '600' }]}>{p.stageLine}</Text> : null}
        <Actions {...p} />
      </View>
    </View>
  );
});

/** Designed fallback for an event without artwork: the app's night gradient, no image file needed. */
function DrawnBackdrop() {
  return (
    <Svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }} preserveAspectRatio="none" accessible={false}>
      <Defs>
        <LinearGradient id="evdrawn" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={palette.borderStrong} />
          <Stop offset="0.55" stopColor={palette.surface} />
          <Stop offset="1" stopColor={PANEL} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#evdrawn)" />
    </Svg>
  );
}
