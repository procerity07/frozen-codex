import { perProfile } from '@/components/perProfile';
import { CodexAsk } from '@/components/domain/BuildTheCodex';
import { Stack } from 'expo-router';
import { Screen } from '@/components/ui';
import { TrainingCalc } from '@/components/domain/TrainingCalc';

function TrainingScreen() {
  return (
    <Screen wide>
      <Stack.Screen options={{ title: 'Troop training' }} />
      <TrainingCalc />
      <CodexAsk records={['training']} />
    </Screen>
  );
}
export default perProfile(TrainingScreen);
