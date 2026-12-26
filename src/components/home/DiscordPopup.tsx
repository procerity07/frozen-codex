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

const KEY = 'frozen-codex-discord-popup-seen';

/** Tells each device once, on Home, that there is a Discord server. Counted as seen as soon as it opens. */
export function DiscordPopup() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // Never on top of the "What's new" sheet: wait for the next time the app opens.
    const seen = useAppStore.getState().seenWhatsNew;
    if (hasWhatsNew() && seen && seen !== CURRENT_VERSION) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    let gone = false;
    AsyncStorage.getItem(KEY).then((v) => {
      if (v || gone) return;
      t = setTimeout(() => { setOpen(true); AsyncStorage.setItem(KEY, '1').catch(() => undefined); }, 1200);
    }).catch(() => undefined);
    return () => { gone = true; clearTimeout(t); };
  }, []);
  const close = () => setOpen(false);
  return (
    <BottomSheet visible={open} onClose={close} title="We're on Discord">
      <Text style={type.body}>Come and chat, ask questions or share ideas if you're interested.</Text>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
        <View style={{ flex: 1 }}><Button compact variant="secondary" label="Maybe later" onPress={close} /></View>
        <View style={{ flex: 1 }}><Button compact icon={MessagesSquare} label="Join" onPress={() => { close(); openDiscord(); }} /></View>
      </View>
    </BottomSheet>
  );
}
