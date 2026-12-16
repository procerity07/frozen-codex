/** Realm information: cycle, server time, reset timers and the cycle-week setting, collapsed by default. */
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Globe } from 'lucide-react-native';
import { useShallow } from 'zustand/react/shallow';
import { useEvents } from '@/store/useLiveData';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { royalArmsRaceNow, todayThemes } from '@/lib/schedule';
import { cycleForDate, rotationWeek } from '@/lib/time';
import { Dashboard } from '@/components/domain/Dashboard';
import { CycleWeekPicker } from '@/components/domain/CycleWeekPicker';
import { palette, radius, space, type } from '@/theme';
import { Section } from './Section';

export function RealmInfo() {
  const now = useNow(60_000);
  const s = useAppStore(useShallow((x) => ({ al: x.aceLordAnchorWeek, rot: x.rotationAnchorWeek, realm: x.realm?.number || x.realm?.server || '' })));
  const events = useEvents();
  const anchors = { aceLordAnchorWeek: s.al, rotationAnchorWeek: s.rot };
  const themes = todayThemes(now, anchors, events);
  const rar = royalArmsRaceNow(now, events);
  return (
    <Section id="realm" title="Realm information" icon={Globe} accent={palette.cyan} summary={`${s.realm ? `Realm #${s.realm} · ` : ''}${cycleForDate(now, s.al)} week · rotation week ${rotationWeek(now, s.rot)} · server time is UTC`}>
      <Dashboard now={now} />
      <Text style={[type.caption, { marginTop: space.sm }]}>Current realm cycle</Text>
      <View style={{ marginTop: space.xs }}><CycleWeekPicker now={now} /></View>
      <View style={{ marginTop: space.sm, gap: space.xs }}>
        {themes.map((t) => (
          <Pressable key={t.label} onPress={() => router.push(`/event/${t.eventId}`)} accessibilityRole="link" style={{ borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: space.sm, backgroundColor: palette.bg }}>
            <Text style={type.caption}>{t.label}</Text>
            <Text style={type.heading}>{t.theme}</Text>
          </Pressable>
        ))}
        {rar ? (
          <View style={{ borderWidth: 1, borderColor: palette.goldLine, borderRadius: radius.md, padding: space.sm, backgroundColor: palette.bg }}>
            <Text style={[type.caption, { color: palette.gold }]}>Royal Arms Race · Slot {rar.slot} · {rar.utc} UTC</Text>
            <Text style={type.body}>One of: {rar.themes.join(' · ')}</Text>
          </View>
        ) : null}
      </View>
    </Section>
  );
}
