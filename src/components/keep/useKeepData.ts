/** Shared Royal Keep reads: the keep profile with defaults, and the facts used by stats, achievements and goals. */
import { useMemo } from 'react';
import { heroes, buildings } from '@/data/seed';
import { useAppStore } from '@/store/useAppStore';
import { DEFAULT_KEEP, type KeepProfile } from '@/lib/keep/types';
import type { KeepFacts } from '@/lib/keep/achievements';
import { useGoalRows } from '@/components/domain/GoalsCard';

export function useKeep(): KeepProfile {
  const k = useAppStore((s) => s.keep);
  return useMemo(() => ({ ...DEFAULT_KEEP, ...(k ?? {}) }), [k]);
}

export const BUILDING_NAMES: Record<string, string> = Object.fromEntries(buildings.map((b) => [b.id, b.name]));
export const HERO_NAMES: Record<string, string> = Object.fromEntries(heroes.map((h) => [h.id, h.name]));
/** Heroes in the current collection (read from the data, never a fixed 91). */
export const HERO_TOTAL = heroes.length;

/** Recorded Citadel level, or null when the player hasn't entered it. */
export function useCitadelLevel(): number | null {
  return useAppStore((s) => (s.citadel.levelSet ? s.citadel.from : null));
}

export function useKeepFacts(): KeepFacts {
  const citadel = useCitadelLevel();
  const roster = useAppStore((s) => s.roster);
  const realm = useAppStore((s) => s.realm);
  const profileName = useAppStore((s) => s.profiles.find((p) => p.id === s.activeProfile)?.name ?? '');
  const goals = useAppStore((s) => s.keepGoals);
  const rows = useGoalRows();
  return useMemo(() => {
    const ids = new Set(heroes.map((h) => h.id));
    const owned = Object.keys(roster).filter((id) => ids.has(id));
    return {
      profileNamed: !!realm.lordName || !/^Profile \d+$/.test(profileName),
      citadel,
      ownedHeroes: owned.length, totalHeroes: HERO_TOTAL,
      equipGoalsDone: rows.filter((r) => r.kind === 'equipment' && r.ratio === 1).length,
      maxBond: Math.max(0, ...owned.map((id) => roster[id]?.bond ?? 0)),
      goalsDone: (goals ?? []).filter((g) => g.completed).length,
    };
  }, [citadel, roster, realm.lordName, profileName, goals, rows]);
}
