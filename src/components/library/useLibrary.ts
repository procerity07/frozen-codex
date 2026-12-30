import { useMemo } from 'react';
import { Platform, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useShallow } from 'zustand/react/shallow';
import { useAppStore } from '@/store/useAppStore';
import { useEvents } from '@/store/useLiveData';
import { isEventOn, upcomingEventStarts } from '@/lib/schedule';
import { DEFAULT_LIBRARY_PREFS, GUIDE_HREF, WEBSITE, catalogue, recommend, withLibraryDefaults, type LibEntry, type LibraryState } from '@/lib/library';
import { showMessage } from '@/components/ui/showMessage';

/** This profile's library (bookmarks, progress, notes…), with defaults for older saves. */
export function useLib(): LibraryState {
  const raw = useAppStore((s) => s.library);
  return useMemo(() => withLibraryDefaults(raw), [raw]);
}
export const useLibOp = () => useAppStore((s) => s.updateLibrary);
export function useLibPrefs() {
  const p = useAppStore((s) => s.libraryPrefs);
  const set = useAppStore((s) => s.setLibraryPrefs);
  return [{ ...DEFAULT_LIBRARY_PREFS, ...p }, set] as const;
}
export const useCatalogue = () => catalogue();

/** Shares a guide's permanent link (website address that opens the same guide in the app or browser). */
export async function shareGuide(e: LibEntry): Promise<void> {
  const url = `${WEBSITE}${GUIDE_HREF(e.guide.id)}`;
  const message = `${e.guide.title} by ${e.author.name} – The Codex Library\n${url}`;
  try {
    if (Platform.OS === 'web') {
      const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { share?: (d: { title: string; text: string; url: string }) => Promise<void> }) : undefined;
      if (nav?.share) { await nav.share({ title: e.guide.title, text: `${e.guide.title} by ${e.author.name}`, url }); return; }
      await Clipboard.setStringAsync(url);
      showMessage('Link copied', url);
      return;
    }
    await Share.share({ message });
  } catch { /* closed or not available */ }
}

const DAY = 86_400_000;
function whenText(start: Date, now: Date): string {
  const days = Math.round((Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate()) - Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())) / DAY);
  return days <= 0 ? 'starts today' : days === 1 ? 'starts tomorrow' : `starts in ${days} days`;
}

/** Recommendations from what the player has entered in the app (schedule, Citadel, troop focus, goals…). */
export function useRecommendations(max = 6) {
  const lib = useLib();
  const events = useEvents();
  const s = useAppStore(useShallow((x) => ({
    aceLordAnchorWeek: x.aceLordAnchorWeek, rotationAnchorWeek: x.rotationAnchorWeek, citadel: x.citadel, realm: x.realm, troopFocus: x.troopFocus,
    castles: x.castles, hives: x.hives, roster: x.roster,
  })));
  return useMemo(() => {
    const now = new Date();
    const anchors = { aceLordAnchorWeek: s.aceLordAnchorWeek, rotationAnchorWeek: s.rotationAnchorWeek };
    const wanted = new Set(catalogue().entries.flatMap((e) => e.meta.events ?? []));
    const upcoming: { id: string; name: string; when: string; at: number }[] = [];
    for (const ev of events) {
      if (!wanted.has(ev.id)) continue;
      // Running today (by the in-game schedule), or starting within the next 7 days.
      if (isEventOn(ev, now, anchors)) { upcoming.push({ id: ev.id, name: ev.name, when: 'is running now', at: now.getTime() }); continue; }
      const next = upcomingEventStarts(ev, now, anchors, 7).find((d) => d.getTime() - now.getTime() < 7 * DAY);
      if (next) upcoming.push({ id: ev.id, name: ev.name, when: whenText(next, now), at: next.getTime() });
    }
    upcoming.sort((a, b) => a.at - b.at);
    return recommend({
      lib, upcoming,
      citadelFrom: s.citadel.from, citadelLevelSet: !!s.citadel.levelSet, citadelGoal: !!s.citadel.levelSet && s.citadel.to > s.citadel.from,
      realmAgeWeeks: s.realm.ageWeeks || undefined, troopFocus: s.troopFocus,
      equipGoals: Object.keys(s.citadel.equipGoals ?? {}).length, farmCastles: s.castles.filter((c) => c.kind === 'farm').length,
      hives: s.hives.length, rosterSize: Object.keys(s.roster).length,
    }, max);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lib, events, s.aceLordAnchorWeek, s.rotationAnchorWeek, s.citadel, s.realm.ageWeeks, s.troopFocus, s.castles, s.hives, s.roster, max]);
}
