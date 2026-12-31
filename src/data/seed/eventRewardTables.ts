/**
 * Reward tables for event pages, by event id: phase, rank, wave, shop and chance tables from the community wiki
 * (puzzlesandchaos.wiki.gg, read up to 31 December 2026). An event's own in-game rewardGroups are shown before these.
 */
import type { GameEvent } from '@/types/game';

type RewardGroups = NonNullable<GameEvent['rewardGroups']>;

export const EVENT_REWARD_TABLES: Record<string, RewardGroups> = {
  'alliance-defense': [
    {
      title: 'Rewards by wave: Alliance Gift Lv. 1–10', summary: 'All 15 waves (wiki)',
      lines: [
        'Waves: Wave 1: 75x 1★ Rune Essence, 10x Rune Energy Spinel, 25x 500 Lord EXP, 250x 1K Food, 250x 1K Wood · Wave 2: 50x 500 Lord EXP, 275x 1K Food, 275x 1K Wood · Wave 3: 25x Mark of Glory, 75x 500 Lord EXP, 300x 1K Food, 300x 1K Wood · Wave 4: 75x 1★ Rune Essence, 10x Rune Energy Spinel, 100x 500 Lord EXP, 325x 1K Food, 325x 1K Wood · Wave 5: 125x 500 Lord EXP, 350x 1K Food, 350x 1K Wood · Wave 6: 25x Mark of Glory, 150x 500 Lord EXP, 375x 1K Food, 375x 1K Wood, 375x 200 Stone · Wave 7: 150x 1★ Rune Essence, 20x Rune Energy Spinel, 175x 500 Lord EXP, 425x 1K Food, 425x 1K Wood, 425x 200 Stone · Wave 8: 200x 500 Lord EXP, 475x 1K Food, 475x 1K Wood, 475x 200 Stone · Wave 9: 25x Mark of Glory, 225x 500 Lord EXP, 525x 1K Food, 525x 1K Wood, 525x 200 Stone · Wave 10: 300x 1★ Rune Essence, 50x Rune Energy Spinel, 250x 500 Lord EXP, 625x 1K Food, 625x 1K Wood, 625x 200 Stone · Wave 11: 275x 500 Lord EXP, 725x 1K Food, 725x 1K Wood, 725x 200 Stone, 725x 50 Iron · Wave 12: 50x Mark of Glory, 300x 500 Lord EXP, 825x 1K Food, 825x 1K Wood, 825x 200 Stone, 825x 50 Iron · Wave 13: 450x 1★ Rune Essence, 50x Rune Energy Spinel, 325x 500 Lord EXP, 925x 1K Food, 925x 1K Wood, 925x 200 Stone, 925x 50 Iron · Wave 14: 350x 500 Lord EXP, 1,025x 1K Food, 1,025x 1K Wood, 1,025x 200 Stone, 1,025x 50 Iron · Wave 15: 50x Mark of Glory, 375x 500 Lord EXP, 1,125x 1K Food, 1,125x 1K Wood, 1,125x 200 Stone, 1,125x 50 Iron',
      ],
    },
    {
      title: 'Rewards by wave: Alliance Gift Lv. 11', summary: 'All 15 waves (wiki)',
      lines: [
        'Waves: Wave 1: 125x 1★ Rune Essence, 20x Rune Energy Spinel, 100x 500 Lord EXP, 325x 1K Food, 325x 1K Wood · Wave 2: 125x 500 Lord EXP, 350x 1K Food, 350x 1K Wood · Wave 3: 25x Mark of Glory, 150x 500 Lord EXP, 375x 1K Food, 375x 1K Wood, 375x 200 Stone · Wave 4: 175x 1★ Rune Essence, 30x Rune Energy Spinel, 175x 500 Lord EXP, 425x 1K Food, 425x 1K Wood, 425x 200 Stone · Wave 5: 200x 500 Lord EXP, 475x 1K Food, 475x 1K Wood, 475x 200 Stone · Wave 6: 30x Mark of Glory, 225x 500 Lord EXP, 525x 1K Food, 525x 1K Wood, 525x 200 Stone · Wave 7: 350x 1★ Rune Essence, 40x Rune Energy Spinel, 250x 500 Lord EXP, 625x 1K Food, 625x 1K Wood, 625x 200 Stone · Wave 8: 275x 500 Lord EXP, 725x 1K Food, 725x 1K Wood, 725x 200 Stone, 725x 50 Iron · Wave 9: 50x Mark of Glory, 300x 500 Lord EXP, 825x 1K Food, 825x 1K Wood, 825x 200 Stone, 825x 50 Iron · Wave 10: 550x 1★ Rune Essence, 60x Rune Energy Spinel, 325x 500 Lord EXP, 925x 1K Food, 925x 1K Wood, 925x 200 Stone, 925x 50 Iron · Wave 11: 350x 500 Lord EXP, 1,025x 1K Food, 1,025x 1K Wood, 1,025x 200 Stone, 1,025x 50 Iron · Wave 12: 65x Mark of Glory, 375x 500 Lord EXP, 1,125x 1K Food, 1,125x 1K Wood, 1,125x 200 Stone, 1,125x 50 Iron · Wave 13: 650x 1★ Rune Essence, 65x Rune Energy Spinel, 395x 500 Lord EXP, 1,235x 1K Food, 1,235x 1K Wood, 1,235x 200 Stone, 1,235x 50 Iron · Wave 14: 415x 500 Lord EXP, 1,345x 1K Food, 1,345x 1K Wood, 1,345x 200 Stone, 1,345x 50 Iron · Wave 15: 80x Mark of Glory, 435x 500 Lord EXP, 1,455x 1K Food, 1,455x 1K Wood, 1,455x 200 Stone, 1,455x 50 Iron',
      ],
    },
    {
      title: 'Rewards by wave: Alliance Gift Lv. 12 and up', summary: 'All 15 waves (wiki)',
      lines: [
        'Waves: Wave 1: 185x 1★ Rune Essence, 30x Rune Energy Spinel, 150x 500 Lord EXP, 485x 1K Food, 485x 1K Wood · Wave 2: 185x 500 Lord EXP, 525x 1K Food, 525x 1K Wood · Wave 3: 35x Mark of Glory, 225x 500 Lord EXP, 560x 1K Food, 560x 1K Wood, 560x 200 Stone · Wave 4: 260x 1★ Rune Essence, 45x Rune Energy Spinel, 260x 500 Lord EXP, 635x 1K Food, 635x 1K Wood, 635x 200 Stone · Wave 5: 300x 500 Lord EXP, 710x 1K Food, 710x 1K Wood, 710x 200 Stone · Wave 6: 40x Mark of Glory, 335x 500 Lord EXP, 785x 1K Food, 785x 1K Wood, 785x 200 Stone · Wave 7: 525x 1★ Rune Essence, 60x Rune Energy Spinel, 375x 500 Lord EXP, 935x 1K Food, 935x 1K Wood, 935x 200 Stone · Wave 8: 410x 500 Lord EXP, 1,085x 1K Food, 1,085x 1K Wood, 1,085x 200 Stone, 1,085x 50 Iron · Wave 9: 75x Mark of Glory, 450x 500 Lord EXP, 1,235x 1K Food, 1,235x 1K Wood, 1,235x 200 Stone, 1,235x 50 Iron · Wave 10: 825x 1★ Rune Essence, 90x Rune Energy Spinel, 485x 500 Lord EXP, 1,385x 1K Food, 1,385x 1K Wood, 1,385x 200 Stone, 1,385x 50 Iron · Wave 11: 525x 500 Lord EXP, 1,535x 1K Food, 1,535x 1K Wood, 1,535x 200 Stone, 1,535x 50 Iron · Wave 12: 95x Mark of Glory, 560x 500 Lord EXP, 1,685x 1K Food, 1,685x 1K Wood, 1,685x 200 Stone, 1,685x 50 Iron · Wave 13: 975x 1★ Rune Essence, 95x Rune Energy Spinel, 590x 500 Lord EXP, 1,850x 1K Food, 1,850x 1K Wood, 1,850x 200 Stone, 1,850x 50 Iron · Wave 14: 620x 500 Lord EXP, 2,015x 1K Food, 2,015x 1K Wood, 2,015x 200 Stone, 2,015x 50 Iron · Wave 15: 120x Mark of Glory, 650x 500 Lord EXP, 2,180x 1K Food, 2,180x 1K Wood, 2,180x 200 Stone, 2,180x 50 Iron',
      ],
    },
  ],
  'infernal-gate': [
    {
      title: 'Infernal Emissary HP', summary: 'Levels 1–30 (wiki)',
      lines: [
        'HP: Lv. 1 20,000 · Lv. 2 40,000 · Lv. 3 60,000 · Lv. 4 150,000 · Lv. 5 300,000 · Lv. 6 450,000 · Lv. 7 600,000 · Lv. 8 800,000 · Lv. 9 1,000,000 · Lv. 10 2,000,000 · Lv. 11 4,000,000 · Lv. 12 6,000,000 · Lv. 13 9,000,000 · Lv. 14 12,000,000 · Lv. 15 15,000,000 · Lv. 16 20,000,000 · Lv. 17 25,000,000 · Lv. 18 30,000,000 · Lv. 19 40,000,000 · Lv. 20 50,000,000 · Lv. 21 60,000,000 · Lv. 22 70,000,000 · Lv. 23 80,000,000 · Lv. 24 100,000,000 · Lv. 25 120,000,000 · Lv. 26 160,000,000 · Lv. 27 200,000,000 · Lv. 28 260,000,000 · Lv. 29 320,000,000 · Lv. 30 400,000,000',
      ],
    },
    {
      title: 'Kill rewards Lv. 26–30', summary: 'For every alliance member (wiki)',
      lines: [
        'Kill rewards: Lv. 26 7x tickets, 8,800 Alliance Coins · Lv. 27 7x tickets, 9,600 Alliance Coins · Lv. 28 8x tickets, 10,400 Alliance Coins · Lv. 29 8x tickets, 11,200 Alliance Coins · Lv. 30 9x tickets, 12,000 Alliance Coins',
        'The tickets are the same kind as at Lv. 21–25.',
      ],
    },
    {
      title: 'Damage rewards above 12M', summary: 'By your own total damage (wiki)',
      lines: [
        'Damage dealt: 12M–16M: 8x Totem Energy Crystal, 165x Totem Energy Spinel, 900x 1★ Totem Essence, 45,000 Alliance Coins, 35x each resource pack · 16M–21M: 8x Totem Energy Crystal, 190x Totem Energy Spinel, 950x 1★ Totem Essence, 50,000 Alliance Coins, 42x each resource pack · 21M–27M: 10x Totem Energy Crystal, 215x Totem Energy Spinel, 1,000x 1★ Totem Essence, 55,000 Alliance Coins, 49x each resource pack · 27M–34M: 10x Totem Energy Crystal, 240x Totem Energy Spinel, 1,050x 1★ Totem Essence, 60,000 Alliance Coins, 56x each resource pack · 34M–42M: 12x Totem Energy Crystal, 265x Totem Energy Spinel, 1,100x 1★ Totem Essence, 65,000 Alliance Coins, 63x each resource pack · 42M–51M: 12x Totem Energy Crystal, 290x Totem Energy Spinel, 1,150x 1★ Totem Essence, 70,000 Alliance Coins, 70x each resource pack · 51M–61M: 14x Totem Energy Crystal, 315x Totem Energy Spinel, 1,200x 1★ Totem Essence, 75,000 Alliance Coins, 77x each resource pack · 61M–72M: 14x Totem Energy Crystal, 340x Totem Energy Spinel, 1,250x 1★ Totem Essence, 80,000 Alliance Coins, 84x each resource pack · 72M–85M: 16x Totem Energy Crystal, 365x Totem Energy Spinel, 1,300x 1★ Totem Essence, 85,000 Alliance Coins, 91x each resource pack · 85M–100M: 16x Totem Energy Crystal, 390x Totem Energy Spinel, 1,350x 1★ Totem Essence, 90,000 Alliance Coins, 98x each resource pack · 100M+: 18x Totem Energy Crystal, 415x Totem Energy Spinel, 1,400x 1★ Totem Essence, 95,000 Alliance Coins, 105x each resource pack',
        'Each resource pack: 150K Food, 150K Wood, 30K Stone, 7,500 Iron',
      ],
    },
  ],
  'era-of-five-gods': [
    {
      title: 'Point rewards', summary: '10 steps from 15 to 4,500 points (wiki)',
      lines: [
        'Points: 15 points 10x Small Resources Chest, 20x Speedup 5m · 45 points 5,000-Diamond chest, 20x Speedup 60m · 70 points 200x Mark of Glory, 100x Refinement Crest · 100 points 100x Energy Crystal Choice Chest, 100x Ascension Choice Chest · 200 points 20x Apocalypse Codex, 20x Curio Material Choice Chest · 500 points 25x Apocalypse Codex, 2x Ability Selection Chest III · 1,000 points 10x Mythic Hero Covenant III, 50x 1,000-EXP Potion · 1,500 points 35x Apocalypse Codex, 3x Ability Selection Chest III · 2,600 points 1x Superb Exquisite Weapon Scroll Selection Chest, 4x Ability Selection Chest III · 4,500 points Epic Castle Selection Card for a permanent castle skin (choose Triumphant Grounds / Serpent Oracle City / Scarlet Elephant City / Shadow Wolf City / Frostbear Fortress / 50,000-Diamond chest), 5x Ability Selection Chest III',
      ],
    },
    {
      title: 'Daily chests', summary: 'By draws (wiki)',
      lines: [
        'Draws: 2 draws 10x Small Resources Chest, 8x Speedup 60m · 10 draws 10x Tome Chest, 30x Mark of Glory · 30 draws 25x Ascension Choice Chest, 25x Enhancement Choice Chest · 50 draws 2x Apocalypse Codex, 1x Adv. Ability Chest · 75 draws 10x 5★ Omni Hero Shard, 10x Tome Chest · 100 draws 3x Apocalypse Codex, 1x Adv. Ability Chest · 150 draws 1x Common Exquisite Weapon Scroll Selection Chest, 20x Curio Material Choice Chest · 200 draws 5x Apocalypse Codex, 2x Adv. Ability Chest',
      ],
    },
    {
      title: 'Chance per draw', summary: 'Wiki',
      lines: [
        'Chances: 1x Adv. Curio Scroll Chest 1% · 10x Tamamo Mae Shard 1% · 1x Tamamo Mae Shard 1.5% · 10x King\'s Hero Choice Card IV 1% · 1x King\'s Hero Choice Card IV 1.5% · 4x Arcane Crystal Core Choice Chest 2% · 25x Energy Crystal Choice Chest 2% · 25x Ascension Choice Chest 2% · 25x Enhancement Choice Chest 3% · 5x Revitalizing Stone Choice Chest 3% · 2x Legendary Hero Covenant IV 2% · 2x Mythic Hero Covenant III 4% · 2x 5★ Omni Hero Shard 2% · 1x Mark of Glory Selection Chest 3% · 1x Tome Chest 3% · 50x Nursery EXP 2% · 10x Adv. Material Chest 2% · 1x Riddle Silver Chest 6% · 2x Adv. Dragon Material Chest 6% · 2x Curio Material Choice Chest 10% · 400x Draconic Holy Water 8% · 2x Epic Harvest Basket 6% · 10x Small Resources Chest 8% · 100x Heroic Soul Sand 10% · 10x Gold Statue 10%',
      ],
    },
    {
      title: 'Battle Division rank', summary: 'Top 300 (wiki)',
      lines: [
        'Rank rewards: No.1 Giant Turtle City castle skin, 100x Speedup 60m, 1,000x 1★ Gear Essence, 1,000x 1★ Rune Essence, 1,000x 1★ Totem Essence, 1,000x 1★ Holystone Essence · No.2 Giant Turtle City castle skin, 100x Speedup 60m, 800x 1★ Gear Essence, 800x 1★ Rune Essence, 800x 1★ Totem Essence, 800x 1★ Holystone Essence · No.3 Giant Turtle City castle skin, 80x Speedup 60m, 800x 1★ Gear Essence, 800x 1★ Rune Essence, 800x 1★ Totem Essence, 800x 1★ Holystone Essence · No.4–5 Giant Turtle City castle skin, 50x Speedup 60m, 500x 1★ Gear Essence, 500x 1★ Rune Essence, 500x 1★ Totem Essence, 500x 1★ Holystone Essence · No.6–10 Giant Turtle City castle skin for 60 days, 50x Speedup 60m, 300x 1★ Gear Essence, 300x 1★ Rune Essence, 300x 1★ Totem Essence, 300x 1★ Holystone Essence · No.11–20 Giant Turtle City castle skin for 30 days, 30x Speedup 60m, 300x 1★ Gear Essence, 300x 1★ Rune Essence, 300x 1★ Totem Essence, 300x 1★ Holystone Essence · No.21–50 2,000-Diamond chest, 100x 1★ Gear Essence, 100x 1★ Rune Essence, 100x 1★ Totem Essence, 100x 1★ Holystone Essence · No.51–100 1,000-Diamond chest, 100x 1★ Gear Essence, 100x 1★ Rune Essence, 100x 1★ Totem Essence · No.101–300 500-Diamond chest, 100x 1★ Gear Essence, 100x 1★ Rune Essence',
        'Reaching 2,600 points gives the No.4–5 reward even if your rank is lower.',
      ],
    },
    {
      title: 'Global rank', summary: 'Top 500 (wiki)',
      lines: [
        'Rank rewards: No.1 Supreme Giant Turtle City castle skin, 1x Superb Adv. Curio Scroll Chest, 50x Enhancement Choice Chest, 50x Ascension Choice Chest, 50x Energy Crystal Choice Chest, 100x Glory Codex · No.2 Supreme Giant Turtle City castle skin, 1x Superb Adv. Curio Scroll Chest, 35x Enhancement Choice Chest, 35x Ascension Choice Chest, 35x Energy Crystal Choice Chest, 80x Glory Codex · No.3 Supreme Giant Turtle City castle skin, 2x Curio Scroll Chest II, 35x Enhancement Choice Chest, 35x Ascension Choice Chest, 35x Energy Crystal Choice Chest, 50x Glory Codex · No.4–5 Supreme Giant Turtle City castle skin, 2x Curio Scroll Chest II, 20x Enhancement Choice Chest, 20x Ascension Choice Chest, 20x Energy Crystal Choice Chest, 30x Glory Codex · No.6–10 Supreme Giant Turtle City castle skin for 60 days, 1x Curio Scroll Chest II, 10x Enhancement Choice Chest, 10x Ascension Choice Chest, 10x Energy Crystal Choice Chest, 20x Glory Codex · No.11–20 Supreme Giant Turtle City castle skin for 30 days, 1x Curio Scroll Chest II, 5x Enhancement Choice Chest, 5x Ascension Choice Chest, 5x Energy Crystal Choice Chest, 10x Glory Codex · No.21–50 2,000-Diamond chest, 500x 1★ Gear Essence, 500x 1★ Rune Essence, 500x 1★ Totem Essence, 500x 1★ Holystone Essence · No.51–100 1,000-Diamond chest, 300x 1★ Gear Essence, 300x 1★ Rune Essence, 300x 1★ Totem Essence, 300x 1★ Holystone Essence · No.101–300 500-Diamond chest, 200x 1★ Gear Essence, 200x 1★ Rune Essence, 200x 1★ Totem Essence, 200x 1★ Holystone Essence · No.301–500 300-Diamond chest, 100x 1★ Gear Essence, 100x 1★ Rune Essence, 100x 1★ Totem Essence, 100x 1★ Holystone Essence',
        'Reaching 6,500 points gives the No.6–10 reward even if your rank is lower.',
      ],
    },
  ],
  '7-day-sign-in-gift': [
    {
      title: 'Holiday Sign-In Chest, 21–27 Dec 2026', summary: 'Chance per chest (wiki)',
      lines: [
        'Chances: Permanent Avatar Frame Selection Card (choose Christmas Anniversary / Christmas Frosting / 5,000-Diamond chest) 0.5% · 7-day Avatar Frame Selection Card (choose Christmas Anniversary / Christmas Frosting / 5,000-Diamond chest) 4.5% · 10x Blitz Pass 15% · 10x Training Speedup 60m 15% · 20x 1,000-EXP Potion 15% · 10x Build Speedup 60m 15% · 1,000-Diamond chest 5% · 10x Research Speedup 60m 15% · 10x Small Resources Chest 15%',
      ],
    },
    {
      title: 'Thanksgiving Sign-In Chest, 23–29 Nov 2026', summary: 'Chance per chest (wiki)',
      lines: [
        'Chances: Permanent Nameplate Selection Card (choose Playful Elf / Autumn Forest Breeze / Dream Star / 5,000-Diamond chest) 1% · 3x Common Dice 20% · 10x Small Resources Chest 15% · 20x 1,000-EXP Potion 9% · 10x Blitz Pass 10% · 10x Research Speedup 60m 15% · 10x Training Speedup 60m 15% · 10x Build Speedup 60m 15%',
      ],
    },
    {
      title: 'Pumpkin Sign-In Chest, 26 Oct–1 Nov 2026', summary: 'Chance per chest (wiki)',
      lines: [
        'Chances: Permanent Basic Ambience Selection Card (choose Coastal Sunset / Everhush Raven / Autumn Gold Ode / 15,000-Diamond chest) 1% · 3x Common Dice 20% · 10x Small Resources Chest 15% · 20x 1,000-EXP Potion 9% · 10x Blitz Pass 10% · 10x Research Speedup 60m 15% · 10x Training Speedup 60m 15% · 10x Build Speedup 60m 15%',
      ],
    },
  ],
  'hero-upgrade-event': [
    {
      title: 'Phase rewards',
      lines: [
        'Phases: 12,000 points 1x Blitz Pass, 50x 1★ Rune Essence, 10x 10K Food, 10x 10K Wood · 24,000 points 1x Blitz Pass, 50x 1★ Rune Essence, 10x 10K Food, 10x 10K Wood · 44,000 points 1x Blitz Pass, 50x 1★ Rune Essence, 10x 10K Food, 10x 10K Wood · 60,000 points 150x 1★ Rune Essence, 10x 10K Food, 10x 10K Wood · 150,000 points 200 Diamonds, 100x 1★ Gear Essence, 10x 5K Stone, 4x 2.5K Iron · 300,000 points 100x 1★ Totem Essence, 10x 5K Stone, 4x 2.5K Iron · 450,000 points 10x 20K Dragon EXP, 20,000 Dragon Civil Pts, 10x 5K Stone, 4x 2.5K Iron · 625,000 points 500 Diamonds, 10x 20K Dragon EXP, 20,000 Dragon Military Pts, 10x 5K Stone, 4x 2.5K Iron · 1,000,000 points 30x Rune Energy Spinel, 100x 1★ Rune Essence, 10x 5K Stone, 4x 2.5K Iron · 1,250,000 points 2,000 Diamonds, 1x Research Speed +30%, 1x Speedup 24h, 10x 5K Stone, 4x 2.5K Iron',
      ],
    },
    {
      title: 'Personal rank', summary: 'You need 1,250,000 points',
      lines: [
        'Rank rewards: No.1 30x Ace Hero Card, 20x 10,000-EXP Potion, 30x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone, 5x 25K Iron · No.2 25x Ace Hero Card, 15x 10,000-EXP Potion, 20x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone · No.3 20x Ace Hero Card, 10x 10,000-EXP Potion, 10x Speedup 60m, 10x 150K Food, 10x 150K Wood · Top 1% 15x Ace Hero Card, 5x 10,000-EXP Potion, 8x Speedup 60m, 5x 150K Food, 5x 150K Wood · Top 2% 12x Ace Hero Card, 3x 10,000-EXP Potion, 6x Speedup 60m, 2x 150K Food, 2x 150K Wood · Top 5% 10x Ace Hero Card, 3x 10,000-EXP Potion, 4x Speedup 60m · Top 10% 8x Ace Hero Card, 3x 10,000-EXP Potion, 2x Speedup 60m · Top 30% 6x Ace Hero Card, 1x 10,000-EXP Potion, 2x Speedup 60m · Top 50% 4x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Top 75% 3x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Last 25% 2x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m',
        'Ranked by your points against the realms in your group. Ace Hero Cards pick one Ace Hero shard; which heroes depends on your realm’s age.',
      ],
    },
    {
      title: 'Realm rank', summary: 'Your realm’s top 300 players together',
      lines: [
        'Realm rank rewards: No.1 1,000 Diamonds, 20x Totem Energy Spinel, 500x 1★ Totem Essence · No.2 500 Diamonds, 10x Totem Energy Spinel, 200x 1★ Totem Essence · No.3–100 200 Diamonds, 100x 1★ Totem Essence',
        'Sent to players with at least 100,000 points of their own.',
      ],
    },
  ],
  'development-event': [
    {
      title: 'Phase rewards',
      lines: [
        'Phases: 7,200 points 1x Blitz Pass, 3x Heal Speedup 60m, 10x 10K Food, 10x 10K Wood · 14,400 points 1x Blitz Pass, 3x Training Speedup 60m, 10x 10K Food, 10x 10K Wood · 26,400 points 1x Blitz Pass, 3x Build Speedup 60m, 10x 10K Food, 10x 10K Wood · 36,000 points 2x Blitz Pass, 3x Research Speedup 60m, 10x 10K Food, 10x 10K Wood · 90,000 points 200 Diamonds, 20x Mark of Glory, 3x Speedup 30m, 10x 5K Stone, 4x 2.5K Iron · 180,000 points 2x Epic Hero Covenant, 10x 20,000 Dragon EXP, 20,000 Dragon Civil Pts, 10x 5K Stone, 4x 2.5K Iron · 270,000 points 3x Epic Hero Covenant, 10x 20,000 Dragon EXP, 20,000 Dragon Military Pts, 10x 5K Stone, 4x 2.5K Iron · 375,000 points 500 Diamonds, 100x 1★ Totem Essence, 10x 5K Stone, 4x 2.5K Iron · 600,000 points 5x Epic Hero Covenant, 2x 10K Lord EXP, 10x 20,000 Dragon EXP, 10x 5K Stone, 4x 2.5K Iron · 750,000 points 2,000 Diamonds, 1x Training Speed +30%, 1x Speedup 24h, 10x 5K Stone, 4x 2.5K Iron',
      ],
    },
    {
      title: 'Personal rank', summary: 'You need 750,000 points',
      lines: [
        'Rank rewards: No.1 30x Ace Hero Card, 20x 10,000-EXP Potion, 30x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone, 5x 25K Iron · No.2 25x Ace Hero Card, 15x 10,000-EXP Potion, 20x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone · No.3 20x Ace Hero Card, 10x 10,000-EXP Potion, 10x Speedup 60m, 10x 150K Food, 10x 150K Wood · Top 1% 15x Ace Hero Card, 5x 10,000-EXP Potion, 8x Speedup 60m, 5x 150K Food, 5x 150K Wood · Top 2% 12x Ace Hero Card, 3x 10,000-EXP Potion, 6x Speedup 60m, 2x 150K Food, 5x 150K Wood · Top 5% 10x Ace Hero Card, 3x 10,000-EXP Potion, 4x Speedup 60m · Top 10% 8x Ace Hero Card, 3x 10,000-EXP Potion, 2x Speedup 60m · Top 30% 6x Ace Hero Card, 1x 10,000-EXP Potion, 2x Speedup 60m · Top 50% 4x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Top 75% 3x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Last 25% 2x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m',
        'Ranked by your points against the realms in your group. Ace Hero Cards pick one Ace Hero shard; which heroes depends on your realm’s age.',
      ],
    },
    {
      title: 'Realm rank', summary: 'Your realm’s top 300 players together',
      lines: [
        'Realm rank rewards: No.1 1,000 Diamonds, 5,000 Dragon Military Pts, 5,000 Dragon Civil Pts, 100x Mark of Glory · No.2 500 Diamonds, 5,000 Dragon Civil Pts, 50x Mark of Glory · No.3–100 200 Diamonds, 20x Mark of Glory',
        'Sent to players with at least 100,000 points of their own.',
      ],
    },
  ],
  'enhance-gear-event': [
    {
      title: 'Phase rewards',
      lines: [
        'Phases: 9,600 points 1x Blitz Pass, 3x Heal Speedup 60m, 10x 10K Food, 10x 10K Wood · 19,200 points 1x Blitz Pass, 3x Training Speedup 60m, 10x 10K Food, 10x 10K Wood · 35,200 points 1x Blitz Pass, 3x Build Speedup 60m, 10x 10K Food, 10x 10K Wood · 48,000 points 2x Blitz Pass, 3x Research Speedup 60m, 10x 10K Food, 10x 10K Wood · 120,000 points 200 Diamonds, 20x Mark of Glory, 3x Speedup 30m, 10x 5K Stone, 4x 2.5K Iron · 240,000 points 2x Epic Hero Covenant, 10x 20,000 Dragon EXP, 20,000 Dragon Civil Pts, 10x 5K Stone, 4x 2.5K Iron · 360,000 points 3x Epic Hero Covenant, 10x 20,000 Dragon EXP, 20,000 Dragon Military Pts, 10x 5K Stone, 4x 2.5K Iron · 500,000 points 500 Diamonds, 100x 1★ Totem Essence, 10x 5K Stone, 4x 2.5K Iron · 800,000 points 5x Epic Hero Covenant, 2x 10K Lord EXP, 10x 20,000 Dragon EXP, 10x 5K Stone, 4x 2.5K Iron · 1,000,000 points 2,000 Diamonds, 1x Training Speed +30%, 1x Speedup 24h, 10x 5K Stone, 4x 2.5K Iron',
      ],
    },
    {
      title: 'Personal rank', summary: 'You need 1,000,000 points',
      lines: [
        'Rank rewards: No.1 30x Ace Hero Card, 20x 10,000-EXP Potion, 30x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone, 5x 25K Iron · No.2 25x Ace Hero Card, 15x 10,000-EXP Potion, 20x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone · No.3 20x Ace Hero Card, 10x 10,000-EXP Potion, 10x Speedup 60m, 10x 150K Food, 10x 150K Wood · Top 1% 15x Ace Hero Card, 5x 10,000-EXP Potion, 8x Speedup 60m, 5x 150K Food, 5x 150K Wood · Top 2% 12x Ace Hero Card, 3x 10,000-EXP Potion, 6x Speedup 60m, 2x 150K Food, 2x 150K Wood · Top 5% 10x Ace Hero Card, 3x 10,000-EXP Potion, 4x Speedup 60m · Top 10% 8x Ace Hero Card, 3x 10,000-EXP Potion, 2x Speedup 60m · Top 30% 6x Ace Hero Card, 1x 10,000-EXP Potion, 2x Speedup 60m · Top 50% 4x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Top 75% 3x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Last 25% 2x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m',
        'Ranked by your points against the realms in your group. Ace Hero Cards pick one Ace Hero shard; which heroes depends on your realm’s age.',
      ],
    },
    {
      title: 'Realm rank', summary: 'Your realm’s top 300 players together',
      lines: [
        'Realm rank rewards: No.1 1,000 Diamonds, 20x Gear Energy Spinel, 500x 1★ Gear Essence · No.2 500 Diamonds, 10x Gear Energy Spinel, 200x 1★ Gear Essence · No.3–100 200 Diamonds, 100x 1★ Gear Essence',
        'Sent to players with at least 100,000 points of their own.',
      ],
    },
  ],
  'rune-and-holystone-event': [
    {
      title: 'Phase rewards',
      lines: [
        'Phases: 9,600 points 2x Blitz Pass, 3x Heal Speedup 60m, 10x 10K Food, 10x 10K Wood · 19,200 points 1x Blitz Pass, 3x Training Speedup 60m, 10x 10K Food, 10x 10K Wood · 35,200 points 1x Blitz Pass, 3x Build Speedup 60m, 10x 10K Food, 10x 10K Wood · 48,000 points 2x Blitz Pass, 3x Research Speedup 60m, 10x 10K Food, 10x 10K Wood · 120,000 points 200 Diamonds, 20x Mark of Glory, 3x Speedup 30m, 10x 5K Stone, 4x 2.5K Iron · 240,000 points 2x Epic Hero Covenant, 10x 20,000 Dragon EXP, 20,000 Dragon Civil Pts, 10x 5K Stone, 4x 2.5K Iron · 360,000 points 3x Epic Hero Covenant, 10x 20,000 Dragon EXP, 20,000 Dragon Military Pts, 10x 5K Stone, 4x 2.5K Iron · 500,000 points 500 Diamonds, 100x 1★ Totem Essence, 10x 5K Stone, 4x 2.5K Iron · 800,000 points 5x Epic Hero Covenant, 2x 10K Lord EXP, 10x 20,000 Dragon EXP, 10x 5K Stone, 4x 2.5K Iron · 1,000,000 points 2,000 Diamonds, 1x Training Speed +30%, 1x Speedup 24h, 10x 5K Stone, 4x 2.5K Iron',
      ],
    },
    {
      title: 'Personal rank', summary: 'You need 1,000,000 points',
      lines: [
        'Rank rewards: No.1 30x Ace Hero Card, 20x 10,000-EXP Potion, 30x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone, 5x 25K Iron · No.2 25x Ace Hero Card, 15x 10,000-EXP Potion, 20x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone · No.3 20x Ace Hero Card, 10x 10,000-EXP Potion, 10x Speedup 60m, 10x 150K Food, 10x 150K Wood · Top 1% 15x Ace Hero Card, 5x 10,000-EXP Potion, 8x Speedup 60m, 5x 150K Food, 5x 150K Wood · Top 2% 12x Ace Hero Card, 3x 10,000-EXP Potion, 6x Speedup 60m, 2x 150K Food, 5x 150K Wood · Top 5% 10x Ace Hero Card, 3x 10,000-EXP Potion, 4x Speedup 60m · Top 10% 8x Ace Hero Card, 3x 10,000-EXP Potion, 2x Speedup 60m · Top 30% 6x Ace Hero Card, 1x 10,000-EXP Potion, 2x Speedup 60m · Top 50% 4x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Top 75% 3x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Last 25% 2x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m',
        'Ranked by your points against the realms in your group. Ace Hero Cards pick one Ace Hero shard; which heroes depends on your realm’s age.',
      ],
    },
    {
      title: 'Realm rank', summary: 'Your realm’s top 300 players together',
      lines: [
        'Realm rank rewards: No.1 1,000-Diamond chest, 150x 1★ Gear Essence, 150x 1★ Totem Essence, 150x 1★ Rune Essence, 150x Mark of Glory · No.2 500-Diamond chest, 50x 1★ Gear Essence, 50x 1★ Totem Essence, 50x 1★ Rune Essence, 50x Mark of Glory · No.3–100 200-Diamond chest, 20x 1★ Gear Essence, 20x 1★ Totem Essence, 20x 1★ Rune Essence, 20x Mark of Glory',
        'Sent to players with at least 100,000 points of their own.',
      ],
    },
  ],
  'dragon-points-and-totem-event': [
    {
      title: 'Phase rewards',
      lines: [
        'Phases: 9,600 points 1x Blitz Pass, 3x Heal Speedup 60m, 10x 10K Food, 10x 10K Wood · 19,200 points 1x Blitz Pass, 3x Training Speedup 60m, 10x 10K Food, 10x 10K Wood · 35,200 points 1x Blitz Pass, 3x Build Speedup 60m, 10x 10K Food, 10x 10K Wood · 48,000 points 2x Blitz Pass, 3x Research Speedup 60m, 10x 10K Food, 10x 10K Wood · 120,000 points 200 Diamonds, 200x 1★ Gear Essence, 10x 5K Stone, 4x 2.5K Iron · 240,000 points 2x Epic Hero Covenant, 150x 1★ Rune Essence, 10x 5K Stone, 4x 2.5K Iron · 360,000 points 3x Epic Hero Covenant, 200x 1★ Gear Essence, 10x 5K Stone, 4x 2.5K Iron · 500,000 points 500 Diamonds, 50x Mark of Glory, 1x Speedup 60m, 10x 5K Stone, 4x 2.5K Iron · 800,000 points 5x Epic Hero Covenant, 30x Rune Energy Spinel, 100x 1★ Rune Essence, 10x 5K Stone, 4x 2.5K Iron · 1,000,000 points 2,000 Diamonds, 1x Build Speed +30%, 1x Speedup 24h, 10x 5K Stone, 4x 2.5K Iron',
      ],
    },
    {
      title: 'Personal rank', summary: 'You need 1,000,000 points',
      lines: [
        'Rank rewards: No.1 30x Ace Hero Card, 20x 10,000-EXP Potion, 30x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone, 5x 25K Iron · No.2 25x Ace Hero Card, 15x 10,000-EXP Potion, 20x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone · No.3 20x Ace Hero Card, 10x 10,000-EXP Potion, 10x Speedup 60m, 10x 150K Food, 10x 150K Wood · Top 1% 15x Ace Hero Card, 5x 10,000-EXP Potion, 8x Speedup 60m, 5x 150K Food, 5x 150K Wood · Top 2% 12x Ace Hero Card, 3x 10,000-EXP Potion, 6x Speedup 60m, 2x 150K Food, 2x 150K Wood · Top 5% 10x Ace Hero Card, 3x 10,000-EXP Potion, 4x Speedup 60m · Top 10% 8x Ace Hero Card, 3x 10,000-EXP Potion, 2x Speedup 60m · Top 30% 6x Ace Hero Card, 1x 10,000-EXP Potion, 2x Speedup 60m · Top 50% 4x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Top 75% 3x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Last 25% 2x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m',
        'Ranked by your points against the realms in your group. Ace Hero Cards pick one Ace Hero shard; which heroes depends on your realm’s age.',
      ],
    },
    {
      title: 'Realm rank', summary: 'Your realm’s top 300 players together',
      lines: [
        'Realm rank rewards: No.1 1,000 Diamonds, 20x Totem Energy Spinel, 500x 1★ Totem Essence · No.2 500 Diamonds, 10x Totem Energy Spinel, 200x 1★ Totem Essence · No.3–100 200 Diamonds, 100x 1★ Totem Essence',
        'Sent to players with at least 100,000 points of their own.',
      ],
    },
  ],
  'draconic-stone-and-glory-event': [
    {
      title: 'Phase rewards',
      lines: [
        'Phases: 9,600 points 1x Blitz Pass, 3x Heal Speedup 60m, 10x 10K Food, 10x 10K Wood · 19,200 points 1x Blitz Pass, 3x Training Speedup 60m, 10x 10K Food, 10x 10K Wood · 35,200 points 1x Blitz Pass, 3x Build Speedup 60m, 10x 10K Food, 10x 10K Wood · 48,000 points 2x Blitz Pass, 3x Research Speedup 60m, 10x 10K Food, 10x 10K Wood · 120,000 points 200 Diamonds, 200x 1★ Gear Essence, 10x 5K Stone, 4x 2.5K Iron · 240,000 points 2x Epic Hero Covenant, 150x 1★ Rune Essence, 10x 5K Stone, 4x 2.5K Iron · 360,000 points 3x Epic Hero Covenant, 200x 1★ Gear Essence, 10x 5K Stone, 4x 2.5K Iron · 500,000 points 500 Diamonds, 50x Mark of Glory, 1x Speedup 60m, 10x 5K Stone, 4x 2.5K Iron · 800,000 points 5x Epic Hero Covenant, 30x Rune Energy Spinel, 100x 1★ Rune Essence, 10x 5K Stone, 4x 2.5K Iron · 1,000,000 points 2,000 Diamonds, 1x Build Speed +30%, 1x Speedup 24h, 10x 5K Stone, 4x 2.5K Iron',
      ],
    },
    {
      title: 'Personal rank', summary: 'You need 1,000,000 points',
      lines: [
        'Rank rewards: No.1 30x Ace Hero Card, 20x 10,000-EXP Potion, 30x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone, 5x 25K Iron · No.2 25x Ace Hero Card, 15x 10,000-EXP Potion, 20x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone · No.3 20x Ace Hero Card, 10x 10,000-EXP Potion, 10x Speedup 60m, 10x 150K Food, 10x 150K Wood · Top 1% 15x Ace Hero Card, 5x 10,000-EXP Potion, 8x Speedup 60m, 5x 150K Food, 5x 150K Wood · Top 2% 12x Ace Hero Card, 3x 10,000-EXP Potion, 6x Speedup 60m, 2x 150K Food, 5x 150K Wood · Top 5% 10x Ace Hero Card, 3x 10,000-EXP Potion, 4x Speedup 60m · Top 10% 8x Ace Hero Card, 3x 10,000-EXP Potion, 2x Speedup 60m · Top 30% 6x Ace Hero Card, 1x 10,000-EXP Potion, 2x Speedup 60m · Top 50% 4x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Top 75% 3x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Last 25% 2x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m',
        'Ranked by your points against the realms in your group. Ace Hero Cards pick one Ace Hero shard; which heroes depends on your realm’s age.',
      ],
    },
    {
      title: 'Realm rank', summary: 'Your realm’s top 300 players together',
      lines: [
        'Realm rank rewards: No.1 1,000 Diamonds, 500x 1★ Rune Essence, 20x Rune Energy Spinel · No.2 500 Diamonds, 200x 1★ Rune Essence, 10x Rune Energy Spinel · No.3–100 200 Diamonds, 100x 1★ Rune Essence',
        'Sent to players with at least 100,000 points of their own.',
      ],
    },
  ],
  'consume-diamond-event': [
    {
      title: 'Phase rewards',
      lines: [
        'Phases: 750 points 1x Blitz Pass, 50x 1★ Rune Essence, 10x 10K Food, 10x 10K Wood · 1,500 points 1x Blitz Pass, 50x 1★ Rune Essence, 10x 10K Food, 10x 10K Wood · 2,625 points 1x Blitz Pass, 50x 1★ Rune Essence, 10x 10K Food, 10x 10K Wood · 3,750 points 200x 1★ Rune Essence, 10x 10K Wood · 7,500 points 200 Diamonds, 100x 1★ Gear Essence, 10x 5K Stone, 4x 2.5K Iron · 15,000 points 2x Epic Hero Covenant, 100x 1★ Totem Essence, 10x 5K Stone, 4x 2.5K Iron · 22,500 points 3x Epic Hero Covenant, 10x 20,000 Dragon EXP, 20,000 Dragon Civil Pts, 10x 5K Stone, 4x 2.5K Iron · 30,000 points 500 Diamonds, 10x 20,000 Dragon EXP, 20,000 Dragon Military Pts, 10x 5K Stone, 4x 2.5K Iron · 46,875 points 5x Epic Hero Covenant, 30x Rune Energy Spinel, 100x 1★ Rune Essence, 10x 5K Stone, 4x 2.5K Iron · 56,250 points 2,000 Diamonds, 1x Research Speed +30%, 1x Speedup 24h, 10x 5K Stone, 4x 2.5K Iron',
      ],
    },
    {
      title: 'Personal rank', summary: 'You need 56,250 points',
      lines: [
        'Rank rewards: No.1 30x Ace Hero Card, 20x 10,000-EXP Potion, 30x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone, 5x 25K Iron · No.2 25x Ace Hero Card, 15x 10,000-EXP Potion, 20x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone · No.3 20x Ace Hero Card, 10x 10,000-EXP Potion, 10x Speedup 60m, 10x 150K Food, 10x 150K Wood · Top 1% 15x Ace Hero Card, 5x 10,000-EXP Potion, 8x Speedup 60m, 5x 150K Food, 5x 150K Wood · Top 2% 12x Ace Hero Card, 3x 10,000-EXP Potion, 6x Speedup 60m, 2x 150K Food, 5x 150K Wood · Top 5% 10x Ace Hero Card, 3x 10,000-EXP Potion, 4x Speedup 60m · Top 10% 8x Ace Hero Card, 3x 10,000-EXP Potion, 2x Speedup 60m · Top 30% 6x Ace Hero Card, 1x 10,000-EXP Potion, 2x Speedup 60m · Top 50% 4x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Top 75% 3x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Last 25% 2x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m',
        'Ranked by your points against the realms in your group. Ace Hero Cards pick one Ace Hero shard; which heroes depends on your realm’s age.',
      ],
    },
    {
      title: 'Realm rank', summary: 'Your realm’s top 300 players together',
      lines: [
        'Realm rank rewards: No.1 1,000 Diamonds, 150x 1★ Gear Essence, 150x 1★ Totem Essence, 150x 1★ Rune Essence, 150x Mark of Glory · No.2 500 Diamonds, 50x 1★ Gear Essence, 50x 1★ Totem Essence, 50x 1★ Rune Essence, 50x Mark of Glory · No.3–100 200 Diamonds, 20x 1★ Gear Essence, 20x 1★ Totem Essence, 20x 1★ Rune Essence, 20x Mark of Glory',
        'Sent to players with at least 7,500 points of their own (in-game).',
      ],
    },
  ],
  'forbidden-treasures-arms-race': [
    {
      title: 'Phase rewards',
      lines: [
        'Phases: 25,000 points 1x Blitz Pass, 3x Heal Speedup 60m, 10x 10K Food, 10x 10K Wood · 37,500 points 1x Blitz Pass, 3x Training Speedup 60m, 10x 10K Food, 10x 10K Wood · 50,000 points 1x Blitz Pass, 3x Build Speedup 60m, 10x 10K Food, 10x 10K Wood · 75,000 points 2x Blitz Pass, 3x Research Speedup 60m, 10x 10K Food, 10x 10K Wood · 100,000 points 200 Diamonds, 20x Mark of Glory, 3x Speedup 30m, 10x 5K Stone, 4x 2.5K Iron · 125,000 points 100x 1★ Totem Essence, 10x 5K Stone, 20,000 Dragon Civil Pts, 10x 5K Stone, 4x 2.5K Iron · 175,000 points 3x Epic Hero Covenant, 10x 20K Dragon EXP, 20,000 Dragon Military Pts, 10x 5K Stone, 4x 2.5K Iron · 250,000 points 500 Diamonds, 100x 1★ Totem Essence, 10x 5K Stone, 4x 2.5K Iron · 375,000 points 5x Epic Hero Covenant, 2x 10K Lord EXP, 10x 20K Dragon EXP, 10x 5K Stone, 4x 2.5K Iron · 500,000 points 2,000 Diamonds, 1x Training Speed +30%, 1x Speedup 24h, 10x 5K Stone, 4x 2.5K Iron',
      ],
    },
    {
      title: 'Personal rank', summary: 'You need 1,000,000 points',
      lines: [
        'Rank rewards: No.1 30x Ace Hero Card, 20x 10,000-EXP Potion, 30x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone, 5x 25K Iron · No.2 25x Ace Hero Card, 15x 10,000-EXP Potion, 20x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone · No.3 20x Ace Hero Card, 10x 10,000-EXP Potion, 10x Speedup 60m, 10x 150K Food, 10x 150K Wood · Top 1% 15x Ace Hero Card, 5x 10,000-EXP Potion, 8x Speedup 60m, 5x 150K Food, 5x 150K Wood · Top 2% 12x Ace Hero Card, 3x 10,000-EXP Potion, 6x Speedup 60m, 2x 150K Food, 2x 150K Wood · Top 5% 10x Ace Hero Card, 3x 10,000-EXP Potion, 4x Speedup 60m · Top 10% 8x Ace Hero Card, 3x 10,000-EXP Potion, 2x Speedup 60m · Top 30% 6x Ace Hero Card, 1x 10,000-EXP Potion, 2x Speedup 60m · Top 50% 4x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Top 75% 3x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Last 25% 2x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m',
        'Ranked by your points against the realms in your group. Ace Hero Cards pick one Ace Hero shard; which heroes depends on your realm’s age.',
      ],
    },
    {
      title: 'Realm rank', summary: 'Your realm’s top 300 players together',
      lines: [
        'Realm rank rewards: No.1 1,000 Diamonds, 20x Gear Energy Spinel, 500x 1★ Gear Essence · No.2 500 Diamonds, 10x Gear Energy Spinel, 200x 1★ Gear Essence · No.3–100 200 Diamonds, 100x 1★ Gear Essence',
        'Sent to players with at least 100,000 points of their own.',
      ],
    },
  ],
  'ancient-prologue-arms-race': [
    {
      title: 'Phase rewards',
      lines: [
        'Phases: 8,640 points 1x Blitz Pass, 3x Heal Speedup 60m, 10x 10K Food, 10x 10K Wood · 17,280 points 1x Blitz Pass, 3x Training Speedup 60m, 10x 10K Food, 10x 10K Wood · 31,680 points 1x Blitz Pass, 3x Build Speedup 60m, 10x 10K Food, 10x 10K Wood · 43,200 points 2x Blitz Pass, 3x Research Speedup 60m, 10x 10K Food, 10x 10K Wood · 108,000 points 200 Diamonds, 20x Mark of Glory, 3x Speedup 30m, 10x 5K Stone, 4x 2.5K Iron · 216,000 points 2x Epic Hero Covenant, 10x 20,000 Dragon EXP, 20,000 Dragon Civil Pts, 10x 5K Stone, 4x 2.5K Iron · 324,000 points 3x Epic Hero Covenant, 10x 20,000 Dragon EXP, 20,000 Dragon Military Pts, 10x 5K Stone, 4x 2.5K Iron · 450,000 points 500 Diamonds, 100x 1★ Totem Essence, 10x 5K Stone, 4x 2.5K Iron · 720,000 points 5x Epic Hero Covenant, 2x 10K Lord EXP, 10x 20,000 Dragon EXP, 10x 5K Stone, 4x 2.5K Iron · 900,000 points 2,000 Diamonds, 1x Training Speed +30%, 1x Speedup 24h, 10x 5K Stone, 4x 2.5K Iron',
      ],
    },
    {
      title: 'Personal rank', summary: 'You need 900,000 points',
      lines: [
        'Rank rewards: No.1 30x Ace Hero Card, 20x 10,000-EXP Potion, 30x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone, 5x 25K Iron · No.2 25x Ace Hero Card, 15x 10,000-EXP Potion, 20x Speedup 60m, 10x 150K Food, 10x 150K Wood, 5x 50K Stone · No.3 20x Ace Hero Card, 10x 10,000-EXP Potion, 10x Speedup 60m, 10x 150K Food, 10x 150K Wood · Top 1% 15x Ace Hero Card, 5x 10,000-EXP Potion, 8x Speedup 60m, 5x 150K Food, 5x 150K Wood · Top 2% 12x Ace Hero Card, 3x 10,000-EXP Potion, 6x Speedup 60m, 2x 150K Food, 2x 150K Wood · Top 5% 10x Ace Hero Card, 3x 10,000-EXP Potion, 4x Speedup 60m · Top 10% 8x Ace Hero Card, 3x 10,000-EXP Potion, 2x Speedup 60m · Top 30% 6x Ace Hero Card, 1x 10,000-EXP Potion, 2x Speedup 60m · Top 50% 4x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Top 75% 3x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m · Last 25% 2x Ace Hero Card, 1x 10,000-EXP Potion, 1x Speedup 60m',
        'Ranked by your points against the realms in your group. Ace Hero Cards pick one Ace Hero shard; which heroes depends on your realm’s age.',
      ],
    },
  ],
  'diamond-redeem-shop': [
    {
      title: 'Shop list', summary: 'Item, limit and Diamond price each (wiki)',
      lines: [
        'Diamond price: Mythic Hero Covenant (limit 10, VIP 7) 1,000 · Epic Hero Covenant (limit 20) 350 · Superb Hero Covenant (limit 50) 150 · Gear Energy Spinel (limit 5,000, VIP 6) 50 · Rune Energy Spinel (limit 5,000, VIP 8) 50 · Totem Energy Spinel (limit 5,000, VIP 9) 50 · Holystone Energy Spinel (limit 5,000, VIP 10) 50 · Curio Spinel (limit 5,000, VIP 10) 60 · 1★ Gear Essence (limit 50,000) 5 · 1★ Rune Essence (limit 50,000) 5 · 1★ Totem Essence (limit 50,000) 5 · 1★ Holystone Essence (limit 50,000) 5 · 1★ Curio Essence (limit 50,000) 6 · Gear Energy Crystal (limit 100, VIP 10) 500 · Rune Energy Crystal (limit 100, VIP 10) 500 · Totem Energy Crystal (limit 100, VIP 10) 500 · Holystone Energy Crystal (limit 100, VIP 10) 500 · Curio Crystal (limit 100, VIP 10) 600 · Mark of Glory (no limit) 25 · 100,000 Dragon EXP (no limit) 500 · 10,000 Dragon Civil Pts (no limit) 250 · 10,000 Dragon Military Pts (no limit) 250 · Blitz Pass (limit 20) 50 · Resource Choice Chest (limit 300, VIP 13) 500 · Curio Scroll Chest II (limit 1, VIP 12) 25,000 · Dragon Scale Shield Scroll (limit 3, VIP 13) 50,000',
      ],
    },
  ],
  'alliance-showdown': [
    {
      title: 'Phases 1–15', summary: 'Novice league and above',
      lines: [
        'Alliance points: 1,000 points Pick one: 20x Research Speedup 60m / 20x Training Speedup 60m / 20x Build Speedup 60m (needs 50 personal) · 2,000 points Pick one: 4x Enhancement Choice Chest / 60x Mark of Glory / 40x Refinement Crest (needs 50 personal) · 3,000 points Pick one: 4x Ascension Choice Chest / 4x 100,000 Dragon EXP / 40x 2,000 Dragon Civil Pts (needs 50 personal) · 4,000 points Pick one: 30x 150K Food / 30x 150K Wood / 30x 30K Stone (needs 70 personal) · 5,000 points Pick one: 20x Energy Crystal Choice Chest / 18x Deluxe Recruit Ticket / 20x 5,000-EXP Potion (needs 90 personal) · 6,000 points Pick one: 20x Research Speedup 60m / 20x Training Speedup 60m / 20x Build Speedup 60m (needs 110 personal) · 8,000 points Pick one: 4x Enhancement Choice Chest / 60x Mark of Glory / 40x Refinement Crest (needs 130 personal) · 10,000 points Pick one: 4x Ascension Choice Chest / 4x 100,000 Dragon EXP / 40x 2,000 Dragon Civil Pts (needs 150 personal) · 12,000 points Pick one: 30x 150K Food / 30x 150K Wood / 30x 30K Stone (needs 170 personal) · 14,000 points Pick one: 20,000 Diamonds / 18x Deluxe Recruit Ticket / 20x 5,000-EXP Potion (needs 190 personal) · 16,000 points Pick one: 20x Research Speedup 60m / 20x Training Speedup 60m / 20x Build Speedup 60m (needs 210 personal) · 18,000 points Pick one: 4x Enhancement Choice Chest / 60x Mark of Glory / 40x Refinement Crest (needs 230 personal) · 20,000 points Pick one: 4x Ascension Choice Chest / 4x 100,000 Dragon EXP / 40x 2,000 Dragon Civil Pts (needs 250 personal) · 25,000 points Pick one: 30x 150K Food / 30x 150K Wood / 30x 30K Stone (needs 270 personal) · 30,000 points Pick one: 20x Energy Crystal Choice Chest / 18x Deluxe Recruit Ticket / 20x 10,000-EXP Potion (needs 290 personal)',
      ],
    },
    {
      title: 'Phases 16–20', summary: 'Adept league and above',
      lines: [
        'Alliance points: 35,000 points Pick one: 40x Research Speedup 60m / 40x Training Speedup 60m / 40x Build Speedup 60m (needs 310 personal) · 40,000 points Pick one: 6x Enhancement Choice Chest / 100x Mark of Glory / 60x Refinement Crest (needs 330 personal) · 45,000 points Pick one: 6x Ascension Choice Chest / 6x 100,000 Dragon EXP / 60x 2,000 Dragon Civil Pts (needs 350 personal) · 50,000 points Pick one: 50x 150K Food / 50x 150K Wood / 50x 30K Stone (needs 400 personal) · 55,000 points Pick one: 20,000 Diamonds / 20x Epic Hero Covenant / 40x 10,000-EXP Potion (needs 450 personal)',
      ],
    },
    {
      title: 'Phases 21–25', summary: 'Master league and above',
      lines: [
        'Alliance points: 60,000 points Pick one: 60x Research Speedup 60m / 60x Training Speedup 60m / 60x Build Speedup 60m (needs 500 personal) · 70,000 points Pick one: 10x Enhancement Choice Chest / 200x Mark of Glory / 100x Refinement Crest (needs 550 personal) · 80,000 points Pick one: 10x Ascension Choice Chest / 10x 100,000 Dragon EXP / 100x 2,000 Dragon Civil Pts (needs 600 personal) · 90,000 points Pick one: 100x 150K Food / 100x 150K Wood / 100x 30K Stone (needs 650 personal) · 100,000 points Pick one: 40x Energy Crystal Choice Chest / 36x Deluxe Recruit Ticket / 100x 10,000-EXP Potion (needs 700 personal)',
      ],
    },
    {
      title: 'Phases 26–30', summary: 'Legend league only',
      lines: [
        'Alliance points: 110,000 points Pick one: 70x Research Speedup 60m / 70x Training Speedup 60m / 70x Build Speedup 60m (needs 750 personal) · 120,000 points Pick one: 16x Enhancement Choice Chest / 300x Mark of Glory / 160x Refinement Crest (needs 800 personal) · 130,000 points Pick one: 16x Ascension Choice Chest / 16x 100,000 Dragon EXP / 160x 2,000 Dragon Civil Pts (needs 850 personal) · 140,000 points Pick one: 120x 150K Food / 120x 150K Wood / 120x 30K Stone (needs 900 personal) · 150,000 points Pick one: 50,000 Diamonds / 50x Energy Crystal Choice Chest / 25x Mythic Hero Covenant (needs 1000 personal)',
      ],
    },
    {
      title: 'Quest list', summary: 'Examples from the wiki; the same task can pay different points',
      lines: [
        'Personal quests (240 points each): Buy Packs 15 · Consume Diamond 100,000 · Gain Diamonds via Packs 18,000 · Get Hero Shard 1,000,000 · Improve Research Power 1,100,000 · Improve Troop Power 3,250,000 · Speedup (Build/Tech/Training/Healing) 480h',
        'Arena Challenge: 2 for 60 pts · 5 for 78 pts · 10 for 115 pts · 12 for 133 pts',
        'Black Market: 4 for 84 pts · 8 for 122 pts · 12 for 100 pts · 16 for 175 pts · 32 for 175 pts',
        'Consume Alliance Coins: 40,000 for 83 pts · 200,000 for 98 pts · 400,000 for 121 pts · 800,000 for 166 pts',
        'Consume AP: 450 for 73 pts · 900 for 100 pts · 1,500 for 134 pts',
        'Consume Diamond: 3,000 for 101 pts · 12,000 for 114 pts · 25,000 for 132 pts · 50,000 for 169 pts',
        'Consume Stamina: 375 for 84 pts · 375 for 118 pts · 625 for 104 pts · 1,000 for 136 pts',
        'Gather Food: 1,200,000 for 67 pts · 1,200,000 for 89 pts · 2,400,000 for 82 pts · 2,400,000 for 106 pts · 4,800,000 for 113 pts · 4,800,000 for 138 pts · 7,200,000 for 143 pts · 7,200,000 for 172 pts',
        'Gather Iron: 60,000 for 67 pts · 60,000 for 89 pts · 120,000 for 82 pts · 120,000 for 106 pts · 240,000 for 113 pts · 240,000 for 138 pts · 360,000 for 143 pts · 360,000 for 172 pts',
        'Gather Stone: 240,000 for 67 pts · 240,000 for 89 pts · 480,000 for 82 pts · 480,000 for 106 pts · 960,000 for 113 pts · 960,000 for 138 pts · 1,440,000 for 143 pts · 1,440,000 for 172 pts',
        'Gather Wood: 1,200,000 for 67 pts · 1,200,000 for 89 pts · 2,400,000 for 82 pts · 2,400,000 for 106 pts · 4,800,000 for 113 pts · 4,800,000 for 138 pts · 7,200,000 for 143 pts · 7,200,000 for 172 pts',
        'Get Gear Materials: 200,000 for 80 pts · 200,000 for 120 pts · 400,000 for 113 pts · 800,000 for 176 pts',
        'Get Hero Shard: 120,000 for 120 pts · 240,000 for 113 pts · 480,000 for 176 pts',
        'Get Holystone Materials: 200,000 for 80 pts · 200,000 for 120 pts · 400,000 for 113 pts · 800,000 for 176 pts',
        'Get Rune Materials: 200,000 for 80 pts · 200,000 for 120 pts · 400,000 for 113 pts · 800,000 for 176 pts',
        'Get Totem Materials: 200,000 for 80 pts · 200,000 for 120 pts · 400,000 for 113 pts · 800,000 for 176 pts',
        'Heal Units: 15,000 for 53 pts · 60,000 for 67 pts · 120,000 for 86 pts · 240,000 for 124 pts',
        'Help Allies: 35 for 85 pts · 35 for 127 pts · 55 for 109 pts · 100 for 164 pts',
        'Improve Building Power: 60,000 for 120 pts · 120,000 for 113 pts · 240,000 for 176 pts',
        'Improve Research Power: 200,000 for 80 pts · 200,000 for 120 pts · 400,000 for 113 pts · 800,000 for 176 pts',
        'Improve Troop Power: 600,000 for 80 pts · 600,000 for 120 pts · 1,200,000 for 113 pts · 2,400,000 for 176 pts',
        'Rally on Monster dens: 1 for 76 pts · 2 for 97 pts · 4 for 140 pts · 6 for 184 pts',
        'Random Quest: ? for 150 pts · ? for 180 pts · ? for 210 pts · ? for 240 pts',
        'Research: 4 for 68 pts · 6 for 94 pts · 8 for 119 pts',
        'Speedup (Build/Tech/Training/Healing): 60h for 78 pts · 200h for 121 pts · 320h for 157 pts',
        'Transport any resources among allies: 12,000,000 for 63 pts · 24,000,000 for 87 pts · 36,000,000 for 110 pts',
        'Transport Food among allies: 3,000000 for 61 pts · 6,000,000 for 74 pts · 12,000,000 for 100 pts · 18,000,000 for 126 pts',
        'Transport Iron among allies: 150,000 for 61 pts · 300,000 for 74 pts · 600,000 for 100 pts · 900,000 for 126 pts',
        'Transport Stone among allies: 600,000 for 61 pts · 1,200,000 for 74 pts · 2,400,000 for 100 pts · 3,600,000 for 126 pts',
        'Transport Wood among allies: 3,000000 for 61 pts · 6,000,000 for 74 pts · 12,000,000 for 100 pts · 18,000,000 for 126 pts',
      ],
    },
  ],
  'realm-expedition': [
    {
      title: 'Personal points', summary: '10 steps from 150,000 to 7,500,000',
      lines: [
        'Phases: 150,000 points 1x Random Teleport, 1x Arcane Barrier (2h), 1x 500K Food, 1x 500K Wood · 300,000 points 1x Haste (25%), 1x Training Speedup 8h, 1x 500K Food, 1x 500K Wood · 600,000 points 50x Mark of Glory, 1x Research Speedup 8h, 1x 500K Food, 1x 500K Wood · 900,000 points 2x 100K Dragon EXP, 1x Build Speedup 8h, 1x 500K Food, 1x 500K Wood · 1,200,000 points 1x Adv. Teleport, 1x Speedup 8h, 1x 500K Food, 1x 500K Wood · 1,500,000 points 100x 1★ Gear Essence, 6,000 Dragon Military Pts, 2x 100K Stone, 2x 25K Iron · 2,250,000 points 100x 1★ Rune Essence, 6,000 Dragon Civil Pts, 2x 100K Stone, 2x 25K Iron · 3,000,000 points 100x 1★ Totem Essence, 6,000 Dragon Military Pts, 2x 100K Stone, 2x 25K Iron · 4,500,000 points 1x 120-Stamina, 6,000 Dragon Civil Pts, 2x 100K Stone, 2x 25K Iron · 7,500,000 points 9x Deluxe Recruit Ticket, 3x 100K EXP, 2x 100K Stone, 2x 25K Iron',
      ],
    },
    {
      title: 'Personal rank', summary: 'Top 1,000 players',
      lines: [
        'Rank rewards: No.1 1x Iron Blood Throne (12-day), 10,000 Diamonds, 500x Mark of Glory, 10x 100K Dragon EXP, 60,000 Dragon Civil Pts, 60,000 Dragon Military Pts · No.2 1x Iron Blood Throne (12-day), 8,000 Diamonds, 400x Mark of Glory, 8x 100K Dragon EXP, 50,000 Dragon Civil Pts, 50,000 Dragon Military Pts · No.3 1x Iron Blood Throne (7-day), 6,000 Diamonds, 300x Mark of Glory, 6x 100K Dragon EXP, 40,000 Dragon Civil Pts, 40,000 Dragon Military Pts · No.4–10 4,000 Diamonds, 200x Mark of Glory, 4x 100K Dragon EXP, 30,000 Dragon Civil Pts, 30,000 Dragon Military Pts · No.11–50 3,000 Diamonds, 150x Mark of Glory, 3x 100K Dragon EXP, 20,000 Dragon Civil Pts, 20,000 Dragon Military Pts · No.51–200 2,000 Diamonds, 100x Mark of Glory, 2x 100K Dragon EXP, 15,000 Dragon Civil Pts, 15,000 Dragon Military Pts · No.201–1000 1,000 Diamonds, 50x Mark of Glory, 1x 100K Dragon EXP, 10,000 Dragon Civil Pts, 10,000 Dragon Military Pts',
      ],
    },
  ],
  'lucky-spin': [
    {
      title: 'Wheel chances', summary: 'Wiki',
      lines: [
        'Chances: 3x Hero Shard (Eric / Eris or Freya) 2% · 1x Curio Scroll (Sinful Blades Scroll / Fiend\'s Wing Scroll or Elf\'s Wing Scroll) 1% · 1x Hero Shard (Eric / Eris or Freya) 4% · 5x Astronomy Tome 5% · 2x Curio Material Choice Chest 5% · 5x Energy Crystal Choice Chest 5% · 10x Mark of Glory 12% · 5x Enhancement Choice Chest 12% · 1x Astronomy Tome 12% · 5x Ascension Choice Chest 12% · 5x Small Resources Chest 15% · 5x Speedup 60m 15%',
      ],
    },
  ],
  'glorys-gift-roulette': [
    {
      title: 'Wheel chances', summary: 'Wiki',
      lines: [
        'Chances: 3x Hero Shard (Dimina / Kanye or Selantia) 2% · 3x 5★ Omni Hero Shard 2% · 1x Hero Shard (Dimina / Kanye or Selantia) 4% · 1x 5★ Omni Hero Shard 4% · 2x Enhancement Choice Chest 12% · 2x Ascension Choice Chest 12% · 2x Energy Crystal Choice Chest 5% · 2x Curio Material Choice Chest 5% · 5x Small Resources Chest 15% · 10x Refinement Crest 12% · 10x Mark of Glory 12% · 5x Speedup 60m 15%',
      ],
    },
  ],
  'feast-of-destiny': [
    {
      title: 'Prize pool', summary: 'What you can pick for each tier (wiki, changes between runs)',
      lines: [
        'Gold Tier (2): 10x Carvell Shard · 10x Echo Shard · 10x Mythic Hero Covenant · Pearl of the Deep Sea Scroll · Poseidon Trident Scroll · 20x Energy Crystal Choice Chest · 20x Enhancement Choice Chest · 20x Ascension Choice Chest · 25x 100,000 Dragon EXP · 500x Mark of Glory · Curio Scroll Chest · 200x Small Resources Chest · Troop Rune Choice Chest',
        'Silver Tier (4): 25x Epic Hero Covenant · 100x Refinement Crest · 8x Energy Crystal Choice Chest · 8x Enhancement Choice Chest · 8x Ascension Choice Chest · 5,000-Diamond chest · 20x 10,000-EXP Potion · 20x 10,000 Dragon Military Pts · 100x Small Resources Chest · 100x Speedup 60m',
        'Bronze Tier (6): 10x Epic Hero Covenant · 20x Superb Hero Covenant · 10x 10,000-EXP Potion · 2,000-Diamond chest · 4x Ascension Choice Chest · 4x Enhancement Choice Chest · 10x 10,000 Dragon Military Pts · 100x Mark of Glory · 40x Small Resources Chest · 40x Speedup 60m',
      ],
    },
    {
      title: 'Cost of each draw',
      lines: [
        'Crystals per draw: Draw 1 = 3 · Draw 2 = 6 · Draw 3 = 10 · Draw 4 = 15 · Draw 5 = 20 · Draw 6 = 24 · Draw 7 = 30 · Draw 8 = 40 · Draw 9 = 55 · Draw 10 = 70 · Draw 11 = 95 · Draw 12 = 125',
      ],
    },
  ],
  'wonder-house': [
    {
      title: 'Prize pool', summary: 'What you can pick for each tier (wiki, changes between runs)',
      lines: [
        'Gold Tier (2): 10x Carvell Shards · 10x Echo Shards · 10x Mythic Hero Covenant · Handy Hurricane Scroll · Curio Scroll Chest II · 20x Energy Crystal Choice Chest · 20x Enhancement Choice Chest · 20x Ascension Choice Chest · 25x 100,000 Dragon EXP · 500x Mark of Glory · 200x Small Resources Chest · Troop Rune Choice Chest',
        'Silver Tier (3): 25x Epic Hero Covenant · 100x Refinement Crest · 8x Energy Crystal Choice Chest · 8x Enhancement Choice Chest · 8x Ascension Choice Chest · 5,000-Diamond chest · 20x 10,000-EXP Potion · 20x 10,000 Dragon Military Pts · 100x Small Resources Chest · 100x Speedup 60m',
        'Bronze Tier (4): 10x Epic Hero Covenant · 20x Superb Hero Covenant · 10x 10,000-EXP Potion · 2,000-Diamond chest · 4x Ascension Choice Chest · 4x Enhancement Choice Chest · 10x 10,000 Dragon Military Pts · 100x Mark of Glory · 40x Small Resources Chest · 40x Speedup 60m',
      ],
    },
    {
      title: 'Cost of each draw',
      lines: [
        'Crystals per draw: Draw 1 = 5 · Draw 2 = 8 · Draw 3 = 10 · Draw 4 = 20 · Draw 5 = 30 · Draw 6 = 50',
      ],
    },
  ],
  'potion-hut': [
    {
      title: 'Level rewards', summary: 'From the 26–28 Jan 2026 run (wiki)',
      lines: [
        'Levels: L1 10-Diamond chest, 1x Small Resources Chest, 1x Speedup 5m · L2 20-Diamond chest, 2x Small Resources Chest, 2x Speedup 5m · L3 1x Ashen Lands Recruitment Scroll, 50-Diamond chest, 3x Speedup 5m · L4 1x Ashen Lands Recruitment Scroll, 100-Diamond chest, 5x Speedup 5m · L5 2x Ashen Lands Recruitment Scroll, 200-Diamond chest, 1x Speedup 60m · L6 3x Ashen Lands Recruitment Scroll, 500-Diamond chest, 2x Speedup 60m · L7 5x Ashen Lands Recruitment Scroll, 500-Diamond chest, 3x Speedup 60m · L8 6x Ashen Lands Recruitment Scroll, 500-Diamond chest, 3x Speedup 60m · L9 7x Ashen Lands Recruitment Scroll, 500-Diamond chest, 3x Speedup 60m · L10 8x Ashen Lands Recruitment Scroll, 500-Diamond chest, 3x Speedup 60m · L11 9x Ashen Lands Recruitment Scroll, 500-Diamond chest, 3x Speedup 60m · L12 10x Ashen Lands Recruitment Scroll, 500-Diamond chest, 3x Speedup 60m · L13 10x Ashen Lands Recruitment Scroll, 500-Diamond chest, 3x Speedup 60m · L14 10x Ashen Lands Recruitment Scroll, 500-Diamond chest, 3x Speedup 60m · L15 15x Ashen Lands Recruitment Scroll, 500-Diamond chest, 3x Speedup 60m',
      ],
    },
  ],
  'tower-of-gemini': [
    {
      title: 'Quests and rewards', summary: 'From the 19–20 Dec 2026 run (wiki)',
      lines: [
        'Solo / Duo target: Rally (5 / 6): 100-Diamond chest, 20x Training Speedup 5m, 20x Research Speedup 5m, 1x Arcane Barrier (24h) · Train soldiers (1,000 / 1,200): 100-Diamond chest, 10x 10K Food, 10x 10K Wood · Spend AP (150 / 200): 100-Diamond chest, 10x 3K Stone, 10x 500 Iron, 15x Small Resources Chest · Spend Diamonds (5,000 / 6,000): 10x Enhancement Choice Chest, 10x 1,000-EXP Potion, 20x Build Speedup 5m · Gather Resources (1,000,000 / 1,500,000): 200-Diamond chest, 1x Arcane Barrier (8h), 20x Speedup 5m, 10x Hero Skin Shard · Wishing Pool (20 / 30): 200-Diamond chest, 10x Gear Energy Spinel, 100x 1★ Gear Essence · Spend Stamina (100 / 200): 200-Diamond chest, 10x Rune Energy Spinel, 100x 1★ Rune Essence · Donate to Alliance Research (15 / 25): 200-Diamond chest, 10x Totem Energy Spinel, 100x 1★ Totem Essence · Fight in Arena (5 / 6): 200-Diamond chest, 10x Holystone Energy Spinel, 100x 1★ Holystone Essence · Use Speedups (1,000 / 1,000): 300-Diamond chest, 10x 2,000 Dragon Military Pts, 10x 2,000 Dragon Civil Pts, 20x Speedup 60m · Deluxe Recruit (10 / 18): 300-Diamond chest, 10x Refinement Crest, 20x Mark of Glory · Top Up Diamonds (4,000 / 4,000): 500-Diamond chest, Mark of Snow (Permanent) - Trail, 10x Speedup 60m, 25x Small Resources Chest',
      ],
    },
  ],
  'tundra-ruins': [
    {
      title: 'All 50 levels together', summary: 'What clearing every level adds up to (wiki)',
      lines: [
        'Total rewards: 10-Stamina items 4 · AP items 4 · Ice Pick 275 · Enhancement Choice Chest 66 · Ascension Choice Chest 96 · Energy Crystal Choice Chest 400 · Curio Material Choice Chest 176 · 2,000 Dragon Civil Pts 350 · 2,000 Dragon Military Pts 700 · Mark of Glory 700 · Small Resources Chest 350 · Speedup 60m 350 · Refinement Crest 210 · Timeless Heroes Recruitment Scroll 195 · 5★ Omni Hero Shard 10',
      ],
    },
    {
      title: 'Rewards by level', summary: 'Every ice block on a level, 1 to 50',
      lines: [
        'Levels 1–25: L1–3 1x Stamina x10, 2x Enhancement Choice Chest, 1x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L4 5x Ice Pick, 2x Enhancement Choice Chest, 1x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L5 1x Stamina x10, 4x Enhancement Choice Chest, 1x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L6–8 1x AP, 4x Enhancement Choice Chest, 3x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L9 10x Ice Pick, 6x Enhancement Choice Chest, 3x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L10 1x AP, 6x Enhancement Choice Chest, 3x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L11–13 3x Curio Material Choice Chest, 6x Enhancement Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L14 15x Ice Pick, 6x Enhancement Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L15 3x Curio Material Choice Chest, 6x Enhancement Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L16–18 3x Curio Material Choice Chest, 10x Ascension Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L19 20x Ice Pick, 10x Ascension Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L20 3x Curio Material Choice Chest, 10x Ascension Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L21 5x Curio Material Choice Chest, 6x Ascension Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L22–23 5x Curio Material Choice Chest, 10x Ascension Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L24 25x Ice Pick, 10x Ascension Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest · L25 5x Curio Material Choice Chest, 10x Ascension Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 2x Refinement Crest',
        'Levels 26–50: L26–28 5x Curio Material Choice Chest, 10x Energy Crystal Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 4x Refinement Crest · L29 30x Ice Pick, 10x Energy Crystal Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 4x Refinement Crest · L30 5x Curio Material Choice Chest, 10x Energy Crystal Choice Chest, 5x Timeless Heroes Recruitment Scroll, 5x 2,000 Dragon Civil Pts, 10x 2,000 Dragon Military Pts, 10x Mark of Glory, 5x Small Resources Chest, 5x Speedup 60m, 4x Refinement Crest · L31–33 5x Curio Material Choice Chest, 10x Energy Crystal Choice Chest, 5x Timeless Heroes Recruitment Scroll, 10x 2,000 Dragon Civil Pts, 20x 2,000 Dragon Military Pts, 20x Mark of Glory, 10x Small Resources Chest, 10x Speedup 60m, 4x Refinement Crest · L34 35x Ice Pick, 10x Energy Crystal Choice Chest, 5x Timeless Heroes Recruitment Scroll, 10x 2,000 Dragon Civil Pts, 20x 2,000 Dragon Military Pts, 20x Mark of Glory, 10x Small Resources Chest, 10x Speedup 60m, 4x Refinement Crest · L35 5x Curio Material Choice Chest, 10x Energy Crystal Choice Chest, 5x Timeless Heroes Recruitment Scroll, 10x 2,000 Dragon Civil Pts, 20x 2,000 Dragon Military Pts, 20x Mark of Glory, 10x Small Resources Chest, 10x Speedup 60m, 4x Refinement Crest · L36–38 5x Curio Material Choice Chest, 20x Energy Crystal Choice Chest, 5x Timeless Heroes Recruitment Scroll, 10x 2,000 Dragon Civil Pts, 20x 2,000 Dragon Military Pts, 20x Mark of Glory, 10x Small Resources Chest, 10x Speedup 60m, 4x Refinement Crest · L39 40x Ice Pick, 20x Energy Crystal Choice Chest, 5x Timeless Heroes Recruitment Scroll, 10x 2,000 Dragon Civil Pts, 20x 2,000 Dragon Military Pts, 20x Mark of Glory, 10x Small Resources Chest, 10x Speedup 60m, 4x Refinement Crest · L40 5x Curio Material Choice Chest, 20x Energy Crystal Choice Chest, 5x Timeless Heroes Recruitment Scroll, 10x 2,000 Dragon Civil Pts, 20x 2,000 Dragon Military Pts, 20x Mark of Glory, 10x Small Resources Chest, 10x Speedup 60m, 4x Refinement Crest · L41–43 8x Curio Material Choice Chest, 20x Energy Crystal Choice Chest, 5x Timeless Heroes Recruitment Scroll, 10x 2,000 Dragon Civil Pts, 20x 2,000 Dragon Military Pts, 20x Mark of Glory, 10x Small Resources Chest, 10x Speedup 60m, 10x Refinement Crest · L44 45x Ice Pick, 20x Energy Crystal Choice Chest, 5x Timeless Heroes Recruitment Scroll, 10x 2,000 Dragon Civil Pts, 20x 2,000 Dragon Military Pts, 20x Mark of Glory, 10x Small Resources Chest, 10x Speedup 60m, 10x Refinement Crest · L45 8x Curio Material Choice Chest, 20x Energy Crystal Choice Chest, 5x Timeless Heroes Recruitment Scroll, 10x 2,000 Dragon Civil Pts, 20x 2,000 Dragon Military Pts, 20x Mark of Glory, 10x Small Resources Chest, 10x Speedup 60m, 10x Refinement Crest · L46–48 10x Curio Material Choice Chest, 20x Energy Crystal Choice Chest, 2x 5★ Omni Hero Shard, 10x 2,000 Dragon Civil Pts, 20x 2,000 Dragon Military Pts, 20x Mark of Glory, 10x Small Resources Chest, 10x Speedup 60m, 10x Refinement Crest · L49 50x Ice Pick, 20x Energy Crystal Choice Chest, 2x 5★ Omni Hero Shard, 10x 2,000 Dragon Civil Pts, 20x 2,000 Dragon Military Pts, 20x Mark of Glory, 10x Small Resources Chest, 10x Speedup 60m, 10x Refinement Crest · L50 10x Curio Material Choice Chest, 20x Energy Crystal Choice Chest, 2x 5★ Omni Hero Shard, 10x 2,000 Dragon Civil Pts, 20x 2,000 Dragon Military Pts, 20x Mark of Glory, 10x Small Resources Chest, 10x Speedup 60m, 10x Refinement Crest',
      ],
    },
    {
      title: 'Bonus chests', summary: 'Choose one reward from each',
      lines: [
        'Pick one: Level 5: 5x Mythic Hero Covenant / 12x Ascension Choice Chest / 6x AP / 100x Refinement Crest / 100x Small Resources Chest / 100x Speedup 60m / 1,000x Ancient Tome · Level 8: 5x Mythic Hero Covenant / 12x Ascension Choice Chest / 12x Energy Crystal Choice Chest / 100x Refinement Crest / 100x Small Resources Chest / 100x Speedup 60m / 1,000x Ancient Tome · Level 11: 5x Mythic Hero Covenant / 12x Ascension Choice Chest / 6x AP / 100x Refinement Crest / 100x Small Resources Chest / 100x Speedup 60m / 1,000x Ancient Tome · Level 14: 5x Mythic Hero Covenant / 12x Ascension Choice Chest / 12x Energy Crystal Choice Chest / 100x Refinement Crest / 100x Small Resources Chest / 100x Speedup 60m / 1,000x Ancient Tome · Level 17: 5x Mythic Hero Covenant / 12x Ascension Choice Chest / 6x AP / 100x Refinement Crest / 100x Small Resources Chest / 100x Speedup 60m / 1,000x Ancient Tome · Level 20: 40x Hero Skin Shard / 1x Curio Scroll Chest II / 200x Refinement Crest / 200x Small Resources Chest / 200x Speedup 60m / 2,000x Ancient Tome · Level 23: 10x Mythic Hero Covenant / 22x Energy Crystal Choice Chest / 200x Refinement Crest / 200x Small Resources Chest / 200x Speedup 60m / 2,000x Ancient Tome · Level 26: 10x Mythic Hero Covenant / 25x Energy Crystal Choice Chest / 200x Refinement Crest / 200x Small Resources Chest / 200x Speedup 60m / 2,000x Ancient Tome · Level 29: 10x 5★ Omni Hero Shard / 22x Energy Crystal Choice Chest / 200x Refinement Crest / 200x Small Resources Chest / 200x Speedup 60m / 2,000x Ancient Tome · Level 32: 10x 5★ Omni Hero Shard / 22x Energy Crystal Choice Chest / 200x Refinement Crest / 200x Small Resources Chest / 200x Speedup 60m / 2,000x Ancient Tome · Level 35: 60x Hero Skin Shard / 2x Curio Scroll Chest II / 300x Refinement Crest / 300x Small Resources Chest / 300x Speedup 60m / 3,000x Ancient Tome · Level 40: 10x 5★ Omni Hero Shard / 30x Energy Crystal Choice Chest / 2x Curio Scroll Chest II / 300x Refinement Crest / 300x Small Resources Chest / 300x Speedup 60m / 3,000x Ancient Tome · Level 50: 100x Hero Skin Shard / 1x Superb Curio Scroll Chest III / 500x Refinement Crest / 500x Small Resources Chest / 500x Speedup 60m / 5,000x Ancient Tome',
      ],
    },
  ],
  'pyramid-event': [
    {
      title: 'Point rewards', summary: 'Second version, used since mid-July 2026 (wiki)',
      lines: [
        'Phases: 10 points 2x Key for AP Event · 40 points 10x Enhancement Choice Chest · 70 points 20x Ascension Choice Chest · 100 points 20x Energy Crystal Choice Chest · 130 points 20x Arcane Crystal Core Choice Chest · 200 points 1x Special Curio Scroll Chest II · 300 points 1x Spell Scroll Selection Box',
      ],
    },
    {
      title: 'Rewards you can choose', summary: 'Version 4, seen Nov–Dec 2026 (wiki)',
      lines: [
        'Tier 1: 5x Energy Crystal Choice Chest · 5x Enhancement Choice Chest · 5x Ascension Choice Chest · 1x Revitalizing Stone Choice Chest · 8x Speedup 60m · 10x Research Speedup 60m · 10x Training Speedup 60m · 10x Build Speedup 60m · 15x 2,000 Dragon Civil Pts · 15x 2,000 Dragon Military Pts · 20x Mark of Glory · 10x Refinement Crest',
        'Tier 2: 24x Speedup 60m · 12x Enhancement Choice Chest · 12x Ascension Choice Chest · 3x Revitalizing Stone Choice Chest · 1x Wishing Candle · 60x Mark of Glory · 30x Refinement Crest',
        'Tier 3: 80x Speedup 60m · 40x Energy Crystal Choice Chest · 100x Adv. Material Chest · 12x Curio Material Choice Chest · 5x Wishing Candle · 5x Mythic Hero Covenant · 20x Hero Skin Shard',
        'Tier 4: 400x Energy Crystal Choice Chest · 80x Arcane Crystal Core Choice Chest · 150x Curio Material Choice Chest · 3x Riddle Golden Chest · Adv. Ambience Selection Card (New Splendor, Oasis, Childish Carnival, Extreme Cold or 40,000-Diamond chest) · Med. Castle Selection Card (Easter Fort, Spooky Castle, Harvest Season or 30,000-Diamond chest) · Basic March Selection Card (Hell Rider, Northern Cavalry, Dark Guard, Stone Specter, Draconic Mage or 15,000-Diamond chest) · 1x Superb Spiritcaller Staff Scroll · 1x Superb Dragon Scale Shield Scroll · 1,500x 1★ Dragon Crystal · 1,000x Dragon Language Energy Stone · 10,000x Heroic Soul Sand',
      ],
    },
    {
      title: 'Chance to hit each tier', summary: 'By how many tiers you have unlocked',
      lines: [
        'Tier chances: 1 tier open: tier 1 100% · 2 tiers open: tier 1 71.4%, tier 2 28.6% · 3 tiers open: tier 1 67.1%, tier 2 26.9%, tier 3 6% · 4 tiers open: tier 1 66.81%, tier 2 26.79%, tier 3 6%, tier 4 0.4%',
      ],
    },
  ],
  'ap-event-visiting-bosses': [
    {
      title: 'Chest odds', summary: 'Each chest needs 1 key',
      lines: [
        'Items per chest: 1 item 50% · 2 items 30% · 3 items 10% · 5 items 10%',
      ],
    },
    {
      title: 'Recent top shop items', summary: 'The shop changes every run and differs by realm (wiki)',
      lines: [
        '17–19 Dec 2026: Winter Soldier march · Warmonger’s Castle skin · Skin Shard Selection Chest',
        '3–5 Dec 2026: Honeyvine Citadel castle skin · Warmonger’s Castle skin · Skin Shard Selection Chest · Lakelight Prism treasure',
        '19–21 Nov 2026: Divine Deer Statue Shard · Warmonger’s Castle skin · Skin Shard Selection Chest · Fox Demon Mask pass item',
      ],
    },
  ],
  'stamina-event': [
    {
      title: 'Rank rewards', summary: 'Top 500',
      lines: [
        'Rank rewards: No.1 1x Superb Curio Scroll Chest III, 1,000x 1★ Gear Essence, 1,000x 1★ Rune Essence, 1,000x 1★ Totem Essence, 1,000x 1★ Holystone Essence · No.2 1x Superb Curio Scroll Chest III, 1,000x 1★ Gear Essence, 1,000x 1★ Rune Essence, 1,000x 1★ Totem Essence · No.3 2x Curio Scroll Chest II, 800x 1★ Gear Essence, 800x 1★ Rune Essence, 800x 1★ Totem Essence · No.4–10 1x Curio Scroll Chest II, 500x 1★ Gear Essence, 500x 1★ Rune Essence, 500x 1★ Totem Essence · No.11–20 5,000-Diamond chest, 300x 1★ Gear Essence, 300x 1★ Rune Essence, 300x 1★ Totem Essence · No.21–50 3,000-Diamond chest, 300x 1★ Gear Essence, 300x 1★ Rune Essence, 300x 1★ Totem Essence · No.51–100 2,000-Diamond chest, 200x 1★ Gear Essence, 200x 1★ Rune Essence, 200x 1★ Totem Essence · No.101–300 1,000-Diamond chest, 100x 1★ Gear Essence, 100x 1★ Rune Essence, 100x 1★ Totem Essence · No.301–500 500-Diamond chest, 100x 1★ Gear Essence, 100x 1★ Rune Essence, 100x 1★ Totem Essence',
      ],
    },
    {
      title: 'Reward per monster level', summary: 'Each kill (wiki)',
      lines: [
        'Levels: L1 30 Stamina, 5 event items, 10,000 Hero EXP · L2 30 Stamina, 5 event items, 30,000 Hero EXP · L3 30 Stamina, 5 event items, 80,000 Hero EXP · L4 30 Stamina, 5 event items, 100,000 Hero EXP · L5 60 Stamina, 10 event items, 240,000 Hero EXP · L6 60 Stamina, 10 event items, 300,000 Hero EXP · L7 60 Stamina, 10 event items, 400,000 Hero EXP · L8 60 Stamina, 10 event items, 400,000 Hero EXP · L9 60 Stamina, 10 event items, 400,000 Hero EXP · L10 60 Stamina, 10 event items, 400,000 Hero EXP',
        'Chance of an Eric, Eris or Freya shard: Lv. 8 2.25% · Lv. 9 4.5% · Lv. 10 6%',
      ],
    },
    {
      title: 'Quicksand Knight shop', summary: 'From the 29–31 Dec 2026 run (wiki)',
      lines: [
        'Price in Chrono Hourglasses: Candy Sentinel march (limit 1) 600 · A New Beginning ambience (limit 1) 400 · Adventurer Badge for the Pass Event (limit 200) 5 · Glory Codex (limit 5) 50 · Year of the Dragon castle skin (limit 1) 800 · Revitalizing Stone Choice Chest (limit 10) 10 · Arcane Crystal Core Choice Chest (limit 10) 25 · Riddle Silver Chest (limit 10) 20 · Mythic Hero Choice Card III (limit 10) 8 · Mythic Hero Covenant (limit 10) 4 · Astronomy Tome (limit 20) 10 · Curio Spinel (limit 200) 4 · Curio Crystal (limit 50) 10 · Resource Choice Chest (limit 10) 2 · Speedup 60m (limit 20) 1 · Mark of Glory (no limit) 3',
      ],
    },
    {
      title: 'Recent top shop items', summary: 'The shop changes every run (wiki)',
      lines: [
        '29–31 Dec 2026: Candy Sentinel march · Year of the Dragon castle skin · A New Beginning ambience',
        '9–11 Dec 2026: Snow Knight Statue Shard · Year of the Dragon castle skin · Frostweave Crest treasure',
        '25–27 Nov 2026: Rooster Vanguard march · Year of the Dragon castle skin',
      ],
    },
  ],
  'stamina-summon-event': [
    {
      title: 'Rank rewards', summary: 'Top 500',
      lines: [
        'Rank rewards: No.1 1x Superb Curio Scroll Chest III, 1,000x 1★ Gear Essence, 1,000x 1★ Rune Essence, 1,000x 1★ Totem Essence, 1,000x 1★ Holystone Essence · No.2 1x Superb Curio Scroll Chest III, 1,000x 1★ Gear Essence, 1,000x 1★ Rune Essence, 1,000x 1★ Totem Essence · No.3 2x Curio Scroll Chest II, 800x 1★ Gear Essence, 800x 1★ Rune Essence, 800x 1★ Totem Essence · No.4–10 1x Curio Scroll Chest II, 500x 1★ Gear Essence, 500x 1★ Rune Essence, 500x 1★ Totem Essence · No.11–20 5,000-Diamond chest, 300x 1★ Gear Essence, 300x 1★ Rune Essence, 300x 1★ Totem Essence · No.21–50 3,000-Diamond chest, 300x 1★ Gear Essence, 300x 1★ Rune Essence, 300x 1★ Totem Essence · No.51–100 2,000-Diamond chest, 200x 1★ Gear Essence, 200x 1★ Rune Essence, 200x 1★ Totem Essence · No.101–300 1,000-Diamond chest, 100x 1★ Gear Essence, 100x 1★ Rune Essence, 100x 1★ Totem Essence · No.301–500 500-Diamond chest, 100x 1★ Gear Essence, 100x 1★ Rune Essence, 100x 1★ Totem Essence',
      ],
    },
    {
      title: 'Exchange shop', summary: 'From the 1–3 May 2026 run (wiki)',
      lines: [
        'Price in Gargoyle Statues: Violet Manor castle skin (limit 1) 10,000 · Mythic Hero Covenant III (limit 20) 40 · Mythic Hero Covenant (limit 10) 40 · Year of the Dragon castle skin (limit 1) 8,000 · Phantom Armguard Scroll (limit 3) 2,000 · Sword of Omens Scroll (limit 3) 2,000 · Soulreaver Scythe Scroll (limit 3) 2,000 · Revitalizing Stone Choice Chest (limit 100) 100 · Enhancement Choice Chest (limit 100) 25 · Ascension Choice Chest (limit 100) 25 · Energy Crystal Choice Chest (limit 100) 25 · 1★ Curio Essence (limit 10,000) 1 · Curio Spinel (limit 1,000) 10 · Curio Crystal (limit 200) 50 · Mark of Glory (no limit) 5',
      ],
    },
  ],
  'dwarfs-treasury': [
    {
      title: 'Dwarven Shop', summary: 'From the 11–13 Nov 2026 run (wiki)',
      lines: [
        'Price in Dwarf Coins: Basic March Selection Card (limit 1) 12,000 · Divine Curio Scroll Chest (limit 3) 5,000 · Mythic Hero Covenant (limit 10) 50 · Mythic Hero Choice Card III (limit 20) 100 · Astronomy Tome (limit 20) 25 · T1 Promotion Choice Chest (limit 400) 10 · T1 Energy Choice Chest (limit 100) 50 · Curio Spinel (limit 100) 25 · Curio Crystal (limit 25) 125 · Mark of Glory (no limit) 20',
      ],
    },
  ],
  'astrology': [
    {
      title: 'Summon milestones', summary: 'From the 26–28 Dec 2026 run (wiki)',
      lines: [
        'Milestones: 5 summons 500-Diamond chest · 15 summons 2,000-Diamond chest · 30 summons 9x Deluxe Recruit Ticket · 50 summons 10x Astrology Choice Card · 75 summons 40x Energy Crystal Choice Chest · 100 summons 1x Astrology Curio Chest · 150 summons 10x 5★ Omni Hero Shard · 200 summons 2x Astrology Curio Chest · 300 summons 20x Carvell Shard · 450 summons Storm Captain (Permanent) march skin · 600 summons 1x Superb Astrology Curio Chest',
      ],
    },
    {
      title: 'Chance per summon', summary: 'From the same run',
      lines: [
        'Chances: Astrology Curio Chest 1.5% · Astrology Choice Card 8.5% · 4x Energy Crystal / Ascension / Enhancement Choice Chest 32.5% · 100x Meteor Alloy / 100x 1★ Curio Essence / 5x Small Resources Chest / 5x Speedup 60m 57.5%',
      ],
    },
  ],
  'timeless-heroes-limited-recruitment': [
    {
      title: 'Oath of Radiance', summary: '5★ hero 8% · hero shard 50% · skin shard 10% · other 32%',
      lines: [
        'Hero chances: Kujo Mamoru: 1 shard 6%, 10 shards 1% · Sodoma: 1 shard 6%, 10 shards 1% · Tutanhet: 1 shard 6%, 10 shards 1% · Fiona: 1 shard 6%, 10 shards 1% · Edith: 1 shard 6%, 10 shards 1% · Tania: 1 shard 6%, 10 shards 1% · Rodriguez: 1 shard 6%, 10 shards 1% · Carvell: 1 shard 2.67%, 10 shards 0.34% · Leona: 1 shard 2.66%, 10 shards 0.33% · Sirona: 1 shard 2.67%, 10 shards 0.34%',
      ],
    },
    {
      title: 'Back to the Void', summary: '5★ hero 8% · hero shard 50% · other 42%',
      lines: [
        'Hero chances: Fiona: 1 shard 4.5%, 10 shards 1% · Edith: 1 shard 4.25%, 10 shards 0.5% · Tania: 1 shard 4.25%, 10 shards 0.5% · Neptune: 1 shard 5%, 10 shards 1% · Rodriguez: 1 shard 4.25%, 10 shards 0.5% · Wu Kong: 1 shard 5%, 10 shards 1% · Kujo Mamoru: 10 shards 0.5% · Sodoma: 10 shards 0.5% · Kaira: 10 shards 1% · Sea Goddess: 10 shards 1% · Tutanhet: 10 shards 0.5%',
      ],
    },
    {
      title: 'Twins of the Night', summary: '5★ hero 7% · hero shard 31.8% · skin shard 3.2% · other 58%',
      lines: [
        'Hero chances: Kujo Mamoru: 1 shard 3%, 10 shards 0.75% · Sodoma: 1 shard 3%, 10 shards 0.75% · Freya: 1 shard 3.5%, 10 shards 0.75% · Tutanhet: 1 shard 3%, 10 shards 0.75% · Fiona: 1 shard 3.26%, 10 shards 0.25% · Edith: 1 shard 3%, 10 shards 0.75% · Tania: 1 shard 3%, 10 shards 0.75% · Rodriguez: 1 shard 3%, 10 shards 0.75% · Eris: 1 shard 3.5%, 10 shards 0.75% · Eric: 1 shard 3.5%, 10 shards 0.75%',
      ],
    },
    {
      title: 'Starry Splendor', summary: '5★ hero 7% · hero shard 31.76% · skin shard 3.24% · other 58%',
      lines: [
        'Hero chances: Freya: 1 shard 3%, 10 shards 0.75% · Moleg: 1 shard 3.5%, 10 shards 0.75% · Basilong: 1 shard 3%, 10 shards 0.75% · Edmund: 1 shard 3%, 10 shards 0.75% · Maxim: 1 shard 3.5%, 10 shards 0.75% · Eris: 1 shard 3%, 10 shards 0.75% · Monica: 1 shard 3%, 10 shards 0.75% · Eric: 1 shard 3%, 10 shards 0.75% · Violette: 1 shard 3.5%, 10 shards 0.75% · Khaos: 1 shard 3.26%, 10 shards 0.25%',
      ],
    },
  ],
  'ashen-lands-limited-recruitment': [
    {
      title: 'Oath of Radiance', summary: 'Hero rewards 42.9% · items 57.1% (wiki)',
      lines: [
        'Hero chances: Kujo Mamoru: 1 shard 1.8%, 10 shards 0.6% · Sodoma: 1 shard 1.8%, 10 shards 0.6% · Tutanhet: 1 shard 1.8%, 10 shards 0.6% · Edith: 1 shard 1.8%, 10 shards 0.6% · Tania: 1 shard 1.8%, 10 shards 0.6% · Rodriguez: 1 shard 1.8%, 10 shards 0.6% · Guan Yu: 1 shard 1.8%, 10 shards 0.7% · Moleg: 1 shard 4%, 10 shards 1.2% · Maxim: 1 shard 4%, 10 shards 1.2% · Violette: 1 shard 4%, 10 shards 1.2% · Khaos: 1 shard 4%, 10 shards 1.2% · Estelle: 1 shard 4%, 10 shards 1.2%',
      ],
    },
  ],
  'battle-pass': [
    {
      title: '14-day pass: Free', summary: 'Rewards by pass level (wiki)',
      lines: [
        'Levels: L1 50x 1★ Rune Essence · L2 50x 1★ Totem Essence · L3 50x 1★ Gear Essence · L4 50x 1★ Holystone Essence · L5 1x Hero Shard · L6 5x Gear Energy Spinel · L7 5x Rune Energy Spinel · L8 5x Totem Energy Spinel · L9 5x Holystone Energy Spinel · L10 1x Hero Shard · L11 5x 150K Food · L12 5x 150K Wood · L13 5x 30K Stone · L14 5x 7.5K Iron · L15 1x Hero Shard · L16 5x Research Speedup 60m · L17 5x Build Speedup 60m · L18 5x Training Speedup 60m · L19 5x Speedup 60m · L20 1x Hero Shard · L21 Pack Multiplier · L22 10x Refinement Crest · L23 10x Mark of Glory · L24 250-Diamond chest · L25 1x Riddle Silver Chest · L26 20x Refinement Crest · L27 20x Mark of Glory · L28 1,000-Diamond chest · L29 20x 5,000 Dragon EXP · L30 1x Hero Shard · L31 2,000-Diamond chest · L32 1x Hero Shard · L33 10x Enhancement Choice Chest · L34 1x Hero Shard · L35 1x Curio Scroll Chest · L36 1x Hero Shard · L37 20x Enhancement Choice Chest · L38 1x Hero Shard · L39 1x Curio Scroll Chest · L40 1x Hero Shard · L41 50x Enhancement Choice Chest · L42 1x Hero Shard · L43 600x Mark of Glory · L44 1x Hero Shard · L45 10x Mythic Hero Covenant · L46 1x Hero Shard · L47 100x Enhancement Choice Chest · L48 1x Hero Shard · L49 100x Enhancement Choice Chest · L50 1x Hero Shard',
      ],
    },
    {
      title: '14-day pass: Laureate Medal', summary: 'Rewards by pass level (wiki)',
      lines: [
        'Levels: L1 1x Hero Shard · L2 500x 1★ Totem Essence · L3 500x 1★ Gear Essence · L4 500x 1★ Holystone Essence · L5 15x Ascension Choice Chest · L6 1x Hero Shard · L7 500x Gear Energy Spinel · L8 500x Rune Energy Spinel · L9 500x Totem Energy Spinel · L10 500x Holystone Energy Spinel · L11 20x 150K Food · L12 20x 150K Wood · L13 20x 30K Stone · L14 20x 7.5K Iron · L15 2x Hero Shard · L16 2,000-Diamond chest · L17 25x Ascension Choice Chest · L18 50x Refinement Crest · L19 100x Mark of Glory · L20 3x Hero Shard · L21 100x Refinement Crest · L22 200x Mark of Glory · L23 25x Enhancement Choice Chest · L24 1,000-Diamond chest · L25 3x Hero Shard · L26 30x Curio Choice Chest · L27 50x Enhancement Choice Chest · L28 100x Enhancement Choice Chest · L29 30x Curio Material Choice Chest · L30 5x Hero Shard · L31 50x Enhancement Choice Chest · L32 5x Hero Shard · L33 100x Enhancement Choice Chest · L34 5x Hero Shard · L35 1x Curio Scroll Chest · L36 5x Hero Shard · L37 100x Enhancement Choice Chest · L38 5x Hero Shard · L39 1x Curio Scroll Chest · L40 5x Hero Shard · L41 10x 5★ Omni Hero Shard · L42 5x Hero Shard · L43 500x Refinement Crest · L44 5x Hero Shard · L45 10x 5★ Omni Hero Shard · L46 5x Hero Shard · L47 1,000x Mark of Glory · L48 5x Hero Shard · L49 2,000x Mark of Glory · L50 5x Hero Shard',
      ],
    },
    {
      title: '14-day pass: Legendary Medal', summary: 'Rewards by pass level (wiki)',
      lines: [
        'Levels: L1 3x Hero Shard · L2 1x Superb Curio Scroll Chest · L3 1,000x 1★ Totem Essence · L4 1,000x 1★ Gear Essence · L5 1,000x 1★ Holystone Essence · L6 15x Ascension Choice Chest · L7 15x Ascension Choice Chest · L8 15x Energy Crystal Choice Chest · L9 3x Hero Shard · L10 5x 5★ Omni Hero Shard · L11 15x Ascension Choice Chest · L12 3x Hero Shard · L13 25x Energy Crystal Choice Chest · L14 5x 5★ Omni Hero Shard · L15 3x Hero Shard · L16 25x Energy Crystal Choice Chest · L17 50x Ascension Choice Chest · L18 5x Hero Shard · L19 50x Ascension Choice Chest · L20 50x Energy Crystal Choice Chest · L21 3x Hero Shard · L22 50x Energy Crystal Choice Chest · L23 100x Ascension Choice Chest · L24 8x Hero Shard · L25 50x Energy Crystal Choice Chest · L26 10x 5★ Omni Hero Shard · L27 8x Hero Shard · L28 25x Energy Crystal Choice Chest · L29 100x Curio Material Choice Chest · L30 10x Hero Shard · L31 100x Curio Material Choice Chest · L32 8x Hero Shard · L33 20x 5★ Omni Hero Shard · L34 8x Hero Shard · L35 2x Curio Scroll Chest II · L36 8x Hero Shard · L37 40x Energy Crystal Choice Chest · L38 10x Hero Shard · L39 150x Curio Material Choice Chest · L40 15x Hero Shard · L41 150x Curio Material Choice Chest · L42 15x Hero Shard · L43 150x Energy Crystal Choice Chest · L44 15x Hero Shard · L45 20x 5★ Omni Hero Shard · L46 15x Hero Shard · L47 150x Energy Crystal Choice Chest · L48 15x Hero Shard · L49 20x 5★ Omni Hero Shard · L50 15x Hero Shard',
      ],
    },
    {
      title: '3-day pass: Free', summary: 'Rewards by pass level (wiki)',
      lines: [
        'Levels: L1 200-Diamond chest · L2 5x 150K Food · L3 5x 150K Wood · L4 5x 30K Stone · L5 5x 7.5K Iron · L6 200-Diamond chest · L7 5x 5,000 Dragon EXP · L8 5x 2,000 Dragon Civil Pts · L9 5x 2,000 Dragon Military Pts · L10 200-Diamond chest · L11 5x Training Speedup 60m · L12 5x Speedup 60m · L13 5x Build Speedup 60m · L14 5x Research Speedup 60m · L15 1,000x Draconic Holy Water · L16 200-Diamond chest · L17 Pack Multiplier · L18 10x Epic Hero Covenant · L19 10x Gear Energy Spinel · L20 10x Rune Energy Spinel · L21 10x Totem Energy Spinel · L22 10x Holystone Energy Spinel · L23 5x 2,000 Dragon Civil Pts · L24 10x Enhancement Choice Chest · L25 5x 2,000 Dragon Military Pts · L26 9x Deluxe Recruit Ticket · L27 10x Enhancement Choice Chest · L28 1,000-Diamond chest · L29 10x Adv. Ability Chest I · L30 10x 5★ Omni Hero Shard · L31 20x Mark of Glory · L32 2x Curio Material Choice Chest · L33 15x 2,000 Dragon Military Pts · L34 5x Mythic Hero Covenant III · L35 20x Mark of Glory · L36 5x Curio Material Choice Chest · L37 15x 2,000 Dragon Military Pts · L38 5x Mythic Hero Covenant III · L39 20x Mark of Glory · L40 10x Curio Material Choice Chest',
      ],
    },
    {
      title: '3-day pass: Advance Treasure Pass', summary: 'Rewards by pass level (wiki)',
      lines: [
        'Levels: L1 35x Ascension Choice Chest · L2 100x 1★ Rune Essence · L3 100x 1★ Totem Essence · L4 100x 1★ Gear Essence · L5 100x 1★ Holystone Essence · L6 500-Diamond chest · L7 10x 5,000 Dragon EXP · L8 10x 2,000 Dragon Civil Pts · L9 10x 2,000 Dragon Military Pts · L10 2,000-Diamond chest · L11 5x Training Speedup 60m · L12 10x Adv. Ability Chest I · L13 5x Build Speedup 60m · L14 5x Research Speedup 60m · L15 10x Adv. Ability Chest I · L16 500-Diamond chest · L17 20x Mark of Glory · L18 10x 5★ Omni Hero Shard · L19 10x Curio Material Choice Chest · L20 10x Mythic Hero Covenant · L21 20x 5,000 Dragon EXP · L22 20x Mark of Glory · L23 20x 2,000 Dragon Civil Pts · L24 10x Adv. Ability Chest I · L25 20x 2,000 Dragon Military Pts · L26 2,000-Diamond chest · L27 10x Curio Material Choice Chest · L28 10x Incomplete Magic Infusion Scroll · L29 1x Adv. Ability Chest II · L30 150x Dragon Material Chest · L31 5x Mark of Glory Selection Box · L32 10x Curio Material Choice Chest · L33 5x Adv. Dragon Material Chest II · L34 15x 5★ Omni Hero Shard · L35 5x Mark of Glory Selection Box · L36 10x Curio Material Choice Chest · L37 5x Adv. Dragon Material Chest II · L38 15x 5★ Omni Hero Shard · L39 5x Mark of Glory Selection Box · L40 50x Curio Material Choice Chest',
      ],
    },
    {
      title: '3-day pass: Legendary Treasure Pass', summary: 'Rewards by pass level (wiki)',
      lines: [
        'Levels: L1 135x Energy Crystal Choice Chest · L2 300x 1★ Rune Essence · L3 300x 1★ Totem Essence · L4 300x 1★ Gear Essence · L5 300x 1★ Holystone Essence · L6 1,000-Diamond chest · L7 20x 5,000 Dragon EXP · L8 20x 2,000 Dragon Civil Pts · L9 20x 2,000 Dragon Military Pts · L10 5,000-Diamond chest · L11 30x Training Speedup 60m · L12 1x Adv. Ability Chest II · L13 30x Build Speedup 60m · L14 30x Research Speedup 60m · L15 1x Adv. Ability Chest II · L16 135x Energy Crystal Choice Chest · L17 50x Mark of Glory · L18 20x 5★ Omni Hero Shard · L19 20x Curio Material Choice Chest · L20 20x Mythic Hero Covenant · L21 50x 5,000 Dragon EXP · L22 50x Mark of Glory · L23 50x 2,000 Dragon Civil Pts · L24 1x Adv. Ability Chest II · L25 50x 2,000 Dragon Military Pts · L26 100x Curio Material Choice Chest · L27 1x Legendary Draconic Stone Choice Chest · L28 20x Incomplete Magic Infusion Scroll · L29 5x Adv. Ability Chest II · L30 Permanent Map Appearance Selection Card (Specified for each events) · L31 15x Mark of Glory Selection Box · L33 10x Adv. Dragon Material Chest II · L34 30x 5★ Omni Hero Shard · L35 15x Mark of Glory Selection Box · L36 50x Curio Material Choice Chest · L37 15x Adv. Dragon Material Chest II · L38 30x 5★ Omni Hero Shard · L39 15x Mark of Glory Selection Box · L40 300x Curio Material Choice Chest',
      ],
    },
    {
      title: '14-day pass: rank rewards', summary: 'Top 1,000 with more than 4,500 points (wiki)',
      lines: [
        'Rank rewards: No.1 Permanent event skin, Superb Curio Scroll Chest, 1,000x 1★ Gear Essence, 1,000x 1★ Rune Essence, 1,000x 1★ Totem Essence, 1,000x 1★ Holystone Essence · No.2 Permanent event skin, Superb Curio Scroll Chest, 1,000x 1★ Gear Essence, 1,000x 1★ Rune Essence, 1,000x 1★ Totem Essence · No.3–5 Permanent event skin, Superb Curio Scroll Chest, 800x 1★ Gear Essence, 800x 1★ Rune Essence, 800x 1★ Totem Essence · No.6–10 Event skin for 60 days, Curio Scroll Chest, 500x 1★ Gear Essence, 500x 1★ Rune Essence, 500x 1★ Totem Essence · No.11–20 Event skin for 30 days, Curio Scroll Chest, 500x 1★ Gear Essence, 500x 1★ Rune Essence, 500x 1★ Totem Essence · No.21–50 3,000-Diamond chest, 300x 1★ Gear Essence, 300x 1★ Rune Essence, 300x 1★ Totem Essence · No.51–100 2,000-Diamond chest, 300x 1★ Gear Essence, 300x 1★ Rune Essence, 300x 1★ Totem Essence · No.101–300 1,000-Diamond chest, 200x 1★ Gear Essence, 200x 1★ Rune Essence, 200x 1★ Totem Essence · No.301–500 500-Diamond chest, 100x 1★ Gear Essence, 100x 1★ Rune Essence, 100x 1★ Totem Essence · No.501–1000 300-Diamond chest, 100x 1★ Gear Essence, 100x 1★ Rune Essence',
        'Reaching 16,000 points gives the No.3–5 reward even if your rank is lower.',
      ],
    },
    {
      title: '3-day pass: rank rewards', summary: 'Top 500 (wiki)',
      lines: [
        'Rank rewards: No.1 Permanent event skin, 1x Superb Curio Scroll Chest III, 1,000x 1★ Gear Essence, 1,000x 1★ Rune Essence, 1,000x 1★ Totem Essence, 1,000x 1★ Holystone Essence · No.2 Permanent event skin, 1x Superb Curio Scroll Chest III, 1,000x 1★ Gear Essence, 1,000x 1★ Rune Essence, 1,000x 1★ Totem Essence · No.3 Permanent event skin, 2x Curio Scroll Chest II, 800x 1★ Gear Essence, 800x 1★ Rune Essence, 800x 1★ Totem Essence · No.4–5 Permanent event skin, 1x Curio Scroll Chest II, 500x 1★ Gear Essence, 500x 1★ Rune Essence, 500x 1★ Totem Essence · No.6–10 Event skin for 60 days, 1x Curio Scroll Chest II, 500x 1★ Gear Essence, 500x 1★ Rune Essence, 500x 1★ Totem Essence · No.11–20 Event skin for 30 days, 300x 1★ Gear Essence, 300x 1★ Rune Essence, 300x 1★ Totem Essence · No.21–50 2,000-Diamond chest, 300x 1★ Gear Essence, 300x 1★ Rune Essence, 300x 1★ Totem Essence · No.51–100 1,000-Diamond chest, 200x 1★ Gear Essence, 200x 1★ Rune Essence, 200x 1★ Totem Essence · No.101–300 500-Diamond chest, 100x 1★ Gear Essence, 100x 1★ Rune Essence, 100x 1★ Totem Essence · No.301–500 300-Diamond chest, 100x 1★ Gear Essence, 100x 1★ Rune Essence',
      ],
    },
  ],
};
