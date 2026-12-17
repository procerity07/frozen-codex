import { useState } from 'react';
import { Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { ClipboardPaste, Copy } from 'lucide-react-native';
import { Button, Card, Field, haptic } from '@/components/ui';
import { makeAccountCode, loadAccountCode } from '@/lib/shareAll';
import { palette, space, type } from '@/theme';

/** Move the whole account to another device, or send the build to someone. */
export function ShareAccount() {
  const [paste, setPaste] = useState('');
  const [confirmInto, setConfirmInto] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const copy = async (text: string, done: string) => { await Clipboard.setStringAsync(text); haptic(); setMsg({ text: done }); };
  const load = (asNew: boolean) => {
    loadAccountCode(paste, asNew).then((text) => { setMsg({ text }); setPaste(''); haptic(); }, (e) => setMsg({ text: e instanceof Error ? e.message : String(e), bad: true }));
  };
  return (
    <Card>
      <Text style={type.heading}>Transfer code</Text>
      <Text style={[type.caption, { marginTop: 4, marginBottom: space.sm }]}>One code holds everything you've entered in this profile: heroes, curios, Citadel, buildings, equipment levels and stars, stats, speedups and troop type. Nothing is uploaded; the code is just text you copy.</Text>
      <Text style={[type.caption, { marginBottom: space.sm, color: palette.warning }]}>Share codes are encoded, not encrypted. Anyone who has your code can read everything in it, so only send it to people you trust.</Text>
      <Button icon={Copy} label="Copy my code" onPress={() => { void copy(makeAccountCode(), 'Code copied. On your other phone or the website, open Settings › Backup & Transfer and paste it under "Use a code".'); }} />
      <Text style={[type.heading, { marginTop: space.md }]}>Use a code</Text>
      <Field placeholder="Paste a code starting with FC1." value={paste} onChangeText={setPaste} autoCapitalize="none" autoCorrect={false} />
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}><Button variant="secondary" icon={ClipboardPaste} label="Paste" onPress={() => { void Clipboard.getStringAsync().then(setPaste); }} /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
        <View style={{ flex: 1 }}><Button label="Load into this profile" disabled={!paste.trim()} onPress={() => setConfirmInto(true)} /></View>
        <View style={{ flex: 1 }}><Button variant="secondary" label="Load as new profile" disabled={!paste.trim()} onPress={() => load(true)} /></View>
      </View>
      <Text style={type.caption}>Each profile has its own code. "Load into this profile" adds or updates what's in the code and keeps everything else. "Load as new profile" keeps it separate, which is best for a second account or someone else's build.</Text>
      {confirmInto ? (
        <View style={{ marginTop: space.sm, gap: space.xs }}>
          <Text style={[type.body, { color: palette.warning }]}>This adds or updates data in the profile you are using now. Continue?</Text>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <View style={{ flex: 1 }}><Button label="Yes, load into this profile" onPress={() => { setConfirmInto(false); load(false); }} /></View>
            <View style={{ flex: 1 }}><Button variant="secondary" label="Cancel" onPress={() => setConfirmInto(false)} /></View>
          </View>
        </View>
      ) : null}
      {msg ? <Text style={[type.body, { marginTop: space.sm, color: msg.bad ? palette.danger : palette.success }]}>{msg.text}</Text> : null}
    </Card>
  );
}
