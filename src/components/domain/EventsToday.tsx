/** Today-first parts of the Events tab: the contextual cycle header and the Live / Starting soon / Completed groups. */
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronDown, ChevronRight, Radio, Timer, CheckCircle2 } from 'lucide-react-native';
import { useEvents } from '@/store/useLiveData';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { useUi } from '@/store/useUi';
import { palette, radius, space, type } from '@/theme';
import { Badge, Card, SectionHeader } from '@/components/ui';
import { PanoramaBanner } from '@/components/domain/PanoramaBanner';
import { CODEX_PANORAMA } from '@/components/domain/codexArt';
import { todayThemes } from '@/lib/schedule';
import { cycleForDate, formatDuration, rotationWeek, utcWeekStart } from '@/lib/time';
import { nextUtcReset } from '@/lib/homeFocus';
import { groupToday, todayEventRows, type TodayRow } from '@/lib/todayEvents';

const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const fmtDate = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });
const hhmm = (d: Date) => `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;

/** Week name, rotation, dates, today's stage and both resets, over the cycle's artwork. */
export function EventsTodayHeader() {
  const events = useEvents();
  const now = useNow(60_000);
  const a = useAppStore((s) => s.aceLordAnchorWeek);
  const r = useAppStore((s) => s.rotationAnchorWeek);
  const confirmed = useAppStore((s) => s.cycleConfirmed);
  const openPicker = useUi((s) => s.setCyclePicker);
  const anchors = { aceLordAnchorWeek: a, rotationAnchorWeek: r };
  const cycle = cycleForDate(now, a);
  const rot = rotationWeek(now, r);
  const start = utcWeekStart(now);
  const weekEnd = new Date(start.getTime() + 7 * 86_400_000);
  const dayIdx = Math.floor((now.getTime() - start.getTime()) / 86_400_000);
  const stage = todayThemes(now, anchors, events).find((t) => t.eventId === 'ace-lord' || t.eventId === 'arms-race');
  const stageEnd = nextUtcReset(now);
  const art = cycle === 'Ace Lord' ? CODEX_PANORAMA.aceLord : CODEX_PANORAMA.armsRace;
  const evId = cycle === 'Ace Lord' ? 'ace-lord' : 'arms-race';
  return (
    <PanoramaBanner art={art} height={{ wide: 150, narrow: 168 }} style={{ borderRadius: radius.lg, marginBottom: space.md }}>
      <View style={{ padding: space.md, gap: 2, maxWidth: 560 }}>
        <Text style={[type.title, { color: palette.gold }]} accessibilityRole="header">{confirmed ? '' : 'Expected: '}{cycle} Week</Text>
        <Text style={type.caption}>Rotation week {rot} of 4 · {fmtDate(start)} – {fmtDate(new Date(weekEnd.getTime() - 86_400_000))} · today {WD[dayIdx]}</Text>
        {stage ? (
          <Text style={type.body} numberOfLines={2}><Text style={{ color: palette.gold }}>Day {dayIdx + 1}:</Text> {stage.theme}</Text>
        ) : <Text style={type.caption}>Today's stage isn't known for this cycle.</Text>}
        <Text style={type.caption}>
          Stage ends in <Text style={{ color: palette.cyan }}>{formatDuration(stageEnd - now.getTime())}</Text>
          {' · '}Weekly reset in <Text style={{ color: palette.cyan }}>{formatDuration(weekEnd.getTime() - now.getTime())}</Text>
        </Text>
        {!confirmed ? <Text style={[type.caption, { color: palette.warning }]}>Expected week and scoring day. Confirm your event week so they match your game.</Text> : null}
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.xs, flexWrap: 'wrap' }}>
          <Pill label="View event" onPress={() => router.push(`/event/${evId}`)} />
          <Pill label={confirmed ? 'Change event week' : 'Confirm event week'} onPress={() => openPicker(true)} />
        </View>
      </View>
    </PanoramaBanner>
  );
}

function Pill({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 36, paddingHorizontal: space.md, justifyContent: 'center', borderRadius: 18, borderWidth: 1, borderColor: palette.cyan, backgroundColor: 'rgba(8,16,32,0.72)' }}>
      <Text style={[type.caption, { color: palette.cyan, fontWeight: '600' }]}>{label}</Text>
    </Pressable>
  );
}

export function useTodayGroups() {
  const events = useEvents();
  const now = useNow(60_000);
  const a = useAppStore((s) => s.aceLordAnchorWeek);
  const r = useAppStore((s) => s.rotationAnchorWeek);
  const at = useAppStore((s) => s.allianceTimes);
  return useMemo(() => groupToday(todayEventRows(events, now, { aceLordAnchorWeek: a, rotationAnchorWeek: r }, at), now), [events, now, a, r, at]);
}

export const ENDING_SOON_H = 6;
export const LONG_RUN_H = 48;

function EventRowItem({ row, now, kind }: { row: TodayRow; now: Date; kind: 'live' | 'soon' | 'done' | 'unknown' }) {
  const tracked = useAppStore((s) => !!s.alarms?.[row.ev.id]);
  const right = kind === 'unknown' ? 'end time not recorded' : kind === 'live' ? `ends in ${formatDuration(row.end.getTime() - now.getTime())}`
    : kind === 'soon' ? `${hhmm(row.start)} UTC · in ${formatDuration(row.start.getTime() - now.getTime())}`
      : `ended ${hhmm(row.end)} UTC`;
  return (
    <Pressable accessibilityRole="link" onPress={() => router.push(`/event/${row.ev.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 6, minHeight: 40 }}>
      <Text style={[type.body, { flex: 1 }]} numberOfLines={1}>{row.ev.name}</Text>
      {row.allianceTime ? <Badge label="Alliance time" color={palette.gold} /> : null}
      {tracked ? <Badge label="Alarm set" color={palette.gold} /> : null}
      <Text style={[type.caption, { color: kind === 'live' ? (row.end.getTime() - now.getTime() <= ENDING_SOON_H * 3_600_000 ? palette.warning : palette.success) : kind === 'soon' ? palette.cyan : palette.textMuted }]}>{right}</Text>
    </Pressable>
  );
}

/** Live now, Starting soon and the collapsed Completed list. `part` lets the screen place them separately. */
export function TodayGroupsView({ part = 'all' }: { part?: 'current' | 'completed' | 'all' }) {
  const g = useTodayGroups();
  const now = useNow(60_000);
  const [open, setOpen] = useState(false);
  const [longOpen, setLongOpen] = useState(false);
  return (
    <View>
      {part !== 'completed' ? (
        <>
          {(() => {
            // Documented thresholds: "ending soon" = ends within ENDING_SOON_H hours; "long-running" = a run longer than LONG_RUN_H hours.
            // Urgency wins over long-running. Events with no recorded length are listed separately rather than given a made-up end.
            const unknown = g.live.filter((x) => !x.ev.window && !x.ev.durationHours);
            const known = g.live.filter((x) => !unknown.includes(x));
            const ending = known.filter((x) => x.end.getTime() - now.getTime() <= ENDING_SOON_H * 3_600_000);
            const long = known.filter((x) => !ending.includes(x) && x.end.getTime() - x.start.getTime() > LONG_RUN_H * 3_600_000);
            const active = known.filter((x) => !ending.includes(x) && !long.includes(x));
            return (<>
              {ending.length ? (<><SectionHeader title={`Ending soon (${ending.length})`} subtitle={`Ends within ${ENDING_SOON_H} hours`} icon={Timer} />
                <Card accent={palette.warning}>{ending.map((x) => <EventRowItem key={x.ev.id} row={x} now={now} kind="live" />)}</Card></>) : null}
              <SectionHeader title={`Active now (${active.length + unknown.length})`} icon={Radio} />
              <Card>{active.length || unknown.length ? (<>
                {active.map((x) => <EventRowItem key={x.ev.id} row={x} now={now} kind="live" />)}
                {unknown.map((x) => <EventRowItem key={x.ev.id} row={x} now={now} kind="unknown" />)}
              </>) : <Text style={type.caption}>{g.live.length ? 'Everything running now is listed above or below.' : 'Nothing is running right now.'}</Text>}</Card>
              {long.length ? (<>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: longOpen }} onPress={() => setLongOpen(!longOpen)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.md, minHeight: 40 }}>
                  {longOpen ? <ChevronDown size={16} color={palette.textSecondary} /> : <ChevronRight size={16} color={palette.textSecondary} />}
                  <Text style={type.heading}>Long-running ({long.length})</Text>
                  <Text style={type.caption}>runs longer than {LONG_RUN_H / 24} days</Text>
                </Pressable>
                {longOpen ? <Card accent={palette.textMuted}>{long.map((x) => <EventRowItem key={x.ev.id} row={x} now={now} kind="live" />)}</Card> : null}
              </>) : null}
            </>);
          })()}
          <SectionHeader title={`Starting soon (${g.soon.length})`} subtitle="Times in server time (UTC)" icon={Timer} />
          <Card>{g.soon.length ? g.soon.map((x) => <EventRowItem key={x.ev.id} row={x} now={now} kind="soon" />) : <Text style={type.caption}>Nothing else starts before the daily reset.</Text>}</Card>
        </>
      ) : null}
      {part !== 'current' && g.completed.length ? (
        <>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.md, minHeight: 40 }}>
            {open ? <ChevronDown size={16} color={palette.textSecondary} /> : <ChevronRight size={16} color={palette.textSecondary} />}
            <CheckCircle2 size={16} color={palette.textSecondary} />
            <Text style={type.heading}>Completed today ({g.completed.length})</Text>
          </Pressable>
          {open ? <Card>{g.completed.map((x) => <EventRowItem key={x.ev.id} row={x} now={now} kind="done" />)}</Card> : null}
        </>
      ) : null}
    </View>
  );
}
