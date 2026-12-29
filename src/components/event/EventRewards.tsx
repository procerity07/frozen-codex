/** Rewards: recorded phase milestones (with an optional score check), then the event's reward tables as before. */
import { Text, View } from 'react-native';
import { Calculator, Gift, Trophy } from 'lucide-react-native';
import { milestoneProgress, progressKey } from '@/lib/eventCapabilities';
import { useAppStore } from '@/store/useAppStore';
import { useState } from 'react';
import { CollapsibleSection, NumberField, ProgressBar } from '@/components/ui';
import { GamePanel, InfoLines, ItemSlot, PointRows } from '@/components/domain/GameUI';
import { palette, space, type } from '@/theme';
import { Heading, Panel, StageContext, TextAction, useEventCtx } from './parts';

const fmt = (n: number) => n.toLocaleString('en-US');

function Milestones() {
  const { caps, selected, now, scores, setScore, goTab } = useEventCtx();
  const saved = useAppStore((s) => s.eventProgress);
  const [confirmClear, setConfirmClear] = useState(false);
  const save = useAppStore((s) => s.setEventProgress);
  if (!caps.milestones || !selected) return null;
  const { phases, exact } = caps.milestones(selected);
  const key = progressKey(caps, now, selected);
  const savedHere = saved?.[key];
  const typed = scores[selected.scoreKey];
  const score = typed ?? savedHere?.score ?? 0;
  const p = milestoneProgress(score, phases);
  const isAce = caps.ev.id === 'ace-lord';
  return (
    <>
      <Heading title={`${selected.label} phase rewards`} icon={Trophy} sub="Reach a phase's points to become eligible for its rewards. Claim them in-game." />
      <StageContext />
      {!exact ? <Text style={[type.caption, { color: palette.warning, marginBottom: space.sm }]}>{isAce ? 'Rewards for this day are not checked in-game yet; showing Day 1.' : 'Thresholds for this day are not checked in-game yet; showing the usual list.'}</Text> : null}

      <Panel>
        <Text style={[type.caption, { color: palette.textSecondary }]}>Your score for {selected.label} (optional)</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm, marginTop: 4 }}>
          <NumberField name="Your score" value={score} onChange={(n) => setScore(selected.scoreKey, n)} width={160} max={1e15} />
          {score > 0 && savedHere?.score !== score ? <TextAction label="Save progress" onPress={() => save(key, score)} /> : null}
          {savedHere && !confirmClear ? <TextAction label="Clear saved" onPress={() => setConfirmClear(true)} /> : null}
          {savedHere && confirmClear ? (
            <>
              <Text style={type.caption}>Remove the saved {fmt(savedHere.score)} points?</Text>
              <TextAction label="Remove" onPress={() => { save(key, null); setScore(selected.scoreKey, 0); setConfirmClear(false); }} />
              <TextAction label="Cancel" onPress={() => setConfirmClear(false)} />
            </>
          ) : null}
        </View>
        {savedHere ? <Text style={[type.caption, { marginTop: 4 }]}>Saved {new Date(savedHere.at).toLocaleString()} for this week's {selected.label} only.</Text> : null}
        {score > 0 ? (
          <View style={{ marginTop: space.sm }} accessible accessibilityLabel={p.next ? `${fmt(p.score)} of ${fmt(p.next.points)} points for phase ${p.next.phase}. ${fmt(p.remaining)} to go.` : 'Every recorded phase reached.'}>
            {p.next ? (
              <>
                <Text style={type.heading}>Next: Phase {p.next.phase}</Text>
                <Text style={[type.body, { fontVariant: ['tabular-nums'] }]}>{fmt(p.score)} / {fmt(p.next.points)} points · <Text style={{ color: palette.gold }}>{fmt(p.remaining)} to go</Text></Text>
                <View style={{ marginTop: 6 }}><ProgressBar ratio={p.ratio} color={palette.gold} /></View>
              </>
            ) : <Text style={[type.heading, { color: palette.success }]}>Every recorded phase reached</Text>}
            <Text style={[type.caption, { marginTop: 4 }]}>{p.reached.length} of {phases.length} phases reached{p.unknown ? ` (${p.unknown} not recorded yet)` : ''}. Reaching a phase doesn't mean its reward was claimed.</Text>
            {p.next && caps.tabs.includes('planner') ? <View style={{ flexDirection: 'row', marginTop: space.sm }}><TextAction label="Plan the remaining points" icon={Calculator} primary onPress={() => goTab('planner')} /></View> : null}
          </View>
        ) : null}
      </Panel>

      <View style={{ marginTop: space.sm, gap: space.sm }}>
        {phases.map((ph) => {
          const reached = ph.points > 0 && p.score >= ph.points;
          return (
            <GamePanel key={ph.phase} title={`Phase ${ph.phase}${reached ? ' · reached' : ''}`} highlight={ph.points ? `${fmt(ph.points)} points` : 'Not recorded yet'}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {!ph.reward ? <Text style={type.caption}>Not recorded yet. A screenshot of this phase would fill it in.</Text> : null}
                {(ph.reward ? ph.reward.split(/,\s+(?![^()]*\))/) : []).map((r, i) => <ItemSlot key={`${i}-${r}`} label={r.trim()} />)}
              </View>
            </GamePanel>
          );
        })}
      </View>
    </>
  );
}

export function EventRewards() {
  const { caps, selected } = useEventCtx();
  const ev = caps.ev;
  const groups = ev.rewardGroups ?? [];
  // Rank tables listed with a day (Ace Lord) are shown here, apart from the guaranteed phase rewards.
  const rankLines = (selected?.rewardLines ?? []).filter((l) => !(caps.milestones && /^Phases/i.test(l)));
  return (
    <View>
      <Milestones />
      {groups.length || caps.rewardRules.length || ev.rewards?.length || rankLines.length ? (
        <Heading title={caps.milestones ? 'Rank and other rewards' : 'Rewards'} icon={Gift} sub={caps.milestones ? 'Rank rewards depend on how others score; nothing here predicts a rank.' : undefined} />
      ) : null}
      {rankLines.length ? <View style={{ marginBottom: space.sm }}><Text style={[type.caption, { color: palette.gold, fontWeight: '700', marginBottom: 4 }]}>{selected!.label}</Text><InfoLines lines={rankLines} panel={false} /></View> : null}
      {groups.length ? groups.map((g) => (
        <CollapsibleSection key={g.title} title={g.title} subtitle={g.summary} initiallyOpen={false}>
          <InfoLines lines={g.lines} panel={false} />
        </CollapsibleSection>
      )) : null}
      {caps.rewardRules.length ? <InfoLines lines={caps.rewardRules} /> : !groups.length && ev.rewards?.length ? <PointRows rows={ev.rewards.map((r) => ({ label: r }))} /> : null}
    </View>
  );
}
