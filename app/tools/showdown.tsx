import { Stack, useLocalSearchParams } from 'expo-router';
import { perProfile } from '@/components/perProfile';
import { ShowdownHome, ShowdownQuest } from '@/components/domain/ShowdownHelper';
import { Screen } from '@/components/ui';
import { questById } from '@/lib/showdown';

/** /tools/showdown lists the quests; /tools/showdown?quest=gear opens one. */
function ShowdownScreen() {
  const { quest } = useLocalSearchParams<{ quest?: string }>();
  const q = questById(quest);
  return (
    <Screen wide scrollTop>
      <Stack.Screen options={{ title: q ? q.name : 'Showdown Helper' }} />
      {q ? <ShowdownQuest key={q.id} quest={q} /> : <ShowdownHome />}
    </Screen>
  );
}

export default perProfile(ShowdownScreen);
