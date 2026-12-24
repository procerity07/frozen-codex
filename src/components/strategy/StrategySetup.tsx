/**
 * Personal Strategy setup in three steps: play style, what to protect, and the daily briefing. Nothing becomes
 * active until Finish. "Use recommended settings" fills the rest from what the profile already holds, after the
 * player has picked their own play style, and shows what it will do first.
 */
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, ProgressBar, Row } from '@/components/ui';
import { palette, space, type } from '@/theme';
import { useShallow } from 'zustand/react/shallow';
import { useAppStore } from '@/store/useAppStore';
import { CATEGORY_LABEL } from '@/lib/strategy/catalog';
import { categorySummary, headline, isCategoryProtected, planSummary, protectMeaning, recommended, setCategoryProtection, SETUP_CATEGORIES } from '@/lib/strategy/summary';
import type { StrategySettings } from '@/lib/strategy/types';
import { CheckRow, confirmAsk, DetailPicker, NotificationsEditor, TroopEditor, useStrategy, PlayStyleEditor } from './editors';
import { Fold, ModeBadge } from './DailyBriefing';
import { useBriefing } from './useStrategy';

const STEPS = ['Your play style', 'What to protect', 'Your daily briefing'];

export function StrategySetup({ onDone }: { onDone: () => void }) {
  const [s, set] = useStrategy();
  const [step, setStep] = useState(0);
  // A first-time setup doesn't choose an event strategy for the player: they must pick one.
  const [picked, setPicked] = useState(s.configured);
  const [quick, setQuick] = useState(false);
  const raw = useAppStore(useShallow((x) => ({ troop: x.troopFocus, cycleConfirmed: !!x.cycleConfirmed, tracked: Object.keys(x.bagInventory ?? {}).sort().join(','), goals: (x.keepGoals ?? []).length })));
  const facts = useMemo(() => ({ troop: raw.troop, cycleConfirmed: raw.cycleConfirmed, trackedItems: raw.tracked ? raw.tracked.split(',') : [], goals: raw.goals }), [raw.troop, raw.cycleConfirmed, raw.tracked, raw.goals]);
  const rec = useMemo(() => recommended(s, facts), [s, facts]);
  const finish = (patch: Partial<StrategySettings> = {}) => { set({ ...patch, configured: true, setAt: Date.now() }); onDone(); };
  const canQuick = facts.troop !== 'All' || facts.trackedItems.length > 0 || facts.cycleConfirmed || facts.goals > 0;
  return (
    <View style={{ marginTop: space.md }}>
      <Text style={type.caption}>Step {step + 1} of {STEPS.length} · {STEPS[step]}</Text>
      <ProgressBar ratio={(step + 1) / STEPS.length} />
      <View style={{ marginTop: space.md }}>
        {step === 0 ? (
          <>
            <Text style={type.heading}>What do you want to focus on?</Text>
            <Card style={{ paddingTop: 0 }}><PlayStyleEditor picked={picked} onPick={() => setPicked(true)} /></Card>
            <TroopLine />
            {canQuick && picked ? (
              <Card>
                {!quick ? (
                  <>
                    <Text style={type.body}>In a hurry?</Text>
                    <Text style={type.caption}>Fill in the rest from what your profile already has. You'll see what changes first.</Text>
                    <View style={{ marginTop: space.sm, alignSelf: 'flex-start' }}><Button compact variant="secondary" label="Use recommended settings" onPress={() => setQuick(true)} /></View>
                  </>
                ) : (
                  <>
                    <Text style={type.body}>This will set:</Text>
                    {rec.lines.map((l) => <Text key={l} style={[type.caption, { marginTop: 2 }]}>• {l}</Text>)}
                    <Row style={{ marginTop: space.sm, flexWrap: 'wrap' }}>
                      <Button compact label="Apply and finish" onPress={() => finish(rec.patch)} />
                      <Button compact variant="ghost" label="Cancel" onPress={() => setQuick(false)} />
                    </Row>
                  </>
                )}
              </Card>
            ) : null}
          </>
        ) : null}
        {step === 1 ? <ProtectStep /> : null}
        {step === 2 ? <BriefingStep /> : null}
      </View>
      <Row style={{ marginTop: space.lg, flexWrap: 'wrap' }}>
        {step > 0 ? <Button label="Back" variant="secondary" onPress={() => setStep(step - 1)} /> : null}
        {step < STEPS.length - 1 ? <Button label="Next" disabled={!picked} onPress={() => setStep(step + 1)} /> : <Button label="Finish" onPress={() => finish()} />}
        <Button label={s.configured ? 'Close' : 'Set up later'} variant="ghost" onPress={() => (s.configured ? onDone() : router.back())} />
      </Row>
      {!picked ? <Text style={[type.caption, { marginTop: space.xs }]}>Pick a focus to continue.</Text> : null}
    </View>
  );
}

/** The profile's troop type, shown once; change it here without entering it again. */
function TroopLine() {
  const troop = useAppStore((x) => x.troopFocus);
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <Text style={[type.body, { flexShrink: 1 }]}>Troop type: <Text style={{ fontWeight: '700' }}>{troop === 'All' ? 'no preference' : troop}</Text>{troop !== 'All' ? <Text style={type.caption}> (from your profile)</Text> : null}</Text>
        <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" hitSlop={8}><Text style={[type.caption, { color: palette.cyan }]}>{open ? 'Done' : 'Change'}</Text></Pressable>
      </Row>
      {open ? <View style={{ marginTop: space.sm }}><TroopEditor /></View> : null}
    </Card>
  );
}

function ProtectStep() {
  const [s, set] = useStrategy();
  const reserve = s.reserves.speedUniversal;
  const toggle = (c: (typeof SETUP_CATEGORIES)[number]) => {
    const on = !isCategoryProtected(s, c);
    const r = setCategoryProtection(s, c, on, s.preset);
    if (r.next) { set({ categoryRules: r.next.categoryRules }); return; }
    confirmAsk(`Change your ${CATEGORY_LABEL[c]} rule?`, `${CATEGORY_LABEL[c]} is set to "${r.replaces}". Replace it with protection?`, () => {
      const f = setCategoryProtection(s, c, true, s.preset, true);
      if (f.next) set({ categoryRules: f.next.categoryRules });
    });
  };
  return (
    <View>
      <Text style={type.heading}>What do you want to protect?</Text>
      <Text style={type.caption}>{protectMeaning(s.preset)} You don't need to enter amounts.</Text>
      <Card style={{ paddingTop: 0 }}>
        {SETUP_CATEGORIES.map((c) => {
          const on = isCategoryProtected(s, c);
          const sum = categorySummary(s, c);
          return <CheckRow key={c} label={CATEGORY_LABEL[c]} help={sum !== 'Following my strategy' ? sum : undefined} checked={on} onPress={() => toggle(c)} />;
        })}
      </Card>
      <Card style={{ paddingTop: 0, paddingBottom: 0 }}>
        <Fold title="Advanced (optional)" hint="Amounts to keep, never-spend rules and single items">
          <Text style={type.caption}>Always keep some Universal Speedups for emergencies? {reserve?.qty ? `Now: ${reserve.qty} ${reserve.unit}.` : ''}</Text>
          <Row style={{ flexWrap: 'wrap', marginTop: space.xs }}>
            {[0, 1, 3, 7].map((d) => <Button key={d} compact variant={(reserve?.qty ?? 0) === d && (d === 0 || reserve?.unit === 'days') ? 'primary' : 'secondary'} label={d ? `${d} day${d === 1 ? '' : 's'}` : 'None'} onPress={() => { const next = { ...s.reserves }; if (d) next.speedUniversal = { qty: d, unit: 'days' }; else delete next.speedUniversal; set({ reserves: next }); }} />)}
          </Row>
          <Text style={[type.caption, { marginTop: space.xs }]}>Single items, never-spend rules, other amounts and event limits are in My plan → Resources after setup.</Text>
        </Fold>
      </Card>
    </View>
  );
}

function BriefingStep() {
  const preview = useMemo(() => ({ configured: true }), []);
  const { view, briefing } = useBriefing(preview);
  const sum = planSummary(view, briefing);
  return (
    <View>
      <Text style={type.heading}>How much should your briefing show?</Text>
      <Card style={{ paddingTop: 0 }}><DetailPicker /></Card>
      <Card>
        <Text style={type.body}>Notification (optional)</Text>
        <NotificationsEditor only={['briefing']} />
        <Text style={[type.caption, { marginTop: 2 }]}>More notifications, quiet hours and your usual times are in Settings.</Text>
      </Card>
      <Text style={[type.caption, { marginTop: space.md, fontWeight: '700' }]}>PREVIEW · FROM TODAY'S DATA</Text>
      <Card>
        <ModeBadge mode={view.mode} label={headline(view)} />
        <Text style={[type.caption, { marginTop: space.xs }]}><Text style={{ color: palette.success, fontWeight: '700' }}>USE TODAY </Text>{view.mode === 'saving' || view.mode === 'protected' ? 'Nothing to spend: your items are being saved.' : sum.use ?? 'Nothing scores for your plan today.'}</Text>
        {sum.save ? <Text style={type.caption}><Text style={{ color: palette.gold, fontWeight: '700' }}>SAVE </Text>{sum.save}</Text> : null}
        {sum.prepare ? <Text style={type.caption}><Text style={{ color: '#A78BFA', fontWeight: '700' }}>PREPARE </Text>{sum.prepare}</Text> : null}
      </Card>
    </View>
  );
}
