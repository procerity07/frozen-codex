import { gatheringGuide } from './guideGathering';
import type { ChecklistTemplateItem, Guide } from '@/types/game';

export const guides: Guide[] = [
  {
    id: 'new-player', title: 'New Player Guide', summary: 'Resets, the 4-week cycle, daily habits and what to keep · Frozen Codex',
    doc: {
      kicker: 'Getting Started Player Guide',
      subtitle: 'Your First Weeks in the Realm',
      tagline: 'Resets, Weekly Cycles, Daily Habits, Saving Items & Using This App',
      author: 'Frozen Codex',
      updated: '11 December 2026',
      footer: 'Written for Frozen Codex from in-game screens and player-confirmed values. Events, prices and limits can change; check the live game before spending something you cannot get back.',
    },
    sections: [
      { heading: 'How Time Works', points: [], blocks: [
        { p: 'Almost everything in the game runs on one clock. Once you know when it ticks over, planning becomes easy.' },
        { table: [
          ['What', 'When', 'What it means for you'],
          ['Daily reset', '00:00 UTC', 'Daily quests, carriages, pillages and most daily limits refresh. The top of the app counts down to it.'],
          ['Week', 'Monday to Sunday', 'Weekly events and each event day follow this.'],
          ['4-week cycle', 'Weeks 1 and 3', 'Ace Lord weeks.'],
          ['4-week cycle', 'Weeks 2 and 4', 'Arms Race weeks.'],
        ] },
        { p: 'Each day of Ace Lord and Arms Race scores a different activity, so the same speedup or shard can be worth far more on one day than another.' },
        { p: 'Some events and heroes only appear once a realm is old enough. Aerposia (Ace Lord), Velosa (Royal Arms Race) and Angelita (Arms Race) are listed for realms over 22 weeks old. Set your realm age in Profile so the app shows what applies to you.' },
      ] },
      { heading: 'Every Day', points: [], blocks: [
        { p: 'These take a few minutes and add up quickly:' },
        { ol: [
          'Keep the build queue busy. The Citadel sets the highest level of every other building.',
          'Finish your daily quests. For essence quests, 1 essence is enough; keep the rest for the day that scores it.',
          'Send all 4 Gold Rush carriages and use your 4 pillage attempts. A failed pillage does not use an attempt.',
          'Use Instant Output twice (it has a 12-hour cooldown) and refresh Greenhouse seeds.',
          'Revive Sanctuary troops with the free Holy Light, and heal the Medical Tent before fights so the Sanctuary stays empty.',
          'Claim Arena rank rewards by hand: they expire the next day.',
          'Redeem new gift codes in the Vault.',
        ] },
      ] },
      { heading: 'Spend on the Day That Scores It', points: [], blocks: [
        { p: 'Upgrades count for event points only on the day that scores them. Saving items for that day gives you the upgrade and the event rewards together.' },
        { table: [
          ['Spend', 'Best day'],
          ['Hero shards, recruits, covenants', 'Monday (Ace Lord Day 1, Heroes Assemble)'],
          ['Building and research', 'Tuesday in Ace Lord weeks (Path to Development)'],
          ['Troop training', 'Thursday (Army Expansion and Ace Lord Day 4)'],
        ] },
        { p: 'The Events tab has every day\u2019s points and phases, and Reminders can warn you before a day starts.' },
      ] },
      { heading: 'Keep or Use?', points: [], blocks: [
        { label: 'Items worth keeping' },
        { ul: [
          'Lucky Flip Coins: 50 coins guarantee the Grand Prize.',
          'Green stamina bottles: for the Stamina Event.',
          'Astrology Summon Scrolls: 405 saved scrolls get a March Skin.',
          'Arcane Puzzle tools (Refresh, Remove, Return): they do not expire.',
          '5\u2605 Omni Hero Shards: they only work on a hero you have already unlocked.',
        ] },
        { label: 'Items that run out' },
        { ul: [
          'Event currencies usually vanish or turn into a few resources when the event or its shop ends. Spend them before then.',
          'Divination Crystals are deleted when Wonder House / Feast of Destiny ends.',
          'Shadow Expedition Supply Packs are salvaged at the end.',
        ] },
        { p: 'Each event page in the app says what its items do and when they go.' },
      ] },
      { heading: 'Heroes', points: [], blocks: [
        { p: 'Heroes help in two different ways, and it is worth knowing which is which:' },
        { table: [
          ['Skill type', 'When it works'],
          ['Civil or \u201c(Passive)\u201d', 'All the time, just by owning the hero'],
          ['Troop battle skills', 'Only in that hero\u2019s march'],
        ] },
        { ul: [
          'Owned bonuses on 4\u2605 and higher heroes unlock on obtaining, then at hero Lv. 31 and Lv. 131. Levelling a civil hero can open a new bonus.',
          'The main troop skill rises from 100% of troop ATK at +0 to 500% at +5.',
          'Infantry, Cavalry and Archer each have their own Gear, Runes, Totems, Holystones and Formations. Set your main troop type in Profile and the app highlights matching heroes.',
          'Every hero page shows where to get them, and says when a source is not confirmed in-game.',
        ] },
      ] },
      { heading: 'VIP Levels Worth Knowing', points: [], blocks: [
        { table: [
          ['VIP', 'Unlocks'],
          ['1', 'Quick Queue Speedup'],
          ['5', 'Auto-battle and auto next stage in Mesdi Portal'],
          ['8', 'An extra March Slot'],
          ['9', 'Free Talent switch between Economic and Military'],
        ] },
        { p: 'The full list is in the VIP Privileges guide.' },
      ] },
      { heading: 'Using This App', points: [], blocks: [
        { table: [
          ['Tab', 'What it is for'],
          ['Home', 'Reset timer, the next war event and your reminders'],
          ['Heroes', 'Every hero with skills, level tables and sources; tick the ones you own in My Heroes'],
          ['Events', 'What each event asks for, its points, phases and rewards'],
          ['Guides', 'Guides like this one, shops and bag items explained'],
          ['Profile', 'Your account, Citadel plan and share code; profiles if you play more than one account'],
        ] },
      ] },
    ],
  },
  {
    id: 'institute', title: 'Institute Research Priority', summary: 'Economy and queues first, then combat, then Formations.',
    sections: [
      { heading: 'Phase 1 — Economy', points: ['Construction speed', 'Research speed', 'Extra march queues', 'Gathering speed'] },
      { heading: 'Phase 2 — Combat', points: ['Your main troop type ATK/DEF/HP', 'Troop Lethality', 'Healing speed and Medical Tent capacity'] },
      { heading: 'Phase 3 — Formations', points: ['Infantry, Cavalry and Archer Formations open at Institute Lv. 28 (in-game). Combat II opens at Lv. 30, then Contest, Combat III and Development II (player guides). Research the one matching your Main Troop Focus first. They take a lot of time, resources and speedups.'] },
      { heading: 'Other facts', points: ['All March Slot research can be finished once the Institute reaches Lv. 20 (player guide).', 'Four starting trees: Combat, Development, Economy and Defense. Early research only costs Food, Wood, Stone and Iron, and Wood is needed most (player guides).',
        'Combat: unlocks 3 March Slots (with the VIP 8 slot, up to 5 marches), about +45% troop ATK, DEF and HP when finished, and Troop Cap +40K (player guide).',
        'Development: stamina regeneration +25%, construction, research, training and healing speed, troop load, Medical Tent capacity, and Rescue Units (fewer troop losses) (player guides).',
        'Economy: gathering speed and resource output. Defense: Wall HP and DEF, troop stats when defending your castle, and Warehouse capacity (player guides).',
        'Research cannot be reset and resources are not refunded (player guide).',
        'After about Citadel 30, research also needs Inscriptions. Tech gear cuts research costs by a flat amount and a percentage, and at 6★ also cuts Inscription costs (player guide).',
        'Hero talents, dragon passives and some hero skills reduce research cost and time (player guide).',
        'Formations: Archer and Cavalry Formation change where troops stand in battle rather than adding stats. Together they cost about 40M Wood and 62 days of research. Research after them needs Document Fragments (player guide).',
        'Document Fragments: small amounts from Monster Den chests, 10 Diamonds each in the Diamond shop, and Advanced Material Chests (player guide).',
        'Combat II: opens at Institute Lv. 30 and needs Lv. 35 to finish. It costs Ancient Tomes as well as resources. It starts with Troop ATK (5 levels), then Troop ATK, HP and DEF, Infantry, Archer, Cavalry and Vehicle ATK, HP and DEF, and Infantry, Archer and Cavalry Dmg Up and Dmg Down (player guides).',
        'Combat II levels depend on earlier research: for example, Troop HP Lv. 2 needs the DEF research before it at Lv. 2. Every type has to be levelled, even if you only use one (player guides).',
        'The last two Combat II research, Troop Dmg Up and Troop Dmg Taken Down, only open once all the research before them is at max (10/10) (player guide).',
        'Ancient Tomes: from Monster Dens Lv. 30+ (a Lv. 45 den chest gives 100) and daily quests (player guide).',
        'Combat II gives a lot of power for its cost, so it is useful on research days of Ace Lord (player guide).', 'Contest (also called Scramble Attributes) opens at Lv. 31: ATK, DEF and HP buffs and rally capacity that only apply when fighting over the Hall of Might (Scramble) (player guides).',
        'Combat III and Development II open at Lv. 36. Combat III raises base troop stats over four rows, and a row can only go as high as the row above it. It cannot be finished before Citadel 40 and needs about 20K Inscriptions. Development II has upgrades like the first Development tree (player guide).',
        'Inscriptions: Contest, Combat III and Development II all use them. They come from daily quests and Advanced Material Chests, or cost 10 Diamonds each (player guide).'] },
    ],
  },
  {
    id: 'vip', title: 'VIP Privileges (VIP 1–15)', summary: 'What each VIP level unlocks, from in-game screens. Values shown are the total at that level.',
    sections: [
      { heading: 'Key unlocks by level', points: ['VIP 1: Quick Queue Speedup · AP Recovery item limit 5 a day', 'VIP 2: Free Building Speedup 1 min · Save Troop Lineup 1 group', 'VIP 3: Hunt March Speed +5% · free build speedup 2 min · AP limit 6', 'VIP 4: Food, Wood, Stone and Iron output +4% · free build speedup 4 min · Hunt March Speed +10%', 'VIP 5: Auto-Battle and Auto Next Stage in Mesdi Portal · Auto-Request Alliance Help · Rally event Hero EXP replaced with EXP Potions · custom avatar slot · chat rooms · free build speedup 6 min · AP limit 7 · 2 lineups · Hunt speed +15% · output +5%', 'VIP 6: free build speedup 9 min · AP limit 8 · Hunt speed +20% · output +6%', 'VIP 7: March Speed +10% · Quick Occupy for Sapphire Mine · free build speedup 12 min · Hunt speed +25% · output +7%', 'VIP 8: +1 March Slot · free build speedup 16 min · AP limit 9 · Hunt speed +30% · March Speed +11% · output +8% · 2 avatar slots and chat rooms', 'VIP 9: 2 Talent pages · Troop ATK +5% · free Talent reset and page switch · free build speedup 20 min · AP limit 10 · 3 lineups · Hunt speed +35% · March Speed +12% · output +9%', 'VIP 10: Troop DEF +5% · Chat Rooms · free build speedup 25 min · AP limit 11 · 3 Talent pages · Hunt speed +40% · March Speed +13% · output +10% · 3 chat rooms', 'VIP 11: Troop HP +5% · Medical Tent capacity +30% · free build speedup 30 min (max) · AP limit 12 · 4 Talent pages · Hunt speed +50% (max) · March Speed +14% · output +11%', 'VIP 12: AP limit 14 · 5 Talent pages · 4 lineups · March Speed +15% (max) · output +12% · 3 avatar slots', 'VIP 13: unlimited AP Recovery items · 6 Talent pages (max) · output +14%', 'VIP 14: Troop ATK, DEF and HP +10% · 5 lineups (max) · output +16%', 'VIP 15: Troop ATK, DEF and HP +15% · output +25% · 4 avatar slots'] },
      { heading: 'Free building speedup', points: ['Free Building Speedup Duration: VIP 2 1 min · VIP 3 2 min · VIP 4 4 min · VIP 5 6 min · VIP 6 9 min · VIP 7 12 min · VIP 8 16 min · VIP 9 20 min · VIP 10 25 min · VIP 11+ 30 min'] },
      { heading: 'Daily AP Recovery item limit', points: ['AP Recovery items per day: VIP 1–2 5 · VIP 3–4 6 · VIP 5 7 · VIP 6–7 8 · VIP 8 9 · VIP 9 10 · VIP 10 11 · VIP 11 12 · VIP 12 14 · VIP 13+ unlimited'] },
      { heading: 'Speeds, output and combat', points: ['Hunt March Speed: VIP 3 +5% · VIP 4 +10% · VIP 5 +15% · VIP 6 +20% · VIP 7 +25% · VIP 8 +30% · VIP 9 +35% · VIP 10 +40% · VIP 11+ +50%', 'March Speed: VIP 7 +10% · VIP 8 +11% · VIP 9 +12% · VIP 10 +13% · VIP 11 +14% · VIP 12+ +15%', 'Food, Wood, Stone and Iron output: VIP 4 +4% · VIP 5 +5% · VIP 6 +6% · VIP 7 +7% · VIP 8 +8% · VIP 9 +9% · VIP 10 +10% · VIP 11 +11% · VIP 12 +12% · VIP 13 +14% · VIP 14 +16% · VIP 15 +25%', 'Troop ATK: VIP 9 +5% · VIP 14 +10% · VIP 15 +15% · Troop DEF: VIP 10 +5% · VIP 14 +10% · VIP 15 +15% · Troop HP: VIP 11 +5% · VIP 14 +10% · VIP 15 +15%'] },
      { heading: 'Biggest milestones', points: ['VIP 5: auto-battle and auto next stage in Mesdi Portal save a lot of tapping.', 'VIP 8: the extra March Slot is the biggest gameplay upgrade (one more march gathering or attacking).', 'VIP 9: Troop ATK +5% and a second Talent page with free switching.', 'VIP 11: Medical Tent +30% and the max free build speedup (30 min) and hunt speed.', 'VIP 13: unlimited AP Recovery items.', 'VIP 14–15: Troop ATK, DEF and HP jump to +10% then +15%, the biggest combat gains.', 'VIP Credit: log in every day to earn it; the more consecutive days, the more you get.'] },
    ],
  },
  {
    id: 'gold-rush', title: 'Gold Rush Guild (Carriages)', summary: 'Send carriages of goods each day, escort them, and pillage other lords (in-game rules).',
    sections: [
      { heading: 'Your carriages', points: ['Up to 4 transports a day, one carriage each; resets at 00:00 UTC.', 'A higher Gold Rush Guild level unlocks more carriage slots, shorter transport times and more, better goods.', 'Carriages travel a random route; each can be pillaged up to 2 times. You get the goods left when it arrives.', 'Each carriage needs an Escort Team of up to 5 heroes (each hero guards one carriage). Heroes stay usable elsewhere; soldiers are provided by the guild at your highest troop level.', 'The escort can only be changed before the transport starts.'] },
      { heading: 'Changing goods and quality', points: ['Each carriage gets 1 free goods change; after that, Carriage Passes pay for more.', 'Changing goods can upgrade the carriage quality; better quality means better goods and a different transport time.', 'Quality chances by refresh: 1st Common 50% · Uncommon 30% · Superb 10% · Epic 5% · Legendary 5%', '2nd: Common 30% · Uncommon 30% · Superb 20% · Epic 10% · Legendary 10%', '3rd: Common 20% · Uncommon 20% · Superb 30% · Epic 15% · Legendary 15%', '4th: Uncommon 20% · Superb 40% · Epic 20% · Legendary 20%', '5th: Superb 50% · Epic 25% · Legendary 25%', 'After 5 refreshes: Legendary 100%.'] },
      { heading: 'Alliance Convoy', points: ['Every day at 00:00 UTC a convoy goes to the top 20 alliances on the server. The Alliance Fortress must be on the world map then, or the convoy is lost for the day.', 'R5, Warlord, Recruiter, Overseer or Diplomat set the Convoy Leader, Deputy Leaders and up to 3 Escort Teams (5 heroes each; soldiers provided).', 'Preparation lasts 4 hours from appointing the Leader, then the convoy leaves automatically. A convoy still preparing at 00:00 blocks the next day\u2019s convoy.', 'Members join a carriage during preparation; each carriage picks one passenger at random. Only the Leader changes goods (costs Carriage Passes).', 'A successful attack pillages half the goods of one random carriage; each convoy can be pillaged up to 3 times.', 'Rewards (once a day): Leader gets all remaining goods; Deputy Leaders get everything except the Leader\u2019s carriage; passengers get their carriage\u2019s goods. Higher alliance level means more types and amounts of goods.'] },
      { heading: 'Pillaging', points: ['4 pillage attempts a day (reset 00:00 UTC); a failed pillage does not use an attempt.', 'You cannot pillage carriages escorted by your own alliance or any Alliance Convoy of your alliance.', 'Pillage troops: up to 5 heroes each, soldiers provided by the guild at your highest troop level. Your last lineup is saved for next time.', 'Pillaged goods are random and sent to you automatically.'] },
      { heading: 'Tips', points: ['Refresh goods up to 5 times when you have Carriage Passes: the 6th refresh is always Legendary.', 'Use strong heroes in escorts: they cost nothing, since the guild provides the soldiers and heroes stay usable.', 'Save up to 5 lineup presets for escorts and pillage; the convoy can auto-deploy a preset when you are made Leader or Deputy.', 'Alliance leaders: make sure the Fortress is on the map before 00:00 UTC and start preparation early so it finishes before reset.'] },
    ],
  },
  {
    id: 'bag-items', title: 'Bag Items Explained', summary: 'What the teleports, recruit tickets, books and speedups in your bag do (in-game tooltips).',
    sections: [
      { heading: 'Teleports', points: ['Alliance Teleport (blue banner): teleports your castle to somewhere near your alliance · From Diamond Shop (500), Alliance Shop.', 'Random Teleport (green banner, ?): teleports your castle to a random spot in the current realm · From Diamond Shop (500), Commander Shop, Strike Out.', 'Adv. Teleport (purple banner): teleports your castle to a spot you choose in the current realm · From Diamond Shop (2,000), Alliance Shop, Strike Out.', 'Global Teleport (scroll with green arrow): moves your castle to another realm · From Alliance Shop.', 'Note: Scorching Front blocks Random and Adv. Teleport (3 free event teleports instead).'] },
      { heading: 'Recruit tickets', points: ['Basic Recruit Ticket: 2–3★ heroes. From Mesdi Portal, Diamond Shop (150 Diamonds).', 'Regal Recruit Ticket: 2–4★ heroes. From chests, later Mesdi Portal chapters (random), Alliance Sale (30,000 coins, 5 a week), Royal Shop (2,000 coins), Diamond Shop (500 Diamonds).', 'Deluxe Recruit Ticket: 3–5★ heroes. From chests, later Mesdi Portal chapters (random, rarer than Regal), Commander Shop (2,500 coins).', 'Trial Recruit Ticket: used for the Monthly Trial recruitment · From Monthly Trial stages and rank rewards.', 'Note: cheapest Regal tickets are the Alliance Sale (5 a week at half price); Royal and Commander shops are good sinks for leftover arena coins.', 'Timeless Heroes Recruitment Scroll: only for the Timeless Heroes Limited Recruitment event.'] },
      { heading: 'Evolution Books (hero levels)', points: ['T1 Evolution Book (1★): heroes above Lv. 10 · From Mesdi Portal Ch. 1–24.', 'T2 Evolution Book (2★): heroes above Lv. 30 · From Mesdi Portal Ch. 3–24.', 'T3 Evolution Book (3★): heroes above Lv. 70 · From Mesdi Portal Ch. 8–24.', 'T4 Evolution Book (4★): heroes above Lv. 130 · From Mesdi Portal Ch. 13–24.', 'T5 Evolution Book (5★): heroes above Lv. 210 · From Mesdi Portal Ch. 19–24.', 'T6 Evolution Book (red star): ascends a hero to 6★ · From Mesdi Portal Ch. 1–24 (Difficulty 2).'] },
      { heading: 'Resources', points: ['Food (wheat sheaf): sizes 1,000 · 10K · 50K · 150K.', 'Wood (logs): sizes 1,000 · 10K · 50K · 150K · 1.5M.', 'Stone (grey rocks): sizes 200 · 3,000 · 5,000 · 10K · 30K · 50K · 100K.', 'Iron (bars): sizes 50 · 500 · 2,500 · 7,500 · 25K.', 'Hero EXP potions (gold flask): sizes 100 · 500 · 1,000 · 10K.', 'Farm Output Up (flour sack, 24-hr): Food Output +100% for 24 hours · From Alliance Shop.', 'Lumberyard Output Up (log, 24-hr): Wood Output +100% for 24 hours · From Alliance Shop.', 'Small Resources Chest (laurel chest): pick one of 150K Food, 150K Wood, 30K Stone or 7.5K Iron · From Oblivion War Shop, weekly pass events, Scorching Front.', 'Resources Choice Chest (red chest with stone): pick 10x 150K Food, 10x 150K Wood, 6x 50K Stone or 3x 25K Iron · From Oblivion War Shop.', 'Note: resource packs count for gathering and resource events only when used; keep large packs for upgrades.'] },
      { heading: 'Shards, chests and dragon items', points: ['5★ Omni Hero Shard (gold jigsaw): redeem a shard of any mythic hero you already own, on the Enhance Hero page. Gives no event points · From Oblivion War Shop, Scorching Front, Lucky Flip.', '500 Dragon Military Pts (blue dragon coin): gives 500 Dragon Military Pts · From Trial Turret Shop, Arms Race, Gather Resources.', '500 Dragon Civil Pts (gold dragon coin): gives 500 Dragon Civil Pts · From Trial Turret Shop, Sapphire Shop, Arms Race.', '50 Adv. Dragon Military Pts (silver coin): gives 500 Advanced Dragon Military Points, used to upgrade Dragon Military Skills from Lv. 31 to 40 · From Trial Turret Shop.', 'Dragon EXP (steak, e.g. 50): gives that much Dragon EXP · From Apex, Sapphire and Trial Turret shops, Army Expansion.', 'Dragon Spells (green book): resets a Dragon skill or star to its starting state; all upgrade resources used are returned · From Alliance Shop.', 'Dragon Medal (red and gold dragon medal): exchange for items in the Exchange Shop in Dragon City.'] },
      { heading: 'Speedups (read the small icon)', points: ['Universal speedup (no icon): works on any queue · sizes 1m, 5m, 10m, 15m, 30m, 60m, 3h, 8h.', 'Research speedup (blue potion): research only · sizes 1m to 8h.', 'Healing speedup (scroll): healing only · sizes 1m to 3h.', 'Training speedup (target): training only · sizes 1m to 8h.', 'Build speedup (hammer): building only · sizes 5m, 10m, 30m, 60m.'] },
      { heading: 'Military', points: ['Troop DEF +20% (gold shield): Troop DEF +20% for 12 hours · From Diamond Shop (250).', 'Troop DEF +25% (gold shield): Troop DEF +25% (duration not recorded; likely 12 hours) · From Diamond Shop (400).', 'Troop Size +25% (soldiers with green arrow): Troop Size +25% for 2 hours.', 'Arcane Barrier (castle in bubble, 2h / 8h / 24h): prevents your castle from being attacked or scouted for 2, 8 or 24 hours · From Diamond Shop.', 'Note: attacking or scouting another castle removes your barrier; use a fresh one after a fight.'] },
      { heading: 'Rare: chests', points: ['Diamond Chest (chest of blue gems): gives 1 Diamond each; use them all at once with Quick Use · From Commander Shop, Strike Out, Alliance Trial.', 'Arena Reward Chest (gold chest): random rewards · From Arena, up to 10 a day.', 'Apex Surprise Chest (blue and gold chest): random rewards · From Arena, up to 6 a day.'] },
      { heading: 'Rare: material chests', points: ['Ascension Choice Chest (4★ gem chest): pick 10 Energy Spinels of one type: Gear, Rune, Totem or Holystone · From Lucky Flip.', 'Enhancement Choice Chest (gem chest): pick 100 1★ essence of one type: Gear, Rune, Totem or Holystone · From Lucky Flip.', 'Holystone Random Chest (3★ chest): a random 3–4★ Holystone plus improvement materials.', 'Adv. Material Chest (red book chest): pick 10 Ancient Tomes, 10 Inscriptions, 10 Document Fragments or 1 Gold Statue · From weekly pass events, Lucky Flip.', 'Lv.33 Supply Chest (red Lv.33 chest): hefty rewards · From Alliance Rally on a Lv.33 Monster Den.'] },
      { heading: 'Curio materials', points: ['1★ Curio Essence (gold cube, 1 star): Curio enhancement material, gives 10 EXP.', 'Curio Spinel (gold pyramid, 4★): needed to ascend a Curio; can also be salvaged into enhancement material · From Curio event.', 'Curio Crystal (gold cube, red star): needed to ascend a Curio; can also be salvaged into enhancement material · From Curio event.', 'Meteor Alloy (gold sphere): main material for Curio Craft.', 'Rusty Alloy (rusty sphere): from salvaging Curios; exchange in the Curio Shop.', 'Complete Curio immediately (hammer on anvil): finishes a Curio Craft at once.'] },
      { heading: 'Rare: arena items', points: ['Arena Privilege - Royal (gold crest): use it to challenge in the Royal Arena.', 'Arena Badge - Royal (red coin with trident): buy items in the Redeem Shop · From Royal Arena.', 'Arena Badge - Commander (red coin with helmet): buy items in the Redeem Shop · From Commander Arena.'] },
      { heading: 'Rare: hero cards', points: ['Ace Hero I (gold card): pick an Ace Hero shard, e.g. Apan or Norris. Gives no event points · From Arms Race rank rewards.', 'Mythic Hero Choice Card IV (silver card): pick a shard of the listed mythic heroes (e.g. Freya, Eric, Eris). Gives no event points.', 'Mythic Hero Covenant (red card): pick a 5★ hero shard from a long list (e.g. Kujo Mamoru, Sodoma, Tutanhet, Fiona, Edith, Tania, Rodriguez, Setemos).', 'Hero Covenant Chest (gold chest): pick a Mythic Hero Covenant III, Legendary Hero Covenant IV or VI · From Hero Upgrades pass event.', 'Epic Hero Covenant (purple card): pick a 4★ hero shard (Wallace, Dolly, Capos, Tooka, Odell, Andre Valentine, Hanzo, Elsa, Gina, Ysera, Christina) · From Royal Shop (1,500).', 'Note: 4★ heroes max out at +5 (the card shows "Max enhancement level reached"), so spend Epic covenants on 4★ heroes below +5.', 'Note: a hero you do not own yet needs 10 shards to unlock, and the card shows how many more shards you need for the next enhancement.'] },
      { heading: 'Rare: bond chests', points: ['Bond Chest I (green chest, 1★): a random Tier 1 Bond Gift.', 'Classic Bond Chest III / IV / V (3★, 1 red star, 2 red stars): choose a Tier 3, 4 or 5 Bond Gift.', 'Bond gift types: Nature\u2019s Blossom · Prism Flower · Devouring Mask · Glory\u2019s Blossom · Immortality\u2019s Blossom (each in tiers I to V).', 'Note: matching the gift to the hero\u2019s element gives more bond EXP (Bond Gifts guide).'] },
      { heading: 'Boosts', points: ['Build boost (hammer, 10/30/50%): Construction Speed for 1 hour.', 'Research boost (purple potion, 10/30/50%): Research Speed for 1 hour.', 'Training boost (fist, 10/30%): Unit Training Speed for 1 hour.', 'Haste (boot, 25%): cuts the remaining march time by 25% · From Strike Out, Royal Arms Race.', '1,000-EXP Potion: Hero EXP · From Royal and Apex shops, Lich Attack, Scorching Front.', '500 Lord EXP (open book): gives 500 Lord EXP; 10K and 100K books give more · From Sapphire and Trial Turret shops, Lich Attack.', 'AP (blue orb): gives 120 AP.', 'Stamina x10 (green potion): gives 10 Stamina.'] },
      { heading: 'Currencies and event items', points: ['Time Coin (gold cube): from Oblivion War; spend in the Time Shop.', 'Lucky Coin (gold octagon): used in the Lucky Flip event.', 'Lucky Coin (silver clover coin): use it to get supplies once for free (a different item from the Lucky Flip coin).', 'Arena Badge - Apex (red coin with trophy): buy items in the Redeem Shop · From Apex Arena.', 'Trial Badge (crossed swords): buy items in the Trial Shop · From Trial Turret.', 'Mark of Glory (gold dragon emblem): raises the Glory Level of buildings · From Sapphire and Oblivion War shops.', 'Ice Pick: cracks Ice Blocks in the Tundra Ruins event.', 'Falling Star (gold squares with arrows): resets the board during the Alliance Trial challenge.', 'Carriage Pass (carriage ticket): summons a new Carriage and refreshes the loaded goods · From Diamond Shop (100), Alliance Shop.', 'Blitz Pass (scroll): blitz (auto-clear) cleared Mesdi Portal stages · From Monthly Card and the Daily Quest Point Chest.'] },
      { heading: 'Building, research and gear', points: ['Ancient Tome (brown book): unlocks Combat II research and upgrades Lv. 30+ buildings.', 'Astronomy Tome (glowing book): upgrades buildings from Lv. 31 to 40.', 'Document Fragments (brown book): needed for Adv. Research.', 'Refinement Crest (red shield): raises gear Refinement Level · From chests, Diamond Shop (100), Alliance Conquest.'] },
    ],
  },
  {
    id: 'monster-den', title: 'Monster Den Rally Optimization', summary: 'Maximise Strike Out points per stamina.',
    sections: [
      { heading: 'Rally composition', points: ['Lead with an element that counters the den boss.', 'Bring heroes with DoT for long fights.'] },
      { heading: 'Point math', points: ['Dens Lv. 1–50 award 4,500–18,000 Strike Out points (in-game); Lv. 35+ all give 18,000.', 'Raw stamina is worth 600 points — dens are the better use on weekends.'] },
    ],
  },
  {
    id: 'mesdi-turret', title: 'Mesdi Portal & Trial Turret', summary: '24 portal chapters plus the weekly turret climb.',
    sections: [
      { heading: 'Mesdi Portal', points: ['24 chapters; each clears with element-matched teams.', 'Also hosts the Monthly Recruit Trial.'] },
      { heading: 'Trial Turret', points: ['Climb weekly; the Trial Turret Shop sells Rune Essence — buy every week.'] },
    ],
  },
  {
    id: 'sanctuary', title: 'Sanctuary Cycling', summary: 'Never let troops die permanently.',
    sections: [
      { heading: 'Order of protection', points: ['Medical Tent holds wounded first.', 'Overflow goes to the Sanctuary, revived free with Holy Light.', 'The Alliance Hospital takes wounded beyond your Hospital; healing there costs Alliance Kudos Coins.', 'Anything beyond that is permanent death.'] },
      { heading: 'Cycling', points: ['Heal the Medical Tent before every fight so the Sanctuary stays empty.', 'Revive Sanctuary troops daily with free Holy Light.'] },
    ],
  },
  {
    id: 'daily-tricks', title: 'Daily Efficiency Tricks', summary: 'Small habits that save hundreds of materials a month.',
    sections: [
      { heading: '1-Essence Daily Quest Trick', points: ['Daily quests only need one essence used — spend 1 Gear/Rune/Totem essence instead of a full level, then bank the rest for Ace Lord Day 6.'] },
      { heading: 'Cooldowns', points: ['Instant Output has a 12-hour cooldown — use it twice a day.', 'Refresh Greenhouse seeds every time you log in.'] },
    ],
  },
  {
    id: 'troop-focus', title: 'Pick One Troop Type and Stack It', summary: 'Every stat system has an Infantry, Cavalry and Archer version — put everything into one.',
    sections: [
      { heading: 'Why', points: ['Choose Infantry, Cavalry or Archer and build heroes of that type; spreading upgrades over three types makes all of them weak.', 'Set it in Settings (Main troop type) so the app highlights the right heroes.'] },
      { heading: 'What to upgrade for your type', points: ['Gear (the biggest single stat source).', 'Runes: Strength = Infantry, Charge = Cavalry, Accuracy = Archer, Troop Runes = all troops. 6 sets of 4 runes.', 'Totems (Weapon Forge Lv. 16): Bear = Infantry, Wolf = Cavalry, Eagle = Archer.', 'Holystones (Weapon Forge Lv. 25): Strength, Eternal and Life holystones each boost different troop stats when modified.', 'Draconic Stones (unlock at Dragon Lv. 30) and Dragon skills.', 'Glory Levels and Curios (Weapon Forge Lv. 20).'] },
      { heading: 'Formations', points: ['Institute Lv. 28 unlocks Cavalry and Archer Formations (Infantry is the default).', 'A formation puts that troop type at the front. It only matters when you send mixed troops — research the one for your main type.'] },
      { heading: 'Sources', points: ['Puzzles & Chaos wiki: FAQ, Runes, Totems, Holystone, Draconic Stone, Formations (checked Nov 2026).'] },
    ],
  },
  {
    id: 'f2p-focus', title: 'Where to Focus', summary: 'A quick check before you spend, plus where each spare material does the most.',
    sections: [
      { heading: 'Your stat order', points: ['1. Troop Capacity (bigger marches).', '2. Your main troop type\u2019s ATK.', '3. Troop DEF and Troop HP.', '4. Damage bonuses.', 'Power is not on this list: it also rises from things that never help your march.'] },
      { heading: 'Before you spend, check', points: ['Does it raise a stat from the list above for your troop type?', 'Is there a cheaper upgrade in a system you have neglected? (Hero enhancement, Hero Specialty, Curios, gear, dragon, combat research, Lord Talents.)', 'Is an event scoring this soon? Upgrades count for more on the matching Ace Lord day, and even more when Hall of Might or Alliance Duel score the same thing.', 'Is it a new hero for another troop type? Then it is usually a skip.'] },
      { heading: 'Where spare materials go', points: ['Hero Shards: enhance heroes that give Troop Capacity or all-troop bonuses just by being owned; once a hero is +8 and Lv. 350, put extra shards into Hero Specialty (your type\u2019s ATK, then Troop DEF and HP) instead of salvaging them.', 'Curio materials: level every Curio, not only those on marching heroes, and swap in better Curios for your main heroes when you find them.', 'Event items: aim for milestone rewards you can reach; a lower rank reached cheaply beats emptying your bag for a few places.'] },
      { heading: 'Easy traps', points: ['Splitting upgrades across Infantry, Cavalry and Archers.', 'Salvaging Hero Shards you could use on Hero Specialty.', 'Judging progress by Power instead of troop stats.', 'Switching plans every few weeks.'] },
      { heading: 'Alliance', points: ['Pick an active alliance over a bigger quiet one: its rallies and alliance event rewards add up. Joining rallies and sending reinforcements makes you valuable at any Power.'] },
      { heading: 'Source', points: ['Ideas drawn from community progression guides, written in our own words (Dec 2026).'] },
    ],
  },
  {
    id: 'owned-heroes', title: 'Heroes That Help Just by Being Owned', summary: 'Civil and "(Passive)" skills work without marching — and when they unlock.',
    sections: [
      { heading: 'How it works', points: ['Skills marked Civil or "(Passive)" say "Own the hero to activate this effect": they boost your account even if the hero never marches.', 'Skills that say "Takes effect when the hero joins troop battle" only work in that hero\'s march.', 'My Heroes adds up every owned bonus for you.'] },
      { heading: 'Unlock levels (confirmed in-game)', points: ['3★: the skill under the main skill is active on obtaining, then Lv. 31 and Lv. 71.', '4★, 5★ and 6★: active on obtaining, then Lv. 31 and Lv. 131.', 'Hero skills: 2nd at Lv. 11, 3rd at Lv. 31, 4th at Lv. 71; the 5th unlocks at 6★ (5★ heroes) or 7★ (6★ heroes).', 'The main troop skill grows 100% → 120% → 150% → 200% → 300% → 500% of troop ATK from Hero0 to +5, and stops at 500%.'] },
      { heading: 'Strong owned bonuses (checked in-game)', points: ['All troops: Wu Kong, Kaira and Isabella (HP, DEF, ATK); Setemos (DEF); Leona (ATK).', 'By troop type: Kaios (Infantry/Cavalry/Archer HP), Echo (Infantry/Cavalry/Archer ATK).', 'Castle defence: Monica (Castle Battle HP, DEF, ATK when fighting in your castle).', 'Troop capacity: Saya, Sirona, Lylia, Carvell, Patty, Odell, Gina.', 'Building: Saya and Elsa (construction speed), Chloe (construction cost).'] },
      { heading: 'Tip', points: ['Levelling an owned civil hero to Lv. 31 and Lv. 131 unlocks its 2nd and 3rd bonus — often cheaper than enhancing a marching hero.'] },
    ],
  },
  {
    id: 'save-for-events', title: 'What to Save and When to Spend', summary: 'Most items are worth more on the right event day.',
    sections: [
      { heading: 'Weekly timing', points: ['Hero shards, recruits and covenants: Ace Lord Day 1 (Monday, Heroes Assemble).', 'Construction and research: Ace Lord Day 2 (+5 points per 1 power gained).', 'Troop training: Thursday (Army Expansion and Ace Lord Day 4).', 'Curio crafting: the Curio day (Tuesday in Ace Lord weeks). One Common craft is +20,000 points; a Legendary is +500,000.'] },
      { heading: 'Items that keep — save them', points: ['Lucky Flip Coins: wait until you have 50, which guarantees the Grand Prize.', 'Green stamina bottles: for the Stamina Event.', 'Astrology Summon Scrolls: 405 saved scrolls get a March Skin.', 'Arcane Puzzle tools (Refresh, Remove, Return) do not expire.'] },
      { heading: 'Items that expire — use them', points: ['Divination Crystals (Wonder House / Feast of Destiny) are deleted when the event ends.', 'Shadow Expedition Supply Packs are salvaged at the end.', 'Daily Arena rank rewards must be claimed by hand or they expire the next day.'] },
      { heading: 'Sources', points: ['Puzzles & Chaos wiki: FAQ, Events. Point values from in-game event screens (Nov 2026).'] },
    ],
  },
  {
    id: 'resources', title: 'Resource Value and Cheap Resources', summary: 'How to compare resources and where they come cheapest.',
    sections: [
      { heading: 'Exchange rate', points: ['1 Iron = 4 Stone = 20 Wood = 20 Food. Use it to judge any resource trade.', 'Iron is the scarcest — prioritise iron when a shop or chest lets you choose.'] },
      { heading: 'Cheap sources', points: ['Black Market: resource-priced speedups are almost always worth buying; lock good offers to keep them through the 3-hour refresh.', 'Wishing Pool: up to 10 free claims a day (more with upgrades); unused claims do not carry over.', 'Instant Output: 12-hour cooldown, claim twice a day.', 'Diamond Shop: small resource packs cost slightly less per unit than big ones, but gathering is free — only buy when stuck.'] },
      { heading: 'Sources', points: ['Puzzles & Chaos wiki: FAQ, Wishing Pool. Shop prices checked in-game (Nov 2026).'] },
    ],
  },
  {
    id: 'gear-refine', title: 'Gear Modification and Refinement', summary: 'Lock good rolls before modifying; where Refinement Crests come from.',
    sections: [
      { heading: 'Modification', points: ['Each modification rolls random attributes; every gear piece has one exclusive attribute plus common ones (no duplicate common types).', 'Lock a good attribute BEFORE modifying. A locked slot only changes if the same attribute rolls higher.', 'Each extra lock raises the material cost — lock only what you want to keep.', 'When every open slot reaches rank 5, another slot unlocks (up to 4).'] },
      { heading: 'Refinement Crests', points: ['Used for Gear, Rune, Totem, Draconic Stone and Glory Refinement.', 'Diamond Shop sells them for 100 diamonds each; they also come from Alliance Showdown, Feast of Destiny, Wonder House, Glory\'s Gift Roulette, Lucky Flip, Pyramid Event and Tundra Ruins.', 'Using them on Ace Lord Day 5 also scores event points.'] },
      { heading: 'Sources', points: ['Puzzles & Chaos wiki: Gear, Refinement (checked Nov 2026).'] },
    ],
  },
  {
    id: 'glory', title: 'Glory Levels', summary: 'Building upgrades past Lv. 15 that add battle stats.',
    sections: [
      { heading: 'Basics', points: ['Glory Levels unlock once your Citadel and the building are both Lv. 15. Early levels use Marks of Glory; later levels also need Holy Emblems. Max Glory Level is 60 (player guide).',
        'Glory levels cannot be reset (player guide).',
        'Higher Glory Levels unlock Glory Refinement, which gives Troop Damage Up and Troop Damage Down. Refinement needs buildings levelled evenly, not one building far ahead (player guide).', 'They give large battle bonuses, and Glory Refinement adds more on top.'] },
      { heading: 'Which buildings give troop stats', points: ['Citadel and Vehicle Workshop: Troop ATK, DEF and HP.', 'War Hall: Troop ATK. Wishing Pool: Troop HP. Lookout: Troop DEF.', 'Also available on Wall, Warehouse, Institute, Weapon Forge, Posthouse, Embassy, the three troop camps and more.'] },
      { heading: 'Where Marks of Glory come from', points: ['Sapphire Shop and Oblivion War Shop sell Marks of Glory with no limit — a good sink for leftover currency.', 'Also from daily quests, Alliance Defense, 3-day Stamina and AP events, Alliance Conquest and Fort occupation chests, Trial Turret stage rewards, the Diamond Shop (depends on VIP level) and packs (player guide).'] },
      { heading: 'Sources', points: ['Puzzles & Chaos wiki: Glory Level, Troop Attributes. Shop listings checked in-game (Nov 2026).'] },
    ],
  },
  {
    id: 'arena', title: 'Arena Basics', summary: 'Royal Arena, Apex Arena and their rules.',
    sections: [
      { heading: 'Royal Arena', points: ['Unlocks after Chapter 5. Ratings reset every Monday 00:00 UTC.', 'Daily rank rewards are based on the previous day — claim them by hand or they expire the next day.', 'Each week 3 heroes are banned and 3 are boosted (+20% ATK and +20% HP) — check before setting your defence.', 'Arena Tokens buy items in the Royal Shop.'] },
      { heading: 'Apex Arena', points: ['Opens 21 days after the server launches; the top 500 of the Royal Arena Battle Division qualify.', 'Best-of-three matches. Castle buffs do not apply here.', 'Arena Badges buy items in the Apex Shop (troop runes and rune crystals are the best value).'] },
      { heading: 'Sources', points: ['Puzzles & Chaos wiki: Arena (checked Nov 2026).'] },
    ],
  },
  {
    id: 'bosses', title: 'Boss Events: Elemental Seal, Lich Attack, Infernal Gate', summary: 'How each boss works and what to bring.',
    sections: [
      { heading: 'Elemental Seal', points: ['Only heroes of the listed elements and minimum stars can join.', 'You can attack many times; only your highest damage counts for rewards and rank (top 50 get rank rewards).', 'Bosses are immune to stun and silence, and start using skills from round 11 — bring damage over time and raw damage, not control.'] },
      { heading: 'Lich Attack', points: ['Citadel Lv. 6+ can join. Attacking the Lich King loses no troops, and marches move 10x faster.', 'Rewards come from each hit\'s damage, plus rank rewards for the top 50.'] },
      { heading: 'Infernal Gate', points: ['Your alliance rallies the Emissary; each kill gives every member a kill reward (once per 71 hours).', 'Damage rewards jump at 10,001 damage (4★ crystals) and 500,001 damage (red-star crystals).', 'Set your alliance\'s time on the event page so the alarm matches.'] },
      { heading: 'Sources', points: ['Puzzles & Chaos wiki: Elemental Seal, Lich Attack. Infernal Gate from in-game screens (Nov 2026).'] },
    ],
  },
  {
    id: 'greenhouse', title: 'Nursery Greenhouse', summary: 'Seeds, helping other lords and crop upgrades.',
    sections: [
      { heading: 'Getting seeds', points: ['Seed tasks refresh at 00:00 UTC (or when you next log in).', 'Refreshing a task can raise its quality — better tasks give better seeds.', 'A higher-level greenhouse gives more tasks and more crop boxes.'] },
      { heading: 'Growing', points: ['One seed per box. Better seeds grow longer and give more, but are more likely to become unstable.', 'Unstable crops need help from other lords; each help raises the final yield.', 'Helping other lords gives you crops too — visit alliance greenhouses daily.'] },
      { heading: 'Sources', points: ['Puzzles & Chaos wiki: Nursery Greenhouse (checked Nov 2026).'] },
    ],
  },
  {
    id: 'dragon', title: 'Dragon Lair & Draconic Stones', summary: 'What the dragon gives you and how to grow it (checked in-game).',
    sections: [
      { heading: 'What the dragon does', points: ["The dragon's level raises the limits of its Civil and Military passive skills.", 'Dragon EXP comes from items, killing monsters on the world map, and Feed.', 'Train gives Civil Points; Gift gives resources.', 'The Lair shows limited attempts (5) with a refill timer under Feed / Train / Gift.'] },
      { heading: 'Military passive skills', points: ['Infantry, Archer, Cavalry and Vehicle ATK; Infantry, Archer, Cavalry and Vehicle HP; Troop DEF, Troop HP and Troop Capacity.', 'Troop ATK unlocks at Dragon Lv. 45 and Troop Dmg Up at Dragon Lv. 60.', 'The wheel shows /30; the Breakthrough in the middle raises the limit (skills reach Lv. 40).'] },
      { heading: 'Dragon skill levels (checked in-game)', points: ['Skills go to Lv. 40 (the wheel shows /30 until the Breakthrough).', 'Upgrade cost per level is the same for every skill (Cavalry ATK 8→9 and Troop HP 8→9 both cost 28k): 2→3 1,022 · 3→4 2,045 · 4→5 3,812 · 5→6 6,881 · 6→7 11k · 7→8 18k · 8→9 28k · 9→10 39k · 10→11 54k · 11→12 77k · 12→13 107k · 13→14 151k · 14→15 212k · 15→16 296k.', 'Each level needs a minimum Dragon level (Troop HP needs Dragon Lv. 40 up to skill Lv. 15, Lv. 41 for 16).', 'Troop HP: +1% per level up to Lv. 16 (16%); at Lv. 40 it is 300% plus Troop Dmg Taken Down 10% (unlocks at skill Lv. 35).', 'Troop Capacity: 14,700 at Lv. 19; 50,000 at Lv. 40 plus Troop Dmg Up 10% (unlocks at skill Lv. 35).', 'Cavalry ATK: 10% at Lv. 8, 11% at Lv. 9.', 'Each skill also has a Skill Bonus that needs 1★ (Ascend).', 'Tip: costs climb steeply, so put points into your main troop type, Troop HP/DEF and Troop Capacity first.', 'Ascend cost (wiki): 1★ = 10× 1★ Dragon Crystal · 2★ = 10× 2★ · 3★ = 10× 3★ · 4★ = 10× 4★ (worth 10 / 80 / 640 / 5,120 1★ crystals).'] },
      { heading: 'Civil passive skills', points: ['Gather Food, Wood, Stone, Iron and Gather Resource; Troop Load; Construction, Research and Training Speed; March Speed.', 'Rescue Units unlocks at Dragon Lv. 44 and Troop Dmg Taken Down at Dragon Lv. 55.', 'See your totals under Attributes (Military and Civil tabs).'] },
      { heading: 'Draconic Stones', points: ['Unlock at Dragon Lv. 30; Nature slot at Lv. 40, Wild slot at Lv. 50.', 'Five qualities: Common, Uncommon, Superb, Epic, Legendary. Higher quality = better stats.', 'Only equipped stones count. Each slot takes its own type, and you cannot equip two of the same type.', 'Upgrade or Ascend stones to raise them; upgraded or ascended stones can be reset to their starting state.'] },
      { heading: 'Which stone gives what (wiki)', points: ['Fiery: Cavalry ATK, Archer DEF, Troop HP.', 'Frost: Infantry ATK, Cavalry DEF, Troop HP.', 'Hurricane: Infantry ATK, Archer HP, Troop DEF.', 'Lightning: Archer ATK, Infantry DEF, Troop HP.', 'Meteor: Cavalry ATK, Infantry HP, Troop DEF.', 'Hydro: Archer ATK, Cavalry HP, Troop DEF.', 'Nature (Dragon Lv. 40) and Wild (Lv. 50): Troop ATK, DEF and HP.'] },
      { heading: 'Stone strength by quality (wiki, enhance Lv. 1)', points: ['Common 4★: +5% unit stat, +2.5% troop stat.', 'Uncommon 4★: +10% / +5%.', 'Superb 5★: +27% / +13.5%.', 'Epic 4★: +32% / +16%.', 'Legendary 4★: +50% / +25%; 6★: +100% / +50%.', 'Enhancing and ascending (5★, 6★ and beyond, paid in same-quality shards) raise these a lot.', 'Checked in-game: Common 6★ +1 = 10% / 5% (+2 = 10.7% / 5.35%); Uncommon 4★ +3 = 12.8% / 6.4%, +4 = 14.6% / 7.3%, +5 = 16.8% / 8.4%.', 'Top seen in-game: Legendary +20, fully ascended = +626.8% unit stats and +313.4% Troop stat, 10,000,000 power.', 'Enhance EXP (in-game): Common +1→+2 1,000; Uncommon +3→+4 7,500 and +4→+5 10,000.', 'Duplicate stones turn into shards automatically.'] },
      { heading: 'Draconic Altar (wiki)', points: ['Wish for stones of all 5 qualities; wish rewards reset every Monday.', 'Weekly wish goals: 10 wishes = Uncommon stone choice chest, 30 = Superb, 200 = Epic, 300 = Legendary choice chest (plus Draconic Holy Water).', 'Wishing in sets of 10 costs 9 candles.'] },
      { heading: 'Dragon EXP (wiki)', points: ['To Lv. 30: 851,000 · Lv. 35: 2.12M · Lv. 40: 4.74M · Lv. 42: 6.35M (matches the game) · Lv. 45: 9.54M · Lv. 50: 17.2M · Lv. 55–59 not listed · Lv. 60: 39.7M.', 'Skill unlocks by Dragon level: Gather Food 2, Cavalry ATK 3, Gather Wood 4, Archer ATK 6, Troop Load 7, Troop Capacity 9, Construction Speed 11, Vehicle ATK 12, Gather Stone 13, Infantry HP 16, Research Speed 17, Cavalry HP 20, Gather Iron 22, Archer HP 25, Gather Resource 27, Vehicle HP 30, Troop DEF 35, March Speed 36, Troop HP 40, Training Speed 41, Rescue Units 44, Troop ATK 45, Troop Dmg Taken Down 55, Troop Dmg Up 60.', 'What each skill level is worth is not on the wiki; see the in-game values above.'] },
      { heading: 'Draconic Stone Refinement', points: ['Refinement Lv. 0 → 1 gives Troop ATK, DEF and HP +2% each.', 'It needs 6 equipped 4★ stones of Uncommon quality or better, plus 50 Refinement Crests.'] },
    ],
  },
  gatheringGuide,
];

export const checklistTemplate: ChecklistTemplateItem[] = [
  { id: 'essence-trick', label: '1-Essence daily quest', detail: 'Use a single Gear/Rune/Totem essence to complete the daily quest.', castle: 'all' },
  { id: 'greenhouse', label: 'Greenhouse seed refresh', detail: 'Replant and refresh seeds.', castle: 'all' },
  { id: 'instant-output', label: 'Instant Output', detail: '12-hour cooldown — claim twice daily.', cooldownHours: 12, castle: 'all' },
  { id: 'dragon', label: 'Dragon interactions', detail: 'Feed, pet and collect Dragon rewards.', castle: 'all' },
  { id: 'trial-turret', label: 'Trial Turret', detail: 'Use daily attempts.', castle: 'main' },
  { id: 'mesdi', label: 'Mesdi Portal', detail: 'Push the next chapter or sweep.', castle: 'main' },
  { id: 'alliance-help', label: 'Alliance help & gifts', detail: 'Help all, claim alliance gifts, donate tech.', castle: 'all' },
  { id: 'alliance-party', label: 'Alliance Party / Trial', detail: 'Join the party and use trial attempts.', castle: 'main' },
  { id: 'black-market', label: 'Black Market refresh', detail: 'Buy resource-priced speedups; items change every 3 hours (lock good offers to keep them).', castle: 'all' },
  { id: 'gather', label: 'Gather marches out', detail: 'Keep every march queue busy.', castle: 'all' },
];
