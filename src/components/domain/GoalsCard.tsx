import { useDesktop } from '@/lib/layout';
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { Castle, Shield, Star, Target } from 'lucide-react-native';
import { goalProgress, sortGoals } from '@/lib/keep/goals';
import type { KeepGoal } from '@/lib/keep/types';
import { useEffect, useState } from 'react';
import type { Hero } from '@/types/game';
import { listHeroes } from '@/db/repo';
import { CITADEL_MAX, citadelLevels } from '@/data/seed';
import { maxEnhancement } from '@/lib/roster';
import { BUILDING_ID } from '@/lib/calculators';
import { EQUIP_NAME, PIECES, pieceKey } from '@/lib/equipFocus';
import { useAppStore } from '@/store/useAppStore';
import { palette, space, type } from '@/theme';
import { Card, ProgressBar, Row } from '@/components/ui';

/** Home: progress toward the targets already set in the Citadel Planner and Equipment pages. Hidden until one is set. */
/** Where a Royal Council goal's progress comes from. */
export function keepGoalHref(g: KeepGoal): Href {
  return (g.kind === 'building' ? '/tools/buildings' : g.kind === 'hero-stars' && g.ref ? `/hero/${g.ref}` : g.kind === 'collection' ? '/heroes' : '/profile') as Href;
}
export interface GoalRow { key: string; icon: typeof Castle; color: string; title: string; detail: string; ratio: number | null; href: Href; kind: 'citadel' | 'equipment' | 'hero' | 'keep' }
/** Every development goal the player has set (Citadel target, equipment goals, hero wishlist), with progress from their own entries. */
export function useGoalRows(): GoalRow[] {
  const c = useAppStore((s) => s.citadel);
  const wish = useAppStore((s) => s.wishlist);
  const roster = useAppStore((s) => s.roster);
  const keepGoals = useAppStore((s) => s.keepGoals);
  const keep = useAppStore((s) => s.keep);
  const [heroes, setHeroes] = useState<Hero[]>([]);
  useEffect(() => { if (Object.keys(wish).length) listHeroes().then(setHeroes).catch(() => undefined); }, [Object.keys(wish).length]);
  // Older versions could save a target above the highest level.
  const to = Math.min(CITADEL_MAX, c.to);
  const rows: GoalRow[] = [];
  if (c.levelSet && to > c.from) {
    const next = citadelLevels.find((l) => l.level === c.from + 1);
    const req = next?.requires ?? [];
    const met = req.filter((r) => (c.buildingLevels?.[BUILDING_ID[r.building] ?? ''] ?? 0) >= r.level).length;
    rows.push({
      key: 'citadel', kind: 'citadel', icon: Castle, color: palette.gold, title: `Reach Citadel ${to}`, href: '/tools/citadel',
      detail: req.length ? `Citadel ${c.from} now · ${met} of ${req.length} building requirements met for Citadel ${c.from + 1}` : `Citadel ${c.from} now`,
      ratio: req.length ? met / req.length : 0,
    });
  }
  for (const [kind, goal] of Object.entries(c.equipGoals ?? {})) {
    const keys = (PIECES[kind] ?? []).flatMap((g) => g.items.map((i) => pieceKey(kind, g.group, i)));
    const tracked = keys.filter((k) => c.pieceLevels?.[k] !== undefined);
    if (!tracked.length) continue;
    const done = tracked.filter((k) => (c.pieceLevels![k] ?? 0) >= goal).length;
    rows.push({ key: kind, kind: 'equipment', icon: Shield, color: palette.cyan, title: `${EQUIP_NAME[kind] ?? kind} to Lv. ${goal}`, href: '/progression?view=Equipment' as Href, detail: `${done} of ${tracked.length} recorded pieces at Lv. ${goal}`, ratio: done / tracked.length });
  }
  for (const [id, w0] of Object.entries(wish)) {
    const w = { ...w0, enhancement: Math.min(w0.enhancement, maxEnhancement(w0.stars)) };
    const h = heroes.find((x) => x.id === id);
    if (!h) continue;
    const e = roster[id];
    const parts = [w.stars > h.rarity ? `${w.stars}★` : null, w.enhancement ? `+${w.enhancement}` : null].filter(Boolean).join(' ');
    // Steps left instead of a percentage: a star promotion and an enhancement level aren't equal amounts of work.
    const st = e ? Math.max(0, w.stars - e.stars) : 0, en = e ? Math.max(0, w.enhancement - e.enhancement) : 0;
    const left = [st ? `${st} star promotion${st > 1 ? 's' : ''}` : null, en ? `${en} enhancement level${en > 1 ? 's' : ''}` : null].filter(Boolean).join(' and ');
    const ratio = e && !st && !en ? 1 : null;
    rows.push({ key: `w-${id}`, kind: 'hero', icon: Star, color: palette.gold, title: `${h.name}${parts ? ` to ${parts}` : ''}`, href: `/hero/${id}` as Href,
      detail: !e ? 'Not owned yet' : `Now ${e.stars}★ +${e.enhancement} · ${left ? `Left: ${left}` : 'Goal reached'}`, ratio });
  }
  // Royal Council goals from The Royal Keep (same list, so Home and the Keep always agree).
  const facts = { buildings: c.buildingLevels, roster, owned: Object.keys(roster).length, power: keep?.power ?? null };
  for (const g of sortGoals(keepGoals ?? [])) {
    if (g.completed) continue;
    const p = goalProgress(g, facts);
    rows.push({ key: `k-${g.id}`, kind: 'keep', icon: Target, color: palette.gold, title: g.name, href: keepGoalHref(g),
      detail: p.current === null ? 'Not entered yet' : `${p.current.toLocaleString('en-US')} of ${g.target.toLocaleString('en-US')}${p.unit && p.unit !== 'power' ? ` ${p.unit}` : ''}${g.deadline ? ` · by ${g.deadline}` : ''}`, ratio: p.ratio });
  }
  return rows;
}

export function GoalsCard() {
  const desktop = useDesktop();
  const [all, setAll] = useState(false);
  const rows = useGoalRows();
  if (!rows.length) return null;
  // Unfinished goals first; Home shows three unless expanded (desktop shows all).
  const sorted = [...rows].sort((a, b) => Number((a.ratio ?? 0) >= 1) - Number((b.ratio ?? 0) >= 1));
  const shown = all || desktop ? sorted : sorted.slice(0, 3);
  return (
    <View style={{ marginTop: space.md }}>
      <Card>
        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={type.title}>My goals</Text>
          {sorted.length > 3 && !desktop ? <Pressable onPress={() => setAll(!all)} accessibilityRole="button"><Text style={[type.body, { color: palette.cyan }]}>{all ? 'Show fewer' : `View all ${sorted.length}`}</Text></Pressable> : null}
        </Row>
        {shown.map(({ key, icon: Icon, color, title, detail, ratio, href }, i) => (
          <Pressable key={key} onPress={() => router.push(href)} style={{ paddingVertical: space.sm, borderTopWidth: i ? 1 : 0, borderTopColor: palette.border }}>
            <Row gap={space.sm}><Icon size={18} color={color} /><Text style={[type.heading, { flex: 1 }]}>{title}</Text></Row>
            <Text style={[type.caption, { marginTop: 2 }]}>{detail}</Text>
            {ratio === null ? null : <View style={{ marginTop: space.xs }}><ProgressBar ratio={ratio} color={ratio >= 1 ? palette.success : color} /></View>}
          </Pressable>
        ))}
      </Card>
    </View>
  );
}
