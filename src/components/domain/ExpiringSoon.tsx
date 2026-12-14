import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Hourglass } from 'lucide-react-native';
import { eventCurrencies } from '@/data/seed';
import type { TodayRow } from '@/lib/todayEvents';
import { formatDuration } from '@/lib/time';
import { palette, space, type } from '@/theme';
import { Card, Row } from '@/components/ui';

const WINDOW = 24 * 3_600_000;

/** Home: live events whose currency disappears when they end, shown in their last 24 hours. */
export function ExpiringSoon({ rows, now }: { rows: TodayRow[]; now: Date }) {
  const soon = rows.flatMap((r) => {
    const left = r.end.getTime() - now.getTime();
    if (r.status !== 'live' || left <= 0 || left > WINDOW) return [];
    return eventCurrencies.filter((c) => c.expires && c.eventId === r.ev.id).map((c) => ({ c, r, left }));
  });
  if (!soon.length) return null;
  return (
    <View style={{ marginTop: space.md }}>
      {soon.map(({ c, r, left }) => (
        <Pressable key={c.id} onPress={() => router.push(`/event/${r.ev.id}`)}>
          <Card accent={palette.gold}>
            <Row gap={space.sm}>
              <Hourglass size={18} color={palette.gold} />
              <Text style={[type.heading, { flex: 1 }]}>{c.name} expire soon</Text>
            </Row>
            <Text style={[type.bodySecondary, { marginTop: 4 }]}>{r.ev.name} ends in {formatDuration(left)}. Anything left of this currency disappears when it ends.</Text>
            <Text style={[type.caption, { color: palette.cyan, marginTop: space.xs }]}>Open event →</Text>
          </Card>
        </Pressable>
      ))}
    </View>
  );
}
