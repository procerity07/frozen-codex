import { useEffect, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File as FsFile } from 'expo-file-system';
import { ImagePlus, Send, X } from 'lucide-react-native';
import { palette, radius, space, type } from '@/theme';
import { Button, Field } from '@/components/ui';
import { VERSION_LABEL } from '@/services/appUpdate';
import { getMeta } from '@/db/repo';
import { NOTE_MAX, REQUEST_NOTE_MAX } from '@/lib/submitFormat';
import { checkImage, MAX_SHOTS, submissionMeta, type CodexRequest } from '@/lib/codex';

const ENDPOINT = 'https://frozen-codex.pages.dev/api/submit';
type Shot = { uri: string; name: string; mimeType: string; size: number; file?: File };

/** Web: redraws the image on a canvas, which drops EXIF and other metadata (location, device). */
async function stripWeb(f: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(f);
    const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
    c.getContext('2d')!.drawImage(bmp, 0, 0);
    const t = f.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, t, 0.92));
    return blob ? new File([blob], f.name.replace(/\.\w+$/, '') + (t === 'image/png' ? '.png' : '.jpg'), { type: t }) : f;
  } catch { return f; }
}
const fromFile = async (f: File): Promise<Shot> => { const c = await stripWeb(f); return { uri: URL.createObjectURL(c), name: c.name, mimeType: c.type, size: c.size, file: c }; };

/**
 * Send screenshots and a note to the app maker, no account needed. Reviewed before anything is added.
 * With a Build the Codex `request`, the request id, record, category and data version go with it, nothing else.
 */
/** `prefix`: lines sent before the player's note (e.g. the Codex Library contribution details). */
export function SendInfo({ page, onDone, request, bonus, prefix }: { page: string; onDone?: () => void; request?: CodexRequest; bonus?: { context: 'none' | 'active' | 'unsure'; recorded?: string }; prefix?: string }) {
  const [files, setFiles] = useState<Shot[]>([]);
  const [note, setNote] = useState('');
  const [name, setName] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  const room = Math.max(200, (request ? REQUEST_NOTE_MAX : NOTE_MAX) - (prefix ? prefix.length + 2 : 0));
  const over = note.trim().length - room;

  const add = (incoming: Shot[]) => {
    const bad = incoming.map(checkImage).find(Boolean);
    const ok = incoming.filter((f) => !checkImage(f));
    setFiles((cur) => [...cur, ...ok].slice(0, MAX_SHOTS));
    setMsg(bad ?? (files.length + ok.length > MAX_SHOTS ? `Up to ${MAX_SHOTS} screenshots per message.` : ''));
    if (bad) setState('error'); else setState('idle');
  };
  const pick = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ['image/png', 'image/jpeg', 'image/webp'], multiple: true, copyToCacheDirectory: true });
    if (r.canceled) return;
    const shots = await Promise.all(r.assets.map(async (a) => {
      const file = (a as typeof a & { file?: File }).file;
      if (Platform.OS === 'web' && file) return fromFile(file);
      return { uri: a.uri, name: a.name || 'screenshot.jpg', mimeType: a.mimeType || 'image/jpeg', size: a.size ?? 0 };
    }));
    add(shots);
  };

  // Desktop web: paste an image from the clipboard or drop files on the page while this is open.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const take = (list: FileList | null | undefined) => { const fs = Array.from(list ?? []).filter((f) => f.type.startsWith('image/')); if (fs.length) void Promise.all(fs.map(fromFile)).then(add); };
    const onPaste = (e: ClipboardEvent) => take(e.clipboardData?.files);
    const onOver = (e: DragEvent) => e.preventDefault();
    const onDrop = (e: DragEvent) => { e.preventDefault(); take(e.dataTransfer?.files); };
    document.addEventListener('paste', onPaste); document.addEventListener('dragover', onOver); document.addEventListener('drop', onDrop);
    return () => { document.removeEventListener('paste', onPaste); document.removeEventListener('dragover', onOver); document.removeEventListener('drop', onDrop); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = async () => {
    if (!files.length && !note.trim() && !prefix) { setState('error'); setMsg(request ? 'Add a screenshot first.' : 'Add a screenshot or a note first.'); return; }
    if (over > 0) { setState('error'); setMsg(`Your note is ${over} characters too long. Shorten it, or send it in two parts.`); return; }
    setState('sending'); setMsg('');
    try {
      const fd = new FormData();
      if (request) {
        const meta = submissionMeta(request, Number((await getMeta('ota_version').catch(() => null)) ?? 0), VERSION_LABEL, Platform.OS, Date.now(), bonus);
        for (const [k, v] of Object.entries(meta)) fd.append(k, v);
        if (name.trim()) fd.append('name', name.trim().slice(0, 40));
      } else {
        fd.append('page', page); fd.append('version', `${VERSION_LABEL} ${Platform.OS}`);
      }
      fd.append('note', prefix ? `${prefix}\n\n${note.trim()}`.trim() : note.trim());
      for (const f of files) {
        if (f.file) fd.append('files', f.file);
        // Phone app: Expo's fetch rejects React Native's { uri } file parts ("Unsupported FormDataPart
        // implementation"); it accepts any part with a name, a type and bytes(), read from the picked file here.
        else fd.append('files', { name: f.name, type: f.mimeType, bytes: () => new FsFile(f.uri).bytes() } as unknown as Blob);
      }
      const res = await fetch(ENDPOINT, { method: 'POST', body: fd });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(body.error || `Error ${res.status}`);
      setState('sent'); setFiles([]); setNote('');
      setMsg(request ? 'Thank you for helping build the Codex. It will be checked before anything changes in the app.' : 'Thank you! It will be checked and added to the app if it’s new.');
      onDone?.();
    } catch (e) {
      setState('error'); setMsg(`Not sent: ${e instanceof Error ? e.message : 'check your connection'}. Nothing was delivered; you can try again.`);
    }
  };

  return (
    <View style={{ gap: space.sm }}>
      <Text style={type.caption}>
        {request ? 'Screenshots can show your name, alliance, chat or account ID. Crop those out first if you prefer. Only the screenshots, your note and the request details are sent; no account, profile or roster.'
          : prefix ? 'Optional: screenshots of your guide or artwork. Add anything else in the note.' : 'Screenshots of event pages, rewards, Info (i) or hero skills help the most. No account needed; nothing about you is sent.'}
        {Platform.OS === 'web' ? ' You can also paste or drop images here.' : ''}
      </Text>
      <ScrollView horizontal contentContainerStyle={{ gap: space.sm }}>
        {files.map((f, i) => (
          <View key={f.uri + i}>
            <Image source={{ uri: f.uri }} style={{ width: Platform.OS === 'web' ? 120 : 72, height: Platform.OS === 'web' ? 200 : 128, borderRadius: radius.sm, backgroundColor: palette.surface }} resizeMode="contain" />
            <Pressable onPress={() => setFiles(files.filter((_, j) => j !== i))} hitSlop={8} style={{ position: 'absolute', top: 2, right: 2, backgroundColor: palette.bg, borderRadius: 10 }} accessibilityLabel="Remove screenshot"><X size={16} color={palette.text} /></Pressable>
          </View>
        ))}
        {files.length < MAX_SHOTS ? (
          <Pressable onPress={() => { void pick(); }} style={{ width: 72, height: 128, borderRadius: radius.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: palette.gold, alignItems: 'center', justifyContent: 'center', gap: 4 }} accessibilityRole="button" accessibilityLabel="Add screenshots">
            <ImagePlus size={20} color={palette.gold} /><Text style={[type.caption, { color: palette.gold }]}>Add</Text>
          </Pressable>
        ) : null}
      </ScrollView>
      <Field label="Note (optional)" value={note} onChangeText={setNote} multiline style={{ minHeight: 70, textAlignVertical: 'top' }} placeholder={request ? 'Anything that helps, e.g. which level this is' : 'e.g. Day 5 phases, or Lich Attack rank 4–10 is wrong'} />
      {over > -200 ? <Text style={[type.caption, over > 0 ? { color: palette.danger } : null]}>{`${note.trim().length} of ${room} characters`}</Text> : null}
      {request ? <Field label="Your name for thanks (optional)" value={name} onChangeText={setName} placeholder="Leave empty to stay anonymous" /> : null}
      <Button icon={Send} label={state === 'sending' ? 'Sending…' : 'Send'} disabled={state === 'sending' || state === 'sent'} onPress={() => { void send(); }} />
      {msg ? <Text style={[type.caption, { color: state === 'error' ? palette.danger : palette.success }]}>{msg}</Text> : null}
    </View>
  );
}
