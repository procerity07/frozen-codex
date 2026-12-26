import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { showMessage } from './showMessage';

/** Opens the share menu. Browsers without one (most computers) copy the text instead and say so. */
export async function shareText(message: string, what: string): Promise<void> {
  if (Platform.OS !== 'web' || (typeof navigator !== 'undefined' && !!(navigator as { share?: unknown }).share)) {
    // Closing the share menu counts as an error; a menu that could not open falls through to copying.
    try { await Share.share({ message }); return; } catch (e) { if (Platform.OS !== 'web' || (e as Error)?.name === 'AbortError') return; }
  }
  try { await Clipboard.setStringAsync(message); showMessage('Copied', `${what} copied. Paste it into chat or Discord.`); } catch { showMessage('Could not copy', 'Your browser blocked copying. Allow it for this site and try again.'); }
}
