import { useState } from 'react';
import { Image, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { ImagePlus, Send, X } from 'lucide-react-native';
import { palette, radius, space, type } from '@/theme';
import { Button, Field } from '@/components/ui';
import { CURRENT_VERSION } from '@/services/appUpdate';

const ENDPOINT = 'https://frozen-codex.pages.dev/api/submit';
type Picked = DocumentPicker.DocumentPickerAsset;

/** Send screenshots and a note to the app maker, no account needed. Reviewed before anything is added. */
export function SendInfo({ page, onDone }: { page: string; onDone?: () => void }) {
  const [files, setFiles] = useState<Picked[]>([]);
  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [msg, setMsg] = useState('');

  const pick = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: 'image/*', multiple: true, copyToCacheDirectory: true });
    if (!r.canceled) setFiles([...files, ...r.assets].slice(0, 6));
  };
  const send = async () => {
    if (!files.length && !note.trim()) { setMsg('Add a screenshot or a note first.'); return; }
    setState('sending'); setMsg('');
    try {
      const fd = new FormData();
      fd.append('page', page); fd.append('note', note.trim()); fd.append('version', `v${CURRENT_VERSION} ${Platform.OS}`);
      for (const f of files) {
        if (Platform.OS === 'web' && (f as Picked & { file?: File }).file) fd.append('files', (f as Picked & { file: File }).file);
        else fd.append('files', { uri: f.uri, name: f.name || 'screenshot.jpg', type: f.mimeType || 'image/jpeg' } as unknown as Blob);
      }
      const res = await fetch(ENDPOINT, { method: 'POST', body: fd });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error || `Error ${res.status}`);
      setState('sent'); setFiles([]); setNote('');
      setMsg('Thank you! It will be checked and added to the app if it’s new.');
      onDone?.();
    } catch (e) {
      setState('error'); setMsg(e instanceof Error ? e.message : 'Could not send. Check your connection.');
    }
  };

  return (
    <View style={{ gap: space.sm }}>
      <Text style={type.caption}>Screenshots of event pages, rewards, Info (i) or hero skills help the most. No account needed; nothing about you is sent.</Text>
      <ScrollView horizontal contentContainerStyle={{ gap: space.sm }}>
        {files.map((f, i) => (
          <View key={f.uri + i}>
            <Image source={{ uri: f.uri }} style={{ width: 72, height: 128, borderRadius: radius.sm, backgroundColor: palette.surface }} />
            <Pressable onPress={() => setFiles(files.filter((_, j) => j !== i))} hitSlop={8} style={{ position: 'absolute', top: 2, right: 2, backgroundColor: palette.bg, borderRadius: 10 }} accessibilityLabel="Remove screenshot"><X size={16} color={palette.text} /></Pressable>
          </View>
        ))}
        {files.length < 6 ? (
          <Pressable onPress={() => { void pick(); }} style={{ width: 72, height: 128, borderRadius: radius.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: palette.gold, alignItems: 'center', justifyContent: 'center', gap: 4 }} accessibilityRole="button" accessibilityLabel="Add screenshots">
            <ImagePlus size={20} color={palette.gold} /><Text style={[type.caption, { color: palette.gold }]}>Add</Text>
          </Pressable>
        ) : null}
      </ScrollView>
      <Field label="Note (optional)" value={note} onChangeText={setNote} multiline style={{ minHeight: 70, textAlignVertical: 'top' }} placeholder="e.g. Day 5 phases, or Lich Attack rank 4–10 is wrong" />
      <Button icon={Send} label={state === 'sending' ? 'Sending…' : 'Send'} disabled={state === 'sending'} onPress={() => { void send(); }} />
      {msg ? <Text style={[type.caption, { color: state === 'error' ? palette.danger : palette.success }]}>{msg}</Text> : null}
    </View>
  );
}
