import type { BagItem, CycleEventDays, EventCurrency, PhaseReward, RealmAgeCard, RoyalArmsRaceSlot } from '@/types/game';

export const cycleDays: CycleEventDays[] = [
  {
    eventId: 'ace-lord',
    days: [
      { day: 1, weekday: 'Mon', theme: 'Heroes Assemble (Hero Upgrade)', scoring: ['Recruit items: Timeless Scroll 20,000 · Deluxe Recruit Ticket 10,000', 'Hero shards: 5★ 30,000 · 4★ 10,000 · 3★ 3,000 · 2★ 750 each. Omni Hero Shards, shards from regular 3★–5★ hero cards and shards from recruiting all count; Mythic and Ace hero cards give 0', 'Bond Gifts: T1 75 · T2 375 · T3 750 · T4 9,375 · T5 18,750', 'Mythic Hero Choice Cards, Realm Cards and Hero Plaza exchanges give 0'] },
      { day: 2, weekday: 'Tue', theme: 'Path to Development (Build & Research)', scoring: ['+5 points per 1 power from Construction (in-game)', '+5 points per 1 power from Research (in-game)'] },
      { day: 3, weekday: 'Wed', theme: 'Daily Activity (Stamina/AP & Gathering)', scoring: ['+600 per 1 Stamina used (in-game)', '+400 per 1 AP used (in-game)', '+2 per 20 Food or 20 Wood, 4 Stone or 1 Iron gathered; +1 per 10 Sapphire (in-game)', '+20,000 per Lucky Star Coin obtained (in-game)'] },
      { day: 4, weekday: 'Thu', theme: 'Training Master (Training Speedup)', scoring: ['+15 per 1 minute of Training Speedup (in-game)', '+20,000 per Lucky Star Coin obtained (in-game)', 'Daily rank: 100,000+ points needed; top 3 / top 1% get 10× 20K-food items, 60 Dragon Military + 60 Dragon Civil 500-pt items, 10× 60m speedups, 10 chests; top 5% 8 / 30 / 30 / 8 / 8', 'Total rank (all 7 days): 500,000+ points needed; top 3 and top 0.5% get a hero puzzle piece, 80 Hero Choice Cards, a frame, 15,000-Diamond chest, 8× 25K Iron, 50× 60m; top 1% 60 cards; top 3% 40 cards + 8,000 Diamonds; top 5% 30 + 6,000; top 10% 15 + 5,000; top 20% 10 + 4,000; top 30% 8 + 3,500'] },
      { day: 5, weekday: 'Fri', theme: 'Draconic Stone & Precision Crafted', scoring: ['Draconic Stone: Common 20,000 · Uncommon 100,000 · Superb 400,000 · Epic 1,000,000 · Legendary 2,000,000 (in-game)', 'Draconic Stone Shard: Common 200 · Uncommon 1,000 · Superb 4,000 · Epic 10,000 · Legendary 20,000 (in-game)', 'Draconic Holy Water 100 · Dragon Language Energy Stone 2,000 · Refinement Crest 1,200 · Lucky Star Coin 20,000 · salvaging 0 (in-game)', 'Phases (lower than other days): 20,000 / 40,000 / 80,000 / 150,000 (6x 60m speedups, 150K Food, 150K Wood each) · 300,000 500-Diamond chest + 30% boost · 600,000 2 Radiant Hero Choice Card I, 1,000-Diamond chest, 30% boost, 30,000 Stone, 10,000 Iron'] },
      { day: 6, weekday: 'Sat', theme: 'Supreme Power', scoring: ['Enhancement material: 1★ Gear, Rune, Troop Rune, Totem or Holystone Essence +100 each · salvaging +0', 'Ascension material: Energy Spinel +1,000 · Energy Crystal +5,000', 'Arcane Core: Totem, Gear, Runic, Troop Runic or Holy Stone Arcane Core +50,000 each', 'Spell / rune / holystone scrolls +7,500,000 each: Bear Totem Warlord, Eagle Totem Skydome, Wolf Totem Torrent; Wild Song (weapon), Barrier (shield), Sighing (chest), Mistwhisper (helmet), Thorn (ring), Tracing Gale (boots); Titan Curse (Strength), Star Scourge (Accuracy), Wind Breaker (Charge), Fortress Curse (Troop); Strength, Eternal and Life Holystone Scrolls'] },
      { day: 7, weekday: 'Sun', theme: 'Path of Eternity', scoring: ['Upgrade building: +5 per 1 power from Construction', 'Research: +5 per 1 power from Research', 'Training Speedup: +15 per 1 minute'] },
    ],
  },
  {
    eventId: 'arms-race',
    days: [
      { day: 1, weekday: 'Mon', theme: 'Hero Upgrade', scoring: ['Hero shards: 5★ 20,000 · 4★ 8,000 · 3★ 2,000 · 2★ 500 each. Omni Hero Shards, shards from regular 3★–5★ hero cards and shards from recruiting all count', 'Bond Gifts T1 75 · T2 375 · T3 750 · T4 9,375 · T5 18,750', 'Mythic Hero Choice Cards, Realm Cards and Hero Plaza exchanges: 0'] },
      { day: 2, weekday: 'Tue', theme: 'Development + Rune & Holystone', scoring: ['Construction/Research power', 'Rune & Holystone materials'] },
      { day: 3, weekday: 'Wed', theme: 'Enhance Gear', scoring: ['Gear materials you obtain: 1★ Gear Essence 100 · Gear Energy Spinel 1,000 · Gear Energy Crystal 5,000 · Gear Arcane Core 50,000', '3★ Combat Gear 30,000 · 4★ 150,000 · 5★ 500,000', 'Lucky Coin 20,000 (Forbidden Treasures runs the same day)', 'Ascending gear and salvaging: 0'] },
      { day: 4, weekday: 'Thu', theme: 'Dragon Points & Totem', scoring: ['Dragon points, counted when you use the items: 100 Dragon Civil Pts 40 · 100 Dragon Military Pts 40 · 100 Adv. Dragon Military Pts 120', 'Totem materials you get: 1★ Totem Essence 100 · Totem Energy Spinel 1,000 · Totem Energy Crystal 5,000 · Totem Energy Stone 1,000 · Totem Arcane Core 50,000', '3★ Totem 15,000 · 4★ 60,000 · 5★ 300,000 · Totem spell scrolls 7,500,000', 'Lucky Coin 20,000', 'Ascending and salvaging totems: 0'] },
      { day: 5, weekday: 'Fri', theme: 'Draconic Stone & Glory', scoring: ['Draconic Stone EXP', 'Marks of Glory'] },
      { day: 6, weekday: 'Sat', theme: 'Consume Diamond', scoring: ['+1 per Diamond spent (in-game)', 'Auction House spending +0', 'One race across Sat and Sun: 10 phases, 750 to 56,250 points'] },
      { day: 7, weekday: 'Sun', theme: 'Consume Diamond', scoring: ['+1 per Diamond spent (in-game)', 'Auction House spending +0', 'One race across Sat and Sun: 10 phases, 750 to 56,250 points'] },
    ],
  },
];

/** Royal Arms Race: Thu–Sat in the in-game Event Schedule (the wiki said Thu–Sun), three slots per day; each slot draws a random theme from its set. */
export const royalArmsRace: RoyalArmsRaceSlot[] = [
  { slot: 1, utc: '00:00–07:55', themes: ['Curio', 'Gear & Totem', 'Hero Upgrade', 'Rune & Holystone', 'Train, Build & Research Speedup'] },
  { slot: 2, utc: '08:00–15:55', themes: ['Curio', 'Draconic Stone', 'Obtain Treasure', 'Research', 'Stamina/AP', 'Troop Training Power'] },
  { slot: 3, utc: '16:00–23:55', themes: ['Build & Build Speedup', 'Building, Research & Training Power', 'Curio', 'Diamond Consumption', 'Military & Civil Dragon Pts'] },
];

/**
 * Ace Lord Day 1 (Heroes Assemble) phases — confirmed from in-game screenshots (2026-11-23).
 * Day 3 (Daily Activity) also uses the same thresholds and rewards (in-game, 2026-11-25).
 * Day 4 (Training Master): same thresholds; phases 1–4 give 6x 60m speedups + 150K Food + 150K Wood, phase 5 a 200-Diamond chest + 30% boost, phase 6 2 Hero Choice Cards + 500-Diamond chest + 30% boost + 30,000 Stone + 10,000 Iron (in-game, 2026-11-26; points per item 2026-12-24).
 * Day 2 (Path to Development) uses the same point thresholds; its phases 1–4 give 6x 60m speedups (in-game, 2026-11-24).
 * Wiki: Days 2–4 share the 600,000 top phase; Day 6 tops out at 800,000 and Day 7 runs 30,000 to 1,200,000.
 */
export const aceLordPhases: PhaseReward[] = [
  { phase: 1, points: 15000, reward: '3x 60m Speedup, 8x 60m Healing Speedup, 150,000 Food, 150,000 Wood' },
  { phase: 2, points: 30000, reward: '3x 60m Speedup, 8x 60m Training Speedup, 150,000 Food, 150,000 Wood' },
  { phase: 3, points: 60000, reward: '3x 60m Speedup, 8x 60m Research Speedup, 150,000 Food, 150,000 Wood' },
  { phase: 4, points: 120000, reward: '3x 60m Speedup, 8x 60m Building Speedup, 150,000 Food, 150,000 Wood' },
  { phase: 5, points: 300000, reward: '300-Diamond chest, 3x 60m Speedup, 1x 30% boost, 150,000 Food, 150,000 Wood' },
  { phase: 6, points: 600000, reward: '2x Radiant Hero Choice Card I (Monica or Boyd shard this week), 3x 60m Speedup, 1x 30% boost, 30,000 Stone, 10,000 Iron' },
];

/** Day-specific Ace Lord phases where the in-game screen differs from Day 1 (confirmed in-game). */
/** Arms Race phase rewards per day (in-game). Days without a list use armsRacePhases. */
export const armsRaceDayPhases: Record<number, PhaseReward[]> = {
  1: [
    { phase: 1, points: 12000, reward: '1 Blitz Pass, 50 1★ Rune Essence, 10x 10K Food, 10x 10K Wood' },
    { phase: 2, points: 24000, reward: '1 Blitz Pass, 50 1★ Rune Essence, 10x 10K Food, 10x 10K Wood' },
    { phase: 3, points: 44000, reward: '1 Blitz Pass, 50 1★ Rune Essence, 10x 10K Food, 10x 10K Wood' },
    { phase: 4, points: 60000, reward: '150 1★ Rune Essence, 10x 10K Food, 10x 10K Wood' },
    { phase: 5, points: 150000, reward: '200 Diamonds, 100 1★ Gear Essence, 10x 5,000 Stone, 4x 2,500 Iron' },
    { phase: 6, points: 300000, reward: '100 1★ Totem Essence, 10x 5,000 Stone, 4x 2,500 Iron' },
    { phase: 7, points: 450000, reward: '10x 20,000 Dragon EXP, 40x 500 Dragon Civil Pts, 10x 5,000 Stone, 4x 2,500 Iron' },
    { phase: 8, points: 625000, reward: '500 Diamonds, 10x 20,000 Dragon EXP, 40x 500 Dragon Military Pts, 10x 5,000 Stone, 4x 2,500 Iron' },
    // Phases 9 and 10: community wiki.
    { phase: 9, points: 1000000, reward: '30 Rune Energy Spinel, 100 1★ Rune Essence, 10x 5,000 Stone, 4x 2,500 Iron' },
    { phase: 10, points: 1250000, reward: '2,000 Diamonds, Research Speed +30%, 24h Speedup, 10x 5,000 Stone, 4x 2,500 Iron' },
  ],
};

export const aceLordDayPhases: Record<number, PhaseReward[]> = {
  // Day 2 (Path to Development): same point thresholds as Day 1; phases 1-4 give 6x 60m speedups (in-game, 2026-11-24). The other rewards were not recorded.
  2: [
    { phase: 1, points: 15000, reward: '6x 60m Speedup (other rewards not recorded)' },
    { phase: 2, points: 30000, reward: '6x 60m Speedup (other rewards not recorded)' },
    { phase: 3, points: 60000, reward: '6x 60m Speedup (other rewards not recorded)' },
    { phase: 4, points: 120000, reward: '6x 60m Speedup (other rewards not recorded)' },
    { phase: 5, points: 300000, reward: 'Rewards not recorded' },
    { phase: 6, points: 600000, reward: 'Rewards not recorded' },
  ],
  4: [
    { phase: 1, points: 15000, reward: '6x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 2, points: 30000, reward: '6x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 3, points: 60000, reward: '6x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 4, points: 120000, reward: '6x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 5, points: 300000, reward: '200-Diamond chest, 1x 30% boost, 150,000 Food, 150,000 Wood' },
    { phase: 6, points: 600000, reward: '2x Radiant Hero Choice Card I (Monica or Boyd shard this week), 500-Diamond chest, 1x 30% boost, 30,000 Stone, 10,000 Iron' },
  ],
  6: [
    { phase: 1, points: 25000, reward: '6x 60m Speedup, 150,000 Food, 150,000 Wood (estimated)' },
    { phase: 2, points: 50000, reward: '6x 60m Speedup, 150,000 Food, 150,000 Wood (estimated)' },
    { phase: 3, points: 100000, reward: '6x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 4, points: 200000, reward: '6x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 5, points: 400000, reward: '500-Diamond chest, 1x Build Speed +30% (1 hour), 150,000 Food, 150,000 Wood' },
    { phase: 6, points: 800000, reward: '2x Radiant Hero Choice Card I (Monica or Boyd shard this week), 1,000-Diamond chest, 1x Research Speed +30% (1 hour), 30,000 Stone, 10,000 Iron' },
  ],
  7: [
    { phase: 1, points: 30000, reward: '3x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 2, points: 60000, reward: '3x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 3, points: 120000, reward: '3x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 4, points: 240000, reward: '3x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 5, points: 600000, reward: '500-Diamond chest, 1x Training Speed +30%, 1x Research Speed +30%, 150,000 Food, 150,000 Wood' },
    { phase: 6, points: 1200000, reward: '2x Radiant Hero Choice Card I (Monica or Boyd shard this week), 1,000-Diamond chest, 1x Training Speed +30%, 1x Research Speed +30%, 30,000 Stone, 10,000 Iron' },
  ],
  5: [
    { phase: 1, points: 20000, reward: '6x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 2, points: 40000, reward: '6x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 3, points: 80000, reward: '6x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 4, points: 150000, reward: '6x 60m Speedup, 150,000 Food, 150,000 Wood' },
    { phase: 5, points: 300000, reward: '500-Diamond chest, 1x 30% boost, 150,000 Food, 150,000 Wood' },
    { phase: 6, points: 600000, reward: '2x Radiant Hero Choice Card I (Monica or Boyd shard this week), 1,000-Diamond chest, 1x 30% boost, 30,000 Stone, 10,000 Iron' },
  ],
};
/** Days whose phases match Day 1 in-game. */
export const ACE_LORD_DAYS_LIKE_DAY1 = [1, 3];

export const armsRacePhases: PhaseReward[] = [
  { phase: 1, points: 25000, reward: 'Speedup chest' },
  { phase: 2, points: 70000, reward: 'Hero EXP chest' },
  { phase: 3, points: 140000, reward: 'Deluxe Recruit Ticket' },
  { phase: 4, points: 240000, reward: 'Essence chest' },
  { phase: 5, points: 360000, reward: 'Omni Shard chest' },
  { phase: 6, points: 500000, reward: 'Ace Hero Choice Card I/II/III' },
];

export const radiantCards: RealmAgeCard[] = [
  { card: 'Radiant Hero Choice Card I', minWeeks: 0, heroes: ['Boyd'] },
  { card: 'Radiant Hero Choice Card II', minWeeks: 4, heroes: ['Boyd', 'Monica', 'Kaios'] },
  { card: 'Radiant Hero Choice Card III', minWeeks: 22, heroes: ['Boyd', 'Monica', 'Kaios', 'Aerposia'] },
];

export const aceCards: RealmAgeCard[] = [
  { card: 'Ace Hero Choice Card I', minWeeks: 0, heroes: ['Apan'] },
  { card: 'Ace Hero Choice Card II', minWeeks: 4, heroes: ['Apan', 'Norris', 'Patty'] },
  { card: 'Ace Hero Choice Card III', minWeeks: 22, heroes: ['Apan', 'Norris', 'Patty', 'Angelita'] },
];

const b = (id: string, label: string, group: BagItem['group'], unit: string, points: BagItem['points'], verifiedDays?: BagItem['verifiedDays'], note?: string): BagItem =>
  ({ id, label, group, unit, points, confidence: 'estimate', verifiedDays, ...(note ? { note } : {}) });

/**
 * Bag Hoard point values per day. Keys: AL = Ace Lord, AR = Arms Race.
 * Values are modelled from community spreadsheets and must be refreshed via the OTA data pack.
 */
export const bagItems: BagItem[] = [
  b('omni5', '5★ Hero Shards', 'Shards', 'shard', { AL1: 30000, AR1: 20000 }, ['AL1', 'AR1'], 'Any 5★ hero shard counts: 5★ Omni Hero Shards, shards from regular 5★ hero cards, and shards from recruiting. Mythic and Ace hero cards give no points.'),
  b('omni4', '4★ Hero Shards', 'Shards', 'shard', { AL1: 10000, AR1: 8000 }, ['AL1', 'AR1'], 'Any 4★ hero shard counts: 4★ Omni Hero Shards, shards from regular 4★ hero cards, and shards from recruiting. Mythic and Ace hero cards give no points.'),
  b('omni3', '3★ Hero Shards', 'Shards', 'shard', { AL1: 3000, AR1: 2000 }, ['AL1', 'AR1'], 'Any 3★ hero shard counts: 3★ Omni Hero Shards, shards from regular 3★ hero cards, and shards from recruiting. Mythic and Ace hero cards give no points.'),
  b('omni2', '2★ Hero Shards', 'Shards', 'shard', { AL1: 750, AR1: 500 }, ['AL1', 'AR1'], 'Any 2★ hero shard counts, including shards from recruiting.'),
  b('timeless', 'Timeless Heroes Recruitment Scroll', 'Scrolls', 'scroll', { AL1: 20000 }, ['AL1']),
  b('deluxe', 'Deluxe Recruit Ticket', 'Scrolls', 'ticket', { AL1: 10000 }, ['AL1']),
  b('bond1', 'T1 Bond Gift', 'Bond', 'gift', { AL1: 75, AR1: 75 }, ['AL1', 'AR1']),
  b('bond2', 'T2 Bond Gift', 'Bond', 'gift', { AL1: 375, AR1: 375 }, ['AL1', 'AR1']),
  b('bond3', 'T3 Bond Gift', 'Bond', 'gift', { AL1: 750, AR1: 750 }, ['AL1', 'AR1']),
  b('bond4', 'T4 Bond Gift', 'Bond', 'gift', { AL1: 9375, AR1: 9375 }, ['AL1', 'AR1']),
  b('bond5', 'T5 Bond Gift', 'Bond', 'gift', { AL1: 18750, AR1: 18750 }, ['AL1', 'AR1']),
  b('stamina', 'Stamina (per point)', 'AP & Stamina', 'stamina', { AL3: 600 }, ['AL3']),
  b('ap', 'Action Points (per point)', 'AP & Stamina', 'AP', { AL3: 400 }, ['AL3']),
  b('speedBuild', 'Build Speedup', 'Speedups', 'minute', { AR2: 15 }, ['AR2']),
  b('speedResearch', 'Research Speedup', 'Speedups', 'minute', { AR2: 15 }, ['AR2']),
  // Ace Lord Day 4: +15 per 1-min Training Speedup (in-game, 2026-12-24).
  b('speedTrain', 'Training Speedup', 'Speedups', 'minute', { AL4: 15, AL7: 15, AR2: 15 }, ['AL4', 'AL7', 'AR2']),
  // Ace Lord Day 4: Universal Speedups used on training score like Training Speedups (in-game, 2026-12-24).
  b('speedUniversal', 'Universal Speedup', 'Speedups', 'minute', { AL4: 15, AL7: 15 }, ['AL4']),
  { ...b('draconicExp', 'Draconic Holy Water', 'Dragon', 'water', { AL5: 100, AR5: 100 }, ['AL5', 'AR5']), scoresOnObtain: true },
  b('refineCrest', 'Refinement Crest', 'Dragon', 'crest', { AL5: 1200 }, ['AL5']),
  // Arms Race Day 4 (in-game, 2026-12-31): Civil and Military Pts score the same; Dragon EXP isn't on the list.
  b('dragonPts', 'Dragon Civil and Military Pts', 'Dragon', '100 pts', { AR4: 40 }, ['AR4'], 'Counts when you use Dragon Pts items, so saved ones can wait for this day.'),
  b('dragonAdvPts', 'Adv. Dragon Military Pts', 'Dragon', '100 pts', { AR4: 120 }, ['AR4'], 'Counts when you use Dragon Pts items, so saved ones can wait for this day.'),
  b('gearEssence', 'Gear Essence', 'Essences', 'essence', { AL6: 100, AR3: 100 }, ['AL6', 'AR3']),
  b('gearSpinel', 'Gear Energy Spinel', 'Essences', 'spinel', { AL6: 1000, AR3: 1000 }, ['AL6', 'AR3']),
  b('gearCrystal', 'Gear Energy Crystal', 'Essences', 'crystal', { AL6: 5000, AR3: 5000 }, ['AL6', 'AR3']),
  b('runeEssence', 'Rune Essence', 'Essences', 'essence', { AL6: 100, AR2: 100 }, ['AL6', 'AR2']),
  b('runeSpinel', 'Rune Spinel', 'Essences', 'spinel', { AL6: 1000, AR2: 1000 }, ['AL6', 'AR2']),
  b('runeCrystal', 'Rune Crystal', 'Essences', 'crystal', { AL6: 5000, AR2: 5000 }, ['AL6', 'AR2']),
  b('totemEssence', 'Totem Essence', 'Essences', 'essence', { AL6: 100, AR4: 100 }, ['AL6', 'AR4']),
  b('totemSpinel', 'Totem Energy Spinel', 'Essences', 'spinel', { AL6: 1000, AR4: 1000 }, ['AL6', 'AR4']),
  b('totemCrystal', 'Totem Energy Crystal', 'Essences', 'crystal', { AL6: 5000, AR4: 5000 }, ['AL6', 'AR4']),
  b('holyEssence', 'Holystone Essence', 'Essences', 'essence', { AL6: 100 }, ['AL6']),
  b('arcaneCore', 'Arcane Core (Runic/Totemic)', 'Essences', 'core', { AL6: 50000, AR2: 50000, AR4: 50000 }, ['AL6', 'AR2', 'AR4'], 'Arms Race counts Runic cores on Day 2 and Totem cores on Day 4.'),
];

export const bagDayLabels: Record<string, string> = {
  AL1: 'Ace Lord D1 · Hero Upgrade', AL2: 'Ace Lord D2 · Build & Research', AL3: 'Ace Lord D3 · Stamina/AP', AL4: 'Ace Lord D4 · Training',
  AL5: 'Ace Lord D5 · Draconic & Crest', AL6: 'Ace Lord D6 · Essences', AL7: 'Ace Lord D7 · All Speedups',
  AR1: 'Arms Race D1 · Hero Upgrade', AR2: 'Arms Race D2 · Dev + Rune', AR3: 'Arms Race D3 · Gear', AR4: 'Arms Race D4 · Dragon & Totem',
  AR5: 'Arms Race D5 · Draconic & Glory', AR6: 'Arms Race D6–7 · Diamonds',
};

export const eventCurrencies: EventCurrency[] = [
  { id: 'lucky-coins', name: 'Lucky Coins', eventId: 'lucky-flip', expires: false, guidance: 'Save across runs — 50 Lucky Coins guarantee the Grand Prize.' },
  { id: 'lucky-star-coins', name: 'Lucky Star Coins', eventId: 'glorys-gift-roulette', expires: false, guidance: 'Bank for the next roulette rotation.' },
  { id: 'ice-picks', name: 'Ice Picks', eventId: 'tundra-ruins', expires: false, guidance: 'Carry over to the next Tundra Ruins weekend.' },
  { id: 'astrology-scrolls', name: 'Astrology Summon Scrolls', eventId: 'astrology', expires: false, salvage: 'Sub-items salvage into Summon Scrolls', guidance: 'Save for Anastasia / Maxim banners.' },
  { id: 'trial-tickets', name: 'Trial Recruit Tickets', eventId: 'recruit-trial-monthly-trial', expires: false, guidance: 'Hoard for the month featuring Guan Yu.' },
  { id: 'timeless-scrolls', name: 'Timeless Scrolls', eventId: 'timeless-heroes-limited-recruitment', expires: false, guidance: 'Use on Ace Lord / Arms Race Day 1 for double value.' },
  { id: 'arcane-tools', name: 'Arcane Puzzle tools (Refresh / Remove / Return)', eventId: 'arcane-puzzle', expires: false, guidance: 'Keep until a high-value board appears.' },
  { id: 'pyramid-amulet', name: 'Ancient Amulet', eventId: 'pyramid-event', expires: false, guidance: 'Carry over to the next Pyramid run.' },
  { id: 'pyramid-candle', name: 'Frost Candlestick', eventId: 'pyramid-event', expires: false, guidance: 'Carry over to the next Pyramid run.' },
  { id: 'pyramid-lantern', name: 'Lava Lantern', eventId: 'pyramid-event', expires: false, guidance: 'Carry over to the next Pyramid run.' },
  { id: 'stamina-hourglass', name: 'Stamina Summon Hourglass / Shadow Hourglass', eventId: 'stamina-summon-event', expires: false, guidance: 'Save for a banner you want.' },
  { id: 'ashen-scrolls', name: 'Ashen Lands Scrolls', eventId: 'ashen-lands-limited-recruitment', expires: false, salvage: 'Salvage into Timeless Heroes Recruitment Scrolls', guidance: 'Unused scrolls are not lost — they convert.' },
  { id: 'divination-crystals', name: 'Divination Crystals', eventId: 'feast-of-destiny', expires: true, guidance: 'SPEND before Feast of Destiny / Wonder House ends.' },
  { id: 'ap-visiting', name: 'AP Visiting items', eventId: 'ap-event-visiting-bosses', expires: true, guidance: 'SPEND before the AP event ends.' },
  { id: 'stamina-drops', name: 'Stamina Event drops', eventId: 'stamina-event', expires: true, guidance: 'SPEND before the Stamina event ends.' },
];
