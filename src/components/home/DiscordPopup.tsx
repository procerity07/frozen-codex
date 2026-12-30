import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MessagesSquare } from 'lucide-react-native';
import { BottomSheet, Button } from '@/components/ui';
import { hasWhatsNew } from '@/components/domain/Dashboard';
import { openDiscord } from '@/components/domain/DiscordLink';
import { CURRENT_VERSION } from '@/services/appUpdate';
import { useAppStore } from '@/store/useAppStore';
import { space, type } from '@/theme';

/** Shown in this order, one per visit, each once per device. */
const NOTICES = [
  { key: 'frozen-codex-discord-popup-seen', title: "We're on Discord", body: "Come and chat, ask questions or share ideas if you're interested.", join: 'Join' },
  { key: 'frozen-codex-r4r5-popup-seen', title: 'Are you an R4 or R5?', body: "We'd love your ideas on what to add to Frozen Codex next. What would make running your alliance easier? Come and tell us on Discord.", join: 'Share ideas' },
];

/** One-time notices on Home that link to the Discord server. Counted as seen as soon as they open. */
export function DiscordPopup() {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState(NOTICES[0]!);
  useEffect(() => {
    // Never on top of the "What's new" sheet: wait for the next time the app opens.
    const seen = useAppStore.getState().seenWhatsNew;
    if (hasWhatsNew() && seen && seen !== CURRENT_VERSION) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    let gone = false;
    Promise.all(NOTICES.map((n) => AsyncStorage.getItem(n.key))).then((seenKeys) => {
      const next = NOTICES.find((_, i) => !seenKeys[i]);
      if (!next || gone) return;
      t = setTimeout(() => { setNotice(next); setOpen(true); AsyncStorage.setItem(next.key, '1').catch(() => undefined); }, 1200);
    }).catch(() => undefined);
    return () => { gone = true; clearTimeout(t); };
  }, []);
  const close = () => setOpen(false);
  return (
    <BottomSheet visible={open} onClose={close} title={notice.title}>
      <Text style={type.body}>{notice.body}</Text>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
        <View style={{ flex: 1 }}><Button compact variant="secondary" label="Maybe later" onPress={close} /></View>
        <View style={{ flex: 1 }}><Button compact icon={MessagesSquare} label={notice.join} onPress={() => { close(); openDiscord(); }} /></View>
      </View>
    </BottomSheet>
  );
}
