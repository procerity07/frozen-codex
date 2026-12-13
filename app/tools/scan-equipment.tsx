import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { CheckCircle2, Circle, ScanText } from 'lucide-react-native';
import { Button, Card, Chip, ChipRow, Screen, haptic } from '@/components/ui';
import { PIECES, RUNE_NAMES, pieceKey } from '@/lib/equipFocus';
import { SCAN_STEPS, SLOT_SPOTS, type EquipKind, type ScanStep } from '@/lib/equipScan';
import { canScan, scanEquipmentShot } from '@/services/ocr';
import { useAppStore } from '@/store/useAppStore';
import { palette, space, type } from '@/theme';

const KINDS: { kind: EquipKind; label: string }[] = [
  { kind: 'gear', label: 'Gear' }, { kind: 'rune', label: 'Runes' }, { kind: 'totem', label: 'Totems' }, { kind: 'holystone', label: 'Holystones' },
];

const pieceName = (kind: EquipKind, item: string) => (kind === 'rune' ? `${RUNE_NAMES[Number(item) - 1]}` : item);

/** Simple drawing of the Lord Info screen with the spots the app reads highlighted. */
function ScreenDiagram({ kind }: { kind: EquipKind }) {
  const W = 150; const H = 300;
  const titleY = H * 0.06; const tabsY = H * 0.68;
  const span = tabsY - titleY;
  return (
    <View style={{ alignItems: 'center', marginVertical: space.sm }}>
      <View style={{ width: W, height: H, borderRadius: 16, borderWidth: 2, borderColor: palette.borderStrong, backgroundColor: palette.bg, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', top: titleY - 8, left: 8, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: palette.modal, borderRadius: 4 }}>
          <Text style={{ color: palette.gold, fontSize: 9, fontWeight: '700' }}>LORD INFO</Text>
        </View>
        {SLOT_SPOTS[kind].map((s, i) => (
          <View key={i} style={{ position: 'absolute', left: s.x * W, top: titleY + s.t * span - 8, width: 0.15 * W, height: 16, borderRadius: 3, borderWidth: 1.5, borderColor: palette.gold, backgroundColor: palette.goldDim, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: palette.gold, fontSize: 8, fontWeight: '700' }}>+N</Text>
          </View>
        ))}
        <View style={{ position: 'absolute', top: tabsY - 8, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-around', backgroundColor: palette.modal, paddingVertical: 3 }}>
          {KINDS.map((k) => <Text key={k.kind} style={{ fontSize: 7, fontWeight: '700', color: k.kind === kind ? palette.cyan : palette.textMuted }}>{k.label.toUpperCase().replace(/S$/, '')}</Text>)}
        </View>
      </View>
      <Text style={[type.caption, { marginTop: 4, textAlign: 'center' }]}>The app reads the gold +N numbers in the boxes. Keep the whole screen in the screenshot.</Text>
    </View>
  );
}

type Pending = Record<string, { values: (number | null)[]; sure: boolean[] }>;

export default function ScanEquipment() {
  const pieceLevels = useAppStore((s) => s.citadel.pieceLevels);
  const setCitadel = useAppStore((s) => s.setCitadel);
  const [diagram, setDiagram] = useState<EquipKind>('gear');
  const [pending, setPending] = useState<Pending>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [saved, setSaved] = useState(0);

  const items = (step: ScanStep) => PIECES[step.kind]!.find((g) => g.group === step.group)!.items;

  const scan = async (step: ScanStep) => {
    setBusy(step.id); setErrors((e) => { const n = { ...e }; delete n[step.id]; return n; }); setSaved(0);
    try {
      const r = await scanEquipmentShot(step.kind, setMsg);
      if (!r) return;
      if (!r.ok) { setErrors((e) => ({ ...e, [step.id]: r.reason })); return; }
      if (r.reads.every((x) => x.value === null)) { setErrors((e) => ({ ...e, [step.id]: `No levels found. Check that ${step.label} is the selected tab and that the pieces are unlocked.` })); return; }
      haptic();
      setPending((p) => ({ ...p, [step.id]: { values: r.reads.map((x) => x.value), sure: r.reads.map((x) => x.sure) } }));
    } catch (e) {
      setErrors((er) => ({ ...er, [step.id]: e instanceof Error ? e.message : 'Could not read the screenshot.' }));
    } finally { setBusy(null); setMsg(''); }
  };

  const edit = (id: string, i: number, t: string) => setPending((p) => {
    const cur = p[id]!; const v = [...cur.values]; const s = [...cur.sure];
    const n = parseInt(t, 10); v[i] = Number.isNaN(n) ? null : Math.max(0, Math.min(60, n)); s[i] = true;
    return { ...p, [id]: { values: v, sure: s } };
  });

  const save = () => {
    const next = { ...pieceLevels };
    let n = 0;
    for (const step of SCAN_STEPS) {
      const p = pending[step.id]; if (!p) continue;
      items(step).forEach((item, i) => { const v = p.values[i]; if (v !== null && v !== undefined) { next[pieceKey(step.kind, step.group, item)] = v; n++; } });
    }
    setCitadel({ pieceLevels: next }); haptic(); setPending({}); setSaved(n);
  };

  const toSave = Object.values(pending).reduce((a, p) => a + p.values.filter((v) => v !== null).length, 0);
  const unsure = Object.values(pending).reduce((a, p) => a + p.values.filter((v, i) => v !== null && !p.sure[i]).length, 0);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Scan your equipment' }} />
      <Card style={{ padding: space.md }}>
        <Text style={type.heading}>How it works</Text>
        <Text style={[type.body, { marginTop: 4 }]}>1. In the game, tap your avatar (top left) to open Lord Info.</Text>
        <Text style={type.body}>2. For each line below, open that tab and take a screenshot.</Text>
        <Text style={type.body}>3. Tap Add screenshot and pick it. Check the numbers, then Save.</Text>
        <Text style={[type.caption, { marginTop: 6 }]}>Skip any tab that's still locked in your game. Screenshots are read on your device and never uploaded. On the website the text reader downloads once (about 7 MB) from this site, then works from your browser's cache. Stars aren't read yet: set them with − / + on Upgrades.</Text>
        {!canScan() ? <Text style={[type.body, { marginTop: 6, color: palette.warning }]}>Screenshot reading isn't available on this device. Use the website or the latest app.</Text> : null}
      </Card>

      <Card style={{ padding: space.md }}>
        <Text style={type.heading}>What a good screenshot looks like</Text>
        <ChipRow>{KINDS.map((k) => <Chip key={k.kind} label={k.label} active={diagram === k.kind} onPress={() => setDiagram(k.kind)} />)}</ChipRow>
        <ScreenDiagram kind={diagram} />
      </Card>

      {KINDS.map((k) => (
        <Card key={k.kind} style={{ padding: space.md }}>
          <Text style={type.heading}>{k.label}</Text>
          {SCAN_STEPS.filter((s) => s.kind === k.kind).map((step) => {
            const p = pending[step.id]; const err = errors[step.id];
            const found = p ? p.values.filter((v) => v !== null).length : 0;
            return (
              <View key={step.id} style={{ paddingVertical: space.sm, borderTopWidth: 1, borderTopColor: palette.border }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  {p ? <CheckCircle2 size={18} color={palette.success} /> : <Circle size={18} color={palette.textMuted} />}
                  <View style={{ flex: 1 }}>
                    <Text style={type.body}>{step.label}</Text>
                    <Text style={type.caption}>{p ? `Read: ${found} of ${p.values.length} pieces` : step.how}</Text>
                  </View>
                  {canScan() ? <Button compact icon={ScanText} label={busy === step.id ? 'Reading…' : p ? 'Redo' : 'Add screenshot'} disabled={!!busy} onPress={() => { void scan(step); }} /> : null}
                </View>
                {busy === step.id && msg ? <Text style={[type.caption, { marginTop: 4 }]}>{msg}</Text> : null}
                {err ? <Text style={[type.caption, { marginTop: 4, color: palette.danger }]}>{err}</Text> : null}
                {p ? (
                  <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                    {items(step).map((item, i) => {
                      const v = p.values[i] ?? null; const sure = p.sure[i];
                      return (
                        <View key={item} style={{ flex: 1, minWidth: 0 }}>
                          <Text style={[type.caption, { textAlign: 'center' }]} numberOfLines={1}>{pieceName(step.kind, item)}</Text>
                          <TextInput value={v === null ? '' : String(v)} onChangeText={(t) => edit(step.id, i, t)} keyboardType="number-pad" placeholder="–" placeholderTextColor={palette.textMuted} accessibilityLabel={`${step.label} ${pieceName(step.kind, item)} level`}
                            style={{ borderWidth: 1, borderColor: v !== null && !sure ? palette.warning : palette.border, borderRadius: 8, paddingVertical: 6, color: palette.text, backgroundColor: palette.surface, textAlign: 'center', fontWeight: '600' }} />
                          {v !== null && !sure ? <Text style={{ fontSize: 12, color: palette.warning, textAlign: 'center' }}>check</Text> : null}
                        </View>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            );
          })}
        </Card>
      ))}

      <Card style={{ padding: space.md }}>
        {toSave ? (
          <>
            <Text style={type.body}>{`${toSave} piece levels ready to save.${unsure ? ` ${unsure} marked "check": please compare them with your screenshot.` : ''}`}</Text>
            <View style={{ marginTop: space.sm }}><Button label={`Save ${toSave} levels`} onPress={save} /></View>
          </>
        ) : saved ? (
          <>
            <Text style={[type.body, { color: palette.success }]}>{`Saved ${saved} levels.`}</Text>
            <Pressable onPress={() => router.push('/progression?view=Equipment' as never)}><Text style={[type.body, { color: palette.cyan, marginTop: 4 }]}>See them on Upgrades</Text></Pressable>
          </>
        ) : (
          <Text style={type.caption}>Scan at least one screen above, then save here. Levels you've typed yourself are only replaced for the pieces you scan.</Text>
        )}
      </Card>
    </Screen>
  );
}
