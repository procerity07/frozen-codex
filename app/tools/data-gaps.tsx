import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Stack } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { ascendCosts, gloryBuildings } from '@/data/seed/progression';
import { Button, Card, Screen, haptic } from '@/components/ui';
import { palette, space, type } from '@/theme';

type Gap = { id: string; what: string; where: string };

const TYPE_NAME: Record<string, string> = { gear: 'Gear', rune: 'Rune', totem: 'Totem', holystone: 'Holystone' };

function buildGaps(): { title: string; items: Gap[] }[] {
  const stars: Gap[] = [];
  for (const [kind, data] of Object.entries(ascendCosts)) {
    for (let f = data.start; f <= 7; f++) {
      if (!data.steps[f]) stars.push({ id: `ascend.${kind}.${f}`, what: `${TYPE_NAME[kind]} ${f}★ → ${f + 1}★ cost`, where: `Lord Info → ${TYPE_NAME[kind]} → tap a ${f}★ piece → Ascend. Note the Spinel and Crystal amounts.` });
    }
  }
  const boosts: Gap[] = Object.keys(ascendCosts).map((kind) => ({ id: `boost.${kind}`, what: `${TYPE_NAME[kind]} stats before and after Ascend`, where: `Ascend screen → Attribute Preview. Note the star, the Enhance level and both % values.` }));
  const enhance: Gap[] = Object.keys(ascendCosts).map((kind) => ({ id: `enhance.${kind}`, what: `${TYPE_NAME[kind]} Essence cost per Enhance level`, where: `Lord Info → ${TYPE_NAME[kind]} → tap a piece → Enhance. Note the level and the Essence it needs.` }));
  const glory: Gap[] = gloryBuildings.filter((g) => !g.verified).map((g) => ({ id: `glory.${g.building}`, what: `${g.building} Glory stat`, where: `Tap ${g.building} → Glory. Note which stat it raises.` }));
  return [
    { title: 'Star promotion costs', items: stars },
    { title: 'Star stat boosts', items: boosts },
    { title: 'Enhance costs (now estimates)', items: enhance },
    { title: 'Building Glory', items: glory },
  ].filter((s) => s.items.length);
}

function GapRow({ gap }: { gap: Gap }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await Clipboard.setStringAsync(`Frozen Codex data report\n${gap.what}: ${value.trim()}`);
    haptic(); setCopied(true);
  };
  return (
    <View style={{ paddingVertical: space.sm, borderBottomWidth: 1, borderBottomColor: palette.border }}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={type.body}>{gap.what}</Text>
        <Text style={type.caption}>{gap.where}</Text>
      </Pressable>
      {open ? (
        <View style={{ marginTop: space.sm, gap: space.sm }}>
          <TextInput value={value} onChangeText={(t) => { setValue(t); setCopied(false); }} placeholder="What your screen shows" placeholderTextColor={palette.textMuted} multiline
            style={{ borderWidth: 1, borderColor: palette.border, borderRadius: 8, padding: 8, color: palette.text, backgroundColor: palette.surface, minHeight: 44 }} />
          <Button label={copied ? 'Copied. Paste it to the app team' : 'Copy message'} onPress={copy} disabled={!value.trim()} />
        </View>
      ) : null}
    </View>
  );
}

export default function DataGaps() {
  const sections = buildGaps();
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Help fill the gaps' }} />
      <Card style={{ padding: space.md }}>
        <Text style={type.body}>Some game numbers aren't published anywhere. If you see one of these in-game, tap it, type what your screen shows, then copy the message and send it to the app team. A screenshot works too.</Text>
      </Card>
      {sections.map((s) => (
        <Card key={s.title} style={{ padding: space.md }}>
          <Text style={type.heading}>{`${s.title} (${s.items.length})`}</Text>
          {s.items.map((g) => <GapRow key={g.id} gap={g} />)}
        </Card>
      ))}
    </Screen>
  );
}
