import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { GameEvent } from '@/types/game';
import { Card, Row, Segmented } from '@/components/ui';
import { palette, radius, space, tint, type } from '@/theme';

const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CAT_COLOR: Record<string, string> = { Alliance: palette.cyan, 'Cross-Realm War': '#A855F7', Weekly: palette.gold };

interface Day { date: Date; events: GameEvent[]; themes: { label: string; theme: string }[] }

/** Desktop: a whole week as seven columns, events running on several days drawn as one bar. Tap a bar for the event. */
export function WeekGrid({ days, todayKey }: { days: Day[]; todayKey: string }) {
  const [week, setWeek] = useState<'This week' | 'Next week'>('This week');
  const shown = week === 'This week' ? days.slice(0, 7) : days.slice(7, 14);
  // One bar per unbroken run of days an event is on.
  const bars = useMemo(() => {
    const runs = new Map<string, { ev: GameEvent; from: number; to: number }[]>();
    shown.forEach((d, i) => d.events.forEach((e) => {
      const list = runs.get(e.id) ?? [];
      const last = list[list.length - 1];
      if (last && last.to === i - 1) last.to = i; else list.push({ ev: e, from: i, to: i });
      runs.set(e.id, list);
    }));
    return [...runs.values()].flat().filter((b) => !(b.from === 0 && b.to === 6)).sort((a, b) => a.from - b.from || (b.to - b.from) - (a.to - a.from) || a.ev.name.localeCompare(b.ev.name));
  }, [shown]);
  // Events on every day of the week are listed once instead of as full-width bars.
  const allWeek = useMemo(() => {
    const ids = shown.length ? shown[0]!.events.filter((e) => shown.every((d) => d.events.some((x) => x.id === e.id))) : [];
    return ids.sort((a, b) => a.name.localeCompare(b.name));
  }, [shown]);
  // Lanes: each bar goes in the first row where it doesn't overlap another.
  const lanes: { ev: GameEvent; from: number; to: number }[][] = [];
  for (const b of bars) {
    const lane = lanes.find((l) => l.every((x) => x.to < b.from || x.from > b.to));
    if (lane) lane.push(b); else lanes.push([b]);
  }
  const W = 100 / 7;
  return (
    <Card style={{ padding: space.md }}>
      <Row style={{ justifyContent: 'space-between', marginBottom: space.sm }}>
        <Text style={[type.heading, { color: palette.gold }]}>Week view</Text>
        <View style={{ width: 260 }}><Segmented options={['This week', 'Next week'] as const} value={week} onChange={setWeek} /></View>
      </Row>
      <View style={{ flexDirection: 'row' }}>
        {shown.map((d, i) => {
          const key = d.date.toISOString().slice(0, 10);
          const today = key === todayKey;
          return (
            <View key={key} style={{ width: `${W}%` as never, paddingHorizontal: 2 }}>
              <View style={{ alignItems: 'center', paddingVertical: 6, borderRadius: radius.sm, backgroundColor: today ? tint(palette.cyan, 0.16) : 'transparent' }}>
                <Text style={[type.caption, today && { color: palette.cyan, fontWeight: '700' }]}>{DAY[i]}</Text>
                <Text style={[type.body, { fontWeight: '700' }, today && { color: palette.cyan }]}>{d.date.getUTCDate()}</Text>
              </View>
              {d.themes[0] ? <Text style={[type.caption, { textAlign: 'center', minHeight: 32 }]} numberOfLines={2}>{d.themes[0].theme}</Text> : <View style={{ minHeight: 32 }} />}
            </View>
          );
        })}
      </View>
      {allWeek.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.xs, alignItems: 'center' }}>
          <Text style={[type.caption, { fontWeight: '700' }]}>All week:</Text>
          {allWeek.map((e) => (
            <Pressable key={e.id} onPress={() => router.push(`/event/${e.id}`)} accessibilityRole="link" style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.border }}>
              <Text style={type.caption}>{e.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <View style={{ marginTop: space.sm, gap: 4 }}>
        {lanes.map((lane, li) => (
          <View key={li} style={{ height: 30 }}>
            {lane.map((b) => {
              const c = CAT_COLOR[b.ev.category] ?? palette.textSecondary;
              return (
                <Pressable key={`${b.ev.id}-${b.from}`} onPress={() => router.push(`/event/${b.ev.id}`)} accessibilityRole="link" accessibilityLabel={`${b.ev.name}, ${DAY[b.from]}${b.to > b.from ? ` to ${DAY[b.to]}` : ''}`}
                  style={({ hovered }: { hovered?: boolean }) => ({ position: 'absolute', top: 0, bottom: 0, left: `${b.from * W}%` as never, width: `${(b.to - b.from + 1) * W}%` as never, paddingHorizontal: 2 })}>
                  {({ hovered }: { hovered?: boolean }) => (
                    <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 8, borderRadius: radius.sm, borderWidth: 1, borderColor: tint(c, 0.6), backgroundColor: tint(c, hovered ? 0.32 : 0.18) }}>
                      <Text style={[type.caption, { color: palette.text, fontWeight: '600' }]} numberOfLines={1}>{b.ev.name}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <Text style={[type.caption, { marginTop: space.sm }]}>Days in UTC. Tap an event for its rules, points and rewards. Each day's details are listed below.</Text>
    </Card>
  );
}
