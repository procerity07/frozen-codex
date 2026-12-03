import type { CycleWeek, EventCategory, GameEvent, Weekday, Confidence } from '@/types/game';

type E = Omit<GameEvent, 'id' | 'confidence' | 'startUtc' | 'durationHours' | 'featuredHeroes' | 'currencies' | 'tips' | 'rewards'> & {
  startUtc?: string; durationHours?: number; featuredHeroes?: string[]; currencies?: string[]; tips?: string[]; rewards?: string[]; confidence?: Confidence;
};

const id = (s: string) => s.toLowerCase().replace(/[’']/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const ev = (e: E): GameEvent => ({
  startUtc: '00:00', durationHours: 24 * Math.max(1, e.days.length), featuredHeroes: [], currencies: [], tips: [], rewards: [], confidence: 'community',
  ...e, id: id(e.name),
});

const WEEK: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const C = (c: EventCategory) => c;
const W = (w: CycleWeek) => w;

const baseEvents: GameEvent[] = [
  // ---------------- A. Core 7-day alternating cycles ----------------
  ev({
    name: 'Ace Lord', category: C('Core Cycle'), cadence: 'Bi-weekly (Ace Lord Week)', cycleWeek: W('Ace Lord'), days: WEEK,
    summary: 'Seven daily themes; personal points unlock 6 reward phases ending in a Radiant Hero Choice Card.',
    rules: ['Runs Monday 00:00 UTC to Sunday 00:00 UTC.', 'Each day has 6 phases: 15,000 / 30,000 / 60,000 / 120,000 / 300,000 / 600,000 points. Phases 1–4 give 8x 60m speedups (Healing, Training, Research, Building) plus 150K Food and Wood; phase 5 a 300-Diamond chest and a 30% boost; phase 6 two Hero Choice Cards, a 30% boost, 30K Stone and 10K Iron (in-game, Day 3).', 'Day 1 Heroes Assemble (hero upgrade)', 'Day 2 Path to Development (build & research)', 'Day 3 Daily Activity: +600 per Stamina, +400 per AP, +2 per 20 Food/Wood, 4 Stone or 1 Iron gathered, +1 per 10 Sapphire, +20,000 per Lucky Star Coin (in-game)', 'Day 4 Training Master (training speedup)', 'Day 5 Draconic Stone (draconic stone & refinement crest)', 'Day 6 Supreme Power (obtain essences)', 'Day 7 Path of Eternity (build / research / training speedup)'],
    rewards: ['Each day has 6 phases. Day 1 (confirmed in-game): 15,000 · 30,000 · 60,000 · 120,000 · 300,000 · 600,000 pts; phase 6 gives 2x Hero Choice Card.', 'Days 2–4 also top out at 600,000 (wiki).', 'Day 6 tops out at 800,000; Day 7 runs from 30,000 to 1,200,000.', 'Rank rewards need at least 100,000 personal points.', 'Card pool: Boyd (>0d), Monica (>4w), Kaios, Aerposia (>22w)'],
    tips: ['Hoard shards, scrolls, essences and speedups between cycles and dump on the matching day.', 'Day 7 accepts all speedup types — leftover speedups go here.'],
    featuredHeroes: ['boyd', 'monica', 'kaios', 'aerposia'],
  }),
  ev({
    name: 'Arms Race', category: C('Core Cycle'), cadence: 'Bi-weekly (Arms Race Week)', cycleWeek: W('Arms Race'), days: WEEK,
    summary: 'Daily-themed personal race in the opposite week to Ace Lord. Each day has its own points and phases; the daily rank rewards are the only source of Ace Hero cards.',
    rules: [
      'Day 1 Hero Upgrade points: 5★ Omni Hero Shard 20,000 · 4★ Omni Hero Shard 8,000 · 3★ Omni Hero Shard 2,000 · 2★ Hero Shard 500 · T1 Bond Gift 75 · T2 Bond Gift 375 · T3 Bond Gift 750 · T4 Bond Gift 9,375 · T5 Bond Gift 18,750',
      'Day 1, no points for: Mythic Hero Choice Cards · Realm Cards · Hero Plaza exchanges',
      'Day 2 Development points: Build Speedup per minute 15 · Research Speedup per minute 15 · Training Speedup per minute 15',
      'Day 2 Rune points: 1★ Rune Essence 100 · Rune Energy Spinel 1,000 · Rune Energy Crystal 5,000 · Troop Rune Essence 100 · Troop Rune Energy Spinel 1,000 · Troop Rune Energy Crystal 3,000 · 3★ Rune 5,000 · 4★ Rune 50,000 · 5★ Rune 200,000 · Runic Arcane Core 50,000 · Troop Runic Arcane Core 50,000 · Rune Energy Stone 1,000 · Rune scrolls (Titan Curse, Star Scourge, Wind Breaker, Fortress Curse) 7,500,000',
      'Day 2, no points for: Ascending runes · Salvaging runes for enhance materials',
      'Day 3 Enhance Gear points: 1★ Gear Essence 100 · Gear Energy Spinel 1,000 · Gear Energy Crystal 5,000 · 3★ Combat Gear 30,000 · 4★ Combat Gear 150,000 · 5★ Combat Gear 500,000 · Gear Arcane Core 50,000 · Gear Energy Stone 1,000 · Gear Guardian Stone 10,000 · Gear rune scrolls (Wild Song, Barrier, Sighing, Mistwhisper, Thorn, Tracing Gale) 7,500,000 · Lucky Coin 20,000',
      'Day 3 Forbidden Treasures points: 3★ Treasure 2,000 · 4★ Treasure 5,000 · 5★ Treasure 10,000 · 6★ Treasure 200,000 · 7★ Treasure 300,000 · Lucky Coin 20,000',
      'Day 3, no points for: Ascending gear · Salvaging gear for enhance materials',
      'Day 4 Dragon & Totem points: 100 Dragon Civil Pts 40 · 100 Dragon Military Pts 40 · 100 Adv. Dragon Military Pts 120 · 1★ Totem Essence 100 · Totem Energy Spinel 1,000 · Totem Energy Crystal 5,000 · 3★ Totem 15,000 · 4★ Totem 60,000 · 5★ Totem 300,000 · Totem Arcane Core 50,000 · Totem Energy Stone 1,000 · Totem spell scrolls (Bear Warlord, Eagle Skydome, Wolf Torrent) 7,500,000 · Lucky Coin 20,000',
      'Day 4, no points for: Ascending totems · Salvaging totems for enhance materials',
      'Week plan: Day 1 Hero Upgrade · Day 2 Development and Rune & Holystone · Day 3 Enhance Gear (with Forbidden Treasures) · Day 4 Dragon Points & Totem · Day 5 Draconic Stone & Glory · Days 6–7 Consume Diamond',
      'Rank rewards scale with how many times the event has run on your realm.',
    ],
    rewards: ['Ace Hero Choice Cards (from daily rank rewards)', 'Card pool: Apan, Norris, Patty, Angelita (realms over 22 weeks)'],
    rewardGroups: [
      {
        title: 'Day 1 · Hero Upgrade', summary: 'All 8 phases at 625,000 · rank rewards need 1,250,000',
        lines: [
          'Phases: 12,000 points 1 Blitz Pass, 50 1★ Rune Essence, 10K Food ×10, 10K Wood ×10 · 24,000 points same as phase 1 · 44,000 points same as phase 1 · 60,000 points 150 1★ Rune Essence, 10K Food ×10, 10K Wood ×10 · 150,000 points 200 Diamonds, 100 1★ Gear Essence, 5,000 Stone ×10, 2,500 Iron ×4 · 300,000 points 100 1★ Totem Essence, 5,000 Stone ×10, 2,500 Iron ×4 · 450,000 points 20K Dragon EXP ×10, 500 Dragon Civil Pts ×40, Stone, Iron · 625,000 points 500 Diamonds, 20K Dragon EXP ×10, 500 Dragon Military Pts ×40, Stone, Iron',
          'Rank rewards (need 1,250,000 points): No.Top 1%: 15 cards, 5 EXP Potions, 8 speedups, 5 Food, 5 Wood · No.Top 2%: 12 cards, 3 potions, 6 speedups, 2 Food, 2 Wood · No.Top 5%: 10 cards, 3 potions, 4 speedups · No.Top 10%: 8 cards, 3 potions, 2 speedups · No.Top 30%: 6 cards, 1 potion, 2 speedups · No.Top 50%: 4 cards, 1 potion, 1 speedup · No.Top 75%: 3 cards, 1 potion, 1 speedup · No.Last 25%: 2 cards, 1 potion, 1 speedup',
          'Cards are Ace Hero I cards (Apan or Norris shard this week). Potions are 10K EXP Potions, speedups are 60m, Food and Wood are 150K packs.',
        ],
      },
      {
        title: 'Day 2 · Development', summary: 'All 10 phases at 750,000 · speedups 15 points per minute',
        lines: [
          'Phases: 7,200 points 1 Blitz Pass, 3x 60m Heal Speedup, 10K Food ×10, 10K Wood ×10 · 14,400 points 1 Blitz Pass, 3x 60m Training Speedup, Food, Wood · 26,400 points 1 Blitz Pass, 3x 60m Build Speedup, Food, Wood · 36,000 points 2 Blitz Passes, 3x 60m Research Speedup, Food, Wood · 90,000 points 200 Diamonds, 20 Gold Dragon Statues, 3x 30m Speedup, 5,000 Stone ×10, 2,500 Iron ×4 · 180,000 points 2 purple hero cards, 20K Dragon EXP ×10, 500 Dragon Civil Pts ×40, Stone, Iron · 270,000 points 3 purple hero cards, 20K Dragon EXP ×10, 500 Dragon Military Pts ×40, Stone, Iron · 375,000 points 500 Diamonds, 100 1★ Totem Essence, Stone, Iron · 600,000 points 5 purple hero cards, 2x 10K Hero EXP book, 20K Dragon EXP ×10, Stone, Iron · 750,000 points 2,000 Diamonds, Training Speed +30%, 24h Speedup, Stone, Iron',
        ],
      },
      {
        title: 'Day 2 · Rune', summary: 'All 10 phases at 1,000,000 · a rune scroll alone is 7,500,000',
        lines: [
          'Phases: 9,600 points 1 Blitz Pass, 3x 60m Heal Speedup, Food, Wood · 19,200 points 1 Blitz Pass, 3x 60m Training Speedup, Food, Wood · 35,200 points 1 Blitz Pass, 3x 60m Build Speedup, Food, Wood · 48,000 points 2 Blitz Passes, 3x 60m Research Speedup, Food, Wood · 120,000 points 200 Diamonds, 20 Gold Dragon Statues, 3x 30m Speedup, Stone, Iron · 240,000 points 2 purple hero cards, Dragon EXP, Dragon Civil Pts, Stone, Iron · 360,000 points 3 purple hero cards, Dragon EXP, Dragon Military Pts, Stone, Iron · 500,000 points 500 Diamonds, 100 1★ Totem Essence, Stone, Iron · 800,000 points 5 purple hero cards, 2x 10K Hero EXP book, Dragon EXP, Stone, Iron · 1,000,000 points 2,000 Diamonds, Training Speed +30%, 24h Speedup, Stone, Iron',
          'Food and Wood are 10K ×10, Stone 5,000 ×10, Iron 2,500 ×4, Dragon EXP 20K ×10, Dragon points 500 ×40.',
        ],
      },
      {
        title: 'Day 3 · Enhance Gear', summary: 'All 10 phases at 1,000,000 · same rewards as Day 2 Rune',
        lines: ['Phases: 9,600 points · 19,200 points · 35,200 points · 48,000 points · 120,000 points · 240,000 points · 360,000 points · 500,000 points · 800,000 points · 1,000,000 points', 'Rewards per phase are the same as Day 2 Rune (Blitz Passes and 60m speedups, then Diamonds, hero cards, Dragon items, and 2,000 Diamonds + 24h Speedup at the end).'],
      },
      {
        title: 'Day 3 · Forbidden Treasures', summary: 'All 10 phases at 500,000',
        lines: ['Phases: 25,000 points · 37,500 points · 50,000 points · 75,000 points · 100,000 points · 125,000 points · 175,000 points · 250,000 points · 375,000 points · 500,000 points', 'Rewards per phase follow the same pattern as Day 2 (2,000 Diamonds, Training Speed +30% and 24h Speedup at 500,000).'],
      },
      {
        title: 'Day 4 · Dragon & Totem', summary: 'All 10 phases at 1,000,000',
        lines: ['Phases: 9,600 points Blitz Pass, 3x 60m Heal Speedup, Food, Wood · 19,200 points Blitz Pass, 3x 60m Training Speedup, Food, Wood · 35,200 points Blitz Pass, 3x 60m Build Speedup, Food, Wood · 48,000 points 2 Blitz Passes, 3x 60m Research Speedup, Food, Wood · 120,000 points 200 Diamonds, 200 red 1★ essence, Stone, Iron · 240,000 points 2 purple hero cards, 150 green 1★ essence, Stone, Iron · 360,000 points 3 purple hero cards, 200 red 1★ essence, Stone, Iron · 500,000 points 500 Diamonds, 50 Gold Dragon Statues, 60m Speedup, Stone, Iron · 800,000 points 5 purple hero cards, 30 green 4★ crystals, 100 green 1★ essence, Stone, Iron · 1,000,000 points 2,000 Diamonds, Build Speed +30%, 24h Speedup, Stone, Iron'],
      },
      { title: 'Days 5–7', summary: 'Not recorded yet', lines: ['Send each day’s How to Earn Points list, phases and rank rewards to add them here.'] },
    ],
    featuredHeroes: ['apan', 'norris', 'patty', 'angelita'],
    tips: ['Save hero shards and Bond Gifts for Day 1: a single 5★ Omni Hero Shard is worth 20,000 points.', 'Day 2 runs two races at once: Development (every minute of build, research or training speedup = 15 points) and Rune (rune materials; a rune scroll alone finishes it). Gathering and Alliance Defense also run today.', 'Days 6–7 are diamond spending only: buy what you need in the Diamond Shop then, not earlier.', 'Aim for the top % ranks each day: they are the only way to get Ace Hero cards.'],
  }),
  ...[
    ['Hero Upgrade (Event)', 'Points for hero EXP, enhancement and star-ups.'],
    ['Development (Event)', 'Points for construction and research power gain.'],
    ['Enhance Gear (Event)', 'Points for Gear Essence spent on enhancement.'],
    ['Rune & Holystone (Event)', 'Points for obtaining rune/holystone essences, spinels and crystals.'],
    ['Dragon Points & Totem (Event)', 'Points for Dragon EXP and Totem materials.'],
    ['Draconic Stone & Glory (Event)', 'Points for Draconic Stone EXP and Marks of Glory.'],
    ['Curio (Event)', 'Points for Curio Spinels and Curio Crystals spent.'],
    ['Consume Diamond (Event)', 'Points per diamond spent.'],
    ['Dragon Crystal', 'Points for Dragon Crystal acquisition and use.'],
    ['Royal Treasure', 'Sub-event chest track tied to cycle participation.'],
  ].map(([name, summary]) => {
    // Wiki Events page: Consume Diamond usually runs Sat–Sun in Arms Race weeks; Curio usually runs Tuesday in Ace Lord weeks.
    const known: Record<string, Pick<GameEvent, 'days' | 'cycleWeek' | 'cadence'>> = {
      'Consume Diamond (Event)': { days: ['Sat', 'Sun'], cycleWeek: 'Arms Race', cadence: 'Usually Sat–Sun in Arms Race weeks' },
      'Curio (Event)': { days: ['Tue'], cycleWeek: 'Ace Lord', cadence: 'Usually Tuesday in Ace Lord weeks' },
    };
    // In-game point tables (screenshots 2026-11-24).
    const extra: Record<string, Partial<E>> = {
      'Curio (Event)': {
        summary: 'Points for obtaining Curio materials and crafting Curios. Phases at 12,000 / 24,000 / 44,000 / 60,000 / 120,000 / 240,000 points.',
        rules: [
          'Obtain a Curio Spinel: +1,000. Obtain a Curio Crystal: +5,000.',
          'Obtain a Curio Essence: 1★ +100, 2★ +500, 3★ +2,000, 4★ +5,000, 5★ +20,000.',
          'Craft a Curio: Common +20,000, Uncommon +50,000, Superb +100,000, Epic +200,000, Legendary +500,000.',
          'Salvaging for Enhance materials gives no points.',
          'Runs for one day (in-game timer); Point Reward, Personal Rank and Realm Rank tabs.',
          'Personal Rank: you need at least 1,000,000 points to qualify; rank rewards scale with how many times the event has run on your realm. Rankings update every hour.',
          'Personal Rank rewards (Curio scroll cards): #1 30, #2 25, #3 20, Top 1% 15, Top 2% 12, Top 5% 10, Top 10% 8, Top 30% 6, Top 50% 4, Top 75% 3, Last 25% 2 (plus 10K Hero EXP potions and 60m speedups).',
        ],
        rewards: ['Curio scroll (1 at phases 1–3, 2 at phase 4)', '3x 60m Speedups (Healing, Training, Research)', '10x 10K Food and Wood', '200 Diamonds (phase 5)', 'Dragon EXP and Dragon Civil Pts (phase 6)', '5,000 Stone and 2,500 Iron (phases 5–6)'],
        tips: ['Crafting one Curio is worth far more than collecting materials; save crafts for this day.', 'A single Common Curio (+20,000) clears phase 1.', 'Rank rewards need 1,000,000 points: two Legendary crafts, or one Legendary plus several Epic.'],
        confidence: 'verified',
      },
    };
    return ev({
      name: name!, category: C('Core Cycle'), cadence: 'Inside Arms Race / Ace Lord cycles', cycleWeek: W('Both'), days: [], summary: summary!,
      rules: ['Runs as a sub-tracker during the matching day of the parent cycle.'], tips: ['Use the Event Points Calculator to time your dump with the parent day.'],
      ...known[name!],
      ...extra[name!],
    });
  }),

  // ---------------- B. Weekly & bi-weekly standard ----------------
  ev({
    name: 'Royal Arms Race', category: C('Weekly'), cadence: 'Weekly Thu–Sat, 3 windows per day (in-game schedule)', cycleWeek: W('Both'), days: ['Thu', 'Fri', 'Sat'],
    summary: 'Three themed windows per day (00:00–07:55, 08:00–15:55, 16:00–23:55 UTC), Thursday to Saturday.',
    rules: [
      'Each window has its own theme (material) and its own phase targets, so the points and rewards change every time. Check the in-game event for the current window.',
      'Example window (3 Dec 2026, speedups theme): Build, Research or Training Speedup 15 points per minute; phases up to 625,000 (2 hero shards, 1,200 Diamonds, 5x 60m Speedup, Haste). Another window the same day topped out at 800,000.','Points: get Dragon Civil or Military Pts, or Mark of Glory and Holy Emblem (this window, in-game).', 'Phase rewards: 37,500 → 100 Diamonds · 100,000 → 10 Lucky Star Coins, 3x 60m Speedup · 250,000 → 500 Diamonds, 2 scrolls, 10 chests · 437,500 → 100 each of red, green, blue and purple 1★ essence · 625,000 → 2 Lylia shards, 1,200 Diamonds, 5x 60m Speedup, 1x March Speed +25%.', 'Each window draws a random theme from a fixed set for that time of day.', '00:00–07:55: Curio, Gear & Totem, Hero Upgrade, Rune & Holystone, Train/Build/Research Speedup.', '08:00–15:55: Curio, Draconic Stone, Obtain Treasure, Research, Stamina/AP, Troop Training Power.', '16:00–23:55: Build & Build Speedup, Building/Research/Training Power, Curio, Diamond Consumption, Military & Civil Dragon Pts.', 'The wiki Royal Arms Race page says Thu–Sun; its Events grid shows Thursday only.'],
    rewards: ['Lylia shards'], featuredHeroes: ['lylia'],
    tips: ['Counts for 2 events: a window that matches the Ace Lord day theme scores in both events.'],
  }),
  ev({ name: 'Ancient Prologue Arms Race', category: C('Weekly'), cadence: 'Bi-weekly Thu (Ace Lord Week)', cycleWeek: W('Ace Lord'), days: ['Thu'], summary: 'Single-day race: acquire Holystone materials and Lucky Star Coins.', rules: ['Points from acquiring Holystone materials and obtaining Lucky Star Coins (in-game).', 'Phases: 8,640 / 17,280 / 31,680 / 43,200 (scroll + 3x 60m speedups + 10x 10K Food + 10x 10K Wood each) / 108,000 / 216,000 / 324,000 / 450,000 / 720,000 / 900,000.', 'Phase 5: 200 Diamonds, 20 Dragon EXP, 3x 30m speedups, stone and iron. Phase 6: 2 red hero cards, 10x 20K Food, 40 Dragon Military 500-pt items. Phase 7: 3 red cards, 40 Dragon Civil 500-pt items. Phase 8: 500 Diamonds, 100 blue 1-star essence. Phase 9: 5 red cards, 2x 10K Hero EXP books. Phase 10: 2,000 Diamonds, 30% boost, 24h speedup.', 'Personal rank needs 900,000+ points; rank 1 gets 30 Ace Hero I cards (choose an Ace Hero shard, e.g. Apan or Norris), 20 potions, 30x 60m, resources.'], rewards: ['Ace Hero I cards', 'Diamonds', 'Dragon Military and Civil points', 'Holystone and essences'] }),
  ev({ name: 'Forbidden Treasures Arms Race', category: C('Weekly'), cadence: 'Bi-weekly Wed (Arms Race Week)', cycleWeek: W('Arms Race'), days: ['Wed'], summary: 'Gear enhancement race paired with Arms Race Day 3.', rules: ['Gear Essence spent scores; overlaps Arms Race Day 3.'], rewards: ['Gear Essence', 'Gear Energy Spinels'] }),
  ev({
    name: 'Army Expansion', category: C('Weekly'), cadence: 'Weekly Thursday', cycleWeek: W('Both'), days: ['Thu'],
    summary: 'Train soldiers for points: 10 phases from 100,000 to 2,000,000.',
    rules: ['One-day event on Thursday: train soldiers of any type; higher tiers score far more. Points count for the whole day (00:00–24:00 UTC).', 'Training points (in-game, 3 Dec 2026): T1 5 · T2 10 · T3 15 · T4 22 · T5 30 · T6 40 · T7 55 · T8 75 · T9 100 · T10 135 · T11 180 · T12 280 · T13 420'],
    rewards: ['4★ crystals', '1★ essences', 'Dragon Military and Civil Pts', 'Diamond chests', 'EXP Potions'],
    rewardGroups: [{ title: 'Phase rewards', summary: 'All 10 phases at 2,000,000', lines: ['Phases: 100,000 points 10 red 4★ crystals · 200,000 points 100 red 1★ essence · 300,000 points 20 + 20 Dragon Military and Civil 500-pt items · 400,000 points 30 green 4★ crystals, 10 green essence · 600,000 points 200-Diamond chest, 20 + 20 Dragon items · 800,000 points 10 red 4★ crystals, 200 red essence · 1,000,000 points 20 + 20 Dragon items · 1,200,000 points 50 blue 4★ crystals, 20 blue essence · 1,500,000 points 10x 5,000 Dragon EXP, 40 + 40 Dragon items · 2,000,000 points 800-Diamond chest, 5 scrolls, 10x 1,000-EXP Potion'] }],
    tips: ['Points per soldier rise steeply with tier: one T13 is worth 84 T1s, so train your highest tier.', 'Queue a long batch on Wednesday night and finish it on Thursday with speedups (Royal Arms Race also counts speedups today).'],
    confidence: 'verified',
  }),
  ev({
    name: 'Elemental Seal I / II / III', category: C('Weekly'), cadence: 'Weekly: I on Thu, II on Fri, III on Sat (one day each)', cycleWeek: W('Both'), days: ['Thu', 'Fri', 'Sat'], durationHours: 24,
    summary: 'Boss challenge requiring specific elements and minimum star levels.',
    rules: [
      'Rules (in-game): deploy heroes of the listed elements and minimum stars; challenge as often as attempts allow, only your highest damage counts; rank rewards use your best damage; monsters use skills from round 11 and are immune to Stun and Silence; ties go to whoever reached the score first.',
      'Elemental Seal I (3 Dec 2026): Ice and Light heroes, 3★ or higher, 10 attempts. Phases: 125 points 6+6 2K Food/Wood · 375 points 12+12 · 750 points 24+24 · 1,500 points 36+36 · 3,000 points 60+60 · 6,000 points 5 red essence, 100-Diamond chest, 72+72, Stone, Iron · 9,000 points 10 red essence, 84+84 · 12,500 points 20 red essence, 96+96 · 20,000 points 40 red essence, 108+108 · 25,000 points 50 red essence, 400-Diamond chest, 120+120, Stone, Iron','Deploy heroes of the required elements and star level (Seal III: all five elements, 3★ or higher).', 'Challenge as often as you like; your highest damage counts.', 'Rank rewards at the end are based on your highest damage; ties go to whoever reached the score first.', 'Monsters start using skills from round 11 and are immune to Stun and Silence.', 'Elemental Seal III phase rewards: 275 → 6 + 6 (2,000 Food / 2,000 Wood packs) · 825 → 12 + 12 · 1,650 → 24 + 24 · 3,300 → 36 + 36 · 6,600 → 60 + 60 · 13,200 → 5 blue 1★ essence, 100-Diamond chest, 72 + 72 packs and stone · 19,800 → 10 blue essence, 84 + 84 packs, 20 stone (1,000), 20 iron (500) · 27,500 → 20 essence, 96 + 96, 30 + 30 · 44,000 → 40 essence, 108 + 108, 50 stone, 40 iron · 55,000 → 50 essence, 400-Diamond chest, 120 + 120, 100 stone, 80 iron.'],
    rewards: ['Diamond chest', '5,000 Dragon EXP', 'Dragon Civil Pts and Dragon Military Pts', '1★ Gear Essence (Seal I) / 1★ Rune Essence (Seal II)', 'Gear Essence'], tips: ['Bring DoT (poison/burn) and multi-hit heroes — crowd control does nothing.'],
  }),
  ev({
    name: 'Lich Attack', category: C('Weekly'), cadence: 'Weekly Sunday (ends Mon 00:00 UTC)', cycleWeek: W('Both'), days: ['Sun'],
    summary: 'The Lich King appears in the Enchanted Woodland; everyone in the realm attacks it. 10x march speed, no soldier losses (Citadel Lv. 6+).',
    rules: [
      'The Lich King appears on the world map at the start and needs the whole realm to defeat it (in-game, 29 Nov 2026).',
      'Each attack gives rewards based on the damage dealt.',
      'Ranking rewards are sent after the event by damage rank. Top 50 Lords are rewarded.',
      'Main castle (Citadel) Lv. 6 or higher to take part.',
      'Fighting the Lich King does not lose soldiers.',
      'Marches attacking the Lich King move at 10x speed.',
      'Rank rewards: No.1 150x 1,000-EXP Potion, 50x 100K Lord EXP, 3 Deluxe Recruit Tickets · No.2 100, 40, 2 Deluxe · No.3 75, 30, 1 Deluxe · No.4–10 50, 25x 100K Lord EXP, 2 Regal Recruit Tickets · No.11–20 35, 200x 10K Lord EXP, 1 Regal · No.21–50 20, 150x 10K Lord EXP, 1 Basic Recruit Ticket.',
    ],
    rewards: ['1,000-EXP Potions (Hero EXP)', '100K and 10K Lord EXP', 'Deluxe Recruit Tickets (3–5★ heroes)', 'Regal Recruit Tickets (2–4★)', 'Basic Recruit Ticket (2–3★)'],
    tips: ['No soldier losses: attack as often as you can.', 'The in-game event page shows the Lich Coordinates; tap Hunt to go straight there.'],
  }),
  ev({
    name: 'Personal Activity', category: C('Weekly'), cadence: 'Bi-weekly Monday (one day)', cycleWeek: W('Both'), days: ['Mon'],
    summary: 'One-day event: every Daily Quest point you earn today counts. 7 phases from 10 to 180 points; phase 7 gives 5 Rodriguez shards.',
    rules: [
      'One-day event: only daily quest points earned that day count.',
      'Get 1 Daily Quest Pt = 1 point (in-game, 30 Nov 2026).',
      'Phases: 1 at 10 (Blitz Pass, 3x 60m Heal Speedup, 10x 10K Food, 10x 10K Wood) · 2 at 20 (Blitz Pass, 3x 60m Training Speedup, Food, Wood) · 3 at 50 (Blitz Pass, 3x 60m Build Speedup, Food, Wood) · 4 at 80 (2 Blitz Pass, 3x 60m Research Speedup, Food, Wood) · 5 at 120 (200 Diamonds, 20 Gold Dragon Statues, 3x 30m Speedup, 10x 5,000 Stone, Iron) · 6 at 160 (2 purple hero cards, 10x 20K Dragon EXP, 40x 500 Dragon Civil Pts, Stone, Iron) · 7 at 180 (5 Rodriguez shards, Training Speed +30%, 24h Speedup, Stone, Iron).',
      'Phase 7 (180) is out of reach on free daily quests alone: it needs daily quest points that come from spending (packs).',
    ],
    rewards: ['5 Rodriguez shards (phase 7)', 'Blitz Passes', '60m Heal, Training, Build and Research Speedups', '200 Diamonds', 'Dragon EXP and Dragon Civil Pts', '24h Speedup'],
    featuredHeroes: ['rodriguez'],
    tips: ['Free players can usually reach phase 5 or 6; plan on Rodriguez shards only if you buy packs that day.', 'Do every daily quest on this Monday: each daily quest point is an event point.'],
    confidence: 'verified',
  }),
  ev({
    name: 'Gather Resources', category: C('Weekly'), cadence: 'Bi-weekly Tuesday (Arms Race Week)', cycleWeek: W('Arms Race'), days: ['Tue'],
    summary: 'One-day gathering race: 10 phases from 16,000 to 323,000 points.',
    rules: [
      'One-day event on Tuesday of Arms Race week: send marches to gather resources and sapphires on the world map.',
      'Gathering points (in-game, 1 Dec 2026): Gather Food ×20 1 · Gather Wood ×20 1 · Gather Stone ×4 1 · Gather Iron ×1 1 · Gather 10 Sapphire 1',
    ],
    rewards: ['4★ crystals', '1★ essences', 'Dragon Military and Civil Pts', 'Diamond chests', 'EXP Potions'],
    rewardGroups: [{
      title: 'Phase rewards', summary: 'All 10 phases at 323,000 points',
      lines: ['Phases: 16,000 points 10 red 4★ crystals · 32,000 points 100 red 1★ essence · 48,000 points 20x 500 Dragon Military Pts, 20x 500 Dragon Civil Pts · 65,000 points 30 green 4★ crystals, 10 green 1★ essence · 97,000 points 200-Diamond chest, 20 + 20 Dragon 500-pt items · 129,000 points 10 red 4★ crystals, 200 red 1★ essence · 162,000 points 20 + 20 Dragon 500-pt items · 194,000 points 50 blue 4★ crystals, 20 blue 1★ essence · 242,000 points 10x 5,000 Dragon EXP, 40 + 40 Dragon 500-pt items · 323,000 points 800-Diamond chest, 5 scrolls, 10x 1,000-EXP Potion'],
    }],
    tips: ['Iron and Stone score far more per unit (Iron ×1 = 1 point, Food ×20 = 1 point): send your gatherers to Iron and Stone tiles.', 'Lead gather marches with Gina.'],
    confidence: 'verified',
  }),
  ev({ name: 'Diamond Redeem Shop', category: C('Weekly'), cadence: 'Every 4th weekend (Arms Race Week)', cycleWeek: W('Arms Race'), days: ['Sat', 'Sun'], rotationWeek: 4, summary: 'Spend diamonds / vouchers on Curio Scroll Chests and rare materials.', rules: ['Limited stock per item.'], rewards: ['Curio Scroll Chests', 'Rare materials'], currencies: ['Diamonds', 'Redeem Vouchers'] }),

  // ---------------- C. Alliance ----------------
  ev({ name: 'Alliance Showdown', category: C('Alliance'), cadence: 'Every 4th week (Arms Race Week)', cycleWeek: W('Arms Race'), days: WEEK, rotationWeek: 2, summary: 'Shared alliance quest list across Novice, Adept, Master and Legend leagues.', rules: ['20+ members, Citadel Lv. 15+.', 'Quests are shared — claim the ones you can complete.'], rewards: ['League chests'] }),
  ev({
    name: 'Undead Scourge', category: C('Alliance'), cadence: 'Bi-weekly, Tuesday and Thursday (Ace Lord Week)', cycleWeek: W('Ace Lord'), days: ['Tue', 'Thu'], durationHours: 23 + 50 / 60,
    summary: 'The alliance Leader or a Diplomat starts a 20-wave undead defence with 5-minute prep.',
    rules: ['Schedule confirmed from the in-game Event Schedule (week of 23 Nov 2026).', 'Open Tuesday and Thursday, 00:00–23:50 UTC.', 'Started by the alliance Leader or a Diplomat; 5-minute prep.', '20 waves; no resources are lost and most wounded units are healed afterwards.', 'Arcane Barrier does NOT block undead attacks.', 'Failing twice stops attacks on your castle — reinforce allies for points.', 'The event ends once every ally has failed twice.', 'Alliance Fortress Boss defence at the end.'],
    rewards: ['Diamonds', 'Speedup 60-min', 'Dragon Civil Pts', '1★ Gear Essence', '1★ Rune Essence', '1★ Totem Essence', 'Alliance Coins'],
  }),
  ev({
    name: 'Oblivion War', category: C('Alliance'), cadence: 'Weekly AvA Wed–Sat: registration Wednesday–Thursday, battle Friday', cycleWeek: W('Both'), days: ['Wed', 'Thu', 'Fri', 'Sat'],
    summary: 'Registration opens Wednesday; the battle itself is on Friday. AvA map: capture Gate of Demise, Ancient Ruins, Magic Altar, Temple of Life and Camps.',
    rules: [
      'Registration opens on Wednesday (sign up Wednesday–Thursday); the battle is on Friday.',
      'Battle slots (1 hour, UTC): 01:00, 12:00, 15:00, 19:00 or 21:00. The Leader, Recruiter or Diplomat picks one and can change it until sign-up ends. Matching can move you to another slot (you get a mail).',
      'Sign-up needs at least 10 members with Citadel Lv. 18+. Members who join or leave between sign-up and the end of the round cannot take part.',
      'To take part your Citadel must be Lv. 18+. If you leave the battlefield you keep your points but cannot re-enter; your fallen troops recover.',
      'Preparation: no teleporting or attacking; view the map and mark points for your members.',
      'Phase 1: Camps and Magic Altars can be contested. Phase 2: Ancient Ruins, Temple of Life and Gate of Demise. Phase 3: the Titan Colossus moves from the Oblivion Pyramid to the Gate of Demise on a random route.',
      'Hold a stronghold for 3 minutes to control it. First control gives points to members inside; then control points every second. Part of the alliance points is sealed in the stronghold.',
      'If you lose a stronghold, its sealed points drop as Pharaoh\'s Stone or Oasis Stone nearby. Anyone can pick them up with a March Queue; points only count when the march returns.',
      'Exit: strongholds become protected, uncollected stones vanish, sealed points go to the controlling alliance. The side with more Time Points wins.',
      'Points (Alliance / Personal) — Titan Colossus through Gate of Demise 15,000 / 4,000, through other strongholds 9,000 / 3,000.',
      'Gate of Demise: first control 6,000 / 1,800, then 20 / 6 per second.',
      'Ancient Ruins (Troop ATK for your alliance): first control 3,000 / 1,500, then 10 / 5 per second.',
      'Temple of Life (Healing Speed for your alliance): first control 3,000 / 1,500.',
      'Camp: first control 1,200 / 1,200, then 4 / 4 per second. Magic Altar: same points, plus 5 teleports on first control and 1 more per minute held.',
      'Wounded go to the Battlefield Hospital and return when you leave. Attacking enemy castles gives no resources.',
      'League grade by Time Prestige (Titan Colossi · teleports): Rookie 0 (2 · ∞), Apprentice I 500 (2 · ∞), Apprentice II 1,000 (2 · ∞), Veteran I 1,500 (2 · ∞), Veteran II 2,200 (3 · 90), Elite I 2,800 (3 · 80), Elite II 3,600 (3 · 60), Pro I 4,500 (4 · 60), Pro II 5,500 (4 · 40), Legend 7,000 (5 · 40). New alliances start at Rookie.',
      'Endorsement: for 24 hours after sign-up ends, back one other alliance per time slot (up to 1,000 Diamonds each, 3 attempts). Backers of the winner share the loser\'s prize pool, up to 5× their Diamonds.',
      'Rewards depend on the result; claim them on the event page afterwards. All members with battlefield points get the alliance reward; personal rewards need enough personal points. With no opponent, every member gets the alliance reward.',
      'Time Coins are spent in the Time Shop.',
    ],
    rewards: ['Oblivion War Shop currency', 'Echo shards via shop'], featuredHeroes: ['echo', 'khaos'],
  }),
  ev({
    name: 'Strike Out', category: C('Alliance'), cadence: 'Every weekend Sat–Sun', cycleWeek: W('Both'), days: ['Sat', 'Sun'],
    summary: 'Whole-alliance milestone track (ends Mon 00:00 UTC): 10 phases from 600,000 to 15,000,000 alliance points. Points from stamina and monster kills.',
    rules: [
      'Points come from the whole alliance (in-game, 29 Nov 2026).',
      'Consume 1 Stamina = 600 points.',
      'Monster Den points: Lv. 1–7 4,500 · Lv. 8–14 6,000 · Lv. 15–21 9,000 · Lv. 22–28 12,000 · Lv. 29–34 15,000 · Lv. 35–45 18,000 · Lv. 46–50 18,000.',
      'Event Summoned Monster points: Lv. 1 4,500 · Lv. 2 6,000 · Lv. 3 9,000 · Lv. 4 12,000 · Lv. 5 15,000 · Lv. 6–10 18,000.',
      'Item Summoned Monster (rally) points: Lv. 1 6,000 · Lv. 2 9,000.',
      'Phases: 1 600,000 (50 blue 1★ essence, Random Teleport) · 2 1,200,000 (50 green essence, 2h shield) · 3 2,000,000 (50 red essence, 10 T3 Evolution Books) · 4 3,200,000 (50 blue essence, 8h shield) · 5 4,200,000 (50 green essence, 2 Haste −25% march time) · 6 6,500,000 (200-Diamond chest, 50 red essence, 10x 60m Training Speedups) · 7 8,500,000 (50 blue essence, 10x 60m Research Speedups) · 8 10,000,000 (50 green essence, 20x 60m Heal Speedups) · 9 12,500,000 (500-Diamond chest, 50 red essence, 10x 60m Build Speedups) · 10 15,000,000 (5 hero shards: Tania, Edith or Kujo Mamoru, rotating each week (Edith on 28–29 Nov 2026); Adv. Teleport, Build Speed +30% for 1h).',
      'Every phase also gives 10K Food and 5,000 Stone: 10 each in phases 1–5, 20 each in phases 6–9, 50 each in phase 10.',
      'Personal ranking: top 100 members. Alliance ranking: top 50 in the local Battle Division.',
    ],
    tips: ['One den kill (4,500–18,000) is worth as much as 7.5–30 stamina, so dens and summoned monsters are the fastest points.', 'Lv. 35+ dens and Lv. 6+ summoned monsters all give the top 18,000.'],
    rewards: ['Tania, Edith or Kujo Mamoru shards (rotate weekly)', 'Essences', 'Shields', 'Teleports', 'Speedups'], featuredHeroes: ['tania', 'edith', 'kujo-mamoru'],
  }),
  ev({
    name: 'Fort Contest', category: C('Alliance'), cadence: 'Every other Saturday', cycleWeek: W('Both'), days: ['Sat'], durationHours: 2,
    summary: 'Register 1 Fort + 1 Fortress, vote 3 of 5 time slots, then fight a 2-hour battle phase.',
    rules: ['Alliances with 20+ members register; Citadel Lv. 10+ (not verified).', 'Each alliance votes 3 of 5 time slots; the most-chosen slot becomes the battle period.', 'Battle phase lasts 2 hours. Holding a Fort for 30 minutes takes control; otherwise the longest holder wins.', 'Fighting causes wounded soldiers. Members cannot leave the alliance during the contest.', 'Wiki Events page: every other Saturday (app previously: every Saturday). The week parity is not known, so the calendar still shows every Saturday.'], rewards: ['Fort buffs', 'Alliance Coins'],
  }),
  ev({
    name: 'Infernal Gate', category: C('Alliance'), cadence: 'Twice weekly', cycleWeek: W('Both'), days: ['Tue', 'Fri'],
    summary: 'Rally the Infernal Emissary Lv. 1–25 (20k to 120M HP) with your alliance within the time limit.',
    rules: [
      'Rally the Infernal Gate with allies within the time limit; defeating the Infernal Emissary gives every alliance member a kill reward (once per 71 hours).',
      'After the gate closes, damage rewards are given by each Lord\'s damage.',
      'Each Lord has a 71-hour cooldown for taking part.',
      'Lords who take part and then leave the alliance cannot take part again after returning.',
      'Monsters cycle Lich, Arachnid Queen, Leviathan, Dragon, Sandworm King (Lv. 1–5, 6–10 and so on).',
      'Kill rewards (in-game): Lv. 1–9 give 2–6 Recruit Tickets and 1,800–3,050 Alliance Coins (+150 per level); Lv. 10 gives 2 Regal Recruit Tickets and 3,200 coins; Lv. 11–15 give 2–4 Regal tickets and 3,400–4,200 coins (+200 per level); Lv. 16–20 give 4–5 Regal tickets and 4,500–5,700 coins (+300 per level); Lv. 21–25 give 5–7 Regal tickets and 6,000–8,000 coins (+500 per level).',
      'Damage rewards when the gate closes, by your total damage to the Emissary and Infernal Monsters (in-game; crystals by star, Alliance Coins, and "Nx" = N each of the 150K Food, 150K Wood, 30K Stone and 7,500 Iron packs): 1–2,000: 25 1★, 1,000 coins, 1x each resource pack; 2,001–5,000: 50 1★, 2,100 coins, 2x; 5,001–10,000: 75 1★, 3,200 coins, 3x; 10,001–15,000: 5 4★, 100 1★, 4,300 coins, 4x; 15,001–30,000: 8 4★, 150 1★, 5,400 coins, 5x; 30,001–60,000: 10 4★, 200 1★, 7,000 coins, 6x; 60,001–130,000: 15 4★, 250 1★, 10,000 coins, 7x; 130,001–300,000: 20 4★, 300 1★, 12,000 coins, 8x; 300,001–500,000: 26 4★, 350 1★, 14,000 coins, 9x; 500,001–700,000: 2 red-star, 35 4★, 400 1★, 16,000 coins, 10x; 700,001–900,000: 2 red-star, 42 4★, 450 1★, 18,000 coins, 12x; 900,001–1.15M: 3 red-star, 50 4★, 500 1★, 20,000 coins, 14x; 1.15M–1.6M: 3 red-star, 60 4★, 550 1★, 22,000 coins, 16x; 1.6M–2.45M: 4 red-star, 70 4★, 600 1★, 25,000 coins, 18x; 2.45M–3.5M: 4 red-star, 80 4★, 650 1★, 28,000 coins, 20x; 3.5M–4.15M: 5 red-star, 95 4★, 700 1★, 31,000 coins, 22x; 4.15M–5.64M: 5 red-star, 110 4★, 750 1★, 34,000 coins, 24x; 5.64M–7.38M: 6 red-star, 122 4★, 800 1★, 37,000 coins, 26x; 7.38M–12M: 6 red-star, 140 4★, 850 1★, 40,000 coins, 28x; 12M+: 8 red-star, 165 4★, 900 1★, 45,000 coins, 35x.',
    ],
    rewards: ['Recruit Tickets (Regal from Lv. 10)', 'Alliance Coins (1,800 at Lv. 1 to 8,000 at Lv. 25)', 'Damage rewards: blue crystals (1★, 4★ and red-star), Alliance Coins, 150K Food, 150K Wood, 30K Stone and 7,500 Iron packs'],
    tips: ['Kill the highest level your alliance can clear in time: Lv. 25 gives 7 Regal tickets and over 4x the coins of Lv. 1.', 'Damage rewards jump at 10,001 (first 4★ crystals) and 500,001 (first red-star crystals); top tier at 12,000,001.', 'Coordinate the 71-hour cooldown so the strongest rally leaders are free on gate days.'],
    confidence: 'verified',
  }),
  ev({
    name: 'Resource Supply', category: C('Weekly'), cadence: 'Weekly pass event, Monday to Sunday (themes rotate)', cycleWeek: W('Both'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    summary: 'Resource-themed weekly pass event. Free players earn small resource packs; the paid tracks give 150K Food, 30K Stone, 7,500 Iron, Gold Statues, Lore books and speedups.',
    rules: [
      'Weekly "pass" event (Monday to Sunday, in-game 30 Nov 2026): earn pass points from Daily and Challenge quests; rewards unlock at 100, 200, 300 … points.',
      'Daily quests (refresh at reset): Log in 50 · Buy 1 pack 200 · 1 Deluxe Recruit 50 · Defeat monsters or dens 3 times 50 · Spend 120 AP 50 · Use 300 min of speedups 100',
      'Challenge quests (whole week): Deluxe Recruit 10 times 100 · Deluxe Recruit 50 times 200 · Duel challenges 10 times 100 · Duel challenges 50 times 200 · Buy packs 3 times 300 · Buy packs 5 times 500 · Use 1,000 min of speedups 100',
      'Every challenge quest also gives 10 Small Resources Chests.',
      'Free track: small Food, Wood, Stone and Iron packs and 60x 1m speedups. Laureate Medal and Legendary Medal tracks are paid passes (GBP 9.99 / 19.99) with the event’s main reward.',
      'Loop Reward Chest: activates at 4,000 points, then can be claimed again every 250 points.',
      'The theme and main reward change each week; the quests stay the same.',
      'Loop chest: 25 Small Resources Chests + 25 Adv. Material Chests every 250 points after 4,000.',
    ],
    rewards: ['Small Resources Chests', 'Adv. Material Chests', 'Resource packs', '60m speedups (paid)', 'Gold Statues (paid)'],
    tips: ['Free points every day: log in, 1 Deluxe Recruit, 3 monster/den kills, 120 AP and 300 min of speedups = 300 pass points without buying packs (needs Deluxe tickets and speedups).', 'Save speedups for the 1,000-minute challenge, and line up Duel challenges and Deluxe Recruits to hit 10 and 50 in the same week.'],
    confidence: 'verified',
  }),
  ev({ name: 'Holystone Upgrades', category: C('Weekly'), cadence: 'Monday to Sunday (seen in Ace Lord Week)', cycleWeek: W('Ace Lord'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], summary: 'Week-long daily event in the Event Center.', rules: ['Schedule confirmed from the in-game Event Schedule (week of 23 Nov 2026).', 'How often it returns, its rules and rewards are not recorded yet.'], confidence: 'verified' }),
  ev({
    name: 'Hero Upgrades', category: C('Weekly'), cadence: 'Weekly pass event, Monday to Sunday (themes rotate)', cycleWeek: W('Both'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    summary: 'Hero-themed weekly pass event (separate from the one-day Hero Upgrade race). Paid tracks give Hero Covenant Chests and 5★ Omni Hero Shards.',
    rules: [
      'Weekly "pass" event (Monday to Sunday, in-game 30 Nov 2026): earn pass points from Daily and Challenge quests; rewards unlock at 100, 200, 300 … points.',
      'Daily quests (refresh at reset): Log in 50 · Buy 1 pack 200 · 1 Deluxe Recruit 50 · Defeat monsters or dens 3 times 50 · Spend 120 AP 50 · Use 300 min of speedups 100',
      'Challenge quests (whole week): Deluxe Recruit 10 times 100 · Deluxe Recruit 50 times 200 · Duel challenges 10 times 100 · Duel challenges 50 times 200 · Buy packs 3 times 300 · Buy packs 5 times 500 · Use 1,000 min of speedups 100',
      'Every challenge quest also gives 10 Small Resources Chests.',
      'Free track: small Food, Wood, Stone and Iron packs and 60x 1m speedups. Laureate Medal and Legendary Medal tracks are paid passes (GBP 9.99 / 19.99) with the event’s main reward.',
      'Loop Reward Chest: activates at 4,000 points, then can be claimed again every 250 points.',
      'The theme and main reward change each week; the quests stay the same.',
      'Loop chest: 2 Hero Covenant Chests every 250 points after 4,000. A Hero Covenant Chest lets you pick a 5★ hero shard (Mythic Hero Covenant III, Legendary Hero Covenant IV or VI).',
    ],
    rewards: ['Hero Covenant Chests (pick a 5★ shard)', '5★ Omni Hero Shards (paid)', 'Adv. Material Chests (paid)', 'Resource packs'],
    tips: ['Free points every day: log in, 1 Deluxe Recruit, 3 monster/den kills, 120 AP and 300 min of speedups = 300 pass points without buying packs (needs Deluxe tickets and speedups).', 'Save speedups for the 1,000-minute challenge, and line up Duel challenges and Deluxe Recruits to hit 10 and 50 in the same week.'],
    confidence: 'verified',
  }),
  ev({
    name: 'Improve Draconic Stone', category: C('Weekly'), cadence: 'Weekly pass event, Monday to Sunday (themes rotate)', cycleWeek: W('Both'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    summary: 'Draconic Stone weekly pass event. Paid tracks give Wishing Candles and Draconic Stone materials.',
    rules: [
      'Weekly "pass" event (Monday to Sunday, in-game 30 Nov 2026): earn pass points from Daily and Challenge quests; rewards unlock at 100, 200, 300 … points.',
      'Daily quests (refresh at reset): Log in 50 · Buy 1 pack 200 · 1 Deluxe Recruit 50 · Defeat monsters or dens 3 times 50 · Spend 120 AP 50 · Use 300 min of speedups 100',
      'Challenge quests (whole week): Deluxe Recruit 10 times 100 · Deluxe Recruit 50 times 200 · Duel challenges 10 times 100 · Duel challenges 50 times 200 · Buy packs 3 times 300 · Buy packs 5 times 500 · Use 1,000 min of speedups 100',
      'Every challenge quest also gives 10 Small Resources Chests.',
      'Free track: small Food, Wood, Stone and Iron packs and 60x 1m speedups. Laureate Medal and Legendary Medal tracks are paid passes (GBP 9.99 / 19.99) with the event’s main reward.',
      'Loop Reward Chest: activates at 4,000 points, then can be claimed again every 250 points.',
      'The theme and main reward change each week; the quests stay the same.',
      'Loop chest: 3 Wishing Candles every 250 points after 4,000.',
    ],
    rewards: ['Wishing Candles', 'Draconic Stone materials (paid)', 'Adv. Material Chests (paid)', 'Resource packs'],
    tips: ['Free points every day: log in, 1 Deluxe Recruit, 3 monster/den kills, 120 AP and 300 min of speedups = 300 pass points without buying packs (needs Deluxe tickets and speedups).', 'Save speedups for the 1,000-minute challenge, and line up Duel challenges and Deluxe Recruits to hit 10 and 50 in the same week.'],
    confidence: 'verified',
  }),
  ev({
    name: 'Alliance Trial', category: C('Alliance'), cadence: 'Weekly Mon–Wed', cycleWeek: W('Both'), days: ['Mon', 'Tue', 'Wed'],
    summary: 'Alliance boss trial with a rotating, server-wide boss element. Pick a Magnitude: higher ones cost more to start and give bigger rewards.',
    rules: [
      'Leaders and Officials of Lv.2 or higher alliances start the event (in-game rules).',
      'Members with a Citadel of Lv.12 or higher can take part.',
      'You can challenge three times every day; each attempt gives event points and rewards.',
      'The more points you and your alliance earn, the bigger the rewards at the end of the event.',
      'The boss element is server-wide; the monsters you can challenge change every season on a rotation (e.g. Arachnid Queen, Sandworm King, Lich at Magnitude 9).',
      'Starting a Magnitude costs points (Magnitude 1 = 1,000, Magnitude 2 = 1,500).',
      'Alliance rewards need two things: the alliance total points for the tier, and enough personal points of your own.',
    ],
    rewards: ['Diamond chests', '1★ essences', '4★ crystals', 'Gold crystals', 'Food, Wood, Stone, Iron', '5m Heal Speedups'],
    rewardGroups: [
      {
        title: 'Magnitude 1 · Lv.1 Arachnid Queen', summary: 'Start cost 1,000',
        lines: [
          'Alliance: 60x 5m Heal Speedup, 210 red and 210 green 1★ essence, 2,000-Diamond chest, 3 chests.',
          'Personal: 2,800-Diamond chest, 160 each of purple, green and red and 40 blue 1★ essence, 160 gold crystals, 200x each of 10K Food, 10K Wood, 3,000 Stone and 500 Iron, 15 chests, 1 exchange item.',
          'Points needed for all rewards: not recorded yet.',
        ],
      },
      {
        title: 'Magnitude 2 · Lv.2 Sandworm King', summary: 'Start cost 1,500',
        lines: [
          'Alliance: as Magnitude 1 plus 195 blue 1★ essence.',
          'Personal: same items as Magnitude 1.',
          'Points needed for all rewards: not recorded yet.',
        ],
      },
      {
        title: 'Magnitude 9 · Lv.9 Lich', summary: 'All personal rewards at 3,000,000 · all alliance rewards at 120,000,000',
        lines: [
          'Personal: you need 3,000,000 personal points to receive all 20 personal reward tiers.',
          'Alliance: the alliance needs 120,000,000 total points and you need 12,000 personal points to receive all 12 alliance reward tiers.',
          'Personal rewards include 400/800/1,200-Diamond chests, 1★ essences, gold crystals, chests, Food, Wood, Stone and Iron.',
          'Alliance rewards include 750/1,500-Diamond chests, 5m Heal Speedups, 1★ essences in five colours and up to 8 each of red, green and blue 4★ crystals.',
        ],
      },
    ],
    tips: [
      'Put a hero up for Assist: other members can borrow it for better points, and you receive Alliance Coins in return.',
      'Use heroes of the opposite element to the boss to deal the most damage.',
      'At round 10 the boss enrages. Use a hero that lowers rage (like Edmund), then Patty to freeze the rage for three turns, and keep that rotation going to maximise points. This does not work at Magnitude 12.',
      'Agree as an alliance which Magnitude to start, and make sure you score enough personal points to claim the alliance rewards.',
    ],
    confidence: 'verified',
  }),
  ev({ name: 'Alliance Party', category: C('Alliance'), cadence: 'Twice weekly, Tuesday and Friday', cycleWeek: W('Both'), days: ['Tue', 'Fri'], summary: 'Alliance social event, open all day (00:00–24:00 UTC).', rules: ['Schedule confirmed from the in-game Event Schedule (week of 23 Nov 2026).', 'Runs Tuesday and Friday, 00:00–24:00 UTC.', 'Join the party for points and shared rewards.'], rewards: ['Diamond chest', 'Upgrade item', 'Gold orb', '150K Wood', '150K Food'] }),
  ev({ name: 'Alliance Defense', category: C('Alliance'), cadence: 'Tuesday and Thursday (Arms Race Week)', cycleWeek: W('Arms Race'), days: ['Tue', 'Thu'], summary: 'Defend alliance territory against waves.', rules: ['Seen in the in-game Event Center on Tuesday 1 Dec and Thursday 3 Dec 2026 (Arms Race week), ending about 23:00 UTC.', 'Reinforce weaker members.'], rewards: ['Alliance Coins'] }),
  ev({ name: 'Shadow Expedition', category: C('Alliance'), cadence: 'Every 4th week (Ace Lord Week)', cycleWeek: W('Ace Lord'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], rotationWeek: 3, summary: 'Four alliance squads fight through 13 Monster strongholds to take the Evil Dragon King Castle of the Shadow Dragon Valazur. Sign-up Sunday to Monday 24:00 UTC.',
    rules: [
      'Schedule confirmed from the in-game Event Schedule (week of 23 Nov 2026): sign-up Sunday to Monday 24:00 UTC; the Combat Phase runs to at least Friday.',
      'Registration: alliance Lv. 5 or higher; Lords need Citadel Lv. 20+, pick their competing Hero and join a squad before the event starts.',
      'Map: four squads start at their own bases on a 13-stronghold map. At first a squad can only attack the Monster Den next to its base; dens can only be attacked when connected to a stronghold your squad holds.',
      'The squad that dealt the highest share of damage to a Monster Den occupies it and lights up the routes from it.',
      'Holding all four inner-ring strongholds unlocks the Evil Dragon King Castle. An R4 or higher must start the castle challenge (this starts the siege timer); then every squad member can attack.',
      'Once the castle falls, the remaining monsters flee and the alliance gets all their remaining Alliance points at once. Castle monsters then have infinite HP and give personal points only.',
      'Heroes become fatigued after fighting; Supply Packs (handed out daily at 00:00 UTC) let them keep going. Unused packs are salvaged when the event ends.',
      'All heroes are set to a fixed level; enhancement and Destiny Weapons still count.',
      'Difficulty leagues (monster strength): Novice 100%, Adept 133%, Master 200%, Legend 270%, Ex. 300%. Clear a difficulty twice in a row to go up; fail twice in a row to drop back.',
      'Points are kept if you leave the battlefield, and you can re-enter during the event. Leaving the alliance you signed up with blocks re-entry until you return to it.',
      'Alliance ranking is by total points; ties go to the alliance that took the castle earlier, then to the one that took less time.',
      'Rewards: personal stage rewards, occupation rewards for every member when a Monster Den is taken, and personal and alliance ranking rewards by mail.',
      'Personal rank rewards need at least 1,055,000 personal points; alliance rank rewards need at least 527,500 personal points. Amounts scale with the event size on your server.',
      'Personal rank rewards (in-game): #1 50 hero shards of the featured 5★ hero, 11 chests and 1,000 each of four 1★ essences; #2 40 shards; #3 30 shards; #4–10 20 shards; Top 10% 10; Top 20% 8; Top 30% 7; Top 50% 5 (plus chests and 1★ essences).',
      'Alliance rank rewards (in-game): #1 14 chests, an 800-Diamond chest and 100 each of four 3★ essences; #2 11 chests, 500 Diamonds and 80 each of three; #3–4 45 3★ chests, 400 Diamonds and 50 each; #5–10 28 chests, 300 Diamonds and 30 each of two; #11–50 9 chests, 200 Diamonds and 10 of one.',
      'The battlefield map shows each squad\'s progress on a den as a percentage; "Unlock requirement 0/4" on the castle counts inner-ring strongholds held.',
      'Points (current difficulty, in-game): outer-ring outposts (Forest of Life, Mushroom Jungle, Origin Outpost, Boneyard) give 2,880,000 Alliance and 2,880,000 Personal points each; inner-ring outposts (Gold Plains, Amethyst Pit, Lionheart Fort, Demon Sealing Altar, Ancient Ruins, Dawnlight Harbor, Demonlord Cave, Obsidian Fortress) have stronger enemies and give 3,456,000 Alliance and 3,456,000 Personal points each; the Evil Dragon King Castle has extremely strong enemies and gives 1,088,640 Alliance points and unlimited Personal points.',
    ],
    rewards: ['Ogremire shards', 'Personal points rewards', 'Monster Den occupation rewards', 'Personal and alliance ranking rewards'],
    tips: ['Spread squads so all four inner-ring strongholds fall quickly; the castle tiebreak rewards taking it early.', 'Make sure an R4/R5 is online to start the castle challenge as soon as it unlocks.', 'Use every daily Supply Pack before the event ends; leftovers are salvaged.'],
    featuredHeroes: ['ogremire'], confidence: 'verified' }),
  ev({ name: 'Dragon Arena / Clash', category: C('Alliance'), cadence: 'Periodic', cycleWeek: W('Both'), days: ['Sat'], summary: 'Alliance node deployment and bracket PvP.', rules: ['Deploy dragons to nodes; brackets resolve automatically.'], rewards: ['Dragon EXP', 'Dragon Crystals'] }),

  // ---------------- D. Cross-realm war ----------------
  ev({
    name: 'Conquest of Lords', category: C('Cross-Realm War'), cadence: 'Every two weeks, Saturday 12:00 to Sunday 10:00 UTC (Ace Lord Week)', cycleWeek: W('Ace Lord'), days: ['Sat'], startUtc: '12:00', durationHours: 22,
    summary: 'Cross-realm war for the Hall of Might and 4 Spires.',
    rules: ["Held every two weeks. The battle lasts 22 hours (Saturday 12:00 → Sunday 10:00 UTC).",
      "Hold the Hall of Might for 6 consecutive hours to win. Otherwise the Lord and alliance who held it longest win.",
      "You can teleport to other Realms. Lords outside the Enchanted Woodland cannot be attacked or scouted by other Realms; a castle defeated inside another Realm's Woodland goes back to a random spot at home.",
      "When the Hall of Might and a Spire are held by different alliances, the Spire keeps attacking the Hall: heavy damage to the defenders and some die outright (also during the Hall's war protection).",
      "If your Lord holds another Realm's Hall while your own Hall is free of invaders, your Hall gets special war protection. It also gets it when you retake your Hall from invaders. Only your own Realm can attack or occupy a protected Hall.",
      "Hold a building for 1 hour to activate a garrison buff (needs 2+ buildings, only those held over 20 minutes count). More buildings held over 20 minutes = bigger buff.",
      "Unit counters are weaker in the Hall of Might and Spires, and combat balance is adjusted there.",
      "Rewards: finish quests for point rewards; players and Realms are ranked by points and rank rewards come by Mail. Each extra Realm colonized gives another set of Emperor's Award Chests, which the Emperor hands out from the Hall of Might.",
      "A colonized Realm pays part of its resources as daily tax into the Treasury, shared out by the Emperor and the Aide.",
      "Personal points quests (each +100 points): kill-unit points reach 150,000; dead-unit points while contesting the Hall of Might or a Spire reach 10,000; Hall of Might / Spire occupation points reach 60,000.",
      "Personal rewards, Starter grade (each tier also gives 60-min speedups): 300 points 100× gold orb + 50 speedups; 600 200× 1★ Gear Essence + 50; 1,500 200× 1★ Rune Essence + 50; 2,000 1,000 Diamonds + 50; 3,000 200× 1★ Totem Essence + 50; 4,000 200× purple 1★ essence + 75; 5,000 10 chests + 75.",
      "Starter grade, higher tiers: 6,000 50× Dragon Civil Pts + 20 chests; 7,000 1,000 Diamonds + 20 chests; 8,000 1 red card + 20 chests; 9,000 1 special chest + 1 red card + 40 chests; 10,000 1 special chest + 2 red cards + 40 chests; 12,000 1 special chest + 2 red cards + 60 chests.",
      "Kill points per enemy unit killed: T1 0 · T2 2 · T3 4 · T4 8 · T5 12 · T6 16 · T7 20 · T8 30 · T9 40 · T10 60 · T11 80 · T12 100.",
      "Dead-unit points per own unit lost: T1 4 · T2 6 · T3 8 · T4 12 · T5 15 · T6 20 · T7 25 · T8 33 · T9 45 · T10 60 · T11 80 · T12 100.",
      "Occupation score per minute: Hall of Might (Temple) 80,000 · Spire 40,000.",
      "Realm Quests (you need at least 12,000 personal points to claim): realm score 150,000 → 300 Diamonds, 4 books, 3 rainbow 1★ crystals, 3 each of 150K Food, 150K Wood, 30K Stone, 7,500 Iron; 650,000 → 400 / 5 / 5 / 4 each; 950,000 → 600 / 6 / 10 / 6 each; 1,050,000 → 800 / 7 / 15 / 8 each; 1,150,000 → 1,000 / 8 / 20 / 10 each.",
      "Reward multiplier: the higher the top personal score in your Realm, the bigger the Realm Quest rewards for everyone.",
      "Bronze grade: the same rewards as Starter at every tier.",
      "Silver grade differs from Starter at: 300 points 200× gold orb; 2,000 1,200 Diamonds; 5,000 20 chests; 7,000 1,200 Diamonds; 10,000 and 12,000 4 red cards (instead of 2). All other tiers are the same.",
      "Gold grade differs from Starter at: 300 points 300× gold orb; 2,000 1,400 Diamonds; 5,000 30 chests; 7,000 1,400 Diamonds; 8,000 3 red cards; 9,000 3 red cards; 10,000 2 gold puzzle pieces (instead of red cards); 12,000 2 gold puzzle pieces + 1 frame.",
      "Platinum grade differs from Starter at: 300 points 300× gold orb; 2,000 1,600 Diamonds; 5,000 40 chests; 7,000 1,600 Diamonds; 8,000 4 red cards; 9,000 4 red cards; 10,000 4 gold puzzle pieces; 12,000 4 gold puzzle pieces + 1 silver frame.",
      "Diamond grade differs from Starter at: 300 points 300× gold orb; 2,000 1,800 Diamonds; 5,000 50 chests; 7,000 1,800 Diamonds; 8,000 4 red cards; 9,000 4 red cards; 10,000 5 gold puzzle pieces; 12,000 5 gold puzzle pieces + 1 purple frame.",
      "Realm Reward (Diamond tab): every Realm you conquer gives an extra set of chests. Dauntless Leader's Trophy: 10 gold puzzle pieces, 10,000 Diamonds, 5 gold medallions, 1 frame, 150 chests, 1,600 books, 1 blue chest, 70× 60-min speedups. Valiant General's Trophy: 6 gold puzzle pieces, 7,000 Diamonds, 1 frame, 75 chests, 800 books, 20 each of 150K Food, 150K Wood, 30K Stone and 7,500 Iron, 45× 60-min speedups.",
      "Realm Reward, Platinum tab: Dauntless Leader's 8 puzzle pieces, 10,000 Diamonds, 4 gold medallions, 1 frame, 150 chests, 800 books, 1 blue chest, 70× speedups · Valiant General's 4 pieces, 7,000 Diamonds, 1 frame, 75 chests, 400 books, 20 of each resource pack, 45× speedups · Loyal Warrior's / Valiancy Spoil 2 pieces, 3,000 Diamonds, 40 chests, 200 books, 20 of each resource pack, 25× speedups.",
      "Realm Reward, Starter, Bronze and Silver tabs (all the same, no puzzle pieces): Dauntless Leader's 10,000 Diamonds, 1 frame, 150 chests, 20 of each resource pack, 70× speedups · Valiant General's 7,000 Diamonds, 1 frame, 75 chests, 20 of each resource pack, 45× speedups · Loyal Warrior's / Valiancy Spoil 3,000 Diamonds, 40 chests, 20 of each resource pack, 25× speedups.",
      "Realm Reward, Gold tab: Dauntless Leader's 5 puzzle pieces, 10,000 Diamonds, 1 frame, 150 chests, 20 of each resource pack, 70× speedups · Valiant General's 2 pieces, 7,000 Diamonds, 1 frame, 75 chests, 20 of each resource pack, 45× speedups · Loyal Warrior's / Valiancy Spoil 1 piece, 3,000 Diamonds, 40 chests, 20 of each resource pack, 25× speedups (no books, medallions or blue chest).",
      "Loyal Warrior's Trophy and Valiancy Spoil (same contents): 4 gold puzzle pieces, 3,000 Diamonds, 40 chests, 400 books, 20 each of 150K Food, 150K Wood, 30K Stone and 7,500 Iron, 25× 60-min speedups.",
      "Groups by server launch time: Beginner, Intermediate and Advanced. Rounds 1–2 are in the Beginner Zone; from round 3 you are matched within your group. Beginner ranks: Beginner, Bronze, Silver, Gold. Intermediate adds Platinum, Diamond, Mythic. Advanced comes after time in Intermediate.",
      "Realm grade by trophies: Bronze 1,000–1,399 · Silver 1,400–1,799 · Gold 1,800–2,299 · Platinum 2,300–2,999 · Diamond 3,000+ · Mythic = top 9 in Diamond. Ranked grades stay between 1,000 and 8,000 trophies. New realms start with 500 trophies in the Beginner Group.",
      "Trophies for Halls of Might captured from other Realms (all grades): 1 Hall +500, 2 Halls +800. None captured: Bronze +350, Silver +250, Gold −100, Platinum −200, Diamond −300, Legend −400.",
      "Trophies when your Realm is successfully invaded (whatever else you capture): Bronze +250, Silver −150, Gold −250, Platinum −300, Diamond −400, Legend −500."],
    rewards: ['Trophy Grade chests', 'League rewards'],
  }),
  ev({
    name: 'Realm Expedition', category: C('Cross-Realm War'), cadence: 'Bi-weekly Saturday (Arms Race Week)', cycleWeek: W('Arms Race'), days: ['Sat'], startUtc: '10:00', durationHours: 24,
    summary: 'Teleport into enemy realms to pillage and kill.',
    rules: ['Realm Hospital protects wounded.', '8,000 Diamond Mine gathering cap per Lord.', 'Foreign kill points: T1 0 · T2 1 · T3 2 · T4 4 · T5 6 · T6 12 · T7 18 · T8 25 · T9 30 · T10 45 · T11 80 · T12 100.', 'Personal points also come from gathering in a foreign Realm.'],
    rewards: ['Realm ranking chests', 'Diamonds'],
  }),
  ev({
    name: 'Scorching Front', category: C('Cross-Realm War'), cadence: 'Weekly: sign up Sat–Sun, 6 sessions Sun 11:00 → Mon 08:55 UTC', cycleWeek: W('Both'), days: ['Sat', 'Sun', 'Mon'],
    summary: 'Volcano battle for Fire Crystals. Sign up for ONE 55-minute session: Sun 11:00, 13:00 or 19:00, or Mon 01:00, 04:00 or 08:00 UTC (in-game, week of 29 Nov 2026).',
    rules: [
      'Sessions (in-game, 29–30 Nov 2026, UTC): Sun 11:00–11:55, 13:00–13:55, 19:00–19:55 · Mon 01:00–01:55, 04:00–04:55, 08:00–08:55. Registration stays open between sessions (still open at 00:30 Mon, before the 01:00 session).',
      'Each round has several sessions and you can sign up for only one.',
      'Fire Crystals of different levels sit in the volcano; higher levels collect faster. Players are ranked by crystals collected.',
      '1 Fire Crystal = 1 point.',
      'Soldiers who die go to the Realm Hospital (no resources needed) and are fully healed after the event.',
      'No Random or Advanced Teleport. 3 free teleports per event, then each teleport costs more Diamonds.',
      'Goblin Explosive Rocket and Goblin Defense Shield items spawn on the map and give battle advantages (not against castles).',
      'Supply chests appear in the central area as the event goes on; capturing one gives a large number of Fire Crystals.',
      'Once signed up you cannot immigrate until the event ends. You cannot pillage resources by attacking enemy castles.',
      'Ranking rewards are sent by mail after the event.',
      'Personal rewards: 2,000 points 200-Diamond chest · 5,000 points 200-Diamond chest · 7,500 points 200-Diamond chest · 10,000 points 200-Diamond chest · 15,000 points 200-Diamond chest · 20,000 points 400-Diamond chest · 30,000 points 400-Diamond chest · 40,000 points 400-Diamond chest · 60,000 points 400-Diamond chest + 5★ Omni Hero Shard · 80,000 points 400-Diamond chest + 5★ Omni Hero Shard · 100,000 points 800-Diamond chest + 5★ Omni Hero Shard',
      'Every personal phase also gives: 20x 1,000-EXP Potion · 10,000 Dragon Military Pts · 10 red 1★ essence · 10 green 1★ essence',
      'Rank rewards: No.1: avatar frame, 10 5★ Omni Hero Shards, 50 Small Resources Chests, 200 + 200 Dragon 500-pt items · No.2: avatar frame, 7 shards, 30 chests, 150 + 150 Dragon items · No.3: avatar frame, 5 shards, 20 chests, 100 + 100 Dragon items · No.4–10: avatar frame, 4 shards, 15 chests, 60 + 60 Dragon items · No.11–20: 3 red hero cards, 10 chests, 50 + 50 Dragon items · No.21–40: 2 red hero cards, 5 chests, 40 + 40 Dragon items · No.41–80: 1 red hero card, 3 chests, 20 + 20 Dragon items',
    ],
    rewards: ['Avatar frame (top 10)', '5★ Omni Hero Shards (a shard of any mythic hero you own)', 'Small Resources Chests (pick 150K Food, 150K Wood, 30K Stone or 7.5K Iron)', 'Diamond chests (up to 800)', 'Dragon Military and Civil 500-pt items', 'Red hero cards', '1-star essences'],
    tips: ['Pick the session when most of your alliance is online — you only get one.', 'Save your 3 free teleports for supply chests in the centre.', 'Deaths are healed free afterwards, so fight hard.'],
  }),

  // ---------------- Limited-time festival events (show only inside their dates) ----------------
  ev({ name: 'Icebound Court', category: C('Recruitment & Seasonal'), cadence: 'Limited-time festival event (1–31 Dec 2026)', cycleWeek: W('Both'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], window: { from: '2026-12-01', until: '2027-01-01' }, summary: 'December theme event: collect 13 frozen Treasures (Crown of Frost, Stoneheart Sword Stele and more) through themed activities to unlock cosmetic rewards.', rules: ['December theme event (1–31 Dec 2026, official Discord and in-game): complete themed activities and collect Treasures; Collection Progress and Frost Secrets track them.', 'Treasures: Crown of Frost · Stoneheart Sword Stele · Lakelight Prism · Oathbreaker\u2019s Astrolabe · Lakeveil Cloak · Icebreaker Pickaxe · White Dragon\u2019s Breath · Hound\u2019s Fang · Covenant Amber · Frostweave Crest · Raven\u2019s Ring · Ranger\u2019s Snowboots', 'Rewards include Chat Background Everwinter Sanctuary, Chat Bubble Everwinter Frostcrown and the permanent Castle Skin Everwinter Sanctuary.'], rewards: ['Castle Skin: Everwinter Sanctuary (permanent)', 'Chat Background: Everwinter Sanctuary', 'Chat Bubble: Everwinter Frostcrown'], confidence: 'verified' }),
  ev({ name: 'Snowbrew Journey', category: C('Recruitment & Seasonal'), cadence: 'Limited-time festival event (1–3 Dec 2026)', cycleWeek: W('Both'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], window: { from: '2026-12-01', until: '2026-12-04' }, summary: 'Short Christmas-themed festival event.', rules: ['Seen in the in-game Festival Event tab on 1 Dec 2026, ending 4 Dec 00:00 UTC.', 'Rules and rewards are not recorded yet.'], confidence: 'verified' }),
  ev({
    name: 'Monthly Trial: Sacred Awakening', category: C('Recruitment & Seasonal'), cadence: 'Limited-time (1–4 Dec 2026), monthly theme', cycleWeek: W('Both'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], window: { from: '2026-12-01', until: '2026-12-05' },
    summary: 'Monthly stage challenge: clear stages for points and first-clear rewards; total best scores decide your rank. Featured this month: Estelle (Ex. +30%), Eric, Edith and Sodoma (+10%).',
    rules: [
      'Stage points come from enemies defeated, rounds used, highest combo and your team’s health at the end. Featured heroes add bonus points.',
      'Only your highest score on each stage counts; you can replay a cleared stage to beat it. Rank rewards use the total of your best stage scores.',
      'Every stage gives a reward the first time you clear it in this event.',
      'Featured heroes: Ex. Featured ATK, DEF and HP +30% and many more points (Estelle); Featured ATK, DEF and HP +10% and a few more points (Eric, Edith, Sodoma). Bonuses stack.',
      'Elemental Barrier: some monsters are immune to heroes of their own element, reflect that hero’s skills and damage back, and the barrier cannot be dispelled. They show a special elemental aura.',
    ],
    rewards: ['Trial Recruit Tickets (stages 5, 10, 15, 20)', '1,000-EXP Potions', '5m speedups', '150K Food and Wood, 30K Stone, 7.5K Iron'],
    rewardGroups: [{
      title: 'First-clear rewards', summary: 'Stages 1–20 · 20 Trial Recruit Tickets in total (stages 5, 10, 15, 20)',
      lines: [
        'Stages 1–4 (each 20x 1,000-EXP Potion): Stage 1 20x 5m Heal Speedup, 150K Food · Stage 2 20x 5m Training Speedup, 150K Wood · Stage 3 20x 5m Build Speedup, 30K Stone · Stage 4 20x 5m Research Speedup, 7.5K Iron',
        'Stage 5: 2 Trial Recruit Tickets, 25x 1,000-EXP Potion',
        'Stages 6–9 (each 25 potions): 25x 5m speedups (Heal, Training, Build, Research) and 2 packs of Food, Wood, Stone or Iron',
        'Stage 10: 3 Trial Recruit Tickets, 30x 1,000-EXP Potion',
        'Stages 11–14 (each 30 potions): 30x 5m speedups and 3 packs of Food, Wood, Stone or Iron',
        'Stage 15: 5 Trial Recruit Tickets, 40x 1,000-EXP Potion',
        'Stages 16–19 (each 40 potions): 30x 5m speedups and 5 packs of Food, Wood, Stone or Iron',
        'Stage 20: 10 Trial Recruit Tickets, 50x 1,000-EXP Potion',
      ],
    },
    {
      title: 'Rank rewards', summary: 'No.1 Eternal Vow Choice Chest II (40 Estelle shards or her Superb curio scroll)',
      lines: [
        'Rank rewards: No.1: Eternal Vow Choice Chest II, Glory Master frame (30 days), 1,000 each of red, green, blue and purple 1★ essence · No.2: 2 Eternal Vow Choice Chest I, Glory Master (30 days), 1,000 each of red, green and blue essence · No.3: 1 Eternal Vow Choice Chest I, Glory Master (30 days), 800 each · No.4–5: 1 Choice Chest I, Glory Master (30 days), 600 each · Top 0.5%: 1 Choice Chest I, Glory Master (15 days), 500 each · Top 1%: Glory Master (15 days), 3,000-Diamond chest, 300 each · Top 5%: Glory Master (7 days), 2,000-Diamond chest, 200 each · Top 10%: Glory Master (7 days), 1,000-Diamond chest, 100 each · Top 20%: 500-Diamond chest, 100 red and 100 green essence',
        'Eternal Vow Choice Chest II: pick 40 Estelle shards or 1 Superb Cold-Blooded Dual Blades Scroll (her curio). Choice Chest I: pick 10 Estelle shards or 1 Cold-Blooded Dual Blades Scroll.',
        'Glory Master avatar frame: Troop ATK +10% and Troop DEF +10% while active. Top % ranks are within your Battle Division.',
      ],
    }],
    featuredHeroes: ['estelle', 'eric', 'edith', 'sodoma'],
    tips: ['Bring Estelle if you own her: the Ex. Featured bonus is +30% stats and the biggest point boost.', 'Never use a hero of the same element as a barrier monster: their attacks and skills bounce back.', 'Clear every stage once for the first-clear rewards, then replay your weakest stages to raise your total.', 'Spend the Trial Recruit Tickets in the Recruit Trial.'],
    confidence: 'verified',
  }),
  ev({ name: 'Festival Enhance Gear', category: C('Recruitment & Seasonal'), cadence: 'Limited-time (1–3 Dec 2026)', cycleWeek: W('Both'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], window: { from: '2026-12-01', until: '2026-12-04' }, summary: 'Three-day gear enhancement race in the Festival Event tab, overlapping Arms Race Day 3 (Enhance Gear).', rules: ['Seen in the in-game Festival Event tab on 1 Dec 2026: first phase at 365,000 points, ending 4 Dec 00:00 UTC.', 'Gear enhancement on Arms Race Day 3 counts for both.'], tips: ['Save gear essence for Wednesday: it scores here and in Arms Race Day 3 at once.'], confidence: 'verified' }),

  ev({ name: 'Secret Treasure Cabin', category: C('Recruitment & Seasonal'), cadence: 'Limited-time festival event (3–5 Dec 2026)', cycleWeek: W('Both'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], window: { from: '2026-12-03', until: '2026-12-06' }, summary: 'Draw with candelabras for tiered rewards; finishing tier 4 gives the grand prize, guaranteed within 200 draws.', rules: ['Pick your rewards before you start. There are 4 tiers; tier 1 is unlocked first, and winning all rewards on a tier unlocks the next (in-game, 3 Dec 2026).', 'Once you reach the final tier, the grand prize is guaranteed within 200 draws. All rewards reset after you get it; in a 10x draw, draws left after the grand prize are not used.', 'Draw x1 costs 1 candelabra, Draw x10 costs 10. Draw-count chests at 10 · 40 · 70 · 100 · 130 draws.', 'Chances: 1 tier unlocked: T1 100% · 2 tiers: T1 71.4%, T2 28.6% · 3 tiers: T1 67.1%, T2 26.9%, T3 6% · 4 tiers: T1 66.81%, T2 26.79%, T3 6%, T4 0.4%'], currencies: ['Candelabras'], tips: ['Draw x10 only when far from the grand prize: draws left over after it are wasted.', 'Christmas Recipes buy candelabras in the Christmas Reindeer Shop (20 recipes each, up to 200).'], confidence: 'verified' }),
  ev({ name: 'Gingerbread Secret Recipe', category: C('Recruitment & Seasonal'), cadence: 'Limited-time festival event (3–5 Dec 2026)', cycleWeek: W('Both'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], window: { from: '2026-12-03', until: '2026-12-06' }, summary: 'Visit the Gingerbread Man, Snow, on the world map for Christmas Recipes, Christmas Chest Keys and Christmas Chests; spend them in the Christmas Reindeer Shop.', rules: ['Event period 3–5 Dec 2026. Gingerbread Man, Snow, appears on the world map; visiting him gives Christmas Recipes, Christmas Chest Keys and Christmas Chests as gifts (in-game).', 'Up to 10 Christmas Chest Keys per day.', 'Gifts are exchanged in the Christmas Reindeer Shop (also called the Gingerbread Man Shop).', 'New 6★ citadel skin this round: Honeyvine Citadel.'], rewards: ['Christmas Recipes', 'Christmas Chest Keys (max 10 a day)', 'Christmas Chests', 'Honeyvine Citadel skin (6★)'], tips: ['Get the 10 keys every day: the daily limit is lost if unused.'], confidence: 'verified' }),
  ev({ name: 'Christmas Reindeer Shop', category: C('Recruitment & Seasonal'), cadence: 'Limited-time festival event (3–5 Dec 2026)', cycleWeek: W('Both'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], window: { from: '2026-12-03', until: '2026-12-06' }, summary: 'Festival shop for Christmas Recipes and Winter Snow Globes: the 6★ Honeyvine Citadel skin, chests, candelabras and more.', rules: ['Open 3–5 Dec 2026 (in-game). Currencies: Christmas Recipes and Winter Snow Globes.', 'Shop items: 5,000 recipes + 500 globes Honeyvine Citadel skin (6★, 1) · 10 + 1 Christmas Chest (2,000) · 250 + 25 3★ crystal (3) · 200 + 20 chest (3) · 20 recipes candelabra for Secret Treasure Cabin (200) · 3,000 recipes 6★ citadel skin (1) · 10 recipes Christmas Chest Key (10) · 1,000 recipes chest (3) · 5 recipes EXP book (20) · 20 recipes hero card (10) · 10 recipes red hero card (10) · 25 recipes gem chest (100) · 25 recipes 5★ gem chest (100) · 25 recipes red-star gem chest (100) · 20 recipes red-star cube (50) · 5 recipes 60m speedup (15) · 2 recipes Gold Dragon Statue (unlimited) · 1 Winter Snow Globe 10 Christmas Recipes (unlimited)'], currencies: ['Christmas Recipes', 'Winter Snow Globes'], tips: ['Each Winter Snow Globe swaps for 10 recipes; keep 500 globes if you want the Honeyvine Citadel skin.', 'Spend everything before the shop closes.'], confidence: 'verified' }),
  ev({
    name: 'Alliance Conquest', category: C('Alliance'), cadence: 'Alliance vs alliance match-3 war (seen 3–7 Dec 2026)', cycleWeek: W('Both'), days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], window: { from: '2026-12-03', until: '2026-12-08' },
    summary: 'Alliance vs alliance match-3 battles in 4 phases: Preparation (36h), Matchmaking (12h), Combat (24h 30m) and Reward. Win to get Echo shards and Diamond chests.',
    rules: [
      'Preparation (36 hours): Leaders, Recruiters or Diplomats (R4 needs the Leader’s approval) of Lv.5+ alliances with 1,500,000,000 Might and 10+ members sign up 10–30 members. Each chosen member sets up two defense lineups; members and lineups can be changed during this phase.',
      'If an alliance is short of combatants at the end, members with the highest Might are added; members without lineups get their highest-Might heroes. Alliances still below the minimum cannot join.',
      'Matchmaking (12 hours): combatants and lineups are locked. Alliances are graded and matched by the total Might of their defense lineups. Members who leave after this still fight for their original alliance.',
      'Grades (challenge attempts per member): Legend Grade top 10 alliances 4 · Master Grade top 10% 4 · Diamond Grade 10–30% 4 · Silver Grade 30–70% 2 · Bronze Grade 70–100% 2',
      'Combat (24 hours 30 minutes): each attempt challenges one enemy defense lineup (only one member at a time per lineup). Alliance Points come from damage dealt and from defeating the last hero; stronger lineups give more points.',
      'A failed challenge leaves the lineup at its remaining HP for the next attacker. Each challenge has 1 restart (before the result). Each of your heroes can be used once. When all of one alliance’s lineups are defeated they revive and can be attacked again.',
      'The Leader and Warlord can set the Tactics Board and mark enemy Lords. Higher score wins; ties go to fewer attempts, then higher total lineup Power, then whoever reached the score first.',
      'Reward phase: every member who joined before Matchmaking can claim victory or defeat rewards; Leader and officials get extra. Claim before the event ends.',
    ],
    rewards: ['Echo shards (5★ Ice Civil: Infantry, Cavalry and Archer ATK +200% at +8)', 'Diamond chests (500 to 10,000)', 'Gem chests', 'Gold Dragon Statues', 'Refinement Crests', '60m Heal Speedups'],
    rewardGroups: [
      { title: 'Points Ranking (members)', summary: 'Same for every grade · No.1 3,000-Diamond chest', lines: ['Your rank by points inside your alliance: No.1: 3,000-Diamond chest, 500 red 1★ essence, 22x 60m Heal Speedup, 400 each of 10K Food, 10K Wood, 3,000 Stone and 500 Iron · No.2: 1,500-Diamond chest, 250 essence, 12 speedups, 200 of each resource · No.3: 1,300-Diamond chest, 200 essence, 8 speedups, 100 of each · No.4–10: 400-Diamond chest, 50 essence, 2 speedups, 50 of each · No.11–30: 200-Diamond chest, 25 essence, 1 speedup, 50 Food, 50 Wood', 'Issued after the event ends, based on the points each participant earned.'] },
      { title: 'Bronze Grade', summary: 'Win: 1,000-Diamond chest · Lose: 500', lines: ['Win, Leader/officials: 1 Echo shard, 1,000-Diamond chest, 1 gem chest, 10 Refinement Crests, 20 Gold Dragon Statues, 50x 60m Heal Speedup', 'Win, members: 1,000-Diamond chest, 10 Refinement Crests, 20 statues, 50 speedups', 'Lose, Leader/officials: 800-Diamond chest, 10 Refinement Crests, 20 statues, 50 speedups', 'Lose, members: 500-Diamond chest, 10 Refinement Crests, 20 statues, 50 speedups'] },
      { title: 'Silver Grade', summary: 'Win: 1 Echo shard + 2,000 · Lose: 1,000', lines: ['Win, Leader/officials: 2 Echo shards, 2,000-Diamond chest, 2 gem chests, 20 Refinement Crests, 40 statues, 50 speedups', 'Win, members: 1 Echo shard, 2,000-Diamond chest, 20 Refinement Crests, 40 statues, 50 speedups', 'Lose, Leader/officials: 1 Echo shard, 1,000-Diamond chest, 1 gem chest, 10 Refinement Crests, 20 statues, 50 speedups', 'Lose, members: 1,000-Diamond chest, 10 Refinement Crests, 20 statues, 50 speedups'] },
      { title: 'Diamond Grade', summary: 'Win: 2 Echo shards + 4,000 · Lose: 1 + 2,000', lines: ['Win, Leader/officials: 4 Echo shards, 4,000-Diamond chest, 4 gem chests, 40 Refinement Crests, 80 statues, 100 speedups', 'Win, members: 2 Echo shards, 4,000-Diamond chest, 1 gem chest, 40 Refinement Crests, 80 statues, 100 speedups', 'Lose, Leader/officials: 2 Echo shards, 2,000-Diamond chest, 2 gem chests, 20 Refinement Crests, 40 statues, 50 speedups', 'Lose, members: 1 Echo shard, 2,000-Diamond chest, 20 Refinement Crests, 40 statues, 50 speedups'] },
      { title: 'Master Grade', summary: 'Win: 4 Echo shards + 6,000 · Lose: 2 + 4,000', lines: ['Win, Leader/officials: 6 Echo shards, 6,000-Diamond chest, 6 gem chests, 60 Refinement Crests, 120 statues, 100 speedups', 'Win, members: 4 Echo shards, 6,000-Diamond chest, 2 gem chests, 60 Refinement Crests, 120 statues, 100 speedups', 'Lose, Leader/officials: 3 Echo shards, 4,000-Diamond chest, 4 gem chests, 40 Refinement Crests, 80 statues, 100 speedups', 'Lose, members: 2 Echo shards, 4,000-Diamond chest, 1 gem chest, 40 Refinement Crests, 80 statues, 100 speedups'] },
      { title: 'Legend Grade', summary: 'Win: 6 Echo shards + 10,000 · Lose: 3 + 6,000', lines: ['Win, Leader/officials: 8 Echo shards, 10,000-Diamond chest, 8 gem chests, 100 Refinement Crests, 200 statues, 100 speedups', 'Win, members: 6 Echo shards, 10,000-Diamond chest, 3 gem chests, 100 Refinement Crests, 200 statues, 100 speedups', 'Lose, Leader/officials: 5 Echo shards, 6,000-Diamond chest, 6 gem chests, 60 Refinement Crests, 120 statues, 100 speedups', 'Lose, members: 3 Echo shards, 6,000-Diamond chest, 2 gem chests, 60 Refinement Crests, 120 statues, 100 speedups'] },
    ],
    featuredHeroes: ['echo'],
    tips: ['Set up both defense lineups during Preparation, or the game fills them with your highest-Might heroes.', 'Use your restart if a battle goes badly: it is lost once the result is decided.', 'Finish off damaged enemy lineups first: they keep their lost HP between attempts.', 'Even a defeat pays out, and Silver Grade and above give Echo shards either way.'],
    confidence: 'verified',
  }),

  // ---------------- E. Mini-games ----------------
  ev({ name: "Sophia's Test", category: C('Mini-Game'), cadence: '3x weekly (Mon, Thu, Sat)', cycleWeek: W('Both'), days: ['Mon', 'Thu', 'Sat'], summary: '15 trivia questions, 30 seconds each.', rules: ['Rewards depend on accuracy and time used; extra rewards need a set number of correct answers.', 'Quitting mid-test counts the current question as wrong; you can resume from the next one.', 'Alliance help button available.'], rewards: ['Regal Recruit Tickets', 'Deluxe Recruit Tickets', '1★ Gear Essence', '1★ Rune Essence'], tips: ['Use the 30-second lookup tool in this app.'] }),
  ev({
    name: 'Lucky Flip', category: C('Mini-Game'), cadence: 'Bi-weekly Wed–Fri (Arms Race Week)', cycleWeek: W('Arms Race'), days: ['Wed', 'Thu', 'Fri'],
    summary: 'Spend Lucky Coins to flip three cards; the match decides the reward. Lucky Pt fills with every flip and guarantees the grand prize at 100%.',
    rules: [
      'Get Lucky Coins from the Obtain tab: complete its quests and claim the rewards the same day (unclaimed rewards reset the next day).',
      'Flip 1x costs 1 Lucky Coin; Flip 10x costs 10.',
      'Each flip raises Lucky Pt; at 100% Lucky Pt you are guaranteed the grand prize (a 5★ hero shard pick: Aurora, Edmund or Basilong).',
      'Flip outcomes (chance): Sword ×3 0.8% · Same colour ×3 7% · Any Sword ×2 20% · Sword ×1 + two of one colour 26.9% · Two of one colour + another colour 23% · Three different colours 22.3%',
      'Flip rewards: Sword ×3: 30, 20 or 10 Mythic Hero Choice Card V (Aurora, Edmund or Basilong shard) · Same colour ×3: 5 Arcane Crystal Core Choice Chests, 50 Refinement Crests or 10 5★ Omni Hero Shards · Any Sword ×2: 10 Energy Crystal, Ascension or Enhancement Choice Chests · Sword ×1 + pair: 5 of those chests · Pair + other colour: 10 Gear, Rune, Totem or Holystone Energy Stones · Three different: 10 Adv. Material Chests or 10x 60m Research, Training or Build Speedups',
      'Flip point chests: 10 points 5 Mythic Hero Choice Card V, 8x 10,000-EXP Potion · 30 points 10 Lucky Coins, 50 Adv. Material Chests, 60 Small Resources Chests, 45x 60m Speedup · 50 points Fine Weapon Selection Chest VII, 75 Adv. Material Chests · 100 points 20 Lucky Coins, 100 Adv. Material Chests, 10 Revitalizing Stone Choice Chests · 150 points 10 Mythic Hero Choice Card V, 100 Adv. Material Chests, 40 Revitalizing Stone Choice Chests · 200 points Fine Weapon Selection Chest VII, 100 Adv. Material Chests, 40 Revitalizing Stone Choice Chests · 250 points 20 Lucky Coins, 150 Adv. Material Chests, 135 Small Resources Chests, 105x 60m Speedup · 300 points Queen’s Crown Scroll, 225 Adv. Material Chests, 250 Small Resources Chests, 200x 60m Speedup · 600 points Superb Weapon Selection Chest VII, 300 Adv. Material Chests, 100 Curio Material Choice Chests',
      'Choice chests: Energy Crystal Choice Chest = 2 Gear, Rune, Totem or Holystone Energy Crystals · Ascension Choice Chest = 10 Energy Spinels of one type · Enhancement Choice Chest = 100 1★ essence of one type · Arcane Crystal Core Choice Chest = 1 Gear, Runic, Totemic or Holystone Arcane Core · Adv. Material Chest = 10 Ancient Tomes, 10 Inscriptions, 10 Document Fragments or 1 Gold Statue',
    ],
    rewards: ['Mythic Hero Choice Card V (Aurora, Edmund or Basilong)', 'Grand prize at 100% Lucky Pt', 'Arcane Core and Energy Crystal choice chests', 'Refinement Crests', '5★ Omni Hero Shards', 'Lucky Coins (from point chests)'],
    featuredHeroes: ['aurora', 'edmund', 'basilong'],
    currencies: ['Lucky Coins'],
    tips: ['Claim the Obtain quests every day: unclaimed coins are lost at reset.', 'The 30 and 100 point chests give back 10 and 20 Lucky Coins, so keep flipping until you reach them.', 'Use Flip 10x when you have the coins: same odds, much quicker.', 'Every Lucky Coin you obtain on Arms Race Day 3 is also worth 20,000 points in Enhance Gear and Forbidden Treasures.'],
    confidence: 'verified',
  }),
  ev({ name: 'Lucky Spin', category: C('Mini-Game'), cadence: 'Bi-weekly (newer realms)', cycleWeek: W('Both'), days: ['Wed', 'Thu', 'Fri'], summary: 'Roulette for hero shards.', rules: ['Available on newer realms.'], rewards: ['Freya', 'Eric'], featuredHeroes: ['freya', 'eric'] }),
  ev({ name: "Glory's Gift Roulette", category: C('Mini-Game'), cadence: 'Bi-weekly Wed–Fri (Ace Lord Week)', cycleWeek: W('Ace Lord'), days: ['Wed', 'Thu', 'Fri'], summary: 'Roulette with Lucky Star Coins.', rules: ['Lucky Star Coins do NOT expire.', 'Free spins reset every day.'], rewards: ['Kanye', 'Selantia', 'Dimina'], featuredHeroes: ['kanye', 'selantia', 'dimina'], currencies: ['Lucky Star Coins'] }),
  ev({ name: 'Tundra Ruins', category: C('Mini-Game'), cadence: 'Every 4th weekend (Arms Race Week)', cycleWeek: W('Arms Race'), days: ['Sat', 'Sun'], rotationWeek: 2, summary: 'Dig through ruins with Ice Picks.', rules: ['Ice Picks do NOT expire.'], rewards: ['Rare materials'], currencies: ['Ice Picks'] }),
  ev({ name: 'Feast of Destiny', category: C('Mini-Game'), cadence: 'Every 4th week Mon–Wed (Ace Lord Week)', cycleWeek: W('Ace Lord'), days: ['Mon', 'Tue', 'Wed'], rotationWeek: 1, summary: 'Divination draws; alternates with Wonder House.', rules: ['Divination Crystals EXPIRE.'], rewards: ['Echo', 'Carvell'], featuredHeroes: ['echo', 'carvell'], currencies: ['Divination Crystals'] }),
  ev({ name: 'Wonder House', category: C('Mini-Game'), cadence: 'Every 4th week Mon–Wed (Ace Lord Week)', cycleWeek: W('Ace Lord'), days: ['Mon', 'Tue', 'Wed'], rotationWeek: 3, summary: 'Pick 9 rewards for your own prize pool, then draw them with Divination Crystals; alternates with Feast of Destiny.',
    rules: [
      'Select 9 rewards from the treasury to make your own prize pool, then spend Divination Crystals to draw from it.',
      'A new round starts once all 9 rewards are claimed. Each draw has a chance to give extra Divination Crystals.',
      'Crystals from daily activity: 1 each at 25, 50, 75, 100, 120 and 140 Daily Activity Pts, and 2 at 160 (8 per day).',
      'Crystals from spending: 1 per 100 Diamonds from pack purchases. Diamond Chests and Monthly Card daily diamonds do not count.',
      'Unused Divination Crystals are cleared when the event ends.',
      'Example pool seen in-game: 5★ Hero Shards (10), 5★ choice chests, 40x 60m Speedups, a 2,000-Diamond chest.',
    ],
    rewards: ['Echo', 'Carvell', '5★ Hero Shards', '5★ chests', '60m Speedups', 'Diamond chest'],
    tips: ['Hit 160 Daily Activity Pts every day of the event for 8 crystals a day.', 'Put the rewards you want most in the pool; you get all 9 eventually, so order only matters if you run out of crystals.', 'Spend every crystal before the event ends; leftovers are deleted.'],
    featuredHeroes: ['echo', 'carvell'], currencies: ['Divination Crystals'], confidence: 'verified' }),
  ev({ name: 'Pyramid Event', category: C('Mini-Game'), cadence: 'Random (paired with AP Event)', cycleWeek: W('Random'), days: [], summary: 'Explore the pyramid with themed tools.', rules: ['Ancient Amulet, Frost Candlestick and Lava Lantern do NOT expire.'], rewards: ['Carvell'], featuredHeroes: ['carvell'], currencies: ['Ancient Amulet', 'Frost Candlestick', 'Lava Lantern'] }),
  ev({ name: 'Arcane Puzzle', category: C('Mini-Game'), cadence: 'Random / bi-weekly Mondays', cycleWeek: W('Ace Lord'), days: ['Mon'], summary: 'Puzzle board alongside Timeless Recruitment.', rules: ['Refresh, Remove and Return tools do NOT expire.'], rewards: ['Timeless Scrolls', 'Materials'], currencies: ['Arcane Puzzle tools'] }),
  ev({ name: "Dwarf's Treasury", category: C('Mini-Game'), cadence: 'Random', cycleWeek: W('Random'), days: [], summary: 'Treasure mini-game.', rules: ['Event-limited tools.'], rewards: ['Materials'] }),
  ev({ name: 'Potion Hut', category: C('Mini-Game'), cadence: 'Random (with Ashen Lands)', cycleWeek: W('Random'), days: [], summary: 'Potion brewing mini-game.', rules: ['Paired with Ashen Lands Limited Recruitment.'], rewards: ['Ashen Lands Scrolls'] }),
  ev({ name: 'Tower of Gemini', category: C('Mini-Game'), cadence: 'Random', cycleWeek: W('Random'), days: [], summary: 'Purchase / progression tower.', rules: ['Climb floors for escalating rewards.'], rewards: ['Hero shards', 'Materials'] }),

  // ---------------- F. Recruitment, AP/Stamina & seasonal ----------------
  ev({ name: 'Astrology', category: C('Recruitment & Seasonal'), cadence: 'Random / periodic', cycleWeek: W('Random'), days: [], summary: 'Primary source for Anastasia, Maxim, Tala, Valerius and Carvell.', rules: ['Summon Scrolls do NOT expire; sub-items salvage into Summon Scrolls.'], rewards: ['Anastasia', 'Maxim', 'Tala', 'Valerius', 'Carvell'], featuredHeroes: ['anastasia', 'maxim', 'tala', 'valerius', 'carvell'], currencies: ['Astrology Summon Scrolls'] }),
  ev({ name: 'Timeless Heroes Limited Recruitment', category: C('Recruitment & Seasonal'), cadence: 'Bi-weekly, ends Monday (Ace Lord Week)', cycleWeek: W('Ace Lord'), days: ['Mon'], summary: 'Wide 5-Star pool.', rules: ['In-game (week of 23 Nov 2026): ends Monday 24:00 UTC; the start day was not shown.', 'Timeless Scrolls do NOT expire.'], rewards: ['Fiona', 'Neptune', 'Kaira', 'Sea Goddess', 'Wu Kong', 'Leona', 'Carvell', 'Edith', 'Tania', 'Freya', 'Eric', 'Eris', 'Rodriguez', 'Kujo Mamoru'], featuredHeroes: ['fiona', 'tania', 'eris', 'wu-kong'], currencies: ['Timeless Scrolls'] }),
  ev({ name: 'Ashen Lands Limited Recruitment', category: C('Recruitment & Seasonal'), cadence: 'Random (with Potion Hut)', cycleWeek: W('Random'), days: [], summary: 'Limited banner.', rules: ['Unused scrolls salvage into Timeless Heroes Recruitment Scrolls.'], rewards: ['Limited heroes'], currencies: ['Ashen Lands Scrolls'] }),
  ev({ name: 'Recruit Trial / Monthly Trial', category: C('Recruitment & Seasonal'), cadence: 'Monthly (Mesdi Portal)', cycleWeek: W('Random'), days: [], summary: 'Monthly recruitment trial.', rules: ['Trial Recruit Tickets do NOT expire.'], rewards: ['Guan Yu', 'Eris', 'Freya', 'Rodriguez', 'Azure Dragon Blade Scroll'], featuredHeroes: ['guan-yu', 'eris'], currencies: ['Trial Recruit Tickets'] }),
  ev({ name: 'AP Event — Visiting Bosses', category: C('Recruitment & Seasonal'), cadence: 'Random', cycleWeek: W('Random'), days: [], summary: 'Ode to Abundance, Visit the Blood\'s Oath, Puss in Boots\' Visit, Visit Swiftclaw.', rules: ['20 AP per attack = 2 visiting items + 1 chest + 0–1 key.', 'Visiting items EXPIRE.'], rewards: ['Kaios', 'Leona', 'Carvell'], featuredHeroes: ['kaios', 'leona', 'carvell'], currencies: ['AP Visiting items'] }),
  ev({ name: 'Stamina Event', category: C('Recruitment & Seasonal'), cadence: 'Random', cycleWeek: W('Random'), days: [], summary: 'Stamina spend drops event items.', rules: ['Visiting drops EXPIRE.'], rewards: ['Neptune', 'Kaira', 'Sea Goddess', 'Wu Kong'], featuredHeroes: ['neptune', 'kaira', 'sea-goddess', 'wu-kong'], currencies: ['Stamina Event drops'] }),
  ev({ name: 'Stamina Summon Event', category: C('Recruitment & Seasonal'), cadence: 'Random', cycleWeek: W('Random'), days: [], summary: 'Summon with stamina-earned scrolls.', rules: ['Summon Scroll / Shadow Hourglass do NOT expire.'], rewards: ['Hero shards'], currencies: ['Stamina Summon Hourglasses'] }),
  ev({ name: 'Seasonal Combination Events', category: C('Recruitment & Seasonal'), cadence: 'Seasonal', cycleWeek: W('Random'), days: [], summary: 'Holiday combination event bundles.', rules: ['Combine seasonal tokens for rewards.'], rewards: ['Seasonal skins', 'Materials'] }),
  ev({ name: 'Battle Pass', category: C('Recruitment & Seasonal'), cadence: 'Monthly season', cycleWeek: W('Both'), days: WEEK, summary: 'Free / Laureate / Legendary Medals tracks.', rules: ['Complete daily and weekly pass quests.'], rewards: ['Medal track rewards'] }),
  ev({ name: 'Top Up Rewards', category: C('Recruitment & Seasonal'), cadence: 'Weekly', cycleWeek: W('Both'), days: WEEK, summary: 'Weekly purchase milestones.', rules: ['Spending thresholds unlock chests.'], rewards: ['Spender chests'] }),
  ev({ name: 'Auction Frenzy', category: C('Recruitment & Seasonal'), cadence: 'Rare', cycleWeek: W('Random'), days: [], summary: 'Realm-wide auction.', rules: ['Highest bids win limited items.'], rewards: ['Rare items'] }),
];

/**
 * Revision of the bundled event data. Bump it whenever bundled event facts are corrected, so the
 * corrections replace older online-pack rows on re-seed. Revision 1 = 2026-11-23 community-wiki check;
 * revision 2 = in-game Ace Lord Day 1 screenshots; revision 3 = in-game Event Schedule (week of 23 Nov 2026).
 */
/** Events taken out of the app (not in the game). Deleted from saved data and never re-added by updates. */
export const REMOVED_EVENT_IDS = ['alliance-duel'];

export const EVENT_DATA_REVISION = 68; // 68 = Secret Treasure Cabin, Gingerbread, Reindeer Shop, Icebound Court (in-game); // 67 = Christmas events and Icebound Court from official Discord; // 66 = Royal Arms Race: themes and targets vary per window; // 65 = Monthly Trial rank rewards; // 64 = rules lines for Army Expansion, Gather Resources, Personal Activity; // 63 = Alliance Conquest points ranking, Refinement Crest name; // 62 = Alliance Conquest rules, grades and rewards (in-game); // 61 = Christmas festival events, Alliance Conquest sign-up, Alliance Defense Thu; // 60 = Arms Race Day 4, Army Expansion, Royal Arms Race points, Elemental Seal I (in-game); // 59 = Monthly Trial: Sacred Awakening rules and first-clear rewards; // 58 = Arms Race Day 3 Enhance Gear and Forbidden Treasures; Lucky Flip chests 150-600; // 57 = Lucky Flip odds, rewards and point chests (in-game); // 56 = limited-time festival events with date windows; // 55 = Gather Resources points and phases (in-game); // 54 = Arms Race Day 2 Development and Rune; Alliance Defense Tuesday; // 53 = Arms Race wording; // 52 = Arms Race restructured: rewards per day; // 51 = pass quest and Strike Out point wording; // 50 = clearer reward wording for list display; // 49 = Alliance Trial in-game rules (3 attempts a day, Citadel 12, Lv.2 alliance); // 48 = Alliance Trial rewards per Magnitude (collapsible), tips; // 47 = Alliance Trial tier 12 is the last; tiers are Magnitude 9 only; // 46 = Alliance Trial alliance tiers 1-12 (Magnitude 9); // 45 = Alliance Trial personal point tiers (Magnitude 9); // 44 = Alliance Trial Magnitude 1-2 bosses, costs, rewards (in-game); // 43 = Personal Activity phases (in-game), phase 7 needs spending; // 42 = weekly pass events (Resource Supply, Hero Upgrades, Improve Draconic Stone): quests, points, loop chests; // 41 = Event Center 30 Nov: Resource Supply every week, Hero Upgrades and Improve Draconic Stone week-long, Scorching Front registration; // 40 = Arms Race Day 1 rank rewards; // 39 = Arms Race Day 1 points and phases (in-game); // 38 = Scorching Front item names from tooltips; // 37 = Strike Out rotation is Tania/Edith/Kujo Mamoru; // 36 = Strike Out: Edith week of 28–29 Nov; // 35 = Strike Out phase 10 shards rotate Tania/Edith/Rodriguez; // 34 = Strike Out item names from tooltips; // 33 = Strike Out points and phases (in-game); // 32 = Lich Attack rules and rank rewards (in-game); EXP Potion name; // 31 = Scorching Front sessions, rules and rewards (in-game); // 30 = Alliance Duel removed (not in the game); // 29 = Royal Arms Race phases, Elemental Seal III rules and phases (in-game); // 28 = Ace Lord D4, Army Expansion, Ancient Prologue Arms Race (in-game); // 27 = Conquest of Lords realm trophies for Bronze/Silver; // 26 = Conquest of Lords realm trophies for Gold and Platinum; // 25 = Conquest of Lords Diamond rewards and realm trophies; // 24 = Conquest of Lords Platinum rewards; // 23 = Conquest of Lords Gold rewards; // 22 = Conquest of Lords point tables and Realm Quests; // 21 = Conquest of Lords Silver rewards complete; // 20 = Conquest of Lords Bronze/Silver rewards; // 19 = Conquest of Lords in-game intro and grade rules (6-hour hold); // 18 = Conquest of Lords personal reward tiers and point quests (in-game); // 17 = Conquest of Lords Sat 12:00–Sun 10:00 (in-game); // 16 = in-game Event Schedule: Royal Arms Race Thu–Sat, Oblivion War Wed–Sat; // 15 = Oblivion War full in-game rules, slots, points and leagues; // 14 = Ace Lord Day 3 points and phase rewards; // 13 = Infernal Gate damage reward tiers; // 12 = Alliance Duel removed from the schedule; 11 = Oblivion War registration Wed, battle Fri; 10 = Shadow Expedition in-game rules; 9 = Wonder House in-game rules; 8 = Infernal Gate in-game rules and kill rewards; 5 = Elemental Seal reward names; 6 = Undead Scourge preview rewards; 7 = Curio point table and Ace Lord Day 2 (in-game)

export const events: GameEvent[] = baseEvents.map((e) => ({ ...e, revision: EVENT_DATA_REVISION }));
