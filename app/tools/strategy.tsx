/**
 * Personal Strategy: the player's own saving and spending plan (per profile), in three sections: Overview,
 * My plan and Settings. Old tab links (strategy, items, readiness, briefing, rules) open the matching section.
 * A three-step setup runs only when the player asks for it.
 */
import { perProfile } from '@/components/perProfile';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams, type Href } from 'expo-router';
import { TriangleAlert } from 'lucide-react-native';
import { Button, Card, Chip, ChipRow, Screen } from '@/components/ui';
import { palette, space, type } from '@/theme';
import { useNow } from '@/store/useNow';
import { PRIORITY_LABEL } from '@/lib/strategy/types';
import { CYCLE_NAME, participation } from '@/lib/strategy/engine';
import { headline, nextLine, styleLabel, overallState, planSummary, READY_LABEL, tabFor, type MainTab } from '@/lib/strategy/summary';
import { useBriefing } from '@/components/strategy/useStrategy';
import { Fold, ModeBadge, MODE_COLOR } from '@/components/strategy/DailyBriefing';
import { StrategySetup } from '@/components/strategy/StrategySetup';
import {
  ActiveOverrides, AutomationEditor, BriefingTimes, DetailPicker, DurationsEditor, EventEditor, NotificationsEditor, OverrideEditor, PlayStyleEditor, PriorityEditor,
  ProtectionShortcuts, ReadinessPanel, ResourcesEditor, TroopEditor, useReadiness, useStrategy,
} from '@/components/strategy/editors';
import { useAppStore } from '@/store/useAppStore';

const TABS: MainTab[] = ['overview', 'plan', 'settings'];
const TAB_LABEL: Record<MainTab, string> = { overview: 'Overview', plan: 'My plan', settings: 'Settings' };

function StrategyScreen() {
  const params = useLocalSearchParams<{ tab?: string; item?: string; setup?: string }>();
  const [s] = useStrategy();
  const start = tabFor(params.tab);
  const [tab, setTab] = useState<MainTab>(start.tab);
  const [open] = useState(params.item ? 'resources' : start.open);
  const [setup, setSetup] = useState(params.setup === '1' || params.tab === 'setup');
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Personal Strategy' }} />
      {setup ? <StrategySetup onDone={() => { setSetup(false); setTab('overview'); }} /> : !s.configured ? <Intro onStart={() => setSetup(true)} /> : (
        <>
          <View style={{ marginTop: space.sm }}><ChipRow>{TABS.map((t) => <Chip key={t} label={TAB_LABEL[t]} active={tab === t} onPress={() => setTab(t)} />)}</ChipRow></View>
          {tab === 'overview' ? <Overview openReadiness={open === 'readiness'} onEdit={() => setTab('plan')} /> : null}
          {tab === 'plan' ? <MyPlan open={open} item={params.item} /> : null}
          {tab === 'settings' ? <Settings open={open} onSetup={() => setSetup(true)} /> : null}
        </>
      )}
    </Screen>
  );
}
export default perProfile(StrategyScreen);

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <Card style={{ marginTop: space.md }}>
      <Text style={type.heading}>Personal Strategy</Text>
      <Text style={[type.body, { marginTop: space.xs }]}>Get personalised advice on what to spend, save and prepare for. Home then shows a short daily briefing built from your plan.</Text>
      <Text style={[type.caption, { marginTop: space.xs }]}>Three quick steps, all changeable later. Until you set it up, the app works exactly as before. Your plan stays on this device and in your own backups.</Text>
      <View style={{ marginTop: space.md, alignSelf: 'flex-start' }}><Button label="Set up strategy" onPress={onStart} /></View>
    </Card>
  );
}

/* ------------------------------------------------------------------ Overview */

function Line({ label, color, text }: { label: string; color: string; text: string }) {
  return (
    <View style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: palette.border }}>
      <Text style={[type.caption, { color, fontWeight: '700' }]}>{label.toUpperCase()}</Text>
      <Text style={type.body}>{text}</Text>
    </View>
  );
}

function Overview({ onEdit, openReadiness }: { onEdit: () => void; openReadiness: boolean }) {
  const { view, briefing } = useBriefing();
  const now = useNow(30_000).getTime();
  const sum = planSummary(view, briefing);
  const [s] = useStrategy();
  const ready = overallState(useReadiness(s.preset === 'arms-race' ? 'AR' : 'AL'));
  const next = nextLine(view, now);
  const saving = view.mode === 'saving' || view.mode === 'protected';
  const conflict = view.conflicts[0];
  return (
    <View>
      <Card style={{ marginTop: space.md }} accent={MODE_COLOR[view.mode]}>
        <ModeBadge mode={view.mode} label={headline(view)} />
        <Text style={[type.caption, { marginTop: space.xs }]}>{view.modeReason}</Text>
        {next ? <Line label="Your next priority" color={palette.textSecondary} text={next} /> : null}
        <Line label="Use today" color={palette.success} text={saving ? 'Nothing to spend: your items are being saved.' : sum.use ? (sum.useCheck ? `Maybe ${sum.use}: check how many you have first.` : sum.use) : 'Nothing scores for your plan today.'} />
        {sum.save ? <Line label="Save" color={palette.gold} text={sum.save} /> : null}
        {sum.prepare ? <Line label="Prepare" color="#A78BFA" text={sum.prepare} /> : null}
        <Line label="Protected" color={palette.cyan} text={sum.protectedCount ? `${sum.protectedCount} item${sum.protectedCount === 1 ? '' : 's'} protected` : 'Nothing protected yet'} />
        <View style={{ marginTop: space.sm, alignSelf: 'flex-start' }}><Button compact label="Edit my plan" onPress={onEdit} /></View>
      </Card>

      {conflict ? (
        <Card accent={palette.danger}>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <TriangleAlert size={16} color={palette.danger} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={[type.body, { fontWeight: '700' }]}>{conflict.title}</Text>
              <Text style={type.caption}>{conflict.detail}</Text>
              <Pressable onPress={() => router.push(conflict.fix.href as Href)} accessibilityRole="link"><Text style={[type.caption, { color: palette.cyan, marginTop: 4 }]}>{conflict.fix.label} →</Text></Pressable>
              {view.conflicts.length > 1 ? <Text style={[type.caption, { marginTop: 2 }]}>{view.conflicts.length - 1} more: {view.conflicts.slice(1).map((c) => c.title).join('; ')}</Text> : null}
            </View>
          </View>
        </Card>
      ) : null}

      {view.override ? <Card><Text style={[type.body, { fontWeight: '700' }]}>Today's plan is changed</Text><ActiveOverrides /></Card> : null}
      {!view.certain && !/confirmed/.test(view.modeReason) ? <Text style={[type.caption, { color: palette.gold, marginTop: space.sm }]}>Your Ace Lord / Arms Race week isn't confirmed, so this is a prediction. Confirm it on the Ace Lord event page.</Text> : null}

      <Card style={{ paddingTop: 0, paddingBottom: 0 }}>
        <Fold title="Readiness" hint={ready.days ? READY_LABEL[ready.state] : 'Set points targets per day to check'} initiallyOpen={openReadiness}>
          <ReadinessPanel />
        </Fold>
      </Card>
    </View>
  );
}

/* ------------------------------------------------------------------ My plan */

function MyPlan({ open, item }: { open?: string; item?: string }) {
  const [s] = useStrategy();
  const troop = useAppStore((x) => x.troopFocus);
  const spend = (['ace-lord', 'arms-race'] as const).filter((c) => ['normal', 'save-for'].includes(participation(s, c))).map((c) => CYCLE_NAME[c]);
  return (
    <Card style={{ marginTop: space.md, paddingTop: 0, paddingBottom: 0 }}>
      <Fold title="Which events do you play?" hint={`${styleLabel(s.preset)}${spend.length ? ` · spending in ${spend.join(' and ')}` : ''}`} initiallyOpen={open === 'events'}>
        <PlayStyleEditor />
        <Text style={[type.caption, { marginTop: space.md, fontWeight: '700' }]}>EVENT BY EVENT</Text>
        <EventEditor />
      </Fold>
      <Fold title="Troop types" hint={troop === 'All' ? (s.troop.style === 'mixed' ? 'Mixed' : 'No preference') : `${troop}${s.troop.second ? `, then ${s.troop.second}` : ''}`} initiallyOpen={open === 'troops'}>
        <TroopEditor />
      </Fold>
      <Fold title="What do you want to improve?" hint={s.priorities.length ? s.priorities.map((p) => PRIORITY_LABEL[p]).join(', ') : 'Not set'} initiallyOpen={open === 'improve'}>
        <PriorityEditor />
      </Fold>
      <Fold title="Resources" hint="What to protect, amounts to keep and single-item rules" initiallyOpen={open === 'resources'}>
        <ResourcesEditor focusItem={item} />
      </Fold>
    </Card>
  );
}

/* ------------------------------------------------------------------ Settings */

function Settings({ open, onSetup }: { open?: string; onSetup: () => void }) {
  const [, set] = useStrategy();
  return (
    <View>
      <Card style={{ marginTop: space.md, paddingTop: 0, paddingBottom: 0 }}>
        <Fold title="Daily briefing" hint="How much it shows and your usual times" initiallyOpen={open === 'briefing'}>
          <DetailPicker />
          <View style={{ marginTop: space.sm }}><BriefingTimes /></View>
        </Fold>
        <Fold title="Notifications and quiet hours" hint="All off until you turn them on">
          <NotificationsEditor />
        </Fold>
        <Fold title="Change today's plan" hint="A short change that ends by itself">
          <OverrideEditor />
        </Fold>
        <Fold title="Automatic strategy changes" hint="When to switch between saving and spending" initiallyOpen={open === 'automatic'}>
          <AutomationEditor />
        </Fold>
        <Fold title="How long tasks take" hint="For “I only have N minutes”">
          <DurationsEditor />
        </Fold>
        <Fold title="Advanced" hint="Shortcuts, setup and turning it off">
          <ProtectionShortcuts />
          <View style={{ marginTop: space.md, gap: space.xs, alignItems: 'flex-start' }}>
            <Button compact variant="secondary" label="Run setup again" onPress={onSetup} />
            <Button compact variant="ghost" label="Turn off Personal Strategy" onPress={() => set({ configured: false })} />
            <Text style={type.caption}>Turning it off brings back Today's Focus and the usual advice. Your plan is kept for later.</Text>
          </View>
        </Fold>
      </Card>
    </View>
  );
}
