import type { LucideIcon } from 'lucide-react-native';
import { BookOpen, BookOpenCheck, CalendarDays, Castle, Coins, Cog, Crown, Flame, FlaskConical, Flower2, Hammer, Hourglass, LayoutGrid, Map, Mountain, Route, Shirt, ShoppingCart, Skull, Snowflake, Sparkles, Swords, Telescope, Tractor, Truck, Users, Wheat } from 'lucide-react-native';

/** Icons named in library data (topics and subject motifs). Unknown names fall back to a book. */
const ICONS: Record<string, LucideIcon> = { BookOpen, BookOpenCheck, CalendarDays, Castle, Coins, Cog, Crown, Flame, FlaskConical, Flower2, Hammer, Hourglass, LayoutGrid, Map, Mountain, Route, Shirt, ShoppingCart, Skull, Snowflake, Sparkles, Swords, Telescope, Tractor, Truck, Users, Wheat };
export const iconFor = (name: string | undefined): LucideIcon => (name && ICONS[name]) || BookOpen;
export const ICON_NAMES = Object.keys(ICONS);
