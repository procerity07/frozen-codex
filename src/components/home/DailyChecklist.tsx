/** The daily checklist (moved from Home unchanged), plus hiding tasks that don't apply and restoring them. Resets on the UTC date (game reset 00:00 UTC). */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, EyeOff, Hourglass, Plus, Timer, Trash } from 'lucide-react-native';
import { checklistTemplate } from '@/data/seed';
import { palette, radius, space, type } from '@/theme';
import { Badge, Card, Chip, ChipRow, Field, IconButton, LiveDuration, ProgressBar, Row, haptic } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { normaliseLayout, toggleIn } from '@/lib/homeLayout';
import { scheduleCooldown, ensurePermission } from '@/services/notifications';

export function DailyChecklist({ now }: { now: Date }) {
  const hidden = normaliseLayout(useAppStore((x) => x.homeLayout)).hiddenTasks;
  const setLayout = useAppStore((x) => x.setHomeLayout);
  const castles = useAppStore((x) => x.castles);
  const checklist = useAppStore((x) => x.checklist);
  const cooldowns = useAppStore((x) => x.cooldowns);
  const toggleCheck = useAppStore((x) => x.toggleCheck);
  const startCooldown = useAppStore((x) => x.startCooldown);
  const addCastle = useAppStore((x) => x.addCastle);
  const removeCastle = useAppStore((x) => x.removeCastle);
  const [castleId, setCastleId] = useState(castles[0]?.id ?? 'main');
  const [newName, setNewName] = useState('');
  const todayKey = now.toISOString().slice(0, 10);
  const done = checklist.dateKey === todayKey ? checklist.done : {};
  // An old or damaged save could have no castles; the main castle is used then.
  const castle = castles.find((c) => c.id === castleId) ?? castles[0] ?? { id: 'main', name: 'Main Castle', kind: 'main' as const };
  const applicable = checklistTemplate.filter((i) => i.castle === 'all' || castle.kind === 'main');
  const items = applicable.filter((i) => !hidden.includes(i.id));
  const hiddenHere = applicable.filter((i) => hidden.includes(i.id));
  const completed = items.filter((i) => done[`${castle.id}:${i.id}`]).length;

  return (
    <>
      <Text style={[type.caption, { marginBottom: space.sm }]}>{`${castle.name} · resets 00:00 UTC`}</Text>
      <View style={{ marginBottom: space.sm }}><ProgressBar ratio={items.length ? completed / items.length : 0} color={completed === items.length ? palette.success : palette.gold} /></View>
      <ChipRow>
        {castles.map((c) => <Chip key={c.id} label={c.name} active={c.id === castle.id} onPress={() => setCastleId(c.id)} color={c.kind === 'main' ? palette.gold : palette.cyan} />)}
      </ChipRow>
      <Card style={{ paddingVertical: space.xs }}>
        {items.map((i, idx) => {
          const key = `${castle.id}:${i.id}`;
          const isDone = !!done[key];
          const started = cooldowns[key];
          const remaining = i.cooldownHours && started ? started + i.cooldownHours * 3600_000 - now.getTime() : 0;
          return (
            <View key={i.id} style={[st.checkRow, idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border }]}>
              <Pressable onPress={() => { haptic(); toggleCheck(castle.id, i.id, todayKey); }} style={st.checkHit} accessibilityRole="checkbox" accessibilityState={{ checked: isDone }}>
                <View style={[st.box, isDone && st.boxOn]}>{isDone ? <Check size={14} color={palette.bg} strokeWidth={3} /> : null}</View>
                <View style={{ flex: 1 }}>
                  <Text style={[type.body, { fontWeight: '600' }, isDone && { color: palette.textMuted, textDecorationLine: 'line-through' }]}>{i.label}</Text>
                  <Text style={type.caption}>{i.detail}</Text>
                </View>
              </Pressable>
              {i.cooldownHours ? (
                remaining > 0 ? (
                  <Row gap={4}><Hourglass size={13} color={palette.gold} /><LiveDuration style={[type.numberSmall, { color: palette.gold }]} until={started! + i.cooldownHours * 3600_000} /></Row>
                ) : (
                  <IconButton icon={Timer} label="Start cooldown" color={palette.cyan} onPress={async () => {
                    startCooldown(castle.id, i.id, Date.now());
                    if (await ensurePermission()) await scheduleCooldown(`${useAppStore.getState().activeProfile}:${key}`, `${i.label} ready · ${castle.name}`, i.cooldownHours! * 3600);
                  }} />
                )
              ) : null}
              <IconButton icon={EyeOff} label={`Hide ${i.label} from the checklist`} onPress={() => setLayout({ hiddenTasks: toggleIn(hidden, i.id, true) })} />
            </View>
          );
        })}
      </Card>
      {hiddenHere.length ? (
        <View style={{ marginTop: space.sm }}>
          <Text style={type.caption}>{`Hidden: ${hiddenHere.map((i) => i.label).join(', ')}`}</Text>
          <Pressable onPress={() => setLayout({ hiddenTasks: hidden.filter((h) => !hiddenHere.some((i) => i.id === h)) })} accessibilityRole="button" hitSlop={8}><Text style={[type.caption, { color: palette.cyan, marginTop: 2 }]}>Restore hidden tasks</Text></Pressable>
        </View>
      ) : null}
      <Row style={{ marginTop: space.md }}>
        <Field placeholder="Farm castle name" value={newName} onChangeText={setNewName} />
        <IconButton icon={Plus} label="Add farm castle" color={palette.cyan} onPress={() => { addCastle(newName); setNewName(''); }} />
        {castle.kind === 'farm' ? <IconButton icon={Trash} label="Remove castle" color={palette.danger} onPress={() => { removeCastle(castle.id); setCastleId('main'); }} /> : null}
      </Row>
      <Row style={{ marginTop: space.sm }}><Badge label="Tip" color={palette.gold} /><Text style={[type.caption, { flex: 1 }]}>Use one essence for the daily quest and bank the rest for Ace Lord Day 6.</Text></Row>
    </>
  );
}

const st = StyleSheet.create({
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.md },
  checkHit: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: palette.borderStrong, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: palette.cyan, borderColor: palette.cyan },
});
