/**
 * Current art phase from the app's server clock (UTC). One timer: it fires at the next boundary or after a minute,
 * whichever is sooner, so boundaries change without a reload and clock corrections are picked up. It also rechecks
 * when the app or tab comes back. The timer and listeners are removed on unmount.
 */
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { kingdomPhase, msUntilNextPhase, type KingdomPhase } from '@/lib/kingdom';

export function useKingdomPhase(): KingdomPhase {
  const [phase, setPhase] = useState<KingdomPhase>(() => kingdomPhase(new Date()));
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      if (t) clearTimeout(t);
      const now = new Date();
      setPhase(kingdomPhase(now));
      t = setTimeout(check, Math.min(msUntilNextPhase(now) + 50, 60_000));
    };
    check();
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    const onVis = () => { if (document.visibilityState === 'visible') check(); };
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
    return () => {
      if (t) clearTimeout(t);
      app.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
    };
  }, []);
  return phase;
}

/** System reduced-motion (and, on the web, the browser's data-saver hint). Read synchronously on the web so no video is requested first. */
export function useStillsPreferred(): { reduced: boolean; saveData: boolean } {
  const web = Platform.OS === 'web' && typeof window !== 'undefined';
  const [reduced, setReduced] = useState(() => (web && typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)').matches : false));
  const saveData = web && !!(navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData;
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { AccessibilityInfo } = require('react-native') as typeof import('react-native');
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((r) => { if (live) setReduced(r); }).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { live = false; sub.remove(); };
  }, []);
  return { reduced, saveData };
}
