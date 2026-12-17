/** Desktop side column and the shared "Data sources and verification" section. */
import { Text, View } from 'react-native';
import { Calculator, Clock, Coins, Gift, ShieldCheck } from 'lucide-react-native';
import { CodexAsk } from '@/components/domain/BuildTheCodex';
import { ReportMistake } from '@/components/domain/FeedbackCard';
import { RelatedGuides } from '@/components/library/RelatedGuides';
import { CollapsibleSection } from '@/components/ui';
import { localStamp, utcStamp } from '@/lib/eventStatus';
import type { EventTab } from '@/lib/eventCapabilities';
import { palette, space, type } from '@/theme';
import { Panel, TextAction, useEventCtx } from './parts';
import { CurrentObjective } from './EventOverview';

export function EventSidebar({ tab }: { tab: EventTab }) {
  const { caps, run, goTab } = useEventCtx();
  const expiring = caps.currencies.filter((c) => c.expires);
  return (
    <View style={{ gap: space.md }}>
      {tab !== 'overview' ? <CurrentObjective compact /> : null}
      {run ? (
        <Panel>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Clock size={14} color={palette.gold} />
            <Text style={[type.caption, { color: palette.gold, fontWeight: '800', letterSpacing: 0.8 }]}>{run.status === 'live' ? 'NEXT DEADLINE' : 'NEXT START'}</Text>
          </View>
          <Text style={[type.body, { marginTop: 4, fontWeight: '700', fontSize: 17 }]}>{localStamp(run.status === 'live' ? run.end : run.start)} <Text style={type.caption}>your time</Text></Text>
          <Text style={type.caption}>{utcStamp(run.status === 'live' ? run.end : run.start)}{caps.ev.confidence === 'estimate' ? ' · estimated' : ''}</Text>
        </Panel>
      ) : null}
      {(caps.tabs.includes('planner') && tab !== 'planner') || (caps.tabs.includes('rewards') && tab !== 'rewards') ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {caps.tabs.includes('planner') && tab !== 'planner' ? <TextAction label="Open the planner" icon={Calculator} primary onPress={() => goTab('planner')} /> : null}
          {caps.tabs.includes('rewards') && tab !== 'rewards' ? <TextAction label="View rewards" icon={Gift} onPress={() => goTab('rewards')} /> : null}
        </View>
      ) : null}
      {expiring.length ? (
        <Panel accent={palette.danger}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Coins size={14} color={palette.danger} />
            <Text style={[type.caption, { color: palette.danger, fontWeight: '800', letterSpacing: 0.8 }]}>SPEND BEFORE IT ENDS</Text>
          </View>
          {expiring.map((c) => <Text key={c.id} style={[type.body, { marginTop: 4 }]}>{c.name}</Text>)}
        </Panel>
      ) : null}
      <RelatedGuides eventId={caps.ev.id} title="Community guides" />
      <CodexAsk records={[`event:${caps.ev.id}`]} />
    </View>
  );
}

const CONF: Record<string, string> = {
  verified: 'Checked against the game.',
  community: 'From community sources (wiki, players, guides). Not every value has been checked in-game.',
  estimate: 'Estimated. Times and values may be off until someone confirms them.',
};

export function EventVerification({ desktop }: { desktop: boolean }) {
  const { caps, selected } = useEventCtx();
  const ev = caps.ev;
  const ms = caps.milestones && selected ? caps.milestones(selected) : null;
  const gaps: string[] = [];
  if (ms && !ms.exact) gaps.push(`${selected!.label} phase rewards haven't been checked in-game.`);
  if (ms && ms.phases.some((p) => !p.points)) gaps.push(`Some ${selected!.label} phase thresholds are not recorded.`);
  if (!caps.random && !ev.days?.length && !ev.window) gaps.push('No schedule is recorded for this event.');
  return (
    <View style={{ marginTop: space.lg }}>
      {gaps.length ? (
        <Panel accent={palette.warning} style={{ marginBottom: space.sm }}>
          <Text style={[type.caption, { color: palette.warning, fontWeight: '800', letterSpacing: 0.8 }]}>HELP COMPLETE THIS EVENT</Text>
          {gaps.map((g) => <Text key={g} style={[type.body, { marginTop: 4 }]}>{g}</Text>)}
          <Text style={[type.caption, { marginTop: 4 }]}>A screenshot of the in-game screen helps. Use "Report a mistake" below; nothing is sent unless you send it.</Text>
        </Panel>
      ) : null}
      <CollapsibleSection id="event.sources" title="Data sources and verification" icon={ShieldCheck} subtitle={ev.confidence === 'verified' ? 'Verified' : ev.confidence === 'community' ? 'Community-sourced' : 'Estimated'} initiallyOpen={false}>
        <Text style={type.body}>{CONF[ev.confidence] ?? ''}</Text>
        <Text style={[type.caption, { marginTop: space.sm }]}>Lines marked "in-game" were read from the game screen. Community guides are their authors' views, not confirmed mechanics.</Text>
        {!desktop ? <CodexAsk records={[`event:${ev.id}`]} /> : null}
      </CollapsibleSection>
      <ReportMistake subject={`Event: ${ev.name}${selected ? ` (${selected.label})` : ''}`} />
    </View>
  );
}
