import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Bell, BellOff, Calculator, Swords, Coins, Gift, Lightbulb, ScrollText } from 'lucide-react-native';
import type { GameEvent } from '@/types/game';
import { getEvent } from '@/db/repo';
import { cycleDays, eventCurrencies, heroes } from '@/data/seed';
import { palette, space, type } from '@/theme';
import { Badge, Button, Card, Chip, ChipRow, CollapsibleSection, ConfidenceNote, EmptyState, Row, Screen, SectionHeader } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { utcToLocalLabel } from '@/lib/time';
import { cancelEventAlarm, ensurePermission, scheduleAllianceEventAlarm, scheduleEventAlarm } from '@/services/notifications';
import { isAllianceTimed } from '@/lib/allianceTimes';
import { AllianceTimeCard } from '@/components/domain/AllianceTimeCard';
import { AceLordView } from '@/components/domain/AceLordView';
import { PointsPlanner } from '@/components/domain/PointsPlanner';
import { BattleFacts, ColCalc, hasBattleFacts, RePoints } from '@/components/domain/BattleTools';
import { EventHeader } from '@/components/domain/EventHeader';
import { HeroPortrait } from '@/components/domain/HeroPortrait';
import { GameTabs, InfoLines, PointRows } from '@/components/domain/GameUI';
import { FadeView } from '@/components/ui';
import { cleanSourceNotes } from '@/lib/text';

/** Rules shown before "Show all". */

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ev, setEv] = useState<GameEvent | null | undefined>(undefined);
  const [tabState, setTab] = useState<'earn' | 'rewards' | 'rules' | 'info'>('earn');
  const alarmOn = useAppStore((s) => !!s.alarms[String(id)]);
  const setAlarm = useAppStore((s) => s.setAlarm);
  const lead = useAppStore((s) => s.alarmLeadMinutes);
  const allianceTime = useAppStore((s) => s.allianceTimes[String(id)]);
  const aceAnchor = useAppStore((s) => s.aceLordAnchorWeek);
  const rotAnchor = useAppStore((s) => s.rotationAnchorWeek);
  useEffect(() => { getEvent(String(id)).then(setEv).catch(() => setEv(null)); }, [id]);

  if (ev === undefined) return <Screen><Stack.Screen options={{ title: '' }} /></Screen>;
  if (!ev) return <Screen><Stack.Screen options={{ title: 'Not found' }} /><EmptyState title="Event not found" /></Screen>;

  const days = cycleDays.find((c) => c.eventId === ev.id)?.days;
  const currencies = eventCurrencies.filter((c) => c.eventId === ev.id);
  const featured = heroes.filter((h) => ev.featuredHeroes.includes(h.id));

  const toggle = async () => {
    if (!alarmOn) {
      if (!(await ensurePermission())) return;
      if (allianceTime) await scheduleAllianceEventAlarm(ev, allianceTime, lead, { aceLordAnchorWeek: aceAnchor, rotationAnchorWeek: rotAnchor });
      else await scheduleEventAlarm(ev, lead);
    } else await cancelEventAlarm(ev.id);
    setAlarm(ev.id, !alarmOn);
  };

  const isAce = ev.id === 'ace-lord';
  const planner = isAce ? 'AL' as const : ev.id === 'arms-race' ? 'AR' as const  : null;
  // Split the rules like the game's tabs: how to earn points, rewards, and the remaining rules.
  // Explicit rules first: game mechanics, grades and trophy tables belong in Rules, not Rewards.
  const isRuleOnly = (r: string) => /^(phase \d+: [A-Z][a-z]+ (and|can)|groups by|realm grade|trophies (for|when)|endorsement|league grade|registration|sign-up|schedule|battle slots|hold |to take part)/i.test(r);
  const REWARD_WORDS = /\b(rewards?|chests?|diamonds?|shards?|crystals?|essences?|speedups?|potions?|tickets?|cards?|puzzle pieces?|frames?|medallions?|books?|statues?)\b/i;
  // Point tables by their heading ("Daily quests …:", "Day 2 Rune points:") are never rewards, even if they mention speedups.
  const isPointsHead = (r: string) => /^[^:]{0,70}\b(quests?|points?|pts|score)\b[^:]*:/i.test(r) && !/\b(rewards?|realm quests)\b/i.test(r.split(':')[0]!);
  const isReward = (r: string) => !isRuleOnly(r) && !isPointsHead(r) && /\d/.test(r) && (/^[^:]{0,70}\b(rewards?|realm quests|phases?|trophy|spoil)\b[^:]*:/i.test(r) || (REWARD_WORDS.test(r) && /\d[\d,]*\s*(x|×)?\s*[A-Za-z★-]/.test(r)));
  // A points table: its heading mentions points or score, it gives "N points" for an action, or points per stronghold.
  const isEarn = (r: string) => !isReward(r) && !/^(phase \d+: [A-Z]|registration|sign-up|schedule|battle slots|league grade|groups by|realm grade|trophies)/i.test(r) && /\d/.test(r) && (isPointsHead(r) || /^[^:]{0,60}\b(points?|pts|score)\b[^:]*:/i.test(r) || /^day \d[^:]*points/i.test(r) || /\d[\d,]*\s*(points|pts)\b/i.test(r) || /=\s*\d/.test(r) || /first control \d/i.test(r) || /^points \(/i.test(r));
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
    ...(plain.length ? [{ key: 'rules' as const, label: 'Rules' }] : []),
    { key: 'info' as const, label: 'Info' },
  ];
  const tab = tabs.some((t) => t.key === tabState) ? tabState : tabs[0]!.key;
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
                <Button variant={alarmOn ? 'secondary' : 'primary'} icon={alarmOn ? BellOff : Bell} label={alarmOn ? 'Alarm on — tap to cancel' : `Alarm ${lead} min before`} onPress={() => { toggle().catch(() => undefined); }} />
              )}
            </View>
          </>
        ) : null}
        <ConfidenceNote confidence={ev.confidence} />
      </Card>
  );

  return (
    <Screen>
      <Stack.Screen options={{ title: ev.name }} />
      {isAce ? <AceLordView /> : (
        <EventHeader ev={ev} alarmOn={alarmOn} onAlarm={() => { toggle().catch(() => undefined); }}
          alarmLabel={alarmOn ? 'Alarm on, tap to cancel' : `Alarm ${lead} min before`}
          canAlarm={ev.days.length > 0 && !(isAllianceTimed(ev.id) && !allianceTime)} />
      )}
      {isAllianceTimed(ev.id) ? <AllianceTimeCard ev={ev} /> : null}

      {isAce ? null : (
        <>
          <GameTabs tabs={tabs} value={tab} onChange={setTab} />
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
          <SectionHeader title="Daily themes" />
          {days.map((d) => (
            <Card key={d.day} style={{ padding: space.md }}>
              <Row style={{ justifyContent: 'space-between' }}><Text style={type.heading}>Day {d.day} · {d.theme}</Text><Text style={type.caption}>{d.weekday}</Text></Row>
              <View style={{ marginTop: 4 }}><InfoLines lines={d.scoring} panel={false} /></View>
            </Card>
          ))}
        </>
      ) : null}

            {ev.tips.length ? (<CollapsibleSection title="Tips" icon={Lightbulb} initiallyOpen={false}><Card accent={palette.gold}>{ev.tips.map((r, i) => <Row key={i} style={{ alignItems: 'flex-start', marginBottom: 6 }}><Text style={[type.body, { color: palette.gold, width: 14 }]}>•</Text><Text style={[type.body, { flex: 1 }]}>{r}</Text></Row>)}</Card></CollapsibleSection>) : null}

      {currencies.length ? (
        <>
          <CollapsibleSection title="Event currencies" icon={Coins} initiallyOpen={false}>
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
      {ev.name === 'Conquest of Lords' ? <CollapsibleSection title="Point exchange calculator" icon={Calculator} subtitle="Troops needed for an agreed trade" initiallyOpen={false}><ColCalc /></CollapsibleSection> : null}
      {ev.name === 'Realm Expedition' ? <CollapsibleSection title="Kill points calculator" icon={Calculator} subtitle="Foreign troops only" initiallyOpen={false}><RePoints /></CollapsibleSection> : null}
      {planner ? <CollapsibleSection title="Plan my points" icon={Calculator} subtitle="Points from the items you're saving" initiallyOpen={false}><PointsPlanner prefix={planner} /></CollapsibleSection> : null}
      {isAce ? <CollapsibleSection title="Event info & alarm" subtitle="Description, days and times" initiallyOpen={false}>{infoCard}</CollapsibleSection> : null}
    </Screen>
  );
}
