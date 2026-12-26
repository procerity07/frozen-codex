import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { countToSend, utcDay } from '@/lib/usageCount';
import { SYNC_URL } from '@/services/deviceSync';
import { useAppStore } from '@/store/useAppStore';

let busy = false;

/** Sends today's anonymous count if it hasn't been sent yet and the player hasn't switched it off. Never throws. */
export async function sendDailyCount(): Promise<void> {
  if (busy) return;
  const s = useAppStore.getState();
  const web = Platform.OS === 'web' && typeof window !== 'undefined';
  const now = Date.now();
  const body = countToSend({
    on: s.usageCount, countedDay: s.usageCountedDay, now, platform: Platform.OS, version: Constants.expoConfig?.version ?? '', url: SYNC_URL, dev: __DEV__,
    host: web ? window.location.hostname : undefined, automated: web ? !!navigator.webdriver : undefined,
  });
  if (!body) return;
  busy = true;
  try {
    const res = await fetch(`${SYNC_URL}/v1/count`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    // Only a counted day is remembered, so a failed one is tried again next time the app opens.
    if (res.ok) useAppStore.getState().setUsageCountedDay(utcDay(now));
  } catch { /* offline: try again next time */ } finally { busy = false; }
}
