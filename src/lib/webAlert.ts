import { Alert, Platform, type AlertButton } from 'react-native';

/** react-native-web's Alert does nothing, so confirmations and errors were silent on the website. */
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  Alert.alert = (title: string, message?: string, buttons?: AlertButton[]) => {
    const text = [title, message].filter(Boolean).join('\n\n');
    const btns = buttons ?? [];
    const cancel = btns.find((b) => b.style === 'cancel');
    const others = btns.filter((b) => b !== cancel);
    if (others.length === 0) { window.alert(text); cancel?.onPress?.(); return; }
    const ok = window.confirm(text);
    if (ok) others[others.length - 1]!.onPress?.(); else cancel?.onPress?.();
  };
}
