import { Alert, Pressable, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { Copy, Trash } from 'lucide-react-native';
import type { Hero } from '@/types/game';
import { useAppStore } from '@/store/useAppStore';
import { palette, radius, space, type } from '@/theme';
import { Button, Card, Row, SectionHeader } from '@/components/ui';

const TROOP_COLOR: Record<string, string> = { Infantry: palette.gold, Archer: palette.cyan, Cavalry: '#A78BFA' };

/** Lineups saved from the March planner. Flags a hero used in more than one saved march. */
export function SavedFormations({ heroes }: { heroes: Hero[] }) {
  const formations = useAppStore((s) => s.formations);
  const remove = useAppStore((s) => s.removeFormation);
  const list = Object.entries(formations).sort((a, b) => b[1].at - a[1].at);
  if (!list.length) return null;
  const uses = new Map<string, number>();
  for (const [, f] of list) for (const h of f.heroIds) uses.set(h, (uses.get(h) ?? 0) + 1);
  const name = (id: string) => heroes.find((h) => h.id === id)?.name ?? 'Unknown hero';
  return (
    <View>
      <SectionHeader title="Saved formations" subtitle="Saved from the recommendation above" />
      {list.map(([id, f]) => {
        const color = TROOP_COLOR[f.troop] ?? palette.textSecondary;
        const shared = f.heroIds.filter((h) => (uses.get(h) ?? 0) > 1);
        return (
          <Card key={id} style={{ marginBottom: space.sm }}>
            <Text style={type.heading}>{f.name}</Text>
            <Row style={{ flexWrap: 'wrap', gap: space.xs, marginTop: space.sm }}>
              {f.heroIds.map((h) => (
                <Pressable key={h} onPress={() => router.push(`/hero/${h}`)} style={{ borderWidth: 1, borderColor: (uses.get(h) ?? 0) > 1 ? palette.danger : color, borderRadius: radius.md, paddingHorizontal: space.sm, paddingVertical: 6 }}>
                  <Text style={type.body}>{name(h)}</Text>
                </Pressable>
              ))}
            </Row>
            {shared.length ? <Text style={[type.caption, { color: palette.danger, marginTop: space.xs }]}>Also in another saved march: {shared.map(name).join(', ')}</Text> : null}
            <Row style={{ marginTop: space.sm, gap: space.sm }}>
              <Button compact variant="secondary" icon={Copy} label="Copy lineup" onPress={() => { Clipboard.setStringAsync(`${f.name}: ${f.heroIds.map(name).join(', ')}`).catch(() => undefined); }} />
              <Button compact variant="ghost" icon={Trash} label="Delete" onPress={() => Alert.alert('Delete this formation?', `"${f.name}" will be removed from this device.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => remove(id) }])} />
            </Row>
          </Card>
        );
      })}
    </View>
  );
}
