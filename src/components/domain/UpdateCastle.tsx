import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Building2, ChevronRight, Crown, ScanLine, Shield } from 'lucide-react-native';
import { palette, space, type } from '@/theme';
import { Card, Row } from '@/components/ui';

const ROWS: { icon: typeof Crown; color: string; title: string; sub: string; href: Href }[] = [
  { icon: Crown, color: palette.gold, title: 'Hero roster', sub: 'Scan screenshots or edit single heroes', href: '/tools/roster-setup' },
  { icon: ScanLine, color: palette.gold, title: 'Equipment', sub: 'Scan gear, runes and other equipment', href: '/tools/scan-equipment' },
  { icon: Building2, color: palette.gold, title: 'Citadel and buildings', sub: 'Enter new levels', href: '/tools/buildings' },
  { icon: Shield, color: palette.gold, title: 'Combat stats', sub: 'Update your recorded bonuses', href: '/profile' as Href },
];

/** Home: one place to jump to each part of the account that can be updated. */
export function UpdateCastle() {
  return (
    <View style={{ marginTop: space.md }}>
      <Text style={type.title}>Update my castle</Text>
      <Text style={type.caption}>Only update what has changed.</Text>
      <Card style={{ marginTop: space.sm, paddingVertical: space.xs }}>
        {ROWS.map(({ icon: Icon, color, title, sub, href }, i) => (
          <Pressable key={title} onPress={() => router.push(href)} style={{ paddingVertical: space.sm, borderTopWidth: i ? 1 : 0, borderTopColor: palette.border }}>
            <Row gap={space.sm}>
              <Icon size={20} color={color} />
              <View style={{ flex: 1 }}><Text style={type.heading}>{title}</Text><Text style={type.caption}>{sub}</Text></View>
              <ChevronRight size={18} color={palette.textMuted} />
            </Row>
          </Pressable>
        ))}
      </Card>
    </View>
  );
}
