import { Alert, Platform } from 'react-native';

/** A simple message box that also works on the web (where Alert.alert does nothing). */
export function showMessage(title: string, message: string) {
  if (Platform.OS === 'web') { if (typeof window !== 'undefined') window.alert(`${title}\n\n${message}`); return; }
  Alert.alert(title, message);
}
