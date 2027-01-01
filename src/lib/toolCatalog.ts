import type { Href } from 'expo-router';
import type { LucideIcon } from 'lucide-react-native';
import { Bell, BookOpen, Brain, Building2, CalendarDays, Castle, Columns2, Crown, Database, Dumbbell, Flag, Flame, FlaskConical, Gauge, Gem, Gift, LayoutGrid, Library, ListChecks, Mail, MessageCircleQuestion, Package, ScanLine, Search, Settings, Shield, ShoppingCart, Swords, Target, Users } from 'lucide-react-native';

export interface Tool { label: string; sub: string; icon: LucideIcon; href: Href; keys?: string;
  /** Reached from another tool in its category, so it isn't listed there; search, pins and recent tools still find it. */
  inside?: boolean }
export type WorkshopArt = 'kingdom-development' | 'heroes-formations' | 'alliance' | 'events' | 'knowledge-library';
export interface ToolGroup { title: string; blurb: string; art?: WorkshopArt; tools: Tool[] }

/** Only tools that exist in the app; each opens its screen (or the right view of a screen). */
export const GROUPS: ToolGroup[] = [
  { title: 'Everyday', blurb: 'Gift codes, quiz answers and alarms', tools: [
    { label: 'Ask the Codex', sub: 'Type a question, get an answer', icon: MessageCircleQuestion, href: '/tools/helper', keys: 'help helper assistant question chat ask' },
    { label: 'Gift Codes', sub: 'Copy and redeem codes', icon: Gift, href: '/tools/gift-codes', keys: 'redeem rewards' },
    { label: "Sophia's Test", sub: 'Find quiz answers', icon: Brain, href: '/tools/sophia', keys: 'quiz question' },
    { label: 'My Alarms', sub: 'Event alarms and reminders', icon: Bell, href: '/tools/reminders', keys: 'notifications reminder' },
  ] },
  { title: 'Castle & Gear', art: 'kingdom-development', blurb: 'Citadel, buildings, research, equipment, dragon and build times', tools: [
    { label: 'Kingdom Development', sub: 'Citadel Planner, Buildings, Research and cost tables', icon: Castle, href: '/tools/citadel', keys: 'upgrade resources growth' },
    { label: 'Royal Armoury', sub: 'Gear, runes, totems, holystones and draconic stones, with the scanner', icon: Shield, href: '/progression?view=Equipment' as Href, keys: 'equipment gear rune totem holystone essence upgrade planner materials inventory stars growth' },
    { label: 'Citadel Planner', sub: 'Your next Citadel level: order, time and costs', icon: Castle, href: '/tools/citadel', keys: 'kingdom development upgrade resources cost growth citadel planner', inside: true },
    { label: 'Buildings', sub: 'Edit building levels, bulk updates and targets', icon: Building2, href: '/tools/buildings', keys: 'kingdom development upgrade levels growth my buildings', inside: true },
    { label: 'Research', sub: 'Institute research costs, time and power to your goals', icon: FlaskConical, href: '/tools/research', keys: 'kingdom development institute research tech science economy combat defense apocalypse war rage contest formations unit tactics', inside: true },
    { label: 'Building reference', sub: 'Cost tables, descriptions and unlocks', icon: Library, href: '/progression?view=Citadel%20%26%20Buildings' as Href, keys: 'kingdom development citadel levels building costs growth table', inside: true },
    { label: 'Dragon & Glory', sub: 'Dragon, Draconic Stones, Lair cost cuts and Building Glory', icon: Flame, href: '/progression?view=Dragon%20%26%20Glory' as Href, keys: 'dragon draconic stones lair glory growth' },
    { label: 'Scan equipment', sub: 'Read levels from screenshots', icon: ScanLine, href: '/tools/scan-equipment', keys: 'screenshot ocr', inside: true },
    { label: 'Time calculator', sub: 'Any build, research, training or healing time with your speed bonuses', icon: Gauge, href: '/tools/bonuses', keys: 'time duration speed calculator bonus buff temporary preset research healing training construction my bonuses' },
  ] },
  { title: 'Heroes & Troops', art: 'heroes-formations', blurb: 'Your heroes, comparison, marches and training', tools: [
    { label: 'My Heroes', sub: 'The heroes you own', icon: Crown, href: '/heroes?view=Mine' as Href, keys: 'roster owned' },
    { label: 'Manage Hero Roster', sub: 'Add or update many heroes at once, or scan', icon: Users, href: '/tools/roster-setup', keys: 'roster scan screenshot bulk setup' },
    { label: 'Hero Specialty', sub: 'Plan the stone board and see its bonuses', icon: Gem, href: '/tools/specialty' as Href, keys: 'speciality specialty stones board tiles pattern layout calculator fire ice nature light dark troop attack' },
    { label: 'Compare heroes', sub: 'Two heroes side by side, as you own them', icon: Columns2, href: '/tools/compare', keys: 'compare versus vs hero which' },
    { label: 'Best march for dens', sub: 'Upload your heroes and see your best marches', icon: Swords, href: '/tools/den-march' as Href, keys: 'what is my best march for dens den monster rally march team upload heroes screenshot scan lineup' },
    { label: 'March planner', sub: 'Recommended march from your heroes', icon: Flag, href: '/tools/march', keys: 'march team formation lineup battle' },
    { label: 'Troop training', sub: 'Cost and time to train troops', icon: Dumbbell, href: '/tools/training', keys: 'train troops soldiers resources speed' },
    { label: 'Matchups', sub: 'Troop and element counters', icon: Swords, href: '/heroes?view=Reference' as Href, keys: 'counter troop triangle element' },
  ] },
  { title: 'Alliance', art: 'alliance', blurb: 'Hive Planner, Conquest of Lords, Showdown and alliance mail', tools: [
    { label: 'Hive Planner', sub: 'Plan your alliance hive', icon: LayoutGrid, href: '/tools/hive', keys: 'alliance map castles' },
    { label: 'Conquest of Lords planner', sub: 'Sign-ups, captains and shifts for the Hall of Might', icon: Crown, href: '/cl' as Href, keys: 'conquest lords hall of might spire captain rally shift sign up signup garrison' },
    { label: 'Showdown Helper', sub: 'What your Alliance Showdown quest needs, and your points', icon: ListChecks, href: '/tools/showdown' as Href, keys: 'alliance showdown quest task materials calculator points phase attempts' },
    { label: 'Alliance mail', sub: 'Design mail, bulletins and chat messages', icon: Mail, href: '/tools/alliance-mail', keys: 'mail message discord announcement bulletin chat designer' },
  ] },
  { title: 'Events & Items', art: 'events', blurb: 'Calendar, what to save or spend, and what items do', tools: [
    { label: 'Event calendar', sub: 'Every event, when it runs and your alliance times', icon: CalendarDays, href: '/events?view=All%20Events' as Href, keys: 'schedule calendar all alliance events infernal gate showdown' },
    { label: 'Event scoring', sub: 'Which event days give points for an item', icon: Gauge, href: '/tools/items?view=scoring' as Href, keys: 'spend save score points speedup diamond essence where items score' },
    { label: 'Personal Strategy', sub: 'What to save and spend for your events, with a daily briefing', icon: Target, href: '/tools/strategy' as Href, keys: 'strategy save spend saving spending protect reserve briefing ace lord arms race readiness plan' },
    { label: 'Item Codex', sub: 'What items do, which expire and where they score', icon: Package, href: '/tools/items', keys: 'bag inventory items explained items that expire expiry currency where items score' },
    { label: 'Expiring items', sub: 'Event currencies to spend or keep', icon: Package, href: '/tools/items?view=expiring' as Href, keys: 'expiry currency save spend items that expire' },
  ] },
  { title: 'Guides & Shops', art: 'knowledge-library', blurb: 'Player guides, what shops sell, and sending in data', tools: [
    { label: 'The Codex Library', sub: 'Community guides by players', icon: BookOpen, href: '/tools/guides?view=Guides' as Href, keys: 'learn guides game guides authors guide library' },
    { label: 'Shops', sub: 'What each shop sells', icon: ShoppingCart, href: '/tools/guides?view=Shops' as Href, keys: 'buy store' },
    { label: 'Build the Codex', sub: 'Send screenshots of missing game data', icon: Database, href: '/tools/build-the-codex', keys: 'missing unverified data gaps contribute screenshot help verify community' },
  ] },
];

export const ALL_TOOLS: Tool[] = GROUPS.flatMap((g) => g.tools);
/** Entries no longer shown in the Workshop but still saved in favourites or recent tools. */
const LEGACY: Tool[] = [
  { label: 'Alliance events', sub: 'Your alliance times and schedule', icon: Users, href: '/events?view=All%20Events' as Href, keys: 'infernal gate showdown' },
  { label: 'Search', sub: 'Heroes, events, guides and items', icon: Search, href: '/tools/search', keys: 'find' },
  { label: 'Settings', sub: 'Profile, notifications, language, backup', icon: Settings, href: '/tools/settings', keys: 'backup import export language transfer link devices profile profiles notifications alarms restore' },
  { label: 'My Castle', sub: 'The Royal Keep', icon: Castle, href: '/profile' as Href, keys: 'account castle profile keep my castle royal keep' },
];
/** Everything search can open: the Workshop tools plus Settings and My Castle, which are reached from elsewhere in the app. */
export const SEARCHABLE_TOOLS: Tool[] = [...ALL_TOOLS, ...LEGACY.filter((t) => t.label !== 'Search' && t.label !== 'Alliance events')];
/** Old tool names saved in favourites and recent tools, mapped to their current names. */
export const RENAMED: Record<string, string> = {
  'Game Guides': 'The Codex Library', Equipment: 'Royal Armoury', 'My bonuses': 'Time calculator',
  'Items explained': 'Item Codex', 'Items that expire': 'Expiring items', 'Where items score': 'Event scoring',
};
/** Finds a tool by its label, including labels saved before a rename. */
export const findTool = (label: string): Tool | undefined => {
  const l = RENAMED[label] ?? label;
  return ALL_TOOLS.find((t) => t.label === l) ?? LEGACY.find((t) => t.label === l);
};
/** Home's quick tools when the player has not picked favourites. */
export { MAX_FAVOURITES } from '@/store/useAppStore';
export const DEFAULT_FAVOURITES = ['Gift Codes', "Sophia's Test", 'Hive Planner'];
