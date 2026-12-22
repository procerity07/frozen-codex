import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { Card, Row, haptic } from '@/components/ui';
import { palette, radius, space, type } from '@/theme';
import { LOOK_COLORS, cleanLook, mailText, type Look, type Plan, type Settings } from '@/lib/conquest';
import { parseMessage, runs } from '@/lib/messageDesigner';

const SIZES: [Look['title'], string][] = [['h1', 'Biggest'], ['h2', 'Big'], ['h3', 'Heading'], ['none', 'Normal']];

/** A short made-up plan so the preview shows every part of the look. */
const SAMPLE: Plan = {
  at: 0,
  people: {
    c: { name: 'Frostbite', tag: '', troop: 'Infantry', tier: 12, march: 400, rally: 2000 },
    a: { name: 'Aria', tag: '', troop: 'Infantry', tier: 11, march: 350, rally: 0 },
    b: { name: 'Bjorn', tag: '', troop: 'Infantry', tier: 9, march: 260, rally: 0 },
  },
  shifts: [{ buildings: [{ id: 'hall', troop: 'Infantry', captain: 'c', members: ['a', 'b'], send: { b: 120 } }], reserves: [] }, { buildings: [], reserves: [] }],
};

/** Renders game markup roughly as the game shows it. */
export function GameText({ text }: { text: string }) {
  let d;
  try { d = parseMessage(text); } catch { return <Text style={type.body}>{text}</Text>; }
  return (
    <Text style={[type.body, { backgroundColor: '#1B2440', padding: space.md, borderRadius: radius.md, textAlign: 'center' }]}>
      {runs(d).map(({ text: t, ink }, i) => (
        <Text key={i} style={{
          color: ink.color ?? (ink.heading ? (ink.size === 'h1' ? '#2ECC71' : ink.size === 'h2' ? '#3498DB' : '#E67E22') : palette.text),
          fontWeight: ink.bold || ink.heading ? 'bold' : 'normal',
          fontSize: ink.heading ? (ink.size === 'h1' ? 24 : ink.size === 'h2' ? 21 : 18) : 14,
        }}>{t}</Text>
      ))}
    </Text>
  );
}

function Swatches({ value, onPick, label }: { value: string; onPick: (c: string) => void; label: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={type.caption}>{label}</Text>
      <Row style={{ flexWrap: 'wrap', gap: space.xs }}>
        {LOOK_COLORS.map((c) => (
          <Pressable key={c} onPress={() => { haptic(); onPick(c); }} accessibilityRole="radio" accessibilityState={{ checked: value === c }} accessibilityLabel={`${label} #${c}`}
            style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: `#${c}`, borderWidth: value === c ? 3 : 1, borderColor: value === c ? palette.gold : palette.border, alignItems: 'center', justifyContent: 'center' }}>
            {value === c ? <Check size={16} color={c === 'FFFFFF' || c === 'F1C40F' ? '#000' : '#fff'} /> : null}
          </Pressable>
        ))}
      </Row>
    </View>
  );
}

/** Title size, colours and bold for the copied alliance mail and bulletin, with a preview. */
export function LookSettings({ s, onChange }: { s: Settings; onChange: (look: Look) => void }) {
  const L = cleanLook(s.look);
  const set = (p: Partial<Look>) => onChange({ ...L, ...p });
  const chip = (on: boolean, label: string, onPress: () => void) => (
    <Pressable key={label} onPress={() => { haptic(); onPress(); }} accessibilityRole="radio" accessibilityState={{ checked: on }}
      style={{ minHeight: 44, paddingHorizontal: space.md, borderRadius: radius.md, justifyContent: 'center', borderWidth: on ? 2 : 1, borderColor: on ? palette.gold : palette.border, backgroundColor: on ? palette.goldDim : palette.bg }}>
      <Text style={[type.body, { fontWeight: '600' }]}>{label}</Text>
    </Pressable>
  );
  return (
    <Card style={{ gap: space.md }}>
      <Text style={type.heading}>Mail and bulletin look</Text>
      <Text style={type.bodySecondary}>How the plan looks when you copy it into alliance mail or the bulletin.</Text>
      <Text style={type.caption}>Title size</Text>
      <Row style={{ flexWrap: 'wrap', gap: space.xs }}>{SIZES.map(([id, label]) => chip(L.title === id, label, () => set({ title: id })))}</Row>
      <Row style={{ flexWrap: 'wrap', gap: space.xs }}>
        {chip(L.colors, 'Colours on', () => set({ colors: true }))}
        {chip(!L.colors, 'No colours', () => set({ colors: false }))}
        {chip(L.bold, 'Bold names', () => set({ bold: !L.bold }))}
      </Row>
      {L.colors ? (
        <>
          <Swatches label="Title" value={L.titleColor} onPick={(c) => set({ titleColor: c })} />
          <Swatches label="Shifts" value={L.shiftColor} onPick={(c) => set({ shiftColor: c })} />
          <Swatches label="Smaller marches and second troop types" value={L.sendColor} onPick={(c) => set({ sendColor: c })} />
        </>
      ) : null}
      <Text style={type.caption}>Preview (roughly as the game shows it)</Text>
      <GameText text={mailText(SAMPLE, { ...s, title: s.title || 'Conquest of Lords', look: L })} />
    </Card>
  );
}
