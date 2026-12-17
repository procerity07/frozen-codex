import type { Href } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { Bell, Gauge, Columns2, BookOpen, Brain, Building2, Castle, Crown, Database, Dumbbell, Flag, Gift, Hourglass, LayoutGrid, Mail, Package, ScanLine, Search, Settings, Shield, ShoppingCart, Swords, Target, TrendingUp, Users } from 'lucide-react-native';

export interface Tool { label: string; sub: string; icon: LucideIcon; href: Href; keys?: string }
/** Only tools that exist in the app; each opens its screen (or the right section of a tab). */
export const GROUPS: { title: string; tools: Tool[] }[] = [
  { title: 'Everyday tools', tools: [
    { label: 'Gift Codes', sub: 'Copy and redeem codes', icon: Gift, href: '/tools/gift-codes', keys: 'redeem rewards' },
    { label: "Sophia's Test", sub: 'Find quiz answers', icon: Brain, href: '/tools/sophia', keys: 'quiz question' },
    { label: 'My Alarms', sub: 'Event alarms and reminders', icon: Bell, href: '/tools/reminders', keys: 'notifications reminder' },
    { label: 'Search', sub: 'Heroes, events, guides and items', icon: Search, href: '/tools/search', keys: 'find' },
  ] },
  { title: 'Planning & calculators', tools: [
    { label: 'Citadel Planner', sub: 'What your next level needs', icon: Castle, href: '/tools/citadel', keys: 'upgrade resources cost' },
    { label: 'Buildings', sub: 'Levels and what to build next', icon: Building2, href: '/tools/buildings', keys: 'upgrade' },
    { label: 'Equipment', sub: 'The Royal Armoury: gear, runes, totems and holystones', icon: TrendingUp, href: '/progression?view=Equipment', keys: 'gear rune totem holystone essence royal armoury upgrade planner materials inventory' },
    { label: 'Items that expire', sub: 'Event currencies to spend or keep', icon: Hourglass, href: '/tools/item-expiry', keys: 'expiry currency resource save spend' },
    { label: 'Where items score', sub: 'Which event days give points for an item', icon: Target, href: '/tools/item-scoring', keys: 'spend save score points item speedup diamond essence event' },
    { label: 'Troop training', sub: 'Cost and time to train troops', icon: Dumbbell, href: '/tools/training', keys: 'train troops soldiers resources speed' },
    { label: 'Scan equipment', sub: 'Read levels from screenshots', icon: ScanLine, href: '/tools/scan-equipment', keys: 'screenshot ocr' },
  ] },
  { title: 'Heroes & alliance', tools: [
    { label: 'My Heroes', sub: 'Add or update the heroes you own', icon: Crown, href: '/tools/roster-setup', keys: 'roster scan screenshot' },
    { label: 'Compare heroes', sub: 'Two heroes side by side, as you own them', icon: Columns2, href: '/tools/compare', keys: 'compare versus vs hero which' },
    { label: 'March planner', sub: 'Recommended march from your heroes', icon: Flag, href: '/tools/march', keys: 'march team formation lineup battle' },
    { label: 'Alliance mail', sub: 'Ready-made Discord and in-game messages', icon: Mail, href: '/tools/alliance-mail', keys: 'mail message discord announcement' },
    { label: 'Hive Planner', sub: 'Plan your alliance hive', icon: LayoutGrid, href: '/tools/hive', keys: 'alliance map castles' },
    { label: 'Alliance events', sub: 'Your alliance times and schedule', icon: Users, href: '/events?view=All%20Events' as Href, keys: 'infernal gate showdown' },
    { label: 'Matchups', sub: 'Troop and element counters', icon: Swords, href: '/heroes?view=Reference' as Href, keys: 'counter troop triangle element' },
  ] },
  { title: 'Knowledge base', tools: [
    { label: 'The Codex Library', sub: 'Community guides by players', icon: BookOpen, href: '/tools/guides?view=Guides' as Href, keys: 'learn guides game guides authors' },
    { label: 'Shops', sub: 'What each shop sells', icon: ShoppingCart, href: '/tools/guides?view=Shops' as Href, keys: 'buy store' },
    { label: 'Items explained', sub: 'What your items do', icon: Package, href: '/tools/guides?view=Items' as Href, keys: 'bag inventory' },
    { label: 'Build the Codex', sub: 'Send screenshots of missing game data', icon: Database, href: '/tools/build-the-codex', keys: 'missing unverified data gaps contribute screenshot help verify' },
  ] },
  { title: 'App', tools: [
    { label: 'Time calculator', sub: 'Any build, research, training or healing time with your speed bonuses', icon: Gauge, href: '/tools/bonuses', keys: 'time duration speed calculator bonus buff speed temporary preset research healing training construction time' },
    { label: 'Settings', sub: 'Alerts, language, backup', icon: Settings, href: '/tools/settings', keys: 'backup import export language' },
    { label: 'My Castle', sub: 'Your account and stats', icon: Shield, href: '/profile' as Href, keys: 'account castle profile' },
  ] },
];


export const ALL_TOOLS: Tool[] = GROUPS.flatMap((g) => g.tools);
/** Old tool names saved in favourites and recent tools, mapped to their current names. */
const RENAMED: Record<string, string> = { 'Game Guides': 'The Codex Library' };
/** Finds a tool by its label, including labels saved before a rename. */
export const findTool = (label: string): Tool | undefined => ALL_TOOLS.find((t) => t.label === (RENAMED[label] ?? label));
/** Home's quick tools when the player has not picked favourites. */
export { MAX_FAVOURITES } from '@/store/useAppStore';
export const DEFAULT_FAVOURITES = ['Gift Codes', "Sophia's Test", 'Hive Planner'];
