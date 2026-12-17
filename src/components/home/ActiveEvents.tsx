/** Active Events: up to three live or upcoming events today with static poster art, stage and countdown. */
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { CalendarDays, ChevronRight } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { useEvents } from '@/store/useLiveData';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { todayThemes } from '@/lib/schedule';
import { todayEventRows } from '@/lib/todayEvents';
import { EventPoster } from '@/components/domain/EventPoster';
import { LiveDuration, haptic } from '@/components/ui';
import { palette, space, type } from '@/theme';
import { useDesktop } from '@/lib/layout';
import { Empty, Section, TextAction } from './Section';

export function ActiveEvents({ limit = 3 }: { limit?: number }) {
  const now = useNow(30_000);
  const s = useAppStore(useShallow((x) => ({ al: x.aceLordAnchorWeek, rot: x.rotationAnchorWeek, alliance: x.allianceTimes })));
  const events = useEvents();
  const [all, setAll] = useState(false);
  const desktop = useDesktop();
  const { rows, stage } = useMemo(() => {
    const anchors = { aceLordAnchorWeek: s.al, rotationAnchorWeek: s.rot };
    const r = todayEventRows(events, now, anchors, s.alliance).filter((x) => x.status !== 'ended');
    // Live first (ending soonest), then upcoming (starting soonest). Stable by id.
    r.sort((a, b) => (a.status === b.status ? 0 : a.status === 'live' ? -1 : 1) || (a.status === 'live' ? a.end.getTime() - b.end.getTime() : a.start.getTime() - b.start.getTime()) || a.ev.id.localeCompare(b.ev.id));
    const st = new Map(todayThemes(now, anchors, events).map((t) => [t.eventId, `${t.label.split(' · ')[1] ?? ''}: ${t.theme}`]));
    return { rows: r, stage: st };
  }, [events, now, s.al, s.rot, s.alliance]);
  const live = rows.filter((r) => r.status === 'live').length;
  const shown = all ? rows : rows.slice(0, limit);
  return (
    <Section id="events" title="Active Events" icon={CalendarDays} accent={palette.cyan} summary={rows.length ? `${live} live · ${rows.length - live} starting today` : 'Nothing running today'}
      right={<TextAction label="View all" a11y="View all events" onPress={() => router.push('/events')} />}>
      {rows.length === 0 ? <Empty text="No events are running or starting today. The full schedule is on the Events tab." /> : null}
      {shown.map((r, i) => (
        <Pressable key={`${r.ev.id}-${r.start.getTime()}`} onPress={() => { haptic(); router.push(`/event/${r.ev.id}`); }} accessibilityRole="link"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm, borderTopWidth: i ? 1 : 0, borderTopColor: palette.border, opacity: pressed ? 0.75 : 1 })}>
          <EventPoster eventId={r.ev.id} width={desktop ? 92 : 72} height={desktop ? 52 : 44} fallback />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[type.body, { fontWeight: '700' }]} numberOfLines={1}>{r.ev.name}</Text>
            {stage.get(r.ev.id) ? <Text style={type.caption} numberOfLines={1}>{stage.get(r.ev.id)}</Text> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[type.caption, { fontWeight: '700', color: r.status === 'live' ? palette.success : palette.cyan }]}>{r.status === 'live' ? 'LIVE' : 'UPCOMING'}</Text>
              <LiveDuration style={[type.caption, { fontVariant: ['tabular-nums'] }]} prefix={r.status === 'live' ? 'ends in ' : 'starts in '} until={(r.status === 'live' ? r.end : r.start).getTime()} />
              {r.allianceTime ? <Text style={[type.caption, { color: palette.gold }]}>· alliance time</Text> : null}
            </View>
          </View>
          <ChevronRight size={16} color={palette.textMuted} />
        </Pressable>
      ))}
      {rows.length > limit ? <TextAction label={all ? 'Show fewer' : `Show all ${rows.length} today`} onPress={() => setAll(!all)} /> : null}
    </Section>
  );
}
