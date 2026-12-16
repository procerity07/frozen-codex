import { CodexAsk } from '@/components/domain/BuildTheCodex';
import { RelatedGuides } from '@/components/library/RelatedGuides';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Bell, BellOff, Calculator, ChevronDown, Swords, Coins, Gift, Lightbulb, ScrollText } from 'lucide-react-native';
import type { GameEvent } from '@/types/game';
import { getEvent } from '@/db/repo';
import { cycleDays, eventCurrencies, heroes } from '@/data/seed';
import { palette, space, type } from '@/theme';
import { Badge, Button, Card, Chip, ChipRow, CollapsibleSection, ConfidenceNote, EmptyState, ModeTabs, Row, Screen, SectionHeader, type DetailMode , useDetailMode, DetailModeContext } from '@/components/ui';
import { toggleEventAlarm } from '@/services/eventAlarms';
import { useDataVersion } from '@/store/useLiveData';
import { useAppStore } from '@/store/useAppStore';
import { utcToLocalLabel } from '@/lib/time';
import { cancelEventAlarm, ensurePermission, scheduleAllianceEventAlarm, scheduleEventAlarm } from '@/services/notifications';
import { isAllianceTimed } from '@/lib/allianceTimes';
import { AllianceTimeCard } from '@/components/domain/AllianceTimeCard';
import { isEarnLine, isRewardLine, isRuleOnlyLine } from '@/lib/eventSections';
import { RealmCards } from '@/components/domain/RealmCards';
import { ReportMistake } from '@/components/domain/FeedbackCard';
import { AceLordView } from '@/components/domain/AceLordView';
import { PointsPlanner } from '@/components/domain/PointsPlanner';
import { BattleFacts, ColCalc, hasBattleFacts, RePoints } from '@/components/domain/BattleTools';
import { EventHeader } from '@/components/domain/EventHeader';
import { useDesktop } from '@/lib/layout';
import { HeroPortrait } from '@/components/domain/HeroPortrait';
import { GameTabs, InfoLines, PointRows } from '@/components/domain/GameUI';
import { FadeView } from '@/components/ui';
import { cleanSourceNotes } from '@/lib/text';
import { todayEventRows } from '@/lib/todayEvents';
import { useNow } from '@/store/useNow';
import { EventPrepCard } from '@/components/domain/EventPrepCard';
import { eventPrep } from '@/lib/eventPrep';

/** Rules shown before "Show all". */

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ev, setEv] = useState<GameEvent | null | undefined>(undefined);
  const [calcOpen, setCalcOpen] = useState(false);
  const [tabState, setTab] = useState<'earn' | 'rewards' | 'rules' | 'info'>('earn');
  // Essential shows what to do today; Advanced adds scoring tables, rewards, rules and event info.
  const [mode, setMode] = useDetailMode();
  const now = useNow(30_000);
  const allianceTimes = useAppStore((s) => s.allianceTimes);
  const adv = mode === 'advanced';
  const alarmOn = useAppStore((s) => !!s.alarms[String(id)]);
  const setAlarm = useAppStore((s) => s.setAlarm);
  const lead = useAppStore((s) => s.alarmLeadMinutes);
  const allianceTime = useAppStore((s) => s.allianceTimes[String(id)]);
  const aceAnchor = useAppStore((s) => s.aceLordAnchorWeek);
  const rotAnchor = useAppStore((s) => s.rotationAnchorWeek);
  const dataVersion = useDataVersion();
  const desktop = useDesktop();
  useEffect(() => { getEvent(String(id)).then(setEv).catch(() => setEv(null)); }, [id, dataVersion]);

  if (ev === undefined) return <Screen><Stack.Screen options={{ title: '' }} /></Screen>;
  if (!ev) return <Screen><Stack.Screen options={{ title: 'Not found' }} /><EmptyState title="Event not found" /></Screen>;

  const days = cycleDays.find((c) => c.eventId === ev.id)?.days;
  const currencies = eventCurrencies.filter((c) => c.eventId === ev.id);
  const featured = heroes.filter((h) => ev.featuredHeroes.includes(h.id));

  const toggle = () => toggleEventAlarm(ev, !alarmOn);


  const isAce = ev.id === 'ace-lord';
  const planner = isAce ? 'AL' as const : ev.id === 'arms-race' ? 'AR' as const  : null;
  // Split the rules like the game's tabs: how to earn points, rewards, and the remaining rules.
  const isRuleOnly = isRuleOnlyLine; const isReward = isRewardLine; const isEarn = isEarnLine;
  // Rank rewards (top %, rank 1–3, daily/total/personal rank) are left out: only normal rewards are shown.
  // Only the top-% rank tables (e.g. Top 1% / Top 5% …) are left out; personal and alliance rank rewards stay.
  // Top-% rank tables are hidden, except Arms Race: its rank rewards are the only source of the Ace Hero cards.
  const isRankReward = (r: string) => ev.id !== 'arms-race' && /top \d+(\.\d+)?%/i.test(r);
  const rules = ev.rules.map(cleanSourceNotes).filter((r) => !isRankReward(r));
  const earn = rules.filter(isEarn);
  const rewardRules = rules.filter(isReward);
  const plain = rules.filter((r) => !isEarn(r) && !isReward(r));
  const tabs = [
    ...(earn.length ? [{ key: 'earn' as const, label: 'Points' }] : []),
    ...(ev.rewardGroups?.length || rewardRules.length || ev.rewards.length ? [{ key: 'rewards' as const, label: 'Rewards' }] : []),
    ...(plain.length ? [{ key: 'rules' as const, label: 'Full rules' }] : []),
    { key: 'info' as const, label: 'Info' },
  ];
  const tab = tabs.some((t) => t.key === tabState) ? tabState : tabs[0]!.key;
  // Guide block: what's live now, what to do, what to save, and a way to the calculator.
  // Same start/end times (and alliance time) as the header countdown, so the two never disagree.
  const run = todayEventRows([ev], now, { aceLordAnchorWeek: aceAnchor, rotationAnchorWeek: rotAnchor }, allianceTimes)[0];
  const liveNow = run?.status === 'live';
  const todayRun = !!run;
  const status = !run && !ev.window && !ev.days.length ? { label: 'SCHEDULE NOT KNOWN', color: palette.warning }
    : !run ? { label: 'NOT RUNNING TODAY', color: palette.textMuted }
    : run.status === 'live' ? { label: 'LIVE NOW', color: palette.success }
    : run.status === 'upcoming' ? { label: `UPCOMING · STARTS ${String(run.start.getHours()).padStart(2, '0')}:${String(run.start.getMinutes()).padStart(2, '0')} YOUR TIME`, color: palette.cyan }
    : { label: 'ENDED FOR TODAY', color: palette.textMuted };
  const wd = now.toLocaleDateString('en-GB', { weekday: 'short', timeZone: 'UTC' });
  const todayStage = todayRun ? days?.find((d) => d.weekday === wd) : undefined;
  const nextStages = days ? days.filter((d) => d !== todayStage) : [];
  const prep = eventPrep(now, aceAnchor);
  const showPrep = prep.eventId === ev.id && todayRun && run?.status !== 'ended';
  const hasCalc = !!planner || ev.name === 'Conquest of Lords' || ev.name === 'Realm Expedition';
  const saveLines = currencies.map((c) => `${c.name}: ${c.guidance}`);
  const guide = isAce ? null : (
    <View style={{ gap: space.sm, marginTop: space.sm }}>
      <Card accent={liveNow ? palette.success : palette.border} style={{ padding: space.md }}>
        <Text style={[type.caption, { color: status.color, fontWeight: '700' }]}>{status.label}</Text>
        {todayStage ? (
          <>
            <Text style={[type.heading, { marginTop: 2 }]}>Day {todayStage.day} · {todayStage.theme}</Text>
            <View style={{ marginTop: 4 }}><InfoLines lines={todayStage.scoring} panel={false} /></View>
          </>
        ) : <Text style={[type.body, { marginTop: 2 }]}>{liveNow ? ev.summary : ev.cadence}</Text>}
      </Card>
      {showPrep || ev.tips.length ? (
        <Card style={{ padding: space.md }}>
          <Text style={type.heading}>What should I do?</Text>
          {ev.tips.slice(0, 2).map((r, i) => <Row key={i} style={{ alignItems: 'flex-start', marginTop: 4 }}><Text style={[type.body, { color: palette.gold, width: 14 }]}>•</Text><Text style={[type.body, { flex: 1 }]}>{r}</Text></Row>)}
        </Card>
      ) : null}
      {showPrep ? <EventPrepCard now={now} inline /> : null}
      {saveLines.length ? (
        <Card style={{ padding: space.md }}>
          <Text style={type.heading}>What should I save?</Text>
          {saveLines.map((r, i) => <Text key={i} style={[type.body, { marginTop: 4 }]}>{r}</Text>)}
        </Card>
      ) : null}
      {hasCalc ? (
        <Card style={{ padding: space.md }}>
          <Text style={type.heading}>How many points can I earn?</Text>
          {ev.name === 'Conquest of Lords' ? <CollapsibleSection title="Conquest points calculator" open={calcOpen} onOpenChange={setCalcOpen} icon={Calculator} subtitle="Troops needed for an agreed trade" initiallyOpen={false}><ColCalc /></CollapsibleSection> : null}
          {ev.name === 'Realm Expedition' ? <CollapsibleSection title="Kill points calculator" open={calcOpen} onOpenChange={setCalcOpen} icon={Calculator} subtitle="Foreign troops only" initiallyOpen={false}><RePoints /></CollapsibleSection> : null}
          {planner ? <CollapsibleSection title="Plan my points" open={calcOpen} onOpenChange={setCalcOpen} icon={Calculator} subtitle="Points from the items you're saving" initiallyOpen={false}><PointsPlanner prefix={planner} /></CollapsibleSection> : null}
        </Card>
      ) : null}
    </View>
  );
  const infoCard = (
      <Card>
        <Row style={{ flexWrap: 'wrap' }}>
          <Badge label={ev.category} color={palette.cyan} />
          <Badge label={ev.cycleWeek === 'Both' ? 'Every week' : ev.cycleWeek === 'Random' ? 'Random' : `${ev.cycleWeek} Week`} color={palette.gold} />
          {ev.rotationWeek ? <Badge label={`Rotation wk ${ev.rotationWeek}`} /> : null}
        </Row>
        <Text style={[type.body, { marginTop: space.md }]}>{ev.summary}</Text>
        <Text style={[type.caption, { marginTop: space.sm }]}>{ev.cadence}</Text>
        {ev.rewards.length ? <Text style={[type.caption, { marginTop: 4, color: palette.gold }]}>{`Rewards: ${ev.rewards.slice(0, 3).join(' · ')}${ev.rewards.length > 3 ? ' …' : ''}`}</Text> : null}
        {ev.days.length ? (
          <>
            <View style={{ marginTop: space.md, gap: 4 }}>
              {isAllianceTimed(ev.id) ? (
                <Text style={type.body}>{ev.days.join(', ')} · time set by your alliance</Text>
              ) : ev.days.map((d) => (
                <Row key={d} style={{ justifyContent: 'space-between' }}>
                  <Text style={type.body}>{d} {ev.startUtc} UTC</Text>
                  <Text style={type.numberSmall}>Local {utcToLocalLabel(d, ev.startUtc)}</Text>
                </Row>
              ))}
            </View>
            <View style={{ marginTop: space.md }}>
              {isAllianceTimed(ev.id) && !allianceTime ? (
                <Text style={type.caption}>Set your alliance's time below to turn on an alarm.</Text>
              ) : (
                <><Button variant={alarmOn ? 'secondary' : 'primary'} icon={alarmOn ? BellOff : Bell} label={alarmOn ? 'Alarm on — tap to cancel' : `Alarm ${lead} min before`} onPress={() => { toggle().catch(() => undefined); }} />
                {ev.name === 'Royal Arms Race' ? <Text style={[type.caption, { marginTop: 4 }]}>One alarm a day, before the first window (00:00 UTC). The 08:00 and 16:00 windows don't get their own alarm.</Text> : null}</>
              )}
            </View>
          </>
        ) : null}
        <ConfidenceNote confidence={ev.confidence} />
      </Card>
  );

  return (
    <DetailModeContext.Provider value={mode}>
    <Screen stickyHeaderIndices={isAce ? undefined : [1]} scrollTop>
      <View>
      <Stack.Screen options={{ title: ev.name }} />
      {isAce ? <><EventHeader ev={ev} sceneOnly /><AceLordView /><RealmCards kind="ace-lord" /></> : (
        <EventHeader ev={ev} alarmOn={alarmOn} onAlarm={() => { toggle().catch(() => undefined); }}
          alarmLabel={alarmOn ? 'Alarm on, tap to cancel' : `Alarm ${lead} min before`}
          canAlarm={ev.days.length > 0 && !(isAllianceTimed(ev.id) && !allianceTime)} />
      )}
      <View style={desktop ? { flexDirection: 'row', gap: space.lg, alignItems: 'flex-start' } : undefined}>
      <View style={desktop ? { flex: 1, minWidth: 0 } : undefined}>
      {isAllianceTimed(ev.id) ? <AllianceTimeCard ev={ev} /> : null}
      {ev.id === 'arms-race' ? <RealmCards kind="arms-race" /> : null}
      <View style={{ marginTop: space.sm }}><ModeTabs mode={mode} onChange={setMode} /></View>
      {guide}
      {!adv && !isAce ? <ConfidenceNote confidence={ev.confidence} /> : null}
      </View>
      {desktop ? (
        <View style={{ width: 340, marginTop: space.sm }}>
          <RelatedGuides eventId={ev.id} title="Guides in The Codex Library" />
          <CodexAsk records={[`event:${ev.id}`]} />
        </View>
      ) : null}
      </View>
      </View>
      {isAce ? <View /> : adv ? <View style={{ backgroundColor: palette.bg, paddingTop: 4, paddingBottom: 2 }}><GameTabs tabs={tabs} value={tab} onChange={setTab} /></View> : (
        <Pressable accessibilityRole="button" onPress={() => setMode('advanced')} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.sm, paddingHorizontal: 4 }}>
          <Text style={[type.body, { color: palette.cyan }]}>Advanced event planning: points, rewards, full rules</Text>
          <ChevronDown size={18} color={palette.cyan} />
        </Pressable>
      )}
      <View>
      {isAce || !adv ? null : (
        <>
          {tab === 'earn' ? (<FadeView key="earn">
            <View style={{ marginTop: space.sm }}><InfoLines lines={earn} panel={false} />
            </View></FadeView>
          ) : null}
          {tab === 'rewards' ? (<FadeView key="rewards">
            <View>
              {ev.rewardGroups?.length ? ev.rewardGroups.map((g) => (
                <CollapsibleSection key={g.title} title={g.title} subtitle={g.summary} initiallyOpen={false}>
                  <InfoLines lines={g.lines} panel={false} />
                </CollapsibleSection>
              )) : rewardRules.length ? <InfoLines lines={rewardRules} /> : <PointRows rows={ev.rewards.map((r) => ({ label: r }))} />}
            </View></FadeView>
          ) : null}
          {tab === 'rules' ? (<FadeView key="rules">
            <View style={{ marginTop: space.sm }}>
              <InfoLines lines={plain} panel={false} />
            </View></FadeView>
          ) : null}
          {tab === 'info' ? (<FadeView key="info">
            <View>
              {infoCard}

      {days && !isAce ? (
        <>
          <CollapsibleSection title="Upcoming stages" subtitle="Every day's theme and scoring" advanced>
          {nextStages.map((d) => (
            <Card key={d.day} style={{ padding: space.md }}>
              <Row style={{ justifyContent: 'space-between' }}><Text style={type.heading}>Day {d.day} · {d.theme}</Text><Text style={type.caption}>{d.weekday}</Text></Row>
              <View style={{ marginTop: 4 }}><InfoLines lines={d.scoring} panel={false} /></View>
            </Card>
          ))}
          </CollapsibleSection>
        </>
      ) : null}

            {ev.tips.length ? (<CollapsibleSection title="Tips" icon={Lightbulb} initiallyOpen={false}><Card accent={palette.gold}>{ev.tips.map((r, i) => <Row key={i} style={{ alignItems: 'flex-start', marginBottom: 6 }}><Text style={[type.body, { color: palette.gold, width: 14 }]}>•</Text><Text style={[type.body, { flex: 1 }]}>{r}</Text></Row>)}</Card></CollapsibleSection>) : null}

      {currencies.length ? (
        <>
          <CollapsibleSection title="Event currencies" icon={Coins} advanced>
          {currencies.map((c) => (
            <Card key={c.id} style={{ padding: space.md }} accent={c.expires ? palette.danger : palette.success}>
              <Row style={{ justifyContent: 'space-between' }}><Text style={type.heading}>{c.name}</Text><Badge label={c.expires ? 'Expires' : 'Keeps'} color={c.expires ? palette.danger : palette.success} /></Row>
              <Text style={type.bodySecondary}>{c.guidance}</Text>
            </Card>
          ))}
          </CollapsibleSection>
        </>
      ) : null}

      {featured.length ? (
        <>
          <SectionHeader title="Featured heroes" />
          <ChipRow>{featured.map((h) => <Chip key={h.id} label={h.name} leading={<HeroPortrait hero={h} size={22} />} onPress={() => router.push(`/hero/${h.id}`)} />)}</ChipRow>
        </>
      ) : null}
            </View></FadeView>
          ) : null}
        </>
      )}
      {hasBattleFacts(ev.name) ? <CollapsibleSection title="Battle guide" icon={Swords} subtitle="Key facts at a glance" initiallyOpen={false}><BattleFacts name={ev.name} /></CollapsibleSection> : null}
      {isAce && !adv ? (
        <Pressable accessibilityRole="button" onPress={() => setMode('advanced')} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: space.sm, paddingHorizontal: 4 }}>
          <Text style={[type.body, { color: palette.cyan }]}>Show rules and event info</Text>
          <ChevronDown size={18} color={palette.cyan} />
        </Pressable>
      ) : null}
      {isAce && adv && plain.length ? <CollapsibleSection title="Rules" icon={ScrollText} subtitle="How the event works"><InfoLines lines={plain} panel={false} /></CollapsibleSection> : null}
      {isAce && adv ? <CollapsibleSection title="Event info & alarm" subtitle="Description, days and times" initiallyOpen={false}>{infoCard}</CollapsibleSection> : null}
      {desktop ? null : <RelatedGuides eventId={ev.id} title="Guides in The Codex Library" />}
      {desktop ? null : <CodexAsk records={[`event:${ev.id}`]} />}
      <ReportMistake subject={`Event: ${ev.name}`} />
      </View>
    </Screen>
    </DetailModeContext.Provider>
  );
}
