import { Stack } from 'expo-router';
import { Screen } from '@/components/ui';
import { MailGen } from '@/components/domain/BattleTools';

export default function AllianceMailScreen() {
  return (
    <Screen wide>
      <Stack.Screen options={{ title: 'Alliance Message Designer' }} />
      <MailGen />
    </Screen>
  );
}
