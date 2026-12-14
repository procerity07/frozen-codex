import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarDays, Castle, Shield, TrendingUp } from 'lucide-react-native';
import { palette, space, type } from '@/theme';
import { Button, Field, Row } from '@/components/ui';
import { defaultState, useAppStore } from '@/store/useAppStore';
import type { TroopFocus } from '@/types/game';
import { CURRENT_VERSION } from '@/services/appUpdate';

const CITADEL_MAX = 40;

const TROOPS: { value: TroopFocus; label: string }[] = [
  { value: 'Infantry', label: 'Infantry' }, { value: 'Cavalry', label: 'Cavalry' }, { value: 'Archer', label: 'Archer' }, { value: 'All', label: "I'm not sure yet" },
];

/**
 * First run: the welcome card, then one short screen with three questions (troop type, Citadel level, realm).
 * Everything else (cycle week, alarms, buildings, gear, heroes) is asked when a feature first needs it.
 */
export default function Onboarding() {
  const s = useAppStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<'welcome' | 'setup'>('welcome');
  // Starts empty for new players so they type their own level; returning players see theirs.
  const [citadelText, setCitadelText] = useState(s.citadel.from !== defaultState.citadel.from ? String(s.citadel.from) : '');

  const finish = () => {
    s.setOnboarded(true);
    s.setSeenWhatsNew(CURRENT_VERSION);
    router.replace('/');
  };

  if (step === 'welcome') return <Welcome onEnter={() => setStep('setup')} top={insets.top} bottom={insets.bottom} />;

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: space.lg }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: palette.surface, borderRadius: 24, borderWidth: 1, borderColor: palette.border, padding: space.lg, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
          <Text style={{ color: palette.gold, fontSize: 28, fontWeight: '700' }} accessibilityRole="header">Set up your castle</Text>
          <Text style={[type.bodySecondary, { marginTop: space.sm }]}>Start with the essentials. Add more details on Home whenever you want.</Text>

          <Text style={[type.body, { fontWeight: '600', marginTop: space.lg }]}>What's your Citadel level?</Text>
          <View style={{ marginTop: space.xs }}>
            <Field value={citadelText} keyboardType="number-pad" placeholder="Enter your level" maxLength={2}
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

          <Text style={[type.body, { fontWeight: '600', marginTop: space.md }]}>What's your main troop type?</Text>
          <View style={{ marginTop: space.xs }}>
            {TROOPS.map((t) => {
              const on = s.troopFocus === t.value;
              return (
                <Pressable key={t.value} onPress={() => s.setTroopFocus(t.value)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 10 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: on ? palette.text : palette.borderStrong, alignItems: 'center', justifyContent: 'center' }}>
                    {on ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: palette.text }} /> : null}
                  </View>
                  <Text style={[type.body, { fontSize: 17 }]}>{t.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[type.body, { fontWeight: '600', marginTop: space.md }]}>How much detail do you want?</Text>
          <View style={{ marginTop: space.xs }}>
            {([['essential', "I'm new, or I want it simple", 'Key numbers and what to do first. Every screen still has an Advanced tab.'], ['advanced', 'Show me all the numbers', 'Full tables, level-by-level costs and every control, straight away.']] as const).map(([k, label, hint]) => {
              const on = (s.displayMode ?? 'essential') === k;
              return (
                <Pressable key={k} onPress={() => s.setDisplayMode(k)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingVertical: 8 }}>
                  <View style={{ width: 24, height: 24, marginTop: 1, borderRadius: 12, borderWidth: 2, borderColor: on ? palette.text : palette.borderStrong, alignItems: 'center', justifyContent: 'center' }}>
                    {on ? <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: palette.text }} /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[type.body, { fontSize: 17 }]}>{label}</Text>
                    <Text style={type.caption}>{hint}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Text style={[type.body, { fontWeight: '600', marginTop: space.md }]}>Which realm are you in?</Text>
          <View style={{ marginTop: space.xs }}>
            <Field value={s.realm.number} onChangeText={(v) => s.setRealm({ number: v })} keyboardType="numeric" placeholder="Realm number (optional)" />
          </View>

          <View style={{ marginTop: space.lg }}>
            <Button variant="gold" label="Start using Frozen Codex" onPress={finish} />
          </View>
          <Pressable onPress={finish} accessibilityRole="button" hitSlop={8} style={{ marginTop: space.md, alignSelf: 'center' }}>
            <Text style={type.bodySecondary}>Skip and explore first</Text>
          </Pressable>
        </View>
      </ScrollView>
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
