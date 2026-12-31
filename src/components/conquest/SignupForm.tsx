import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { Button, Card, Field, Row, haptic } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';
import { READY_CHECKS, TROOPS, fmtTroops, missingFields, parseTroops, shiftTimes, type Settings, type Signup, type Troop } from '@/lib/conquest';

const TIERS = [13, 12, 11, 10, 9, 8];

function Pill({ label, on, onPress, sub }: { label: string; on: boolean; onPress: () => void; sub?: string }) {
  return (
    <Pressable onPress={() => { haptic(); onPress(); }} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={{ flex: 1, minWidth: 90, minHeight: 48, paddingHorizontal: space.sm, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 2 : 1, borderColor: on ? palette.gold : palette.border, backgroundColor: on ? palette.goldDim : palette.bg }}>
      <Text style={[type.body, { fontWeight: '700' }]}>{label}</Text>
      {sub ? <Text style={type.caption}>{sub}</Text> : null}
    </Pressable>
  );
}

function Tick({ label, sub, on, onPress }: { label: string; sub?: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { haptic(); onPress(); }} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48, paddingVertical: space.xs }}>
      <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: on ? palette.gold : palette.borderStrong, backgroundColor: on ? palette.gold : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {on ? <Check size={16} color={palette.bg} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={type.body}>{label}</Text>
        {sub ? <Text style={type.caption}>{sub}</Text> : null}
      </View>
    </Pressable>
  );
}

const Step = ({ n, title, children }: { n: number; title: string; children: React.ReactNode }) => (
  <Card style={{ gap: space.md }}>
    <Text style={[type.label, { color: palette.textSecondary }]}>{`${n} · ${title}`.toUpperCase()}</Text>
    {children}
  </Card>
);

/** The member sign-up form. Also used by leaders to add someone by hand. */
export function SignupForm({ settings, initial, submitLabel, busy, onSubmit }: {
  settings: Settings; initial?: Partial<Signup> | null; submitLabel: string; busy?: boolean; onSubmit: (s: Signup) => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [tag, setTag] = useState(initial?.tag ?? '');
  const [troop, setTroop] = useState<Troop | undefined>(initial?.troop);
  const [tier, setTier] = useState<number>(initial?.tier ?? 11);
  const [march, setMarch] = useState(initial?.march ? fmtTroops(initial.march) : '');
  const [alt, setAlt] = useState<Troop | null>(initial?.alt ?? null);
  const [altMarch, setAltMarch] = useState(initial?.altMarch ? fmtTroops(initial.altMarch) : '');
  const [den, setDen] = useState(initial?.den ? String(initial.den) : '');
  const [captain, setCaptain] = useState(initial?.captain ?? false);
  const [rally, setRally] = useState(initial?.rally ? fmtTroops(initial.rally) : '');
  const [shifts, setShifts] = useState<[boolean, boolean]>(initial?.shifts ?? [false, false]);
  const [ready, setReady] = useState<[boolean, boolean]>(initial?.ready ?? [false, false]);
  const [error, setError] = useState('');

  const draft: Signup = { name: name.trim(), tag: tag.trim().toUpperCase(), troop: troop as Troop, tier, march: parseTroops(march), den: captain ? Math.max(0, Math.min(999, Number(den) || 0)) : 0, captain, rally: captain ? parseTroops(rally) : 0, shifts, ready, alt: alt && alt !== troop ? alt : null, altMarch: alt && alt !== troop ? parseTroops(altMarch) : 0 };
  const submit = () => {
    const miss = missingFields(draft);
    if (miss.length) { setError(`Please add ${miss.join(', ')}.`); return; }
    setError('');
    onSubmit(draft);
  };
  const shiftNote = shifts[0] && shifts[1] ? 'Both ticked: you hold all 6 hours' : shifts[0] || shifts[1] ? 'One shift: about 3 hours' : 'Tick one or both';

  return (
    <View style={{ gap: space.md }}>
      <Step n={1} title="You">
        <Row style={{ alignItems: 'flex-end' }}>
          <View style={{ flex: 2 }}><Field label="In-game name" value={name} onChangeText={setName} placeholder="Frostbite" maxLength={24} autoCapitalize="none" /></View>
          <View style={{ flex: 1 }}><Field label="Alliance" value={tag} onChangeText={(t) => setTag(t.toUpperCase())} placeholder="ABC" maxLength={5} autoCapitalize="characters" /></View>
        </Row>
      </Step>

      <Step n={2} title="Your army">
        <Text style={type.bodySecondary}>Main troop type</Text>
        <Row>{TROOPS.map((t) => <Pill key={t} label={t} on={troop === t} onPress={() => setTroop(t)} />)}</Row>
        <Text style={type.caption}>Everyone in a building matches its captain's type, so the captain's bonuses cover you.</Text>
        <Text style={type.bodySecondary}>Highest troop tier</Text>
        <Row style={{ flexWrap: 'wrap' }}>{TIERS.map((t) => <Pill key={t} label={`T${t}`} on={tier === t} onPress={() => setTier(t)} />)}</Row>
        <Field label="March size" value={march} onChangeText={setMarch} placeholder="e.g. 350k or 350,000" autoCapitalize="none" />
        <Text style={type.caption}>The troops you send in one march. It decides how much room you take in a building.{draft.march ? ` Read as ${fmtTroops(draft.march)}.` : ''}</Text>
        <Text style={type.bodySecondary}>Second troop type at the same tier (optional)</Text>
        <Row>
          <Pill label="None" on={!draft.alt} onPress={() => setAlt(null)} />
          {TROOPS.filter((t) => t !== troop).map((t) => <Pill key={t} label={t} on={draft.alt === t} onPress={() => setAlt(t)} />)}
        </Row>
        <Text style={type.caption}>Under a captain's super reinforcement everyone in the building gets the captain's stats, so these troops can fill a building of that type when it is short.</Text>
        {draft.alt ? (
          <>
            <Field label={`March size with ${draft.alt}`} value={altMarch} onChangeText={setAltMarch} placeholder="e.g. 250,000" autoCapitalize="none" />
            {draft.altMarch ? <Text style={type.caption}>{`Read as ${fmtTroops(draft.altMarch)}.`}</Text> : null}
          </>
        ) : null}
      </Step>

      <Step n={3} title="Captain">
        <Row>
          <Pill label="Yes, I can captain" on={captain} onPress={() => setCaptain(true)} />
          <Pill label="No, I will reinforce" on={!captain} onPress={() => setCaptain(false)} />
        </Row>
        {captain ? (
          <>
            <Field label="Rally size" value={rally} onChangeText={setRally} placeholder="e.g. 1.9m or 1,900,000" autoCapitalize="none" />
            <Text style={type.caption}>How many other players' troops can join your rally. Your own march is not part of it. Captains are chosen by tier, rally size and Monster Den. Heroes that raise rally size help.{draft.rally ? ` Read as ${fmtTroops(draft.rally)}.` : ''}</Text>
            <Field label="Strongest Monster Den you can solo" value={den} onChangeText={(t) => setDen(t.replace(/\D/g, ''))} placeholder="Level, e.g. 45" keyboardType="number-pad" maxLength={3} />
            <Text style={type.caption}>Shows real fighting strength better than power does.</Text>
          </>
        ) : null}
      </Step>

      <Step n={4} title="When you can hold">
        <Tick label="Shift 1" sub={shiftTimes(settings, 0)} on={shifts[0]} onPress={() => setShifts([!shifts[0], shifts[1]])} />
        <Tick label="Shift 2" sub={shiftTimes(settings, 1)} on={shifts[1]} onPress={() => setShifts([shifts[0], !shifts[1]])} />
        <Text style={[type.caption, { color: palette.gold, fontWeight: '600' }]}>{shiftNote}</Text>
      </Step>

      <Step n={5} title="Ready check">
        {READY_CHECKS.map((label, i) => <Tick key={label} label={label} on={ready[i]!} onPress={() => setReady(i === 0 ? [!ready[0], ready[1]] : [ready[0], !ready[1]])} />)}
      </Step>

      {error ? <Text accessibilityRole="alert" style={[type.body, { color: palette.danger, backgroundColor: palette.dangerDim, padding: space.md, borderRadius: radius.md }]}>{error}</Text> : null}
      <Button label={busy ? 'Sending…' : submitLabel} onPress={submit} disabled={busy} variant="gold" />
    </View>
  );
}
