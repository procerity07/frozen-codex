/** Daily Checklist summary: progress, the next three open tasks, and the full checklist on demand. Collapses to a success line when all are done. */
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { CheckCircle2, Circle, ListChecks } from 'lucide-react-native';
import { checklistTemplate } from '@/data/seed';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { normaliseLayout } from '@/lib/homeLayout';
import { FadeView, ProgressBar, haptic } from '@/components/ui';
import { palette, space, type } from '@/theme';
import { DailyChecklist } from './DailyChecklist';
import { Section, TextAction } from './Section';

export function ChecklistSection({ preview = 3 }: { preview?: number }) {
  const now = useNow(30_000);
  const checklist = useAppStore((x) => x.checklist);
  const toggleCheck = useAppStore((x) => x.toggleCheck);
  const hidden = normaliseLayout(useAppStore((x) => x.homeLayout)).hiddenTasks;
  const [full, setFull] = useState(false);
  // The game resets at 00:00 UTC; the checklist keys by UTC date, so a reopened app shows the right day.
  const todayKey = now.toISOString().slice(0, 10);
  const done = checklist.dateKey === todayKey ? checklist.done : {};
  const items = checklistTemplate.filter((i) => !hidden.includes(i.id));
  const isDone = (id: string) => !!done[`main:${id}`];
  const count = items.filter((i) => isDone(i.id)).length;
  const pct = items.length ? Math.round((count / items.length) * 100) : 0;
  const left = items.filter((i) => !isDone(i.id));
  const allDone = items.length > 0 && !left.length;
  return (
    <Section id="checklist" title="Daily Checklist" icon={ListChecks} accent={palette.cyan} summary={`${count} of ${items.length} done · ${pct}% · resets 00:00 UTC`}>
      <ProgressBar ratio={items.length ? count / items.length : 0} color={allDone ? palette.success : palette.cyan} />
      {allDone && !full ? (
        <FadeView><View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm }}>
          <CheckCircle2 size={18} color={palette.success} />
          <Text style={[type.body, { flex: 1, color: palette.success, fontWeight: '600' }]}>All daily tasks done on your main castle.</Text>
        </View></FadeView>
      ) : null}
      {!full ? left.slice(0, preview).map((i) => (
        <Pressable key={i.id} onPress={() => { haptic(); toggleCheck('main', i.id, todayKey); }} accessibilityRole="checkbox" accessibilityState={{ checked: false }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 8, minHeight: 40 }}>
          <Circle size={18} color={palette.textMuted} />
          <View style={{ flex: 1 }}><Text style={type.body}>{i.label}</Text></View>
        </Pressable>
      )) : null}
      {!full && left.length > preview ? <Text style={type.caption}>{`+${left.length - preview} more`}</Text> : null}
      {full ? <View style={{ marginTop: space.sm }}><DailyChecklist now={now} /></View> : null}
      <TextAction label={full ? 'Hide full checklist' : allDone ? 'Review completed tasks' : 'Open full checklist'} onPress={() => setFull(!full)} />
    </Section>
  );
}
