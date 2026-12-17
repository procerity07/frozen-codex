/** Hero Gallery pieces for The Codex Collection: artwork grid tile and collection summary. */
import { memo, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Expand, Heart } from 'lucide-react-native';
import { TroopEmblem } from '@/components/ui';
import { listHeroes } from '@/db/repo';
import { ArtViewer } from './ArtViewer';
import type { Hero } from '@/types/game';
import { palette, rarityColors, rarityLabels, space, tint, type } from '@/theme';
import { resolveArt } from '@/lib/heroArt';
import { HeroPortrait } from '@/components/domain/HeroPortrait';
import { HERO_TABLES } from '@/components/heroes/heroTables';

const TABLES = HERO_TABLES;
export const hasEnhancedArt = (id: string) => resolveArt(TABLES, id, 'grid').kind !== 'none';

export function ArtTile({ hero, fav, names, onPress }: { hero: Hero; fav: boolean; names: boolean; onPress: () => void }) {
  const art = resolveArt(TABLES, hero.id, 'grid');
  // If the large image fails to load, fall back to the portrait (which itself tries the other size, then the initial).
  const [failed, setFailed] = useState<string | null>(null);
  const rc = (rarityColors as Record<number, string>)[hero.rarity] ?? palette.gold;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`View artwork: ${hero.name}${fav ? ', favourite' : ''}${art.kind === 'none' ? ', enhanced artwork not yet available' : ''}`}
      style={({ hovered, focused }: any) => ({ borderRadius: 10, overflow: 'hidden', borderWidth: focused ? 2 : 1, borderColor: focused ? palette.cyan : hovered ? tint(rc, 0.7) : tint(rc, 0.35), backgroundColor: '#0A0F1C', marginBottom: space.sm })}>
      <View style={{ width: '100%', aspectRatio: 5 / 7, alignItems: 'center', justifyContent: 'center' }}>
        {art.source && failed !== hero.id ? <Image source={art.source} onError={() => setFailed(hero.id)} recyclingKey={hero.id} contentFit="contain" style={{ width: '100%', height: '100%' }} accessible={false} />
          : <View style={{ alignItems: 'center', gap: 6 }}><HeroPortrait hero={hero} size={72} /><Text style={[type.caption, { color: palette.textMuted, textAlign: 'center', paddingHorizontal: 6 }]}>Enhanced artwork not yet available</Text></View>}
        {fav ? <View style={{ position: 'absolute', top: 6, right: 6, padding: 4, borderRadius: 12, backgroundColor: 'rgba(5,8,15,0.6)' }}><Heart size={14} color="#F07A8A" fill="#F07A8A" /></View> : null}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, backgroundColor: tint(rc, 0.7) }} />
      </View>
      {names ? <Text style={{ color: '#F3EBDD', fontSize: 12, fontWeight: '700', textAlign: 'center', paddingVertical: 6, paddingHorizontal: 4 }} numberOfLines={1}>{hero.name}</Text> : null}
    </Pressable>
  );
}

/** Available art, favourites and owned are counted separately; nothing is locked behind ownership. */
export function CollectionStats({ all, favs, roster }: { all: Hero[]; favs: string[]; roster: Record<string, unknown> }) {
  const withArt = all.filter((h) => hasEnhancedArt(h.id));
  const ownedArt = withArt.filter((h) => roster[h.id]).length;
  const favCount = all.filter((h) => favs.includes(h.id)).length;
  const rar = [6, 5, 4, 3, 2].map((r) => ({ r, n: withArt.filter((h) => h.rarity === r).length })).filter((x) => x.n);
  const units = ['Infantry', 'Cavalry', 'Archer', 'All-round', 'Civil'].map((u) => ({ u, n: withArt.filter((h) => h.unitType === u).length })).filter((x) => x.n);
  return (
    <View style={{ gap: 4 }}>
      <Text style={type.body}>{withArt.length} enhanced illustrations · {all.length - withArt.length} heroes not yet illustrated</Text>
      <Text style={type.body}>{favCount} favourites · {ownedArt} illustrated heroes in My Heroes (as you entered them)</Text>
      <Text style={type.caption}>By rarity: {rar.map((x) => `${rarityLabels[x.r as keyof typeof rarityLabels]} ${x.n}`).join(' · ')}</Text>
      <Text style={type.caption}>By troop: {units.map((x) => `${x.u} ${x.n}`).join(' · ')}</Text>
      <Text style={type.caption}>Every illustration can be viewed whether or not you own the hero.</Text>
    </View>
  );
}

/** Hero profile portrait: the enhanced 5:7 illustration (or the existing portrait) that opens The Codex Collection. */
export function ProfileArt({ hero }: { hero: Hero }) {
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState<Hero[]>([]);
  useEffect(() => { listHeroes({}).then(setAll).catch(() => setAll([hero])); }, [hero]);
  const art = resolveArt(TABLES, hero.id, 'grid');
  const [failed, setFailed] = useState<string | null>(null);
  const rc = (rarityColors as Record<number, string>)[hero.rarity] ?? palette.gold;
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`View artwork of ${hero.name} in The Codex Collection`}
        style={({ focused }: any) => ({ borderRadius: 8, overflow: 'hidden', borderWidth: focused ? 2 : 1, borderColor: focused ? palette.cyan : tint(rc, 0.5) })}>
        {art.source && failed !== hero.id ? <Image source={art.source} onError={() => setFailed(hero.id)} contentFit="contain" style={{ width: 80, height: 112, backgroundColor: '#0A0F1C' }} accessible={false} /> : <View style={{ padding: 4 }}><HeroPortrait hero={hero} size={72} /></View>}
        <View style={{ position: 'absolute', right: 3, bottom: 3, padding: 3, borderRadius: 10, backgroundColor: 'rgba(5,8,15,0.65)' }}><Expand size={12} color="#F3EBDD" /></View>
      </Pressable>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" hitSlop={8} style={{ minHeight: 28, justifyContent: 'center' }}>
        <Text style={[type.caption, { color: palette.gold, fontWeight: '700' }]}>View Artwork</Text>
      </Pressable>
      <ArtViewer open={open} heroes={all.length ? all : [hero]} contextLabel="All Heroes" allHeroes={all.length ? all : [hero]} startId={hero.id} onClose={() => setOpen(false)} />
    </View>
  );
}

/**
 * Roster grid card: complete portrait (no text baked in), thin rarity frame from verified data, small troop emblem,
 * discreet favourite star, name in up to two lines, and owned progress only when it is known.
 */
export const GridHeroCard = memo(function GridHeroCard({ hero, fav, owned, onPress, highlighted }: {
  hero: Hero; fav: boolean; owned?: { stars: number; level: number; enhancement: number }; onPress: () => void; highlighted?: boolean;
}) {
  const art = resolveArt(TABLES, hero.id, 'grid');
  const rc = (rarityColors as Record<number, string>)[owned?.stars ?? hero.rarity] ?? palette.border;
  const label = `${hero.name}, ${rarityLabels[hero.rarity as keyof typeof rarityLabels] ?? `${hero.rarity} star`} ${hero.unitType}${owned ? `, owned ${owned.stars} star level ${owned.level}` : ''}${fav ? ', favourite' : ''}`;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ hovered, focused, pressed }: any) => ({ marginBottom: space.sm, borderRadius: 10, overflow: 'hidden', backgroundColor: palette.surface, borderWidth: focused ? 2 : 1,
        borderColor: focused ? palette.cyan : hovered || highlighted ? tint(rc, 0.9) : tint(rc, 0.55), opacity: pressed ? 0.85 : 1 })}>
      <View style={{ width: '100%', aspectRatio: 5 / 7, backgroundColor: '#0A0F1C', alignItems: 'center', justifyContent: 'center' }}>
        {art.source ? <Image source={art.source} recyclingKey={hero.id} contentFit="cover" style={{ width: '100%', height: '100%' }} accessible={false} transition={100} />
          : <HeroPortrait hero={hero} size={64} emblem={false} />}
        <View style={{ position: 'absolute', top: 4, left: 4, padding: 2, borderRadius: 10, backgroundColor: 'rgba(5,8,15,0.6)' }}><TroopEmblem type={hero.unitType} size={16} /></View>
        {fav ? <View style={{ position: 'absolute', top: 4, right: 4, padding: 3, borderRadius: 10, backgroundColor: 'rgba(5,8,15,0.6)' }}><Heart size={12} color="#F07A8A" fill="#F07A8A" /></View> : null}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2, backgroundColor: rc }} />
      </View>
      <View style={{ paddingHorizontal: 6, paddingVertical: 5, minHeight: 40, justifyContent: 'center' }}>
        <Text style={{ color: palette.text, fontSize: 13, fontWeight: '700', textAlign: 'center', lineHeight: 16 }} numberOfLines={2}>{hero.name}</Text>
        {owned ? <Text style={{ color: palette.textMuted, fontSize: 11, textAlign: 'center' }} numberOfLines={1}>{`${owned.stars}★ · Lv ${owned.level}`}</Text> : null}
      </View>
    </Pressable>
  );
});
