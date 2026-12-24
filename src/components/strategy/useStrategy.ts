/** Hooks that build the Personal Strategy view and the daily briefing from the active profile's live data. */
import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { checklistTemplate } from '@/data/seed';
import { useEvents } from '@/store/useLiveData';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { todayEventRows } from '@/lib/todayEvents';
import { evaluateStrategy, type StrategyView } from '@/lib/strategy/engine';
import { buildBriefing, type Briefing } from '@/lib/strategy/briefing';
import { applyStrategyToFocus } from '@/lib/strategy/adapters';
import { normaliseStrategy, type StrategySettings } from '@/lib/strategy/types';
import { useFocusItems } from '@/components/home/TodaysFocus';

export function useStrategyView(preview?: Partial<StrategySettings>): StrategyView {
  const now = useNow(30_000);
  const events = useEvents();
  const s = useAppStore(useShallow((x) => ({ al: x.aceLordAnchorWeek, rot: x.rotationAnchorWeek, confirmed: x.cycleConfirmed, strategy: x.strategy, troop: x.troopFocus, inv: x.bagInventory, alliance: x.allianceTimes })));
  return useMemo(() => {
    const anchors = { aceLordAnchorWeek: s.al, rotationAnchorWeek: s.rot };
    // Live events and when they end, for expiry warnings on event items.
    const liveEnds = todayEventRows(events, now, anchors, s.alliance).filter((r) => r.start.getTime() <= now.getTime() && r.end.getTime() > now.getTime()).map((r) => ({ eventId: r.ev.id, end: r.end.getTime() }));
    return evaluateStrategy({ now, anchors, cycleConfirmed: !!s.confirmed, events, settings: preview ? { ...normaliseStrategy(s.strategy), ...preview } : s.strategy, troopFocus: s.troop, inventory: s.inv ?? {}, liveEnds });
  }, [now, events, s.al, s.rot, s.confirmed, s.strategy, s.troop, s.inv, s.alliance, preview]);
}

export const useStrategyConfigured = () => useAppStore((x) => normaliseStrategy(x.strategy).configured);

export function useBriefing(preview?: Partial<StrategySettings>): { view: StrategyView; briefing: Briefing } {
  const view = useStrategyView(preview);
  const focus = useFocusItems();
  const now = useNow(30_000);
  const st = useAppStore(useShallow((x) => ({ state: x.briefingState, checklist: x.checklist, castles: x.castles, troop: x.troopFocus })));
  const briefing = useMemo(() => {
    const todayKey = now.toISOString().slice(0, 10);
    const main = st.castles.find((c) => c.kind === 'main') ?? st.castles[0];
    return buildBriefing({
      view, now, localMinutes: now.getHours() * 60 + now.getMinutes(), prefs: view.settings.briefing, state: st.state ?? {},
      checklist: { template: checklistTemplate, done: st.checklist.dateKey === todayKey ? st.checklist.done : {}, castleId: main?.id ?? 'main' },
      focus: applyStrategyToFocus(focus, view), troopFocus: st.troop, durations: view.settings.durations,
    });
  }, [view, focus, now, st.state, st.checklist, st.castles, st.troop]);
  return { view, briefing };
}
