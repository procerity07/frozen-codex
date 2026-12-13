import { Switch, Text, View } from 'react-native';
import { Card, Row } from '@/components/ui';
import { useEvents } from '@/store/useLiveData';
import { ensurePermission, scheduleEndingSoon, scheduleThemeTips } from '@/services/notifications';
import { useAppStore } from '@/store/useAppStore';
import { palette, space, type } from '@/theme';

const SMART = [
  { id: 'theme-tips', title: "Tomorrow's theme", what: "2 hours before the daily reset: the next day's Arms Race or Ace Lord theme and what scores, so you can save the right items." },
  { id: 'ending-soon', title: 'Limited events ending', what: '6 hours before a limited-time event (like Frostcrown Trial) closes.' },
];

/** Opt-in alerts worked out from the event schedule. */
export function SmartReminders() {
  const allEvents = useEvents();
  const s = useAppStore();
  return (
    <>
      {SMART.map((x) => (
        <Card key={x.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1, paddingRight: space.sm }}>
              <Text style={type.body}>{x.title}</Text>
              <Text style={type.caption}>{x.what}</Text>
            </View>
            <Switch
              value={!!s.alarms[x.id]}
              accessibilityLabel={x.title}
              trackColor={{ true: palette.cyan, false: palette.border }}
              thumbColor={palette.text}
              onValueChange={async (on) => {
                if (on && !(await ensurePermission())) return;
                if (x.id === 'theme-tips') await scheduleThemeTips(on, { aceLordAnchorWeek: s.aceLordAnchorWeek, rotationAnchorWeek: s.rotationAnchorWeek }, allEvents);
                else await scheduleEndingSoon(on, allEvents);
                s.setAlarm(x.id, on);
              }}
            />
          </Row>
        </Card>
      ))}
    </>
  );
}
