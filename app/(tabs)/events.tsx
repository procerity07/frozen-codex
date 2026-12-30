import { WeekOverview } from '@/components/domain/WeekOverview';
import { WeekGrid } from '@/components/domain/WeekGrid';
import { EventPoster } from '@/components/domain/EventPoster';
import { useDesktop } from '@/lib/layout';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Bell, BellOff, Brain, Hourglass, ChevronDown, ChevronRight, Search, Star } from 'lucide-react-native';
import type { EventCategory, GameEvent } from '@/types/game';
import { listEvents } from '@/db/repo';
import { eventCurrencies, royalArmsRace } from '@/data/seed';
import { useDataVersion, useEvents } from '@/store/useLiveData';
import { palette, radius, space, type } from '@/theme';
import { Badge, Button, Card, Chip, ChipRow, CollapsibleSection, EmptyState, Field, IconButton, Row, Screen, SectionHeader, Segmented } from '@/components/ui';
import { toggleEventAlarm } from '@/services/eventAlarms';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { localOffsetLabel, utcToLocalLabel, utcWeekStart, WEEKDAYS } from '@/lib/time';
import { twoWeekCalendar } from '@/lib/schedule';
import { doubleDipPlan } from '@/lib/planner';
import { nextRun } from '@/lib/todayEvents';
import { cancelEventAlarm, ensurePermission, scheduleEventAlarm } from '@/services/notifications';

/** A stable empty list: a selector must not return a new array on every call. */
const NO_ITEMS: string[] = [];

const VIEWS = ['This Week', 'Schedule', 'All Events'] as const;
const CATS: EventCategory[] = ['Core Cycle', 'Weekly', 'Alliance', 'Cross-Realm War', 'Mini-Game', 'Recruitment & Seasonal'];

export default function EventsScreen() {
  // Three buttons side by side: on very small phones the words need the icons' room.
  const tight = useWindowDimensions().width < 360;
  const [view, setView] = useState<(typeof VIEWS)[number]>('This Week');
  const params = useLocalSearchParams<{ view?: string }>();
  useEffect(() => {
    if (params.view === 'Item Expiry') { router.replace('/tools/item-expiry'); return; }
    if (params.view && (VIEWS as readonly string[]).includes(params.view)) setView(params.view as (typeof VIEWS)[number]);
  }, [params.view]);
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.md, gap: space.sm }}>
        <Segmented options={VIEWS} value={view} onChange={setView} labels={{ 'This Week': 'Today', Schedule: 'Calendar' }} />
        <Row>
          <View style={{ flex: 1 }}><Button compact variant="secondary" icon={tight ? undefined : Brain} label="Sophia" onPress={() => router.push('/tools/sophia')} /></View>
          <View style={{ flex: 1 }}><Button compact variant="secondary" icon={tight ? undefined : Bell} label="Alarms" onPress={() => router.push('/tools/reminders')} /></View>
          <View style={{ flex: 1 }}><Button compact variant="secondary" icon={tight ? undefined : Hourglass} label="Expiry" onPress={() => router.push('/tools/item-expiry')} /></View>
        </Row>
      </View>
      {view === 'This Week' ? <WeekOverview /> : view === 'Schedule' ? <CalendarView /> : <Registry />}
    </View>
  );
}

function CalendarView() {
  const seedEvents = useEvents();
  const now = useNow(60_000);
  const a = useAppStore((s) => s.aceLordAnchorWeek);
  const r = useAppStore((s) => s.rotationAnchorWeek);
  const days = useMemo(() => twoWeekCalendar(utcWeekStart(now), seedEvents, { aceLordAnchorWeek: a, rotationAnchorWeek: r }), [seedEvents, now, a, r]);
  const todayKey = now.toISOString().slice(0, 10);
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const [showPast, setShowPast] = useState(false);
  const desktop = useDesktop();
  return (
    <Screen wide={desktop}>
      <Text style={[type.caption, { marginBottom: space.sm }]}>Times in UTC · your device is {localOffsetLabel(now)}</Text>
      {desktop ? <WeekGrid days={days} todayKey={todayKey} /> : null}
      {days.some((d) => d.date.toISOString().slice(0, 10) < todayKey) ? (
        <Pressable onPress={() => setShowPast(!showPast)} style={{ paddingVertical: space.sm }}>
          <Text style={[type.caption, { color: palette.cyan }]}>{showPast ? 'Hide past days' : `Show past days (${days.filter((d) => d.date.toISOString().slice(0, 10) < todayKey).length})`}</Text>
        </Pressable>
      ) : null}
      {days.map((d, i) => {
        const key = d.date.toISOString().slice(0, 10);
        if (!showPast && key < todayKey) return null;
        const isToday = key === todayKey;
        const firstOfWeek = i % 7 === 0 || (!showPast && key === todayKey);
        return (
          <View key={key}>
            {firstOfWeek ? (
              <SectionHeader title={`${d.cycle} Week`} subtitle={`Rotation week ${d.rotation} of 4 · ${d.cycle === 'Ace Lord' ? 'Conquest of Lords Saturday' : 'Realm Expedition Saturday'}`} />
            ) : null}
            <Card style={[{ padding: space.md }, isToday && { borderColor: palette.cyan }]}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: toggled[key] ?? isToday }} onPress={() => setToggled({ ...toggled, [key]: !(toggled[key] ?? isToday) })}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={type.heading}>{WEEKDAYS[i % 7]} · {key.slice(5)}</Text>
                  <Row gap={8}>
                    {isToday ? <Badge label="Today" color={palette.cyan} /> : null}
                    {(toggled[key] ?? isToday) ? null : <Text style={type.caption}>{`${d.events.filter((e) => e.category !== 'Core Cycle').length} events`}</Text>}
                    {(toggled[key] ?? isToday) ? <ChevronDown size={18} color={palette.textSecondary} /> : <ChevronRight size={18} color={palette.textSecondary} />}
                  </Row>
                </Row>
              </Pressable>
              {(toggled[key] ?? isToday) ? <>
              {d.themes.map((t) => <Text key={t.label} style={[type.bodySecondary, { marginTop: 2 }]}><Text style={{ color: palette.gold }}>{t.label}:</Text> {t.theme}</Text>)}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
                {d.events.filter((e) => e.category !== 'Core Cycle').map((e) => (
                  <Pressable key={e.id} onPress={() => router.push(`/event/${e.id}`)} style={st.evChip}>
                    <Text style={st.evChipText}>{e.name}{e.startUtc !== '00:00' ? ` ${e.startUtc}` : ''}</Text>
                  </Pressable>
                ))}
              </View>
              </> : null}
            </Card>
          </View>
        );
      })}
      <PlannerSections />
    </Screen>
  );
}

function Registry() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<EventCategory | null>(null);
  const [quick, setQuick] = useState<'live' | 'soon' | 'festival' | 'alarms' | 'starred' | null>(null);
  const now = useNow(60_000);
  const anchors = { aceLordAnchorWeek: useAppStore((s) => s.aceLordAnchorWeek), rotationAnchorWeek: useAppStore((s) => s.rotationAnchorWeek) };
  const allianceTimes = useAppStore((s) => s.allianceTimes);
  const [rows, setRows] = useState<GameEvent[]>([]);
  const alarms = useAppStore((s) => s.alarms);
  const starred = useAppStore((s) => s.favouriteEvents ?? NO_ITEMS);
  const setAlarm = useAppStore((s) => s.setAlarm);
  const lead = useAppStore((s) => s.alarmLeadMinutes);

  const dataVersion = useDataVersion();
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => { listEvents(q.trim() || undefined).then((r) => alive && setRows(r)).catch(() => alive && setRows([])); }, 120);
    return () => { alive = false; clearTimeout(t); };
  }, [q, dataVersion]);

  // Quick filters: what is live now, what ends within a day, festival events, events with an alarm.
  const runs = useMemo(() => new Map(rows.map((e) => [e.id, nextRun(e, now, anchors, allianceTimes)])), [rows, now.getTime() >= 0 && Math.floor(now.getTime() / 600_000), anchors.aceLordAnchorWeek, anchors.rotationAnchorWeek, allianceTimes]);
  const isLive = (e: GameEvent) => runs.get(e.id)?.status === 'live';
  const passQuick = (e: GameEvent) => !quick
    || (quick === 'live' && isLive(e))
    || (quick === 'soon' && isLive(e) && (runs.get(e.id)!.end.getTime() - now.getTime()) < 86_400_000)
    || (quick === 'festival' && !!e.window)
    || (quick === 'alarms' && !!alarms[e.id])
    || (quick === 'starred' && starred.includes(e.id));
  // Starred events first; otherwise the list keeps its order.
  const data = rows.filter((e) => (!cat || e.category === cat) && passQuick(e))
    .map((e, i) => ({ e, i, s: starred.includes(e.id) ? 0 : 1 })).sort((a, b) => a.s - b.s || a.i - b.i).map((x) => x.e);

  const toggleAlarm = (e: GameEvent) => toggleEventAlarm(e, !alarms[e.id]);

  return (
    <FlatList
      data={data}
      keyExtractor={(e) => e.id}
      stickyHeaderIndices={[0]}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 48 }}
      ListHeaderComponent={
        <View style={{ backgroundColor: palette.bg }}>
          <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm }}>
            <Row><Search size={16} color={palette.textMuted} /><Field placeholder={`Search ${rows.length} events, rules, rewards`} value={q} onChangeText={setQ} autoCorrect={false} /></Row>
          </View>
          <ChipRow>
            <Chip label={`Live now (${rows.filter(isLive).length})`} active={quick === 'live'} color={palette.success} onPress={() => setQuick(quick === 'live' ? null : 'live')} />
            <Chip label="Ending soon" active={quick === 'soon'} color={palette.gold} onPress={() => setQuick(quick === 'soon' ? null : 'soon')} />
            <Chip label="Festival" active={quick === 'festival'} color="#A855F7" onPress={() => setQuick(quick === 'festival' ? null : 'festival')} />
            {starred.length ? <Chip label={`Starred (${starred.length})`} active={quick === 'starred'} color={palette.gold} onPress={() => setQuick(quick === 'starred' ? null : 'starred')} /> : null}
            <Chip label="My alarms" active={quick === 'alarms'} onPress={() => setQuick(quick === 'alarms' ? null : 'alarms')} />
          </ChipRow>
          <ChipRow>
            <Chip label="All" active={!cat} onPress={() => setCat(null)} />
            {CATS.map((c) => <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} />)}
          </ChipRow>
        </View>
      }
      renderItem={({ item: e }) => (
        <View style={{ paddingHorizontal: space.lg }}>
          <Pressable onPress={() => router.push(`/event/${e.id}`)} style={({ pressed }) => [st.row, pressed && { opacity: 0.8 }]}>
            <EventPoster eventId={e.id} width={64} />
            <View style={{ flex: 1, gap: 2 }}>
              <Row gap={6}><Text style={[type.heading, { flexShrink: 1 }]} numberOfLines={1}>{e.name}</Text>{starred.includes(e.id) ? <Star size={13} color={palette.gold} fill={palette.gold} accessibilityLabel="Starred" /> : null}{isLive(e) ? <Badge label="Live" color={palette.success} /> : null}</Row>
              <Text style={type.caption} numberOfLines={1}>{e.cadence}</Text>
              <Text style={type.bodySecondary} numberOfLines={2}>{e.summary}</Text>
            </View>
            {e.days.length ? (
              <IconButton icon={alarms[e.id] ? Bell : BellOff} active={!!alarms[e.id]} label={`Toggle alarm for ${e.name}`} onPress={() => { toggleAlarm(e).catch(() => undefined); }} />
            ) : <Badge label="Random" />}
          </Pressable>
        </View>
      )}
      ListEmptyComponent={<EmptyState title="No events found" />}
    />
  );
}

function PlannerSections() {
  const liveEvents = useEvents();
  const plan = useMemo(() => doubleDipPlan(liveEvents), [liveEvents]);
  const now = useNow(60_000);
  const todayWd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][now.getUTCDay()] ?? 'Mon';
  const [openDays, setOpenDays] = useState<Record<string, boolean>>({});
  return (
    <>
      <SectionHeader title="Ace Lord week planner" subtitle="Daily theme, side events and Royal Arms Race" />
      {plan.map((d) => (
        <Card key={d.weekday} style={{ padding: space.md }} accent={d.shared.length ? palette.gold : undefined}>
          <Pressable accessibilityRole="button" onPress={() => setOpenDays({ ...openDays, [d.weekday]: !(openDays[d.weekday] ?? d.weekday.startsWith(todayWd)) })}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Text style={type.heading}>{d.weekday}</Text>
              <Row gap={8}>
                {d.shared.length ? <Badge label="Possible overlap" color={palette.gold} /> : null}
                {(openDays[d.weekday] ?? d.weekday.startsWith(todayWd)) ? <ChevronDown size={18} color={palette.textSecondary} /> : <ChevronRight size={18} color={palette.textSecondary} />}
              </Row>
            </Row>
          </Pressable>
          {(openDays[d.weekday] ?? d.weekday.startsWith(todayWd)) ? <>
          <Row style={{ marginTop: space.sm, alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}><Text style={[type.caption, { color: palette.gold }]}>Ace Lord</Text><Text style={type.body}>{d.aceLord}</Text></View>
            <View style={{ flex: 1 }}><Text style={[type.caption, { color: palette.cyan }]}>Daily event</Text><Text style={type.body}>{d.allianceDuel}</Text></View>
          </Row>
          {d.royal.length ? <Text style={[type.caption, { marginTop: space.sm }]}>Royal Arms Race: {d.royal.map((r) => `${r.utc} ${r.theme}`).join(' · ')}</Text> : null}
          {d.advice ? <Text style={[type.bodySecondary, { marginTop: space.sm }]}>{d.advice}</Text> : null}
          </> : null}
        </Card>
      ))}
      <CollapsibleSection id="events.rar-slots" title="Royal Arms Race slot times" subtitle={`Thu–Sat · ${royalArmsRace.length} slots · local ${localOffsetLabel(now)}`} initiallyOpen={false}>
      {royalArmsRace.map((s) => (
        <Card key={s.slot} style={{ padding: space.md }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={type.heading}>Slot {s.slot}</Text>
            <Text style={type.number}>{s.utc} UTC</Text>
          </Row>
          <Text style={type.caption}>Local start: {utcToLocalLabel('Thu', s.utc.slice(0, 5), now)}</Text>
          <Text style={[type.bodySecondary, { marginTop: 2 }]}>Random each day from: {s.themes.join(' · ')}</Text>
        </Card>
      ))}
      </CollapsibleSection>
    </>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.border, borderRadius: radius.lg, padding: space.md, marginBottom: space.sm },
  evChip: { borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: palette.bg },
  evChipText: { fontSize: 12, fontWeight: '600', color: palette.textSecondary, fontVariant: ['tabular-nums'] },
});
