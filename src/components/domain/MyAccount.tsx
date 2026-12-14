import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { CheckCircle2, ChevronRight, Circle } from 'lucide-react-native';
import { Badge, Card, ProgressBar, Row, haptic } from '@/components/ui';
import { buildings } from '@/data/seed';
import { useAppStore, type AppState } from '@/store/useAppStore';
import { palette, space, troopColors, type } from '@/theme';
import type { TroopFocus } from '@/types/game';

/** Pieces per equipment type, as in Lord Info: 6 gear, 6 rune sets × 4, 5 totem sets × 3, 4 holystone sets × 3. */
export const EQUIP_TOTALS = { gear: 6, rune: 24, totem: 15, holystone: 12 } as const;

export function citadelIsSet(c: AppState['citadel']) {
  // An explicit flag; older saves without it count as set only if the level or goal was changed from the starting values.
  return c.levelSet ?? (c.from !== 15 || c.to !== 25);
}

interface Item { key: string; title: string; status: string; done: boolean; ratio?: number; go?: () => void; extra?: React.ReactNode }

/** Everything about your account the app can use, in one list: what is entered, how complete, and where to change it. */
export function MyAccount({ onOpenBattle }: { onOpenBattle?: () => void }) {
  const s = useAppStore();
  const c = s.citadel;
  const pieces = c.pieceLevels ?? {};
  const count = (k: string) => Object.keys(pieces).filter((x) => x.startsWith(`${k}.`)).length;
  const nB = Object.keys(c.buildingLevels ?? {}).length;
  const nHeroes = Object.keys(s.roster ?? {}).length;
  const nStats = Object.values(s.myStats ?? {}).filter(Boolean).length;
  const nSpeed = Object.values(s.speedups ?? {}).filter(Boolean).length;
  const b = c.bonuses;
  const speed = b.civilSpeedPct + b.builderGearPct + b.vipPct + b.institutePct;
  const equip = (k: keyof typeof EQUIP_TOTALS, name: string): Item => {
    const n = count(k);
    const lv = Object.entries(pieces).filter(([x]) => x.startsWith(`${k}.`)).map(([, v]) => v);
    return { key: k, title: name, done: n > 0, ratio: n / EQUIP_TOTALS[k], status: n ? `${n} of ${EQUIP_TOTALS[k]} entered · lowest Lv. ${Math.min(...lv)}` : 'Not entered', go: () => router.push('/progression?view=Equipment' as never) };
  };
  const items: Item[] = [
    { key: 'lord', title: 'Lord and realm', done: !!(s.realm.lordName || s.realm.number || s.realm.server), status: [s.realm.lordName, s.realm.number || s.realm.server ? `Realm #${s.realm.number || s.realm.server}` : '', `${s.castles.length} castle${s.castles.length === 1 ? '' : 's'}`].filter(Boolean).join(' · '), go: () => router.push('/tools/settings') },
    { key: 'troop', title: 'Main troop type', done: s.troopFocus !== 'All', status: s.troopFocus === 'All' ? 'Not picked' : s.troopFocus, extra: (
      <Row gap={6} style={{ marginTop: 6 }}>
        {(['Infantry', 'Cavalry', 'Archer'] as TroopFocus[]).map((f) => (
          <Pressable key={f} onPress={() => { haptic(); s.setTroopFocus(f); }} style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: s.troopFocus === f ? troopColors[f as 'Infantry'] : palette.border }}>
            <Text style={[type.caption, s.troopFocus === f && { color: palette.text }]}>{f}</Text>
          </Pressable>
        ))}
      </Row>
    ) },
    { key: 'citadel', title: 'Citadel and build boosts', done: citadelIsSet(c), status: `Lv. ${c.from} → goal ${c.to} · speed +${Math.round(speed * 10) / 10}%${b.costReductionPct ? ` · cost −${b.costReductionPct}%` : ''}`, go: () => router.push('/tools/citadel') },
    { key: 'res', title: 'Resources you own', done: Object.values(c.owned).some(Boolean), status: Object.values(c.owned).some(Boolean) ? 'Entered' : 'Not entered', go: () => router.push('/tools/citadel') },
    { key: 'build', title: 'Building levels', done: nB > 0, ratio: nB / buildings.length, status: nB ? `${nB} of ${buildings.length} entered` : 'Not entered', go: () => router.push('/tools/buildings') },
    equip('gear', 'Gear'), equip('rune', 'Runes'), equip('totem', 'Totems'), equip('holystone', 'Holystones'),
    { key: 'heroes', title: 'Heroes you own', done: nHeroes > 0, status: nHeroes ? `${nHeroes} heroes` : 'Not entered', go: () => router.push('/tools/roster-setup') },
    { key: 'stats', title: 'My combat stats (Lord Details)', done: nStats > 0, status: nStats ? `${nStats} stats entered` : 'Not entered', go: onOpenBattle },
    { key: 'speed', title: 'Speedups you own', done: nSpeed > 0, status: nSpeed ? `${nSpeed} sizes entered` : 'Not entered', go: () => router.push('/tools/citadel') },
  ];
  const done = items.filter((i) => i.done).length;
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={type.heading}>My account</Text>
        <Text style={type.caption}>{`${done} of ${items.length} set`}</Text>
      </Row>
      <View style={{ marginTop: 6 }}><ProgressBar ratio={done / items.length} color={done === items.length ? palette.success : palette.cyan} /></View>
      <Text style={[type.caption, { marginTop: 6, marginBottom: space.sm }]}>Everything the app knows about your account. The more you fill in, the more each page plans for you. Tap a row to change it.</Text>
      {items.map((i) => (
        <Pressable key={i.key} disabled={!i.go} onPress={() => { haptic(); i.go?.(); }} accessibilityRole={i.go ? 'button' : undefined}
          style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', paddingVertical: 8, borderTopWidth: 1, borderTopColor: palette.border }}>
          {i.done ? <CheckCircle2 size={18} color={palette.success} /> : <Circle size={18} color={palette.textMuted} />}
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={type.body}>{i.title}</Text>
              {i.done ? null : <Badge label="Not set" color={palette.warning} />}
            </View>
            <Text style={[type.caption, !i.done && { color: palette.textMuted }]}>{i.status}</Text>
            {i.ratio !== undefined && i.done && i.ratio < 1 ? <View style={{ marginTop: 4, width: '60%' }}><ProgressBar ratio={i.ratio} color={palette.cyan} /></View> : null}
            {i.extra}
          </View>
          {i.go ? <ChevronRight size={16} color={palette.textMuted} /> : null}
        </Pressable>
      ))}
      <Text style={[type.caption, { marginTop: space.sm }]}>Coming next: dragon level, VIP level, building Glory and research.</Text>
      <Text onPress={() => router.push('/tools/build-the-codex')} style={[type.caption, { marginTop: 4, color: palette.cyan }]}>Seen a number the app is missing? Build the Codex</Text>
    </Card>
  );
}
