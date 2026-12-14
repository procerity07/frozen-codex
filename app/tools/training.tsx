import { CodexAsk } from '@/components/domain/BuildTheCodex';
import { Stack } from 'expo-router';
import { Screen } from '@/components/ui';
import { TrainingCalc } from '@/components/domain/TrainingCalc';

export default function TrainingScreen() {
  return (
    <Screen wide>
      <Stack.Screen options={{ title: 'Troop training' }} />
      <TrainingCalc />
      <CodexAsk records={['training']} />
    </Screen>
  );
}
