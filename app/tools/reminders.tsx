import { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { useEvents } from '@/store/useLiveData';
import { BellPlus, Pencil, Trash } from 'lucide-react-native';
import { palette, radius, space, type } from '@/theme';
import { Button, Card, EmptyState, Field, IconButton, Row, Screen, SectionHeader, Segmented, haptic } from '@/components/ui';
import { toggleEventAlarm } from '@/services/eventAlarms';
import { useAppStore } from '@/store/useAppStore';
import { SmartReminders } from '@/components/domain/SmartReminders';
import { useNow } from '@/store/useNow';
import { timeNow } from '@/lib/allianceTimes';
import { DAY_LABELS, describeDays, nextOccurrence, normalizeTime, type Reminder } from '@/lib/reminders';
import { formatDuration } from '@/lib/time';
import { cancelEventAlarm, cancelReminder, ensurePermission, scheduleReminder } from '@/services/notifications';

const PRESETS: { title: string; days: number[]; time: string; zone: Reminder['zone'] }[] = [
  { title: 'Collect Instant Output', days: [], time: '12:00', zone: 'utc' },
  { title: 'Alliance help & donations', days: [], time: '20:00', zone: 'local' },
  { title: 'Weekly shops reset', days: [0], time: '00:00', zone: 'utc' },
];

const blank = (): Reminder => ({ id: `r${Date.now().toString(36)}`, title: '', days: [], time: '', zone: 'utc', enabled: true });

/** Reminders the player builds: any title, chosen days, a time in game (UTC) or local time. */
export default function RemindersScreen() {
  const events = useEvents();
  const now = useNow(1000);
  const reminders = useAppStore((s) => s.reminders);
  const save = useAppStore((s) => s.saveReminder);
  const remove = useAppStore((s) => s.removeReminder);
  const [draft, setDraft] = useState<Reminder | null>(null);
  const alarms = useAppStore((s) => s.alarms);
  const setAlarm = useAppStore((s) => s.setAlarm);
  const lead = useAppStore((s) => s.alarmLeadMinutes);
  const allianceTimes = useAppStore((s) => s.allianceTimes);
  const aceLordAnchorWeek = useAppStore((s) => s.aceLordAnchorWeek);
  const rotationAnchorWeek = useAppStore((s) => s.rotationAnchorWeek);
  /** When the alarm's event starts: the alliance's own days and time when set. */
  const when = (e: (typeof events)[number]) => {
    const at = allianceTimes[e.id];
    if (!at) return `${e.days.join(', ') || 'Varies'} · ${e.startUtc} UTC`;
    return `${(at.days ?? e.days).join(', ') || 'Varies'} · ${timeNow(e, at, now, { aceLordAnchorWeek, rotationAnchorWeek })} ${at.zone === 'utc' ? 'UTC' : 'your time'}`;
  };
  const eventAlarms = events.filter((e) => alarms[e.id]);

  const persist = async (r: Reminder) => {
    // The website can't send notifications: the reminder is kept as a countdown.
    if (Platform.OS === 'web') { save(r); return true; }
    if (r.enabled && !(await ensurePermission())) {
      Alert.alert('Notifications are off', 'Allow notifications for Frozen Codex in Android settings to get reminders.');
      return false;
    }
    save(r);
    try { await scheduleReminder(r); }
    catch { Alert.alert('Reminder saved, alarm not set', 'The phone refused to schedule this reminder. Try again, or check notification and exact-alarm permissions in Android settings.'); return false; }
    return true;
  };

  const submit = async () => {
    if (!draft) return;
    const time = normalizeTime(draft.time);
    if (!time) { Alert.alert('Check the time', 'Use 24-hour time, for example 07:30 or 21:00.'); return; }
    const r = { ...draft, title: draft.title.trim() || 'Reminder', time };
    if (await persist(r)) setDraft(null);
  };

  const sorted = [...reminders].sort((a, b) => (nextOccurrence(a, now)?.getTime() ?? Infinity) - (nextOccurrence(b, now)?.getTime() ?? Infinity));

  return (
    <Screen>
      <Stack.Screen options={{ title: 'My alarms' }} />
      <SectionHeader title="Event alarms" subtitle={eventAlarms.length ? `${lead} min before each start` : undefined} />
      {eventAlarms.length ? eventAlarms.map((e) => (
        <Card key={e.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Pressable style={{ flex: 1 }} onPress={() => router.push(`/event/${e.id}`)}>
              <Text style={type.heading}>{e.name}</Text>
              <Text style={type.caption}>{when(e)}</Text>
            </Pressable>
            <IconButton icon={Trash} label="Cancel alarm" color={palette.danger} onPress={() => { toggleEventAlarm(e, false).catch(() => undefined); }} />
          </Row>
        </Card>
      )) : <Text style={type.caption}>None yet. Open any event and tap its alarm button.</Text>}

      <SectionHeader title="Event heads-ups" subtitle="Worked out from the event schedule" />
      <SmartReminders />

      <SectionHeader title="My reminders" subtitle="Your own alarms for anything" />
      <Text style={type.bodySecondary}>Shop resets, alliance help, a farm castle, anything. Game time is UTC; local time follows your phone.</Text>
      {Platform.OS === 'web' ? <Text style={[type.caption, { marginTop: space.sm, color: palette.warning }]}>The website shows your reminders with a countdown but can't notify you. For notifications, set them in the Android app.</Text> : null}
      {Platform.OS === 'web' ? null : <Text style={[type.caption, { marginTop: space.sm }]}>Not getting reminders? In Android Settings → Apps → Frozen Codex → Battery, choose Unrestricted. Some phones (e.g. Samsung, Xiaomi) block notifications from apps they put to sleep.</Text>}

      {draft ? (
        <Card>
          <Field label="What to remind you about" value={draft.title} onChangeText={(title) => setDraft({ ...draft, title })} placeholder="e.g. Black Market refresh" />
          <Row style={{ marginTop: space.sm }}>
            <Field label="Time (24-hour)" value={draft.time} onChangeText={(time) => setDraft({ ...draft, time })} placeholder="21:00" keyboardType="numbers-and-punctuation" />
            <View style={{ flex: 1 }}>
              <Text style={type.label}>Time zone</Text>
              <View style={{ marginTop: 6 }}>
                <Segmented options={['utc', 'local'] as const} value={draft.zone} onChange={(zone) => setDraft({ ...draft, zone })} labels={{ utc: 'Game (UTC)', local: 'My time' }} />
              </View>
            </View>
          </Row>
          <Text style={[type.label, { marginTop: space.md }]}>Days ({describeDays(draft.days)})</Text>
          <Row gap={6} style={{ marginTop: 6, flexWrap: 'wrap' }}>
            {DAY_LABELS.map((d, i) => {
              const on = draft.days.includes(i);
              return (
                <Pressable key={d} onPress={() => { haptic(); setDraft({ ...draft, days: on ? draft.days.filter((x) => x !== i) : [...draft.days, i] }); }} style={[st.day, on && st.dayOn]} accessibilityRole="checkbox" accessibilityState={{ checked: on }}>
                  <Text style={[type.caption, on && { color: palette.text }]}>{d}</Text>
                </Pressable>
              );
            })}
          </Row>
          <Text style={[type.caption, { marginTop: 4 }]}>No days selected = every day.</Text>
          <Row style={{ marginTop: space.md }}>
            <View style={{ flex: 1 }}><Button variant="secondary" label="Cancel" onPress={() => setDraft(null)} /></View>
            <View style={{ flex: 1 }}><Button label="Save reminder" onPress={() => { submit().catch(() => undefined); }} /></View>
          </Row>
        </Card>
      ) : (
        <View style={{ marginTop: space.md }}>
          <Button icon={BellPlus} label="New reminder" onPress={() => setDraft(blank())} />
        </View>
      )}

      {sorted.length ? sorted.map((r) => {
        const next = r.enabled ? nextOccurrence(r, now) : null;
        return (
          <Card key={r.id}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Text style={type.heading}>{r.title}</Text>
                <Text style={type.caption}>{describeDays(r.days)} · {r.time} {r.zone === 'utc' ? 'UTC' : 'local'}</Text>
                <Text style={[type.numberSmall, { marginTop: 4, color: next ? palette.cyan : palette.textMuted }]}>{next ? `in ${formatDuration(next.getTime() - now.getTime())}` : 'Off'}</Text>
              </View>
              <Switch accessibilityLabel={r.title} value={r.enabled} trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text}
                onValueChange={(enabled) => { persist({ ...r, enabled }).catch(() => undefined); }} />
            </Row>
            <Row style={{ marginTop: space.sm, justifyContent: 'flex-end' }}>
              <IconButton icon={Pencil} label="Edit reminder" onPress={() => setDraft(r)} />
              <IconButton icon={Trash} label="Delete reminder" color={palette.danger} onPress={() => { remove(r.id); cancelReminder(r.id).catch(() => undefined); }} />
            </Row>
          </Card>
        );
      }) : <EmptyState title="No reminders yet" body="Tap New reminder, or start from an idea below." />}

      <SectionHeader title="Ideas" />
      {PRESETS.map((p) => (
        <Pressable key={p.title} onPress={() => setDraft({ ...blank(), ...p })} style={st.preset}>
          <Text style={type.body}>{p.title}</Text>
          <Text style={type.caption}>{describeDays(p.days)} · {p.time} {p.zone === 'utc' ? 'UTC' : 'local'}</Text>
        </Pressable>
      ))}
    </Screen>
  );
}

const st = StyleSheet.create({
  day: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.border },
  dayOn: { borderColor: palette.cyan, backgroundColor: palette.cyanDim },
  preset: { borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: space.md, marginBottom: space.sm, backgroundColor: palette.surface },
});
