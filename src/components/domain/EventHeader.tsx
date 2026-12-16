/**
 * Event detail header. The scene artwork is decoration only (hidden from screen readers); the event name,
 * live/upcoming status, countdown, local and UTC times, alliance-time note, category, cycle week and the
 * alarm action are native text and controls, computed with the existing nextRun scheduling logic.
 * Events without a scene (unknown, removed or added over the air) keep the original GameBanner.
 */
import { memo } from 'react';
import { Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Bell, BellOff } from 'lucide-react-native';
import type { GameEvent } from '@/types/game';
import { nextRun } from '@/lib/todayEvents';
import { formatDuration } from '@/lib/time';
import { sceneFor } from '@/lib/eventScenes';
import { useDesktop } from '@/lib/layout';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { palette, radius, space, type } from '@/theme';
import { Badge, Button, Row } from '@/components/ui';
import { GameBanner } from './GameUI';
import { EventScene } from './EventScene';

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const hhmm = (d: Date) => `${WD[d.getDay()]} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const utc = (d: Date) => `${WD[d.getUTCDay()]} ${d.toISOString().slice(11, 16)} UTC`;
const PANEL = '#0B1222';
/** Artwork is 864 × 360. */
const RATIO = 864 / 360;
export const cycleLabel = (c: GameEvent['cycleWeek']) => (c === 'Both' ? 'Every week' : c === 'Random' ? 'Random' : `${c} Week`);

interface Props { ev: GameEvent; alarmOn?: boolean; onAlarm?: () => void; alarmLabel?: string; canAlarm?: boolean; sceneOnly?: boolean }

/** Live status and countdown. Only this part re-renders every second; the scene never restarts on a tick. */
function Timing({ ev }: { ev: GameEvent }) {
  const now = useNow(1000);
  const s = useAppStore();
  const run = nextRun(ev, now, { aceLordAnchorWeek: s.aceLordAnchorWeek, rotationAnchorWeek: s.rotationAnchorWeek }, s.allianceTimes);
  const live = run?.status === 'live';
  const mono = { fontVariant: ['tabular-nums' as const] };
  if (!run) return <Text style={[type.body, { color: palette.textSecondary }]}>{`When: ${ev.cadence}`}</Text>;
  const left = formatDuration((live ? run.end : run.start).getTime() - now.getTime());
  return (
    <View>
      <Row style={{ alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, backgroundColor: live ? palette.successDim : palette.cyanDim }}>
          <Text style={[type.caption, { fontWeight: '800', letterSpacing: 0.8, color: live ? palette.success : palette.cyan }]}>{live ? 'LIVE NOW' : 'UPCOMING'}</Text>
        </View>
        <Text style={[type.heading, mono, { color: live ? palette.success : palette.text }]}>{`${live ? 'Time left' : 'Starts in'} ${left}`}</Text>
      </Row>
      <Text style={[type.caption, mono, { marginTop: 2, color: palette.textSecondary }]}>
        {live ? `Ends ${hhmm(run.end)} your time · ${utc(run.end)}` : `Starts ${hhmm(run.start)} your time · ${utc(run.start)}`}
      </Text>
      {run.allianceTime ? <Text style={[type.caption, { color: palette.gold }]}>Using your alliance's time</Text> : null}
    </View>
  );
}

function Info({ ev, alarmOn, onAlarm, alarmLabel, canAlarm, sceneOnly }: Props) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={[type.title, { color: palette.gold, fontFamily: 'Cinzel_700Bold', fontSize: 24, lineHeight: 30 }]} accessibilityRole="header">{ev.name}</Text>
      {sceneOnly ? null : <Timing ev={ev} />}
      <Row style={{ flexWrap: 'wrap' }}>
        <Badge label={ev.category} color={palette.cyan} />
        <Badge label={cycleLabel(ev.cycleWeek)} color={palette.gold} />
      </Row>
      {!sceneOnly && canAlarm && onAlarm ? (
        <View style={{ alignSelf: 'flex-start' }}>
          <Button compact variant={alarmOn ? 'secondary' : 'primary'} icon={alarmOn ? BellOff : Bell} label={alarmLabel ?? 'Alarm'} onPress={onAlarm} />
        </View>
      ) : null}
    </View>
  );
}

export const EventHeader = memo(function EventHeader(p: Props) {
  const stem = sceneFor(p.ev.id);
  const desktop = useDesktop();
  if (!stem) return <LegacyHeader {...p} />;
  if (desktop) {
    const H = 232; const W = Math.round(H * RATIO);
    return (
      <View style={{ height: H, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: palette.goldLine, backgroundColor: PANEL, flexDirection: 'row' }}>
        <View style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: W }}>
          <EventScene key={stem} stem={stem} style={{ width: W, height: H }} />
          {/* Blend the artwork's left edge into the information panel. */}
          <Svg pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: W * 0.42, height: H }} accessible={false}>
            <Defs><LinearGradient id="evfade" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={PANEL} stopOpacity="1" /><Stop offset="1" stopColor={PANEL} stopOpacity="0" /></LinearGradient></Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#evfade)" />
          </Svg>
        </View>
        <View style={{ flex: 1, maxWidth: '58%', minWidth: 300, padding: space.lg, justifyContent: 'center' }}>
          <Info {...p} />
        </View>
      </View>
    );
  }
  return (
    <View style={{ borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: palette.goldLine, backgroundColor: PANEL }}>
      <View style={{ width: '100%', aspectRatio: RATIO, maxHeight: 200 }}>
        <EventScene key={stem} stem={stem} style={{ width: '100%', height: '100%' }} />
        <Svg pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: '40%' }} accessible={false}>
          <Defs><LinearGradient id="evfadeb" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={PANEL} stopOpacity="0" /><Stop offset="1" stopColor={PANEL} stopOpacity="1" /></LinearGradient></Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#evfadeb)" />
        </Svg>
      </View>
      <View style={{ paddingHorizontal: space.md, paddingBottom: space.md, paddingTop: space.xs }}>
        <Info {...p} />
      </View>
    </View>
  );
});

/** The original game-style header, used when an event has no scene. */
function LegacyHeader({ ev, alarmOn, onAlarm, alarmLabel, canAlarm, sceneOnly }: Props) {
  const now = useNow(1000);
  const s = useAppStore();
  const run = nextRun(ev, now, { aceLordAnchorWeek: s.aceLordAnchorWeek, rotationAnchorWeek: s.rotationAnchorWeek }, s.allianceTimes);
  const live = run?.status === 'live';
  if (sceneOnly) return null;
  const lines = run
    ? live
      ? [{ label: 'Time Left', value: formatDuration(run.end.getTime() - now.getTime()), color: palette.success }]
      : [{ label: 'Starts in', value: formatDuration(run.start.getTime() - now.getTime()) }, { label: 'Your time', value: hhmm(run.start), color: palette.text }]
    : [{ label: 'When', value: ev.cadence, color: palette.text }];
  return (
    <GameBanner title={ev.name} lines={lines} accent={live ? palette.success : undefined}>
      {run?.allianceTime ? <Text style={[type.caption, { color: palette.gold }]}>Using your alliance's time</Text> : null}
      <Row style={{ flexWrap: 'wrap', marginTop: space.xs }}>
        <Badge label={ev.category} color={palette.cyan} />
        <Badge label={cycleLabel(ev.cycleWeek)} color={palette.gold} />
      </Row>
      {canAlarm && onAlarm ? (
        <View style={{ marginTop: space.sm }}>
          <Button compact variant={alarmOn ? 'secondary' : 'primary'} icon={alarmOn ? BellOff : Bell} label={alarmLabel ?? 'Alarm'} onPress={onAlarm} />
        </View>
      ) : null}
    </GameBanner>
  );
}
