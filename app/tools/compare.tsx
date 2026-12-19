import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import type { Hero } from '@/types/game';
import { listHeroes } from '@/db/repo';
import { heroes as bundled } from '@/data/seed';
import { Card, Field, Row, Screen, SectionHeader, haptic } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { HeroPortrait } from '@/components/domain/HeroPortrait';
import { useDataVersion } from '@/store/useLiveData';
import { clampEntry, levelCap, maxEnhancement, maxStars, shardsBetween } from '@/lib/roster';
import { palette, radius, space, type } from '@/theme';

/** Two heroes side by side, as you own them now and at their limits. Facts only, no verdict. */
export default function CompareScreen() {
  const roster = useAppStore((s) => s.roster);
  const [list, setList] = useState<Hero[]>(bundled);
  const version = useDataVersion();
  useEffect(() => { listHeroes().then((l) => { if (l.length) setList(l); }).catch(() => undefined); }, [version]);
  const params = useLocalSearchParams<{ a?: string; b?: string }>();
  const [ids, setIds] = useState<[string | null, string | null]>([params.a ?? null, params.b ?? null]);
  const [picking, setPicking] = useState<0 | 1 | null>(ids[0] ? (ids[1] ? null : 1) : 0);
  const [q, setQ] = useState('');
  const options = useMemo(() => {
    const n = q.trim().toLowerCase();
    return list.filter((h) => !n || h.name.toLowerCase().includes(n))
      .sort((a, b) => Number(!!roster[b.id]) - Number(!!roster[a.id]) || b.rarity - a.rarity || a.name.localeCompare(b.name)).slice(0, 40);
  }, [list, q, roster]);
  const pair = ids.map((id) => list.find((h) => h.id === id) ?? null) as [Hero | null, Hero | null];

  const rows: { label: string; v: (h: Hero) => string }[] = [
    { label: 'Rarity', v: (h) => `${h.rarity}★` },
    { label: 'Troop type', v: (h) => h.unitType },
    { label: 'Element', v: (h) => h.element },
    { label: 'Role', v: (h) => h.combatRole ?? h.role ?? '—' },
    { label: 'Owned', v: (h) => (roster[h.id] ? 'Yes' : 'No') },
    { label: 'Stars', v: (h) => { const e = roster[h.id] ? clampEntry(h, roster[h.id]) : undefined; return e ? `${e.stars}★ of ${maxStars(h)}★` : `max ${maxStars(h)}★`; } },
    { label: 'Level', v: (h) => { const e = roster[h.id] ? clampEntry(h, roster[h.id]) : undefined; const cap = e ? levelCap(e.stars) : null; return e ? `${e.level}${cap ? ` of ${cap}` : ''}` : '—'; } },
    { label: 'Enhancement', v: (h) => { const e = roster[h.id] ? clampEntry(h, roster[h.id]) : undefined; return e ? `+${e.enhancement} of +${maxEnhancement(e.stars)}` : `max +${maxEnhancement(maxStars(h))}`; } },
    { label: 'Shards to current + cap', v: (h) => { const e = roster[h.id] ? clampEntry(h, roster[h.id]) : undefined; if (!e) return '—'; const n = shardsBetween(e.enhancement, maxEnhancement(e.stars)); return n ? n.toLocaleString() : 'At max'; } },
    { label: 'Bond', v: (h) => { const e = roster[h.id] ? clampEntry(h, roster[h.id]) : undefined; return e ? String(e.bond) : '—'; } },
    { label: '3★+ and at +5 (march rule)', v: (h) => { const e = roster[h.id] ? clampEntry(h, roster[h.id]) : undefined; return e ? (e.stars >= 3 && e.enhancement >= 5 ? 'Yes' : 'No') : '—'; } },
    { label: 'Base ATK / DEF / HP', v: (h) => (h.baseStats ? `${h.baseStats.atk} / ${h.baseStats.def} / ${h.baseStats.hp}${h.baseStatsSource === 'wiki' ? ' (wiki, unverified)' : ''}` : 'Not recorded') },
    { label: 'Exclusive curio', v: (h) => h.exclusiveCurio ?? '—' },
    { label: 'March skills', v: (h) => h.marchSkills.map((s) => s.name).join(', ') || '—' },
  ];

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Compare heroes' }} />
      <Row style={{ alignItems: 'stretch' }}>
        {[0, 1].map((i) => {
          const h = pair[i];
          const on = picking === i;
          return (
            <Pressable key={i} onPress={() => { haptic(); setPicking(on ? null : (i as 0 | 1)); setQ(''); }} accessibilityRole="button" style={{ flex: 1, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: on ? palette.gold : palette.border, backgroundColor: palette.surface }}>
              <Text style={type.caption}>{`Hero ${i ? 'B' : 'A'}`}</Text>
              {h ? <View style={{ marginBottom: 6 }}><HeroPortrait hero={h} size={56} /></View> : null}
              <Text style={[type.heading, { color: h ? palette.text : palette.textMuted }]} numberOfLines={1} noTranslate>{h ? h.name : 'Choose'}</Text>
              {h ? <Text style={type.caption}>{roster[h.id] ? `${roster[h.id]!.stars}★ · +${roster[h.id]!.enhancement}` : 'Not owned'}</Text> : null}
            </Pressable>
          );
        })}
      </Row>
      {picking !== null ? (
        <Card style={{ marginTop: space.sm }}>
          <Field placeholder="Search heroes" value={q} onChangeText={setQ} autoCapitalize="none" />
          {options.map((h) => (
            <Pressable key={h.id} onPress={() => { haptic(); setIds((cur) => { const n: [string | null, string | null] = [...cur]; n[picking] = h.id; return n; }); setPicking(picking === 0 && !ids[1] ? 1 : null); setQ(''); }} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: palette.border }}>
              <HeroPortrait hero={h} size={32} />
              <Text style={[type.body, { flex: 1, marginLeft: space.sm }]} noTranslate>{h.name}</Text>
              <Text style={type.caption}>{`${h.rarity}★ ${h.unitType}${roster[h.id] ? ' · owned' : ''}`}</Text>
            </Pressable>
          ))}
        </Card>
      ) : null}
      {pair[0] && pair[1] ? (
        <>
          <SectionHeader title="Side by side" subtitle="Your heroes as they are now, and their limits" />
          <Card style={{ paddingVertical: space.xs }}>
            {rows.map((r) => (
              <View key={r.label} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: palette.border }}>
                <Text style={type.caption}>{r.label}</Text>
                <Row>
                  <Text style={[type.body, { flex: 1 }]}>{r.v(pair[0]!)}</Text>
                  <Text style={[type.body, { flex: 1 }]}>{r.v(pair[1]!)}</Text>
                </Row>
              </View>
            ))}
          </Card>
          <Text style={[type.caption, { marginTop: space.sm }]}>Facts from your saved heroes and the hero records. The march rule row shows whether each hero meets the March planner's rule that 3★+ heroes at +5 come before anything below +5. This is not a battle simulation.</Text>
        </>
      ) : null}
    </Screen>
  );
}
