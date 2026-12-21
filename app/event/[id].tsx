/**
 * Event headquarters. Banner, status, stages and tabs come from what the event actually has
 * (lib/eventCapabilities); times come from the shared schedule (todayEvents.nextRun). Links can open a tab and
 * stage directly: /event/ace-lord?tab=scoring&stage=4. Unknown tabs or stages fall back to the defaults.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import type { GameEvent } from '@/types/game';
import { getEvent } from '@/db/repo';
import { Button, EmptyState, FadeView, Screen } from '@/components/ui';
import { toggleEventAlarm } from '@/services/eventAlarms';
import { useDataVersion } from '@/store/useLiveData';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/store/useNow';
import { nextRun } from '@/lib/todayEvents';
import { scheduleCertainty } from '@/lib/schedule';
import { useDesktop } from '@/lib/layout';
import { currentStage, eventCapabilities, type EventTab } from '@/lib/eventCapabilities';
import { EventHeader, isWeb, type ReminderState } from '@/components/domain/EventHeader';
import { EventCtxProvider, type EventCtx } from '@/components/event/parts';
import { ContentTabs, CycleConfirm, StageNavigator } from '@/components/event/EventNav';
import { EventOverview } from '@/components/event/EventOverview';
import { EventScoring } from '@/components/event/EventScoring';
import { EventRewards } from '@/components/event/EventRewards';
import { EventStrategy } from '@/components/event/EventStrategy';
import { EventPlanner } from '@/components/event/EventPlanner';
import { EventSidebar, EventVerification } from '@/components/event/EventSidebar';
import { space } from '@/theme';

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ev, setEv] = useState<GameEvent | null | undefined>(undefined);
  const dataVersion = useDataVersion();
  useEffect(() => {
    // A slow answer for a previous event never replaces the one now open.
    let live = true;
    setEv((cur) => (cur && cur.id === String(id) ? cur : undefined));
    getEvent(String(id)).then((e) => { if (live) setEv(e ?? null); }).catch(() => { if (live) setEv(null); });
    return () => { live = false; };
  }, [id, dataVersion]);

  if (ev === undefined) return <Screen><Stack.Screen options={{ title: '' }} /></Screen>;
  if (!ev) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Not found' }} />
        <EmptyState title="Event not found" body="It may have been renamed or removed in a data update." />
        <Button variant="secondary" label="Back to Events" onPress={() => router.replace('/events')} />
      </Screen>
    );
  }
  // Keyed by id: another event starts with its own tab, stage and inputs.
  return <EventPage key={ev.id} ev={ev} />;
}

function EventPage({ ev }: { ev: GameEvent }) {
  const params = useLocalSearchParams<{ tab?: string; stage?: string }>();
  const caps = useMemo(() => eventCapabilities(ev), [ev]);
  const desktop = useDesktop();
  const now = useNow(30_000);
  const al = useAppStore((s) => s.aceLordAnchorWeek);
  const rot = useAppStore((s) => s.rotationAnchorWeek);
  const allianceTimes = useAppStore((s) => s.allianceTimes);
  const confirmed = useAppStore((s) => s.cycleConfirmed);
  const alarmOn = useAppStore((s) => !!s.alarms[ev.id]);
  const lead = useAppStore((s) => s.alarmLeadMinutes);
  const favourite = useAppStore((s) => (s.favouriteEvents ?? []).includes(ev.id));
  const toggleFav = useAppStore((s) => s.toggleFavouriteEvent);

  const run = useMemo(() => nextRun(ev, now, { aceLordAnchorWeek: al, rotationAnchorWeek: rot }, allianceTimes), [ev, now, al, rot, allianceTimes]);
  const live = run?.status === 'live';
  const current = currentStage(caps, now, live);

  const askTab = caps.tabs.includes(params.tab as EventTab) ? (params.tab as EventTab) : 'overview';
  const [tab, setTabState] = useState<EventTab>(askTab);
  const [selKey, setSelKey] = useState<string | null>(caps.stages.some((s) => s.key === params.stage) ? params.stage! : null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const selected = (selKey ? caps.stages.find((s) => s.key === selKey) : null) ?? current ?? caps.stages[0] ?? null;

  // Keep the address in step so a link or bookmark reopens the same view (replaces, so Back still leaves the page).
  const goTab = useCallback((t: EventTab) => { setTabState(t); router.setParams({ tab: t === 'overview' ? undefined : t }); }, []);
  const setSelected = useCallback((k: string | null) => { setSelKey(k); router.setParams({ stage: k ?? undefined }); }, []);

  const certainty = scheduleCertainty(ev, confirmed);
  const expected = caps.cycleDependent && !confirmed;
  const allianceMissing = caps.allianceTimed && !allianceTimes[ev.id];
  const toggle = () => { toggleEventAlarm(ev, !alarmOn).catch(() => undefined); };
  const reminder: ReminderState = !ev.days?.length && !ev.window ? { kind: 'none', lead }
    : isWeb ? { kind: 'web', onPress: toggle, lead }
      : allianceMissing && !alarmOn ? { kind: 'needs-time', onPress: () => goTab('overview'), lead }
        : { kind: alarmOn ? 'on' : 'off', onPress: toggle, lead };

  const slotEnd = current?.utc ? current.utc.split('–')[1] : undefined;
  const slotEndLocal = slotEnd ? (() => { const [h, m] = slotEnd.split(':').map(Number); const d = new Date(now); d.setUTCHours(h!, m!, 0, 0); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; })() : '';
  const stageLine = !current ? undefined
    : slotEnd ? `${current.label} · until ${slotEnd} UTC (${slotEndLocal} your time)`
      : `${current.label} · ${current.theme}${expected ? ' (expected)' : ''}`;
  const ctx: EventCtx = { caps, now, run, live, current, selected, setSelected, goTab, expected, scores, setScore: (k, n) => setScores((m) => ({ ...m, [k]: n })) };
  const showTabs = caps.tabs.length > 1;
  const body = (
    <FadeView key={tab}>
      {tab === 'overview' ? <EventOverview /> : null}
      {tab === 'scoring' ? <EventScoring /> : null}
      {tab === 'rewards' ? <EventRewards /> : null}
      {tab === 'strategy' ? <EventStrategy /> : null}
      {tab === 'planner' ? <EventPlanner /> : null}
    </FadeView>
  );

  return (
    <EventCtxProvider value={ctx}>
      <Screen stickyHeaderIndices={showTabs ? [1] : undefined} scrollTop>
        <View>
          <Stack.Screen options={{ title: ev.name }} />
          <EventHeader ev={ev} random={caps.random} stageLine={stageLine} reminder={reminder} favourite={favourite} onFavourite={() => toggleFav(ev.id)} expected={expected} unconfirmed={certainty === 'unconfirmed' && !caps.random} />
          <CycleConfirm />
          {/* The stage row shows on the views that change with the stage. */}
          {tab !== 'strategy' ? <StageNavigator /> : null}
        </View>
        <View>{showTabs ? <View style={{ marginTop: space.sm }}><ContentTabs tabs={caps.tabs} value={tab} onChange={goTab} /></View> : null}</View>
        <View>
          {desktop ? (
            <View style={{ flexDirection: 'row', gap: space.lg, alignItems: 'flex-start' }}>
              <View style={{ flex: 1, minWidth: 0 }}>{body}<EventVerification desktop /></View>
              <View style={{ width: 340, marginTop: space.md }}><EventSidebar tab={tab} /></View>
            </View>
          ) : (
            <>
              {body}
              <EventVerification desktop={false} />
            </>
          )}
        </View>
      </Screen>
    </EventCtxProvider>
  );
}
