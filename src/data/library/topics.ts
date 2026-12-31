import type { GuideSeries, GuideSubject, GuideTopic } from '@/types/library';

/** Browsing categories. Only categories with at least one guide are shown. */
export const topics: GuideTopic[] = [
  { id: 'getting-started', title: 'Getting Started', blurb: 'First weeks, habits and common mistakes', icon: 'Sparkles', tone: '#3B6E8F' },
  { id: 'events', title: 'Events', blurb: 'How events run and how to score', icon: 'CalendarDays', tone: '#7C3A2D' },
  { id: 'heroes', title: 'Heroes', blurb: 'Building, bonds, skins and teams', icon: 'Crown', tone: '#6B4E9B' },
  { id: 'combat', title: 'Combat and Marches', blurb: 'Rallies, bosses and battle events', icon: 'Swords', tone: '#8A2E3B' },
  { id: 'equipment', title: 'Equipment and Enhancement', blurb: 'Gear, holystones and refinement', icon: 'Hammer', tone: '#5E5A3A' },
  { id: 'castle', title: 'Castle Development', blurb: 'Speedups, buildings and growth', icon: 'Castle', tone: '#3E5C46' },
  { id: 'resources', title: 'Resources and Gathering', blurb: 'Marches, greenhouse and convoys', icon: 'Wheat', tone: '#6E5A2A' },
  { id: 'alliance', title: 'Alliance Management', blurb: 'Alliance events, shops and leading', icon: 'Users', tone: '#2E5574' },
  { id: 'hive', title: 'Hive Planning', blurb: 'Laying out your alliance hive', icon: 'LayoutGrid', tone: '#2F5E66' },
  { id: 'research', title: 'Research', blurb: 'Institute trees and talents', icon: 'FlaskConical', tone: '#3A4E7A' },
  { id: 'shops', title: 'Shops and Spending', blurb: 'What to buy and when to spend', icon: 'ShoppingCart', tone: '#6A4A2A' },
  { id: 'migration', title: 'Migration', blurb: 'Moving to another realm', icon: 'Route', tone: '#4A5A6E' },
  { id: 'dragon', title: 'Dragon and Companions', blurb: 'Dragon Lair and draconic stones', icon: 'Flame', tone: '#7A3A1E' },
  { id: 'farming', title: 'Farming and Alternative Accounts', blurb: 'Farm castles and side accounts', icon: 'Tractor', tone: '#4E6B2E' },
  { id: 'mechanics', title: 'Game Mechanics', blurb: 'How systems and items work', icon: 'Cog', tone: '#44506A' },
  { id: 'codex', title: 'Frozen Codex Tutorials', blurb: 'Getting more out of this app', icon: 'BookOpenCheck', tone: '#1F5F7A' },
];

/** Subjects with independent guides from one or more authors. Never merged; each guide keeps its own page. */
export const subjects: GuideSubject[] = [
  { id: 'alliance-showdown', title: 'Alliance Showdown', motif: 'Swords', events: ['alliance-showdown'] },
  { id: 'lucky-spin', title: 'Lucky Spin', motif: 'Coins', events: ['lucky-spin'] },
  { id: 'astrology', title: 'Astrology', motif: 'Telescope', events: ['astrology'] },
  { id: 'speedups', title: 'Speedups', motif: 'Hourglass' },
  { id: 'rallies-and-bosses', title: 'Rallies and Bosses', motif: 'Skull', events: ['lich-attack', 'infernal-gate'] },
  { id: 'event-basics', title: 'Event Basics', motif: 'CalendarDays' },
  { id: 'heroes-and-teams', title: 'Heroes and Teams', motif: 'Crown' },
  { id: 'alliance-carriages', title: 'Carriages and Convoys', motif: 'Truck' },
  { id: 'gathering', title: 'Gathering and Growing', motif: 'Wheat', events: ['gather-resources'] },
  { id: 'icebound-court', title: 'Icebound Court', motif: 'Snowflake', events: ['icebound-court'] },
  { id: 'greenhouse', title: 'Nursery Greenhouse', motif: 'Flower2' },
  { id: 'monster-den', title: 'Monster Den', motif: 'Mountain' },
  { id: 'migration', title: 'Realm Migration', motif: 'Route' },
  { id: 'hero-skins', title: 'Hero Skins', motif: 'Shirt' },
  { id: 'farm-accounts', title: 'Farm Accounts', motif: 'Tractor' },
  { id: 'hive', title: 'Hive Planner', motif: 'Map' },
];

/** Multi-part guides by one author. Parts stay separate publications. */
export const series: GuideSeries[] = [
  { id: 'alliance-showdown-xa', title: 'Alliance Showdown', authorId: 'k302-egm-xa', parts: ['alliance-showdown-xa', 'alliance-showdown-part2-xa', 'alliance-showdown-part3-xa'] },
];

/** Editorial picks for Discover. Empty = fair daily rotation across every community author. Guide content is unaffected. */
export const featuredPins: string[] = [];
/** Guides never featured (e.g. app tutorials). */
export const featuredExclude: string[] = ['move-data', 'bag-items', 'hive-planner'];
