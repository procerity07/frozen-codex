import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronDown, ChevronRight } from 'lucide-react-native';
import { heroes as seedHeroes } from '@/data/seed';
import { Button, Card, Row } from '@/components/ui';
import { HeroPortrait } from '@/components/domain/HeroPortrait';
import { useAppStore } from '@/store/useAppStore';
import { civilBonuses, type CivilBonus } from '@/lib/roster';
import { palette, space, type } from '@/theme';

const STAT_NAMES: Record<string, string> = {
  buildSpeed: 'Construction speed', buildCost: 'Construction cost', researchSpeed: 'Research speed', troopCap: 'Troop capacity',
  trainSpeed: 'Training speed', gatherSpeed: 'Gathering speed', healSpeed: 'Healing speed', resourceOutput: 'Resource output',
};
const CATEGORY_OF: Record<string, string> = {
  buildSpeed: 'Construction', buildCost: 'Construction', researchSpeed: 'Research', trainSpeed: 'Training', healSpeed: 'Healing',
  gatherSpeed: 'Gathering', resourceOutput: 'Resource production', troopCap: 'Troops',
};
const ORDER = ['Construction', 'Research', 'Training', 'Healing', 'Resource production', 'Gathering', 'Troops', 'Other'];

export interface BonusTotal { key: string; label: string; unit: string; sum: number; parts: CivilBonus[]; unknown: CivilBonus[]; locked: CivilBonus[] }

/**
 * Groups owned heroes' civil skills by what they boost. Only exact, unlocked values are added; values the app doesn't have
 * and locked skills are listed but never counted. Units are kept apart (a % and a flat amount are separate lines).
 */
export function heroBonusTotals(bonuses: CivilBonus[]): BonusTotal[] {
  const map = new Map<string, BonusTotal>();
  for (const b of bonuses) {
    const unit = b.unit === '%' ? '%' : b.unit === 'min' ? ' min' : '';
    const key = `${b.stat ?? `skill:${b.skill}`}|${unit}`;
    const t = map.get(key) ?? { key, label: b.stat ? STAT_NAMES[b.stat] ?? b.stat : b.skill, unit, sum: 0, parts: [], unknown: [], locked: [] };
    if (!b.active) t.locked.push(b);
    else if (b.value === null) t.unknown.push(b);
    else { t.sum += b.value; t.parts.push(b); }
    map.set(key, t);
  }
  return [...map.values()];
}

const fmt = (n: number) => (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toFixed(1));
const signed = (n: number, unit: string) => `${n < 0 ? '−' : '+'}${fmt(Math.abs(n))}${unit}`;
const byId = new Map(seedHeroes.map((h) => [h.id, h]));

/** Heroes › Hero Tools › Hero Bonuses: the known contributions of the player's owned heroes. */
export function HeroBonuses() {
  const roster = useAppStore((s) => s.roster);
  const [open, setOpen] = useState<string | null>(null);
  const groups = useMemo(() => {
    const owned = seedHeroes.filter((h) => roster[h.id]);
    const totals = heroBonusTotals(civilBonuses(owned, roster));
    const cats = new Map<string, BonusTotal[]>();
    for (const t of totals) {
      const stat = t.key.split('|')[0]!;
      const c = CATEGORY_OF[stat] ?? 'Other';
      cats.set(c, [...(cats.get(c) ?? []), t]);
    }
    return ORDER.filter((c) => cats.has(c)).map((c) => ({ name: c, items: cats.get(c)!.sort((a, b) => Number(!!b.parts.length) - Number(!!a.parts.length) || a.label.localeCompare(b.label)) }));
  }, [roster]);

  if (!Object.keys(roster).length) {
    return (
      <Card>
        <Text style={type.bodySecondary}>Add the heroes you own to see the bonuses they give.</Text>
        <View style={{ marginTop: space.sm }}><Button compact label="Add my heroes" onPress={() => router.push('/tools/roster-setup')} /></View>
      </Card>
    );
  }
  if (!groups.length) return <Card><Text style={type.bodySecondary}>None of your heroes have civil (city) skills.</Text></Card>;

  return (
    <View style={{ gap: space.sm }}>
      <Text style={type.caption}>Known hero contributions only. Locked skills and values the app hasn't verified are listed but not added, so a total can be partial. Your Lord Details totals already include these; calculators never add them twice.</Text>
      {groups.map((g) => (
        <Card key={g.name} style={{ paddingVertical: space.sm }}>
          <Text style={[type.caption, { color: palette.gold, fontWeight: '700', letterSpacing: 1 }]}>{g.name.toUpperCase()}</Text>
          {g.items.map((t) => {
            const isOpen = open === t.key;
            const partial = t.unknown.length > 0;
            const n = new Set([...t.parts, ...t.unknown].map((p) => p.heroId)).size;
            return (
              <View key={t.key} style={{ borderTopWidth: 1, borderTopColor: palette.border, marginTop: 6, paddingTop: 6 }}>
                <Pressable onPress={() => setOpen(isOpen ? null : t.key)} accessibilityRole="button" accessibilityState={{ expanded: isOpen }} accessibilityLabel={`${t.label}, view contributing heroes`}>
                  <Row style={{ alignItems: 'center', gap: space.sm }}>
                    {isOpen ? <ChevronDown size={14} color={palette.textMuted} /> : <ChevronRight size={14} color={palette.textMuted} />}
                    <View style={{ flex: 1 }}>
                      <Text style={type.body}>{t.label}</Text>
                      <Text style={type.caption}>{[`${n} hero${n === 1 ? '' : 'es'}`, partial ? 'partial total: some values not verified' : '', t.locked.length ? `${t.locked.length} locked` : ''].filter(Boolean).join(' · ')}</Text>
                    </View>
                    <Text style={[type.heading, { color: t.parts.length ? palette.success : palette.textMuted }]} noTranslate>{t.parts.length ? signed(t.sum, t.unit) : '—'}</Text>
                  </Row>
                </Pressable>
                {isOpen ? (
                  <View style={{ marginTop: 6, gap: 4 }}>
                    {[...t.parts, ...t.unknown, ...t.locked].map((p, i) => {
                      const h = byId.get(p.heroId);
                      return (
                        <Pressable key={i} onPress={() => router.push(`/hero/${p.heroId}`)} accessibilityRole="link" accessibilityLabel={`${p.hero}: ${p.skill}`}>
                          <Row style={{ alignItems: 'center', gap: space.sm }}>
                            {h ? <HeroPortrait hero={h} size={28} emblem={false} /> : null}
                            <View style={{ flex: 1 }}>
                              <Text style={[type.caption, { color: palette.text }]} noTranslate>{p.hero}</Text>
                              <Text style={type.caption} numberOfLines={2}>{p.skill}</Text>
                            </View>
                            <Text style={[type.caption, { color: p.active && p.value !== null ? palette.text : palette.textMuted, maxWidth: 140, textAlign: 'right' }]}>{p.active && p.value !== null ? signed(p.value, t.unit) : p.note}</Text>
                          </Row>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            );
          })}
        </Card>
      ))}
    </View>
  );
}
