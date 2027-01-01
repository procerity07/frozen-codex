import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import type { Hero } from '@/types/game';
import { listHeroes } from '@/db/repo';
import { Screen } from '@/components/ui';
import { MarchCard } from '@/components/domain/MarchCard';
import { DenMarchLink } from '@/components/domain/DenMarchLink';
import { SavedFormations } from '@/components/domain/SavedFormations';
import { RelatedGuides } from '@/components/library/RelatedGuides';
import { useAppStore } from '@/store/useAppStore';
import { useDataVersion } from '@/store/useLiveData';

export default function MarchScreen() {
  const roster = useAppStore((s) => s.roster);
  const [heroes, setHeroes] = useState<Hero[]>([]);
  const dataVersion = useDataVersion();
  useEffect(() => { listHeroes().then(setHeroes).catch(() => undefined); }, [dataVersion]);
  return (
    <Screen>
      <Stack.Screen options={{ title: 'March planner' }} />
      <DenMarchLink />
      <MarchCard heroes={heroes} roster={roster} />
      <SavedFormations heroes={heroes} />
      <RelatedGuides tool="march" guideIds={['team-building-fundamentals-lakotadm', 'focus']} title="Guides on building a team" />
    </Screen>
  );
}
