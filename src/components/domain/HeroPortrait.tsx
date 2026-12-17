import { useState } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import type { Hero } from '@/types/game';
import { palette, radius, rarityColors, tint } from '@/theme';
import { ElementEmblem } from '@/components/ui';
import { HERO_TABLES } from '@/components/heroes/heroTables';
import { heroFocus, portraitSources } from '@/lib/heroArt';
import { useAppStore } from '@/store/useAppStore';

const tables = HERO_TABLES;

/**
 * Hero portrait from the enhanced artwork stored with the app (looked up by hero id only). Small slots use the
 * thumbnail, larger ones the 320 × 448 file. If a file fails, the other local size for the same hero is tried once,
 * then the initial-letter badge. Turning portraits off in Settings shows initials everywhere.
 */
export function HeroPortrait({ hero, size = 48, stars, emblem = true, shape = 'rounded' }: {
  hero: Pick<Hero, 'id' | 'name' | 'element' | 'rarity'>; size?: number; stars?: number; emblem?: boolean; shape?: 'rounded' | 'circle';
}) {
  const enabled = useAppStore((s) => s.showPortraits);
  const small = size <= 60;
  const sources = portraitSources(tables, hero.id, small);
  const [attempt, setAttempt] = useState({ id: hero.id, n: 0 });
  const n = attempt.id === hero.id ? attempt.n : 0;
  const source = enabled ? sources[n] : undefined;
  const f = heroFocus(hero.id);

  const rc = rarityColors[(stars ?? hero.rarity) as keyof typeof rarityColors] ?? palette.textMuted;
  const r = shape === 'circle' ? size / 2 : size >= 60 ? 14 : radius.md;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${hero.name} portrait`}
      style={{ width: size, height: size, borderRadius: r, borderWidth: size >= 60 ? 2 : 1.5, borderColor: rc, backgroundColor: tint(rc, 0.1), alignItems: 'center', justifyContent: 'center', overflow: 'visible' }}>
      {source != null ? (
        <Image
          source={source}
          style={{ width: size - 3, height: size - 3, borderRadius: Math.max(0, r - 1) }}
          contentFit="cover"
          contentPosition={{ top: `${f.y}%`, left: `${f.x}%` }}
          cachePolicy="memory-disk"
          recyclingKey={`${hero.id}-${small ? 't' : 'f'}-${n}`}
          transition={120}
          accessible={false}
          onError={() => setAttempt({ id: hero.id, n: n + 1 })}
        />
      ) : (
        <Text style={{ fontSize: Math.round(size * 0.46), fontWeight: '800', color: rc }}>{hero.name.slice(0, 1)}</Text>
      )}
      {emblem ? <View style={{ position: 'absolute', right: -6, bottom: -6 }}><ElementEmblem element={hero.element} size={Math.max(16, Math.round(size * 0.36))} /></View> : null}
    </View>
  );
}
