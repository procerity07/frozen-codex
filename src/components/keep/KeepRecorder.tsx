/**
 * Writes Chronicle entries and awards achievements from confirmed changes. Runs once in the tab shell; it waits until
 * edits settle (1.5 s) so typing "2", "25" records one change, and it compares against the saved snapshot so
 * re-renders, re-syncs and profile switches never add duplicates. The first check of a profile records no history.
 */
import { useEffect, useRef } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { diffSnapshots, notYetRecorded, takeSnapshot } from '@/lib/keep/chronicle';
import { TROPHIES, evaluateTrophies } from '@/lib/keep/achievements';
import type { ChronEvent } from '@/lib/keep/types';
import { BUILDING_NAMES, HERO_NAMES, useKeepFacts } from './useKeepData';

export function KeepRecorder() {
  const facts = useKeepFacts();
  const citadel = useAppStore((s) => (s.citadel.levelSet ? s.citadel.from : null));
  const buildings = useAppStore((s) => s.citadel.buildingLevels);
  const roster = useAppStore((s) => s.roster);
  const power = useAppStore((s) => s.keep?.power ?? null);
  const goals = useAppStore((s) => s.keepGoals);
  const profile = useAppStore((s) => s.activeProfile);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => {
      const st = useAppStore.getState();
      if (st.activeProfile !== profile) return; // switched meanwhile; the next run handles the new profile
      const now = new Date().toISOString();
      const done = (goals ?? []).filter((g) => g.completed).map((g) => g.id);
      const snap = takeSnapshot({ citadel, buildings, roster, power, goalsDone: done });
      const events = notYetRecorded(st.chronicle ?? [], diffSnapshots(st.keepSnap, snap, { names: BUILDING_NAMES, heroNames: HERO_NAMES, goalNames: Object.fromEntries((goals ?? []).map((g) => [g.id, g.name])), now }));
      const won = evaluateTrophies(facts, st.trophies ?? {}, now);
      const wonEvents: ChronEvent[] = Object.entries(won).filter(([, v]) => !v.found)
        .map(([id]) => ({ id: `achievement:${id}`, kind: 'achievement', at: now, ref: id, text: `Achievement: ${TROPHIES.find((x) => x.id === id)?.name ?? id}` }));
      if (Object.keys(won).length) st.setTrophies(won);
      if (events.length || wonEvents.length || JSON.stringify(st.keepSnap) !== JSON.stringify(snap)) st.recordChronicle([...events, ...wonEvents], snap);
    }, 1500);
    return () => { if (t.current) clearTimeout(t.current); };
  }, [facts, citadel, buildings, roster, power, goals, profile]);
  return null;
}
