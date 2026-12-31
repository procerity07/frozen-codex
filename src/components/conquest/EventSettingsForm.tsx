import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { Button, Card, Field, Row, haptic } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';
import { closingTime, computeClosesAt, holdStart, shiftTimes, type Fill, type Layout, type Rank, type Settings } from '@/lib/conquest';
import { LookSettings } from './LookSettings';

function Choice({ title, text, on, onPress }: { title: string; text: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { haptic(); onPress(); }} accessibilityRole="radio" accessibilityState={{ checked: on }}
      style={{ flexGrow: 1, flexBasis: 200, minHeight: 72, padding: space.md, gap: 4, borderRadius: radius.md, borderWidth: on ? 2 : 1, borderColor: on ? palette.gold : palette.border, backgroundColor: on ? palette.goldDim : palette.bg }}>
      <Text style={[type.body, { fontWeight: '700' }]}>{title}</Text>
      <Text style={type.caption}>{text}</Text>
    </Pressable>
  );
}

const LAYOUTS: [Layout, string, string][] = [
  ['type', 'One per troop type', 'North Infantry, East Cavalry, South Archer. West takes the troop type with the most players left over.'],
  ['double', 'Most common type gets two', 'The troop type with the most sign-ups takes North and South; the others get one each.'],
  ['manual', 'Captain picks the type', 'The best captains take the Spires and each Spire holds its captain\'s type.'],
];
const RANKS: [Rank, string, string][] = [
  ['tier', 'Tier first', 'Then rally size, then Monster Den.'],
  ['rally', 'Rally size first', 'Then tier, then Monster Den.'],
];
const FILLS: [Fill, string, string][] = [
  ['tight', 'As close to the rally size as possible', 'Packs each building tightly, even if a stronger player waits in reserve.'],
  ['strong', 'Strongest players first', 'Adds the highest tiers first and fits smaller marches into the gaps.'],
];

/** Event date, time and the auto-sort rules. */
export function EventSettingsForm({ initial, isNew, submitLabel, busy, onSubmit }: { initial: Settings; isNew?: boolean; submitLabel: string; busy?: boolean; onSubmit: (s: Settings) => void }) {
  const [s, setS] = useState<Settings>(initial);
  const [error, setError] = useState('');
  const upd = (p: Partial<Settings>) => setS({ ...s, ...p });
  const submit = () => {
    if (holdStart(s) === null) { setError('Add the battle date (YYYY-MM-DD) and the hold start time (HH:MM, UTC).'); return; }
    setError('');
    onSubmit({ ...s, title: s.title.trim() || 'Conquest of Lords', closesAt: closingTime(s, isNew ? null : initial) });
  };
  const closes = closingTime(s, isNew ? null : initial);
  // A closing time that had already passed when the event was made was moved to the battle start.
  const late = !!closes && s.closeDays > 0 && closes === holdStart(s);
  const when = closes ? new Date(closes).toISOString().slice(0, 16).replace('T', ' ') : '';
  return (
    <View style={{ gap: space.md }}>
      <Card style={{ gap: space.md }}>
        <Text style={type.heading}>When</Text>
        <Field label="Event name" value={s.title} onChangeText={(t) => upd({ title: t })} maxLength={40} placeholder="Conquest of Lords" />
        <Row style={{ flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <View style={{ flexGrow: 1, flexBasis: 150 }}><Field label="Battle date (YYYY-MM-DD)" value={s.date} onChangeText={(t) => upd({ date: t.trim() })} placeholder="2027-01-02" maxLength={10} autoCapitalize="none" /></View>
          <View style={{ flexGrow: 1, flexBasis: 120 }}><Field label="Hold starts (UTC)" value={s.start} onChangeText={(t) => upd({ start: t.trim() })} placeholder="12:00" maxLength={5} autoCapitalize="none" /></View>
        </Row>
        <Text style={type.bodySecondary}>Sign-ups close</Text>
        <Row style={{ flexWrap: 'wrap' }}>
          {[3, 2, 1, 0].map((d) => (
            <Choice key={d} title={d ? `${d} day${d > 1 ? 's' : ''} before` : 'Stay open'} text={d ? 'Members can still be added by leaders' : isNew ? 'You can close them yourself any time in the Event tab' : 'Until you close them with the button above'} on={s.closeDays === d} onPress={() => upd({ closeDays: d })} />
          ))}
        </Row>
        <Row style={{ flexWrap: 'wrap' }}>
          <View style={{ flexGrow: 1, flexBasis: 200, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border }}><Text style={[type.body, { fontWeight: '600' }]}>Shift 1</Text><Text style={type.caption}>{shiftTimes(s, 0)}</Text></View>
          <View style={{ flexGrow: 1, flexBasis: 200, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: palette.border }}><Text style={[type.body, { fontWeight: '600' }]}>Shift 2</Text><Text style={type.caption}>{shiftTimes(s, 1)}</Text></View>
        </Row>
        <Text style={type.caption}>{`Two 3-hour shifts cover the 6 hours in a row that win the Hall of Might.${closes ? late ? ` ${s.closeDays} day${s.closeDays > 1 ? 's' : ''} before has already passed, so sign-ups stay open until the battle starts: ${when} UTC.` : ` Sign-ups close ${when} UTC.${closes <= Date.now() ? ' That has already passed, so members can\'t sign up.' : ''}` : ''}`}</Text>
      </Card>

      <Card style={{ gap: space.md }}>
        <Text style={type.heading}>Spire layout</Text>
        <Text style={type.bodySecondary}>Chosen once, so every building keeps the same troop type in both shifts. The Hall of Might only changes if a shift has no captain of its type.</Text>
        <Row style={{ flexWrap: 'wrap' }}>{LAYOUTS.map(([id, t, x]) => <Choice key={id} title={t} text={x} on={s.layout === id} onPress={() => upd({ layout: id })} />)}</Row>
      </Card>

      <Card style={{ gap: space.md }}>
        <Text style={type.heading}>Captains and filling</Text>
        <Text style={type.bodySecondary}>Rank captains by</Text>
        <Row style={{ flexWrap: 'wrap' }}>{RANKS.map(([id, t, x]) => <Choice key={id} title={t} text={x} on={s.rank === id} onPress={() => upd({ rank: id })} />)}</Row>
        <Text style={type.bodySecondary}>Fill each building</Text>
        <Row style={{ flexWrap: 'wrap' }}>{FILLS.map(([id, t, x]) => <Choice key={id} title={t} text={x} on={s.fill === id} onPress={() => upd({ fill: id })} />)}</Row>
        <Pressable onPress={() => { haptic(); upd({ capCounts: !s.capCounts }); }} accessibilityRole="checkbox" accessibilityState={{ checked: s.capCounts }} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}>
          <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: s.capCounts ? palette.gold : palette.borderStrong, backgroundColor: s.capCounts ? palette.gold : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{s.capCounts ? <Check size={16} color={palette.bg} /> : null}</View>
          <Text style={[type.body, { flex: 1 }]}>Count the captain's own march inside the rally size (in the game it is added on top, so leave this off)</Text>
        </Pressable>
      </Card>
      <LookSettings s={s} onChange={(look) => upd({ look })} />
      {error ? <Text accessibilityRole="alert" style={[type.body, { color: palette.danger }]}>{error}</Text> : null}
      <Button label={busy ? 'Saving…' : submitLabel} onPress={submit} disabled={busy} variant="gold" />
    </View>
  );
}
