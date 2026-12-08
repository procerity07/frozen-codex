import { Alert, Platform, type AlertButton } from 'react-native';

/** react-native-web's Alert does nothing, so confirmations and errors were silent on the website. */
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  Alert.alert = (title: string, message?: string, buttons?: AlertButton[]) => {
    const text = [title, message].filter(Boolean).join('\n\n');
    const btns = buttons ?? [];
    const cancel = btns.find((b) => b.style === 'cancel');
    const others = btns.filter((b) => b !== cancel);
    if (others.length === 0) { window.alert(text); cancel?.onPress?.(); return; }
    if (others.length === 1) {
      if (window.confirm(text)) others[0]!.onPress?.(); else cancel?.onPress?.();
      return;
    }
    // Browsers only offer OK/Cancel, so ask about each choice in turn.
    for (const b of others) {
      if (window.confirm(`${text}\n\nOK = ${b.text ?? 'OK'}\nCancel = ${b === others[others.length - 1] ? cancel?.text ?? 'Cancel' : 'other choices'}`)) { b.onPress?.(); return; }
    }
    cancel?.onPress?.();
  };
}
