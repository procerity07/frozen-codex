import { TranslateCard } from '@/components/domain/TranslateCard';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, Bell, CalendarDays, Castle, Check, Crown, Search, Shield, TrendingUp } from 'lucide-react-native';
import { palette, space, type } from '@/theme';
import { Button, Card, Field, NumberField, Row, Segmented } from '@/components/ui';
import { defaultState, useAppStore } from '@/store/useAppStore';
import { ensurePermission, scheduleDailyReset } from '@/services/notifications';
import type { TroopFocus } from '@/types/game';
import { CycleWeekPicker } from '@/components/domain/CycleWeekPicker';
import { CURRENT_VERSION } from '@/services/appUpdate';

const STEPS = 3;
const FOCUS: readonly TroopFocus[] = ['Infantry', 'Cavalry', 'Archer', 'All'];
const CITADEL_MAX = 40;

/** First-run setup: realm, account basics and this week's cycle. Every step can be skipped and changed later in Settings. */
export default function Onboarding() {
  const s = useAppStore();
  const insets = useSafeAreaInsets();
  // -1 = the welcome screen, then the setup steps 0..STEPS-1.
  const [step, setStep] = useState(-1);
  const now = new Date();
  const [reminder, setReminder] = useState(!!s.alarms['daily-reset']);
  // Starts empty for new players so they type their own level; returning players see theirs.
  const [citadelText, setCitadelText] = useState(s.citadel.from !== defaultState.citadel.from ? String(s.citadel.from) : '');

  const finish = () => {
    s.setOnboarded(true);
    s.setSeenWhatsNew(CURRENT_VERSION);
    router.replace('/');
  };

  const toggleReminder = async () => {
    const on = !reminder;
    if (on && !(await ensurePermission())) return;
    await scheduleDailyReset(on, s.alarmLeadMinutes).catch(() => undefined);
    s.setAlarm('daily-reset', on);
    setReminder(on);
  };

  if (step === -1) return <Welcome onEnter={() => setStep(0)} top={insets.top} bottom={insets.bottom} />;

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.md }}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <Row style={{ paddingHorizontal: space.lg, justifyContent: 'space-between', alignItems: 'center' }}>
        <Row gap={6}>
          {Array.from({ length: STEPS }, (_, i) => (
            <View key={i} style={{ width: i === step ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i <= step ? palette.cyan : palette.border }} />
          ))}
        </Row>
        <Button compact variant="ghost" label="Skip" onPress={finish} />
      </Row>

      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.md }} keyboardShouldPersistTaps="handled">
        {step === 0 ? (
          <>
            <Text style={type.title}>Set up your account</Text>
            <Text style={type.bodySecondary}>
              Your offline companion for Puzzles & Chaos: Frozen Castle. Three quick questions make the schedule, calculators and advice match your account. Everything can be changed later in Settings.
            </Text>
            <TranslateCard />
            <Card>
              <Text style={type.heading}>Your realm</Text>
              <Row style={{ marginTop: space.sm }}>
                <Field label="Realm #" value={s.realm.number} onChangeText={(v) => s.setRealm({ number: v })} keyboardType="numeric" placeholder="e.g. 412" />
                <NumberField label="Realm age, weeks (optional)" value={s.realm.ageWeeks} onChange={(n) => s.setRealm({ ageWeeks: Math.max(0, n) })} />
              </Row>
              <Text style={[type.caption, { marginTop: 4 }]}>Not sure? Leave it at 0. It only changes which heroes the Ace Lord and Arms Race cards show.</Text>
              <View style={{ marginTop: space.sm }}>
                <Field label="Lord name (optional)" value={s.realm.lordName} onChangeText={(v) => s.setRealm({ lordName: v })} autoCapitalize="none" />
              </View>
            </Card>
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Text style={type.title}>Your account</Text>
            <Card>
              <Text style={type.heading}>Citadel level</Text>
              <View style={{ marginTop: space.sm }}>
                <Field label={`Current Citadel (1–${CITADEL_MAX})`} value={citadelText} keyboardType="number-pad" placeholder="e.g. 25" maxLength={2}
                  onChangeText={(t) => {
                    const clean = t.replace(/[^0-9]/g, '');
                    setCitadelText(clean);
                    const n = Number(clean);
                    if (clean && n >= 1) {
                      const from = Math.min(CITADEL_MAX, n);
                      s.setCitadel({ from, to: s.citadel.to > from ? Math.min(CITADEL_MAX, s.citadel.to) : Math.min(CITADEL_MAX, from + 1) });
                    }
                  }} />
              </View>
              <Text style={[type.caption, { marginTop: space.sm }]}>Pre-fills the Citadel upgrade calculator.</Text>
            </Card>
            <Card>
              <Text style={type.heading}>Main troop type</Text>
              <View style={{ marginTop: space.sm }}>
                <Segmented options={FOCUS} value={s.troopFocus} onChange={s.setTroopFocus} labels={{ All: 'Mixed' }} />
              </View>
              <Text style={[type.caption, { marginTop: space.sm }]}>Highlights heroes and advice for the troops you build most.</Text>
            </Card>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text style={type.title}>This week</Text>
            <Card>
              <Text style={type.heading}>Which week of the cycle is it?</Text>
              <Text style={[type.caption, { marginTop: 4 }]}>Your realm runs a 4-week rotation: weeks 1 and 3 are Ace Lord weeks, 2 and 4 Arms Race weeks. Check which special events are on in-game.</Text>
              <View style={{ marginTop: space.sm }}>
                <CycleWeekPicker now={now} />
              </View>
              <Text style={[type.caption, { marginTop: space.sm }]}>The event calendar uses this to show the right events every week.</Text>
            </Card>
            <Card>
              <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={type.heading}>Daily reset reminder</Text>
                  <Text style={type.caption}>A notification {s.alarmLeadMinutes} min before 00:00 UTC.</Text>
                </View>
                <Button compact icon={reminder ? Check : Bell} variant={reminder ? 'secondary' : 'primary'} label={reminder ? 'On' : 'Turn on'} onPress={() => { toggleReminder().catch(() => undefined); }} />
              </Row>
            </Card>
            <Card>
              <Text style={type.heading}>Tips</Text>
              <Row style={{ marginTop: space.sm, alignItems: 'flex-start' }}>
                <Crown color={palette.gold} size={16} />
                <Text style={[type.bodySecondary, { flex: 1 }]}>Open any hero and tap "I own this hero" to add them to My Heroes and see your bonuses.</Text>
              </Row>
              <Row style={{ marginTop: space.sm, alignItems: 'flex-start' }}>
                <Search color={palette.cyan} size={16} />
                <Text style={[type.bodySecondary, { flex: 1 }]}>Sophia's Test (Command tab, tools) has the answers, plus an optional floating search bubble to use over the game.</Text>
              </Row>
            </Card>
          </>
        ) : null}
      </ScrollView>

      <Row style={{ paddingHorizontal: space.lg }}>
        <View style={{ flex: 1 }}><Button icon={ArrowLeft} variant="secondary" label="Back" onPress={() => setStep(step - 1)} /></View>
        <View style={{ flex: 1 }}>
          {step < STEPS - 1
            ? <Button icon={ArrowRight} label="Next" onPress={() => setStep(step + 1)} />
            : <Button icon={Check} variant="gold" label="Start" onPress={finish} />}
        </View>
      </Row>
    </View>
  );
}

const FEATURES = [
  { icon: CalendarDays, text: 'Stay ahead of events' },
  { icon: TrendingUp, text: 'Optimise your progression' },
  { icon: Shield, text: 'Command your alliance' },
] as const;

/** First screen a new player sees, before the setup questions. */
function Welcome({ onEnter, top, bottom }: { onEnter: () => void; top: number; bottom: number }) {
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, paddingTop: top, paddingBottom: bottom }}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: space.lg }}>
        <View style={{ backgroundColor: palette.surface, borderRadius: 24, borderWidth: 1, borderColor: palette.border, paddingHorizontal: space.lg, paddingVertical: space.xl, alignItems: 'center', width: '100%', maxWidth: 480, alignSelf: 'center' }}>
          <Castle size={46} color={palette.gold} strokeWidth={1.8} />
          <Text style={{ color: palette.gold, fontSize: 30, fontWeight: '700', letterSpacing: 8, marginTop: space.md, textAlign: 'center' }} accessibilityRole="header">FROZEN CODEX</Text>
          <View style={{ height: 2, backgroundColor: palette.gold, alignSelf: 'stretch', marginHorizontal: space.xl, marginTop: space.lg, opacity: 0.85 }} />
          <Text style={[type.bodySecondary, { textAlign: 'center', marginTop: space.lg, fontSize: 16, lineHeight: 23 }]}>Your personal command centre for Puzzles & Chaos: Frozen Castle.</Text>
          <Text style={{ color: palette.gold, fontSize: 22, fontWeight: '700', textAlign: 'center', lineHeight: 29, marginTop: space.md }}>Plan smarter. Grow stronger.{'\n'}Lead your alliance.</Text>
          <View style={{ alignSelf: 'stretch', gap: space.lg, marginTop: space.xl, paddingHorizontal: space.sm }}>
            {FEATURES.map((f) => (
              <Row key={f.text} gap={space.md} style={{ alignItems: 'center' }}>
                <f.icon size={22} color={palette.cyan} />
                <Text style={[type.body, { fontSize: 17, flex: 1 }]}>{f.text}</Text>
              </Row>
            ))}
          </View>
          <View style={{ alignSelf: 'stretch', marginTop: space.xl }}>
            <Button variant="gold" label="Enter the Codex" onPress={onEnter} />
          </View>
          <Text style={[type.caption, { textAlign: 'center', marginTop: space.md }]}>Unofficial community companion app</Text>
        </View>
      </ScrollView>
    </View>
  );
}
