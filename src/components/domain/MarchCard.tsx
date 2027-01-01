import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Lightbulb, Save, Swords } from 'lucide-react-native';
import { HeroPortrait } from './HeroPortrait';
import { Button, Card, Chip, Row, CollapsibleSection, DetailView, haptic } from '@/components/ui';
import { MARCH_TYPES, marchTips, recommendMarch, type MarchMode, type MarchType } from '@/lib/march';
import { enhancementLabel, type RosterEntry } from '@/lib/roster';
import { useAppStore } from '@/store/useAppStore';
import { MAX_MARCHES } from '@/lib/backupSchema';
import { showMessage } from '@/components/ui/showMessage';
import { elementColors, palette, space, type } from '@/theme';
import type { Hero } from '@/types/game';

const ROLE_LABEL = { core: 'Core', hybrid: 'Hybrid', 'troop-buffer': 'Troop ATK' } as const;

/** The recommended heroes for one troop type, with tips, notes and a save button. */
export function MarchResult({ heroes, roster, troop, mode }: { heroes: Hero[]; roster: Record<string, RosterEntry>; troop: MarchType; mode: MarchMode }) {
  const plan = useMemo(() => recommendMarch(heroes, roster, troop, mode), [heroes, roster, troop, mode]);
  const tips = useMemo(() => marchTips(heroes, roster, troop, mode), [heroes, roster, troop, mode]);
  const formations = useAppStore((s) => s.formations);
  const saveFormation = useAppStore((s) => s.saveFormation);
  const save = () => {
    if (Object.keys(formations).length >= MAX_MARCHES) { showMessage('Too many saved marches', `You can keep ${MAX_MARCHES}. Delete one you no longer need first.`); return; }
    const n = Object.values(formations).filter((f) => f.troop === troop).length;
    saveFormation(`f${Date.now()}`, { name: `${troop} march${n ? ` ${n + 1}` : ''}`, troop, heroIds: plan.picks.map((p) => p.hero.id) });
    haptic();
  };

  return (
      <>
        {plan.picks.length === 0 ? (
          <Text style={[type.bodySecondary, { marginTop: space.md }]}>Add military heroes to My Heroes (open a hero → "I own this hero") to get a recommendation.</Text>
        ) : (
          <View style={{ marginTop: space.md, gap: space.sm }}>
            {plan.picks.map((p, i) => (
              <Pressable key={p.hero.id} onPress={() => { haptic(); router.push(`/hero/${p.hero.id}`); }}>
                <Row style={{ alignItems: 'center' }}>
                  <Text style={[type.heading, { width: 18, color: palette.textSecondary }]} noTranslate>{i + 1}</Text>
                  <HeroPortrait hero={p.hero} size={40} stars={p.entry.stars} />
                  <View style={{ flex: 1 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text style={[type.body, { color: elementColors[p.hero.element] ?? palette.text, fontWeight: '700' }]} noTranslate>{p.hero.name}</Text>
                      <Text style={[type.caption, { color: p.role === 'core' ? palette.cyan : palette.gold }]}>{`${ROLE_LABEL[p.role]} · ${p.hero.unitType}`}</Text>
                    </Row>
                    <Text style={type.caption} noTranslate>{p.reason}</Text>
                  </View>
                </Row>
              </Pressable>
            ))}
          </View>
        )}
        {plan.picks.length ? <View style={{ marginTop: space.sm }}><Button compact variant="secondary" icon={Save} label="Save this march" onPress={save} /></View> : null}
        {tips.length ? (
          <View style={{ marginTop: space.md, gap: space.sm }}>
            <Row style={{ alignItems: 'center' }}>
              <Lightbulb size={16} color={palette.gold} />
              <Text style={[type.body, { flex: 1, fontWeight: '700' }]}>Tips to hit harder</Text>
            </Row>
            {tips.map((t) => (
              <Pressable key={t.hero.id} accessibilityRole="button" onPress={() => { haptic(); router.push(`/hero/${t.hero.id}`); }}>
                <Row style={{ alignItems: 'center' }}>
                  <HeroPortrait hero={t.hero} size={40} stars={t.entry.stars} />
                  <View style={{ flex: 1 }}>
                    <Text style={[type.body, { fontWeight: '700' }]}>{`${t.hero.name} ${enhancementLabel(t.entry.enhancement)} → +5 · ${t.shards} shards`}</Text>
                    <Text style={type.caption}>{[`Troop skill ${t.mainFrom}% → 500%`, ...t.atk.map((a) => `${a.skill} +${a.from}% → +${a.to}%`)].join(' · ')}</Text>
                    {t.inMarch ? null : <Text style={type.caption}>{t.replaces ? `Would take ${t.replaces.name}’s place in this march.` : 'Would join this march.'}</Text>}
                  </View>
                </Row>
              </Pressable>
            ))}
            <Text style={type.caption}>{`${tips.length > 1 ? 'Start at the top. ' : ''}Only 3★ and 4★ heroes are suggested, because 5★ shards are much harder to get.`}</Text>
          </View>
        ) : null}
        {plan.notes.map((n) => <Text key={n} style={[type.caption, { marginTop: space.sm, color: palette.gold }]}>{n}</Text>)}
      </>
  );
}

export function MarchCard({ heroes, roster }: { heroes: Hero[]; roster: Record<string, RosterEntry> }) {
  const focus = useAppStore((s) => s.troopFocus);
  const [troop, setTroop] = useState<MarchType>(MARCH_TYPES.includes(focus as MarchType) ? (focus as MarchType) : 'Cavalry');
  const [mode, setMode] = useState<MarchMode>('advanced');

  return (
    <>
      <CollapsibleSection title="Recommended march" icon={Swords} subtitle="Built from My Heroes. Civil heroes are never used.">
      <Card>
        <DetailView advancedLabel="How heroes are ranked" essential={<>
        <Row style={{ flexWrap: 'wrap' }}>
          {MARCH_TYPES.map((t) => <Chip key={t} label={t} active={troop === t} onPress={() => setTroop(t)} />)}
        </Row>
        <Text style={[type.caption, { marginTop: space.sm }]}>Formation</Text>
        <Row style={{ flexWrap: 'wrap', marginTop: 2 }}>
          <Chip label="Same troop type · 5 matching" active={mode === 'beginner'} onPress={() => setMode('beginner')} />
          <Chip label="Hybrid · 4 matching + 1 support" active={mode === 'advanced'} onPress={() => setMode('advanced')} />
        </Row>

        <MarchResult heroes={heroes} roster={roster} troop={troop} mode={mode} />
        </>} advanced={<>
        <Text style={[type.caption, { marginTop: space.xs }]}>
          {mode === 'advanced'
            ? `Four ${troop} heroes plus one off-type: in Monster Dens only four same-type troop skills activate. Best fifth: a hybrid whose skill boosts ${troop}, otherwise an all-troop ATK hero (e.g. Sodoma, Freya, Tutanhet).`
            : `Five ${troop} heroes. Good while you are building up your heroes.`}
        </Text>
        <Text style={[type.caption, { marginTop: space.sm }]}>Ranked by troop skill strength: any 3★ or higher hero at +5 comes first, ahead of every hero below +5. After that, enhancement (+3 = 200%, +5 = 500%) weighted by stars, so a 5★ +4 beats a 2★ +5; then stars, then skills that boost {troop}, then level. In a hybrid formation the fifth hero is another troop type with a {troop} ATK skill (hybrid) or a Troop ATK skill; heroes that only boost their own type are never used.</Text>
        </>} />
      </Card>
      </CollapsibleSection>
    </>
  );
}
