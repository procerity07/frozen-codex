/** Small line icons for reward items, matched from the item name. */
import { Clock3, Coins, Crown, Gem, Hammer, Package, Scroll, Sparkles, Sprout, TreePine, Mountain, Anvil, Zap } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';

const RULES: [RegExp, LucideIcon, string][] = [
  [/\+\d+%/i, Zap, '#34D399'],
  [/speedup/i, Clock3, '#7DD3FC'],
  [/diamond/i, Gem, '#60A5FA'],
  [/food/i, Sprout, '#F2C94C'],
  [/wood/i, TreePine, '#B7791F'],
  [/stone/i, Mountain, '#94A3B8'],
  [/iron/i, Anvil, '#CBD5E1'],
  [/choice card|hero|shard/i, Crown, '#F2C94C'],
  [/coin/i, Coins, '#E5E7EB'],
  [/scroll|book/i, Scroll, '#F5DEB3'],
  [/essence|crystal|spinel/i, Sparkles, '#A78BFA'],
  [/boost|\+30%|\+25%/i, Zap, '#34D399'],
  [/build|construction/i, Hammer, '#F2C94C'],
  [/chest|pack/i, Package, '#F2C94C'],
];

export function iconFor(name: string): { Icon: LucideIcon; color: string } | null {
  const r = RULES.find(([re]) => re.test(name));
  return r ? { Icon: r[1], color: r[2] } : null;
}

export function ResourceIcon({ name, size = 13 }: { name: string; size?: number }) {
  const m = iconFor(name);
  return m ? <m.Icon size={size} color={m.color} strokeWidth={2.2} /> : null;
}
