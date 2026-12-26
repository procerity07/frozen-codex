import { useMemo } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { EventsTodayHeader, TodayGroupsView } from '@/components/domain/EventsToday';
import { useUi } from '@/store/useUi';
import { router } from 'expo-router';
import { CalendarDays, Clock, Swords } from 'lucide-react-native';
import { useEvents } from '@/store/useLiveData';
import type { GameEvent } from '@/types/game';
import { palette, radius, space, type } from '@/theme';
import { Badge, Card, Row, Screen, SectionHeader } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { twoWeekCalendar, royalArmsRaceDays } from '@/lib/schedule';
import { keyFor } from '@/lib/eventPrep';
import { bagItems } from '@/data/seed';
import { formatDuration, utcWeekStart } from '@/lib/time';
import { timeNow } from '@/lib/allianceTimes';

const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const BIG = new Set(['Alliance', 'Cross-Realm War']);
const fmtDate = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "Wed–Sat" style range of the weekdays an event runs on this week. */
function dayRange(idx: number[]): string {
  if (!idx.length) return '';
  const runs: string[] = [];
  let s = idx[0]!; let p = s;
  for (const i of [...idx.slice(1), -9]) {
    if (i === p + 1) { p = i; continue; }
    runs.push(s === p ? DAY[s]! : `${DAY[s]}–${DAY[p]}`);
    s = i; p = i;
  }
  return runs.join(', ');
}

/** This week at a glance: rotation, the big events, each day's theme, your alliance times, and next week. */
export function WeekOverview() {
  const seedEvents = useEvents();
  const now = useNow(60_000);
  const a = useAppStore((s) => s.aceLordAnchorWeek);
  const r = useAppStore((s) => s.rotationAnchorWeek);
  const allianceTimes = useAppStore((s) => s.allianceTimes);
  const start = utcWeekStart(now);
  const days = useMemo(() => twoWeekCalendar(start, seedEvents, { aceLordAnchorWeek: a, rotationAnchorWeek: r }), [seedEvents, start.getTime(), a, r]);
  const thisWeek = days.slice(0, 7);
  const nextWeek = days.slice(7, 14);
  const todayIdx = Math.floor((now.getTime() - start.getTime()) / 86_400_000);
  const reset = new Date(start.getTime() + 7 * 86_400_000);

  const highlights = (week: typeof days) => {
    const m = new Map<string, { ev: GameEvent; days: number[] }>();
    week.forEach((d, i) => d.events.filter((e) => BIG.has(e.category)).forEach((e) => {
      const x = m.get(e.id) ?? { ev: e, days: [] }; x.days.push(i); m.set(e.id, x);
    }));
    return [...m.values()].sort((x, y) => x.days[0]! - y.days[0]!);
  };
  const wide = useWindowDimensions().width >= 1200;
  const openPicker = useUi((x) => x.setCyclePicker);
  const mine = seedEvents.filter((e) => allianceTimes[e.id]);

  return (
    <Screen>
      <EventsTodayHeader />
      {wide ? null : <TodayGroupsView part="current" />}
      <View style={wide ? { flexDirection: 'row', gap: space.lg, alignItems: 'flex-start' } : undefined}>
      <View style={wide ? { flex: 1.5, minWidth: 0 } : undefined}>
      <SectionHeader title="Big events this week" icon={Swords} />
      <Card>
        {highlights(thisWeek).map(({ ev, days: d }) => (
          <Pressable key={ev.id} onPress={() => router.push(`/event/${ev.id}`)} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 }}>
            <Text style={[type.body, { flex: 1 }]}>{ev.name}</Text>
            <Text style={[type.caption, { color: d.includes(todayIdx) ? palette.success : palette.textSecondary }]}>{dayRange(d)}{d.includes(todayIdx) ? ' · on now' : ''}</Text>
          </Pressable>
        ))}
      </Card>

      <SectionHeader title="Weekly schedule" subtitle="Day by day; today is highlighted" icon={CalendarDays} />
      {thisWeek.map((d, i) => {
        const big = d.events.filter((e) => BIG.has(e.category) || e.category === 'Weekly');
        const past = i < todayIdx;
        // Items from the points planner that score on this day of the week's Ace Lord / Arms Race (fixed schedule).
        const key = keyFor(d.cycle === 'Ace Lord' ? 'AL' : 'AR', i + 1);
        const scores = key ? [...new Set(bagItems.filter((x) => x.points[key]).map((x) => x.group))] : [];
        const royal = royalArmsRaceDays(seedEvents).includes(DAY[i] as never);
        return (
          <View key={i} style={{ flexDirection: 'row', gap: space.sm, paddingVertical: 6, paddingHorizontal: space.sm, marginBottom: 4, borderRadius: radius.md, backgroundColor: i === todayIdx ? palette.surface : 'transparent', borderWidth: i === todayIdx ? 1 : 0, borderColor: palette.cyan, opacity: past ? 0.5 : 1 }}>
            <View style={{ width: 44 }}>
              <Text style={[type.heading, i === todayIdx && { color: palette.cyan }]}>{DAY[i]}</Text>
              <Text style={type.caption}>{fmtDate(d.date)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              {d.themes[0] ? <Text style={type.body}><Text style={{ color: palette.gold }}>{d.themes[0].label.replace(/ · Day \d/, '')} D{i + 1}:</Text> {d.themes[0].theme}</Text> : null}
              {scores.length ? <Text style={[type.caption, { color: palette.success }]}>Items that score: {scores.join(', ')}</Text> : null}
              {royal ? <Text style={type.caption}>Royal Arms Race: each slot's theme is drawn at random</Text> : null}
              {big.length ? <Text style={type.caption} numberOfLines={2}>{big.slice(0, 4).map((e) => e.name.replace(' (Event)', '')).join(' · ')}{big.length > 4 ? ` · +${big.length - 4} more` : ''}</Text> : null}
            </View>
            {i === todayIdx ? <Badge label="Today" color={palette.cyan} /> : null}
          </View>
        );
      })}

      <Pressable onPress={() => router.push('/tools/item-scoring')}><Text style={[type.caption, { color: palette.cyan, marginTop: 2 }]}>Look up where a specific item scores →</Text></Pressable>

      <SectionHeader title="Your alliance times" icon={Clock} />
      <Card>
        {mine.length ? mine.map((e) => {
          const at = allianceTimes[e.id]!;
          return (
            <Pressable key={e.id} onPress={() => router.push(`/event/${e.id}`)} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 }}>
              <Text style={[type.body, { flex: 1 }]}>{e.name}</Text>
              <Text style={type.caption}>{(at.days?.length ? at.days.join(', ') + ' ' : '')}{timeNow(e, at, now, { aceLordAnchorWeek: a, rotationAnchorWeek: r })} {at.zone === 'utc' ? 'UTC' : 'local'}</Text>
            </Pressable>
          );
        }) : <Text style={type.caption}>None set. Open an alliance event (e.g. Oblivion War) to save your alliance's time.</Text>}
      </Card>

      <SectionHeader title={`Next week: ${nextWeek[0]!.cycle}`} subtitle={`Starts ${fmtDate(reset)} · rotation week ${nextWeek[0]!.rotation} of 4`} />
      <Card>
        {highlights(nextWeek).map(({ ev, days: d }) => (
          <Row key={ev.id} style={{ justifyContent: 'space-between', paddingVertical: 4 }}>
            <Text style={[type.body, { flex: 1 }]}>{ev.name}</Text>
            <Text style={type.caption}>{dayRange(d)}</Text>
          </Row>
        ))}
        <Pressable onPress={() => openPicker(true)}><Text style={[type.caption, { marginTop: space.xs, color: palette.cyan }]}>Week type wrong? Change cycle →</Text></Pressable>
      </Card>
      {wide ? null : <TodayGroupsView part="completed" />}
      </View>
      {wide ? <View style={{ flex: 1, minWidth: 300 }}><TodayGroupsView part="all" /></View> : null}
      </View>
    </Screen>
  );
}
