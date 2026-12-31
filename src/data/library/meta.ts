import type { GuideMeta } from '@/types/library';

/**
 * Library metadata for every guide, keyed by the guide's own id (ids are never changed).
 * `added` is the day each guide first appeared in the Frozen Codex repository.
 * Audience and playstyle are only set where the guide itself says so (quoted in the *Source field).
 * scripts/test-library.ts fails when a guide has no record here, so new guides are never left unlisted.
 */
export const guideMeta: GuideMeta[] = [
  // ---- Frozen Codex ----
  { id: 'new-player', authorId: 'frozen-codex', topics: ['getting-started', 'events'], audience: 'beginner', audienceSource: 'Kicker: “Getting Started Player Guide”', tools: ['events', 'itemScoring', 'itemExpiry'], keywords: ['reset', 'cycle', 'daily', 'beginner', 'new'], added: '2026-11-23' },
  { id: 'move-data', authorId: 'frozen-codex', contentVersion: 3, contentUpdated: '2026-12-21', topics: ['codex'], tools: ['settings'], keywords: ['backup', 'export', 'import', 'json', 'website', 'app'], added: '2026-12-11' },
  { id: 'vip', authorId: 'frozen-codex', topics: ['mechanics', 'shops'], keywords: ['vip', 'privileges'], added: '2026-11-23' },
  { id: 'gold-rush', authorId: 'frozen-codex', topics: ['resources', 'alliance'], subjects: ['alliance-carriages'], keywords: ['carriage', 'convoy', 'pillage', 'goods'], added: '2026-12-03' },
  { id: 'bag-items', authorId: 'frozen-codex', topics: ['mechanics'], keywords: ['bag', 'items', 'teleport', 'ticket', 'speedup'], added: '2026-11-29' },
  { id: 'focus', authorId: 'frozen-codex', topics: ['combat', 'heroes', 'getting-started'], subjects: ['heroes-and-teams'], tools: ['march', 'equipment'], keywords: ['infantry', 'cavalry', 'archer', 'troop type'], added: '2026-12-11' },
  { id: 'owned-heroes', authorId: 'frozen-codex', topics: ['heroes'], subjects: ['heroes-and-teams'], tools: ['heroes', 'compare'], keywords: ['passive', 'civil', 'owned'], added: '2026-11-24' },
  { id: 'save-for-events', authorId: 'frozen-codex', topics: ['shops', 'events'], tools: ['itemScoring', 'itemExpiry'], keywords: ['save', 'spend', 'expire', 'resources'], added: '2026-11-24' },
  { id: 'bosses', authorId: 'frozen-codex', topics: ['combat', 'events'], subjects: ['rallies-and-bosses'], events: ['lich-attack', 'infernal-gate', 'elemental-seal-i-ii-iii'], tools: ['march', 'events'], keywords: ['rally', 'monster den', 'boss', 'wounded'], added: '2026-11-24' },
  { id: 'arena', authorId: 'frozen-codex', topics: ['combat'], keywords: ['mesdi', 'portal', 'trial turret', 'royal arena', 'apex'], added: '2026-11-24' },
  { id: 'glory', authorId: 'frozen-codex', topics: ['equipment'], tools: ['equipment'], keywords: ['gear', 'refinement', 'crest', 'glory'], added: '2026-11-23' },
  { id: 'institute', authorId: 'frozen-codex', topics: ['research'], keywords: ['institute', 'research', 'tree'], added: '2026-11-23' },
  { id: 'dragon', authorId: 'frozen-codex', contentVersion: 3, contentUpdated: '2026-12-30', topics: ['dragon'], events: ['improve-draconic-stone', 'draconic-stone-and-glory-event'], keywords: ['dragon', 'draconic', 'stone', 'altar'], added: '2026-11-23' },
  { id: 'global-teleport-cost', authorId: 'frozen-codex', topics: ['migration', 'alliance'], subjects: ['migration'], keywords: ['migration', 'migrate', 'global teleport', 'immigration', 'cost', 'alliance coins', 'citadel'], added: '2026-12-20' },
  { id: 'hive-planner', authorId: 'frozen-codex', contentVersion: 2, contentUpdated: '2026-12-17', topics: ['hive', 'codex', 'alliance'], subjects: ['hive'], tools: ['hive'], keywords: ['hive', 'map', 'castle', 'layout'], added: '2026-12-12' },

  // ---- PixelKing ----
  { id: 'gathering-pixelking', authorId: 'pixelking', topics: ['resources', 'farming'], subjects: ['gathering'], events: ['gather-resources'], keywords: ['gather', 'troop load', 'march', 'travel'], cover: 'gathering/cover', added: '2026-12-04' },
  { id: 'greenhouse-pixelking', authorId: 'pixelking', topics: ['resources'], subjects: ['greenhouse', 'gathering'], keywords: ['greenhouse', 'seeds', 'nursery', 'cellar', 'crops'], cover: 'greenhouse/cover', added: '2026-12-12' },

  // ---- K302 [EGM] XA ----
  { id: 'icebound-court-xa', authorId: 'k302-egm-xa', topics: ['events'], subjects: ['icebound-court'], events: ['icebound-court'], tools: ['events'], keywords: ['december', 'artifacts', 'everwinter', 'christmas'], added: '2026-12-11' },
  { id: 'event-pages-xa', authorId: 'k302-egm-xa', topics: ['events', 'getting-started'], subjects: ['event-basics'], audience: 'beginner', audienceSource: 'Kicker: “Beginner Player Guide”', tools: ['events'], keywords: ['event pages', 'phases', 'rank'], added: '2026-12-11' },
  { id: 'alliance-showdown-xa', authorId: 'k302-egm-xa', topics: ['events', 'alliance'], subjects: ['alliance-showdown'], series: 'alliance-showdown-xa', events: ['alliance-showdown'], tools: ['showdown', 'events', 'itemScoring', 'allianceMail'], keywords: ['showdown', 'tasks', 'quests', 'league'], added: '2026-12-11' },
  { id: 'alliance-showdown-part2-xa', authorId: 'k302-egm-xa', topics: ['events', 'alliance'], subjects: ['alliance-showdown'], series: 'alliance-showdown-xa', events: ['alliance-showdown', 'royal-arms-race'], tools: ['showdown', 'events', 'itemScoring'], keywords: ['showdown', 'double dip', 'daily themes', 'healing', 'leaders', 'r4', 'r5'], added: '2026-12-16' },
  { id: 'alliance-showdown-part3-xa', authorId: 'k302-egm-xa', topics: ['events', 'alliance'], subjects: ['alliance-showdown'], series: 'alliance-showdown-xa', events: ['alliance-showdown'], tools: ['showdown', 'events', 'itemScoring'], keywords: ['showdown', 'playbook', 'gathering', 'attempts', 'refresh', 'power quests', 'rewards', 'leaders', 'r4', 'r5'], added: '2026-12-31' },

  // ---- Bestsmoky ----
  { id: 'map-appearance-bestsmoky', authorId: 'bestsmoky', topics: ['mechanics', 'castle'], keywords: ['appearance', 'blue stars', 'skins', 'boosts'], added: '2026-12-16' },
  { id: 'speedups-bestsmoky', authorId: 'bestsmoky', topics: ['castle', 'shops'], subjects: ['speedups'], tools: ['bonuses', 'itemScoring'], keywords: ['speedups', 'stockpile'], added: '2026-12-16' },
  { id: 'farm-account-bestsmoky', authorId: 'bestsmoky', topics: ['farming', 'castle'], subjects: ['farm-accounts', 'speedups'], events: ['ace-lord'], tools: ['training'], keywords: ['farm', 'training speedups', 'ace lord'], added: '2026-12-16' },
  { id: 'lucky-spins-bestsmoky', authorId: 'bestsmoky', topics: ['events', 'heroes'], subjects: ['lucky-spin'], events: ['lucky-spin'], keywords: ['spins', 'hero', 'banner'], added: '2026-12-16' },
  { id: 'shadow-expedition-bestsmoky', authorId: 'bestsmoky', topics: ['events', 'heroes'], subjects: ['heroes-and-teams'], events: ['shadow-expedition'], keywords: ['bonds', 'expedition'], added: '2026-12-16' },
  { id: 'wonder-house-bestsmoky', authorId: 'bestsmoky', topics: ['events', 'shops'], events: ['wonder-house'], keywords: ['wonder house', 'divination'], added: '2026-12-16' },
  { id: 'abyss-shop-bestsmoky', authorId: 'bestsmoky', topics: ['shops'], keywords: ['abyss', 'shop'], added: '2026-12-16' },
  { id: 'astrology-bestsmoky', authorId: 'bestsmoky', topics: ['events', 'heroes'], subjects: ['astrology'], events: ['astrology'], keywords: ['astrology', 'summon', 'scrolls'], added: '2026-12-16' },
  { id: 'talent-pages-bestsmoky', authorId: 'bestsmoky', topics: ['research', 'combat'], keywords: ['talent', 'pages'], added: '2026-12-16' },
  { id: 'alliance-convoy-bestsmoky', authorId: 'bestsmoky', topics: ['alliance', 'resources'], subjects: ['alliance-carriages'], keywords: ['convoy', 'carriage'], added: '2026-12-16' },
  { id: 'realm-migration-bestsmoky', authorId: 'bestsmoky', topics: ['migration'], subjects: ['migration'], keywords: ['migration', 'migrate', 'realm', 'transfer'], added: '2026-12-16' },
  { id: 'holystone-bestsmoky', authorId: 'bestsmoky', topics: ['equipment'], tools: ['equipment'], events: ['holystone-upgrades', 'rune-and-holystone-event'], keywords: ['holystone', 'chests'], added: '2026-12-16' },
  { id: 'medical-tent-bestsmoky', authorId: 'bestsmoky', topics: ['combat', 'castle'], keywords: ['medical tent', 'wounded', 'heal'], added: '2026-12-16' },
  { id: 'hero-skins-bestsmoky', authorId: 'bestsmoky', topics: ['heroes'], subjects: ['hero-skins'], keywords: ['skins', 'shards'], added: '2026-12-16' },
  { id: 'alliance-shop-bestsmoky', authorId: 'bestsmoky', topics: ['shops', 'alliance'], tools: ['shop:alliance'], keywords: ['alliance shop', 'honor'], added: '2026-12-16' },
  { id: 'arcane-puzzle-bestsmoky', authorId: 'bestsmoky', topics: ['events'], events: ['arcane-puzzle'], keywords: ['puzzle', 'powerups'], added: '2026-12-16' },
  { id: 'double-dip-lylia-bestsmoky', authorId: 'bestsmoky', topics: ['events'], events: ['royal-arms-race', 'ace-lord'], tools: ['itemScoring', 'events'], keywords: ['lylia', 'double dip', 'royal arms race', 'ace lord'], added: '2026-12-16' },
  { id: 'stamina-consumption-bestsmoky', authorId: 'bestsmoky', topics: ['events'], events: ['stamina-event'], keywords: ['stamina', 'soulfice'], added: '2026-12-16' },
  { id: 'monster-den-rallies-bestsmoky', authorId: 'bestsmoky', topics: ['combat'], subjects: ['monster-den', 'rallies-and-bosses'], tools: ['march'], keywords: ['monster den', 'rally', 'wounded'], added: '2026-12-16' },
  { id: 'lucky-spin-long-term-bestsmoky', authorId: 'bestsmoky', topics: ['events', 'heroes'], subjects: ['lucky-spin'], playstyle: 'low-spend', playstyleSource: 'Subtitle: “Lucky Spin F2P Guide – The Best Long-Term Strategy”', events: ['lucky-spin'], keywords: ['spins', 'diamonds', 'long-term'], added: '2026-12-16' },
  { id: 'rose-emblem-astrology-bestsmoky', authorId: 'bestsmoky', topics: ['events', 'heroes'], subjects: ['astrology'], events: ['astrology'], keywords: ['rose emblem', 'carvell', 'astrology'], added: '2026-12-16' },
  { id: 'new-lord-mistakes-bestsmoky', authorId: 'bestsmoky', topics: ['getting-started'], audience: 'beginner', audienceSource: 'Title: “10 Common Mistakes New Lords Make”', keywords: ['mistakes', 'new', 'beginner'], added: '2026-12-16' },
  { id: 'lich-attack-bestsmoky', authorId: 'bestsmoky', topics: ['combat', 'events'], subjects: ['rallies-and-bosses'], events: ['lich-attack'], tools: ['march'], keywords: ['lich', 'commander exp'], added: '2026-12-16' },
  { id: 'scorching-front-bestsmoky', authorId: 'bestsmoky', topics: ['events', 'combat'], events: ['scorching-front'], keywords: ['crystals', 'nodes', 'pvp'], added: '2026-12-16' },
  { id: 'infernal-gate-bestsmoky', authorId: 'bestsmoky', topics: ['combat', 'events', 'alliance'], subjects: ['rallies-and-bosses'], events: ['infernal-gate'], tools: ['march'], keywords: ['infernal gate', 'rally'], added: '2026-12-16' },
  { id: 'road-of-bravery-bestsmoky', authorId: 'bestsmoky', topics: ['events', 'combat'], keywords: ['road of bravery', 'challenges'], added: '2026-12-16' },

  // ---- LakotaDM ----
  { id: 'alliance-showdown-optimization-lakotadm', authorId: 'lakotadm', topics: ['events', 'alliance'], subjects: ['alliance-showdown'], audience: 'beginner', audienceSource: 'Title: “Beginner to Point Optimization”', events: ['alliance-showdown'], tools: ['showdown', 'events', 'itemScoring'], keywords: ['showdown', 'points', 'quests', 'league'], added: '2026-12-16' },
  { id: 'alliance-showdown-no-hoarding-lakotadm', authorId: 'lakotadm', topics: ['events', 'alliance'], subjects: ['alliance-showdown'], playstyle: 'low-spend', playstyleSource: 'Subtitle: “ALLIANCE SHOWDOWN: THE F2P PLAYBOOK”', events: ['alliance-showdown'], tools: ['showdown', 'events', 'itemScoring'], keywords: ['showdown', 'hoarding', 'stockpile'], added: '2026-12-16' },
  { id: 'team-building-fundamentals-lakotadm', authorId: 'lakotadm', topics: ['heroes', 'combat'], subjects: ['heroes-and-teams'], tools: ['march', 'compare', 'heroes'], keywords: ['team', 'march', 'formation', 'lineup'], added: '2026-12-16' },
  // ---- Puzzles & Chaos Wiki (generated Wiki Reference guides) ----
  { id: 'wiki-troops', authorId: 'puzzles-chaos-wiki', contentVersion: 2, contentUpdated: '2026-12-21', topics: ['combat'], keywords: ['troops', 'tiers', 'training', 'camp', 'vehicle'], added: '2026-12-19' },
  { id: 'wiki-troop-boosts', authorId: 'puzzles-chaos-wiki', contentVersion: 2, contentUpdated: '2026-12-21', topics: ['combat', 'heroes'], keywords: ['troop capacity', 'rally size', 'troop attributes'], added: '2026-12-19' },
  { id: 'wiki-building-effects', authorId: 'puzzles-chaos-wiki', contentVersion: 3, contentUpdated: '2026-12-31', topics: ['castle'], keywords: ['buildings', 'upgrade effect', 'arena', 'artifact altar', 'black market', 'hero plaza', 'nursery', 'greenhouse', 'cellar', 'crops'], added: '2026-12-19' },
  { id: 'wiki-monsters', authorId: 'puzzles-chaos-wiki', contentVersion: 2, contentUpdated: '2026-12-21', topics: ['combat'], keywords: ['monster', 'monster den', 'stamina', 'rewards'], added: '2026-12-19' },
  { id: 'wiki-hero-level-up', authorId: 'puzzles-chaos-wiki', contentVersion: 2, contentUpdated: '2026-12-21', topics: ['heroes'], keywords: ['hero level', 'level up', 'specialty', 'patterns'], added: '2026-12-19' },
  { id: 'wiki-vip-lord', authorId: 'puzzles-chaos-wiki', contentVersion: 2, contentUpdated: '2026-12-21', topics: ['mechanics'], keywords: ['vip', 'lord level', 'avatar frame'], added: '2026-12-19' },
  { id: 'wiki-achievements', authorId: 'puzzles-chaos-wiki', contentVersion: 2, contentUpdated: '2026-12-21', topics: ['mechanics'], keywords: ['achievements', 'daily quest'], added: '2026-12-19' },
  { id: 'wiki-new-player', authorId: 'puzzles-chaos-wiki', contentVersion: 2, contentUpdated: '2026-12-21', topics: ['getting-started'], keywords: ['chapters', 'new player', 'path of redemption'], added: '2026-12-19' },
  { id: 'wiki-extreme-challenge', authorId: 'puzzles-chaos-wiki', contentVersion: 2, contentUpdated: '2026-12-21', topics: ['combat'], keywords: ['extreme challenge', 'mesdi portal', 'levels'], added: '2026-12-19' },
  { id: 'wiki-items', authorId: 'puzzles-chaos-wiki', contentVersion: 2, contentUpdated: '2026-12-21', topics: ['mechanics'], keywords: ['items', 'bag', 'hero cards', 'speedups', 'chests'], added: '2026-12-19' },
  { id: 'wiki-refinement', authorId: 'puzzles-chaos-wiki', topics: ['equipment'], keywords: ['refinement', 'refinement crest', 'enhancement master', 'gear', 'runes', 'totems', 'draconic stone', 'glory'], added: '2026-12-21' },
  { id: 'wiki-resource-sites', authorId: 'puzzles-chaos-wiki', topics: ['resources', 'farming'], keywords: ['resource sites', 'castle resource sites', 'gathering', 'output'], added: '2026-12-21' },
  { id: 'wiki-skins', authorId: 'puzzles-chaos-wiki', topics: ['heroes', 'castle'], keywords: ['hero skin', 'castle skin', 'march skin', 'skins', 'map appearance', 'stars', 'troop attack'], added: '2026-12-31' },
  { id: 'wiki-limited-events', authorId: 'puzzles-chaos-wiki', topics: ['events'], keywords: ['horcrux', 'soulfice', 'valiant conquest', 'chaos descends', 'rewards'], added: '2026-12-21' },
];
