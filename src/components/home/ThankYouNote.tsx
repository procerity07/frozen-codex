import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { X } from 'lucide-react-native';
import { Card } from '@/components/ui';
import { palette, space, type } from '@/theme';

const KEY = 'frozen-codex-thanks-note-closed';
/** The note stops showing for everyone after this moment (7 days after it was added). */
const UNTIL = Date.parse('2026-12-29T00:00:00Z');

/** A one-time thank-you from the developer on Home: gone once closed, and for everyone after a week. */
export function ThankYouNote() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (Date.now() >= UNTIL) return;
    AsyncStorage.getItem(KEY).then((v) => { if (!v) setShow(true); }).catch(() => undefined);
  }, []);
  if (!show) return null;
  const close = () => { setShow(false); AsyncStorage.setItem(KEY, '1').catch(() => undefined); };
  return (
    <Card accent={palette.gold} style={{ marginBottom: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Text style={type.body}>Thank you for taking the time to try Frozen Codex. It's something I've put a lot of care into, and it genuinely means a lot that you're here. I hope it makes your days in the game a little easier.</Text>
          <Text style={[type.body, { marginTop: space.xs, color: palette.gold }]}>– Shadow</Text>
        </View>
        <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close message" hitSlop={10} style={{ padding: 4 }}>
          <X size={16} color={palette.textMuted} />
        </Pressable>
      </View>
    </Card>
  );
}
