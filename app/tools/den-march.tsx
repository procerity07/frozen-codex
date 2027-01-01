import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { ListChecks, ScanText } from 'lucide-react-native';
import type { Hero } from '@/types/game';
import { listHeroes } from '@/db/repo';
import { perProfile } from '@/components/perProfile';
import { Button, Card, Screen } from '@/components/ui';
import { useHeroScan } from '@/components/domain/HeroScan';
import { MarchResult } from '@/components/domain/MarchCard';
import { denMarches } from '@/lib/march';
import { canScan } from '@/services/ocr';
import { useAppStore } from '@/store/useAppStore';
import { useDataVersion } from '@/store/useLiveData';
import { palette, space, type } from '@/theme';

/** "What is my best march for dens?": add heroes from screenshots and see the best march for each troop type. */
function DenMarch() {
  const roster = useAppStore((s) => s.roster);
  const [heroes, setHeroes] = useState<Hero[]>([]);
  const [msg, setMsg] = useState('');
  const dataVersion = useDataVersion();
  useEffect(() => { listHeroes().then(setHeroes).catch(() => undefined); }, [dataVersion]);
  const { busy, doScan, sheet } = useHeroScan(setMsg, 'Save and show my best marches');
  const marches = useMemo(() => denMarches(heroes, roster), [heroes, roster]);
  return (
    <>
      <Screen>
        <Stack.Screen options={{ title: 'Best march for dens' }} />
        <Card accent={palette.gold}>
          <Text style={type.heading}>What is my best march for dens?</Text>
          <Text style={[type.bodySecondary, { marginTop: space.xs, marginBottom: space.md }]}>{canScan() ? 'Upload screenshots of your in-game hero list, check what was read, and your best marches show below.' : 'Tick the heroes you own, and your best marches show below.'}</Text>
          <View style={{ gap: space.sm }}>
            {canScan() ? <Button icon={ScanText} variant="gold" label={busy ? 'Reading…' : 'Upload my heroes'} disabled={busy} onPress={() => { void doScan(); }} /> : null}
            <Button icon={ListChecks} variant="secondary" label="Add or edit heroes by hand" onPress={() => router.push('/tools/roster-setup')} />
          </View>
          {msg ? <Text style={[type.caption, { color: palette.gold, marginTop: space.sm }]}>{msg}</Text> : null}
        </Card>
        {marches.map((m, i) => (
          <Card key={m.type}>
            <Text style={type.heading}>{`${m.type} march`}</Text>
            <Text style={[type.caption, i === 0 && marches.length > 1 ? { color: palette.gold } : null]}>{`${i === 0 && marches.length > 1 ? 'Your strongest · ' : ''}troop skills add up to ${m.total.toLocaleString('en-US')}%`}</Text>
            <MarchResult heroes={heroes} roster={roster} troop={m.type} mode="advanced" />
          </Card>
        ))}
        {marches.length ? <Text style={type.caption}>Only four troop skills of one type activate in Monster Dens, so each march has four matching heroes and one support. Strongest means the most troop skill added up. It doesn’t look at the den boss, so also check which element counters it.</Text> : null}
      </Screen>
      {sheet}
    </>
  );
}
export default perProfile(DenMarch);
