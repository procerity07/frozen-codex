import { Text, View } from 'react-native';
import { Star } from 'lucide-react-native';
import type { Hero } from '@/types/game';
import { useAppStore } from '@/store/useAppStore';
import { maxEnhancement, maxStars } from '@/lib/roster';
import { palette, space, type } from '@/theme';
import { Button, Card, SectionHeader, Stepper } from '@/components/ui';

/** Hero page: add the hero to the wish list with a target, and where it can be obtained. */
export function WishCard({ hero }: { hero: Hero }) {
  const w = useAppStore((s) => s.wishlist[hero.id]);
  const setWish = useAppStore((s) => s.setWish);
  const top = maxStars(hero);
  return (
    <>
      <SectionHeader title="Wish list" icon={Star} />
      <Card>
        {w ? (
          <>
            <Stepper label="Target stars" value={w.stars} min={hero.rarity} max={top} onChange={(n) => setWish(hero.id, { stars: n, enhancement: Math.min(w.enhancement, maxEnhancement(n)) })} />
            <View style={{ marginTop: space.sm }}><Stepper label="Target enhancement" value={Math.min(w.enhancement, maxEnhancement(w.stars))} min={0} max={maxEnhancement(w.stars)} onChange={(n) => setWish(hero.id, { ...w, enhancement: n })} /></View>
            <View style={{ marginTop: space.sm }}><Button compact variant="ghost" label="Remove from wish list" onPress={() => setWish(hero.id, null)} /></View>
          </>
        ) : <Button icon={Star} variant="secondary" label="Add to wish list" onPress={() => setWish(hero.id, { stars: hero.rarity, enhancement: 0 })} />}
        {hero.sources.length ? <Text style={[type.caption, { marginTop: space.sm }]}>Obtained from: {hero.sources.join(', ')}</Text> : null}
        {w ? <Text style={[type.caption, { marginTop: 2, color: palette.textMuted }]}>Shown in My goals on Home and highlighted in Shops.</Text> : null}
      </Card>
    </>
  );
}
