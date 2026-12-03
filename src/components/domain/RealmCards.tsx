import { Text, View } from 'react-native';
import { aceCards, radiantCards } from '@/data/seed';
import { palette, space, type } from '@/theme';
import { Card } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';

/** Which heroes the event's choice card can give, by realm age; if the age is not set, all heroes with the week they unlock. */
export function RealmCards({ kind }: { kind: 'ace-lord' | 'arms-race' }) {
  const age = useAppStore((s) => s.realm.ageWeeks);
  const cards = kind === 'ace-lord' ? radiantCards : aceCards;
  const last = cards[cards.length - 1]!;
  const mine = age ? [...cards].reverse().find((c) => age >= c.minWeeks) ?? cards[0]! : null;
  const unlocks = last.heroes.map((h) => ({ h, week: cards.find((c) => c.heroes.includes(h))!.minWeeks }));
  return (
    <Card>
      <Text style={type.heading}>{kind === 'ace-lord' ? 'Radiant Hero Choice Card' : 'Ace Hero Choice Card'}</Text>
      {mine ? (
        <>
          <Text style={[type.body, { marginTop: 4 }]}>Your realm ({age} weeks): <Text style={{ color: palette.gold }}>{mine.card}</Text></Text>
          <Text style={type.body}>Heroes: {mine.heroes.join(', ')}</Text>
          {mine !== last ? <Text style={[type.caption, { marginTop: 2 }]}>({last.heroes.filter((h) => !mine.heroes.includes(h)).map((h) => `${h} from week ${unlocks.find((u) => u.h === h)!.week}`).join(', ')})</Text> : null}
        </>
      ) : (
        <>
          <Text style={[type.body, { marginTop: 4 }]}>Heroes: {last.heroes.join(', ')}</Text>
          <Text style={[type.caption, { marginTop: 2 }]}>({unlocks.filter((u) => u.week > 0).map((u) => `${u.h} from realm week ${u.week}`).join(', ')}; newer realms may not have these yet. Add your realm age in Settings to see yours.)</Text>
        </>
      )}
      <Text style={[type.caption, { marginTop: space.xs, color: palette.textMuted }]}>The featured hero rotates week to week within this list. Realm ages from the wiki, not yet confirmed in-game.</Text>
    </Card>
  );
}
