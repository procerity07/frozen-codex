import type { Guide, GuideBlock, GuideSection } from '@/types/game';

/** Community guide by K302 [EGM] XA, reproduced with credit. Text and images follow the original document. */
const SHOT = 900 / 1493;
const TREASURE = 900 / 981;
const EVENT = 900 / 1180;
const MATRIX = 900 / 468;

const LEVELS = 'Lv.0 to Lv.3: the Lv.3 value is three times the Lv.0 value.';
const GATHER = 'Collecting all 12 artifacts also counts towards the Gather Rewards at 3, 6, 9 and 12 artifacts.';

/** One early artifact, laid out over three parts like the original: card, Treasure screen and event, role in the set. */
function early(n: string, key: string, name: string, stars: string, stat: string, window: string, event: string, ends: string, what: string, good: string, banners: [string, string, string]): GuideSection[] {
  return [
    { heading: `${n}  ${name}  ${stars}`, points: [], blocks: [
      { ul: [stat, `Window ${window}`, 'ENDED'] },
      { banner: banners[0] },
      { img: `icebound/${key}`, caption: 'Artifact screen (Lv.0, not yet owned). Tap this card in game to see it.', aspect: SHOT },
      { h: 'Key facts: what it does' },
      { p: what },
    ] },
    { heading: `${n}  ${name}: Treasure screen and where it comes from`, points: [], blocks: [
      { banner: banners[1] },
      { img: `icebound/${key}-t`, caption: 'Treasure screen: Lv.3 values and full-set bonus.', aspect: TREASURE },
      { img: `icebound/${key}-e`, caption: 'Frost Secrets: the event that gives this artifact.', aspect: EVENT },
      { h: 'Where it comes from' },
      { ul: [
        `Event: ${event} (ENDED).`,
        `Window: ${window}, ending ${ends}, 00:00 UTC.`,
        'Activation requirement shown on the artifact card: the artifact item itself, 0/1 (one copy is needed to activate it). "Obtainable via events", Rcmd. Rate 5 stars.',
      ] },
      { note: 'How an artifact goes from Lv.0 to Lv.3, and how many pieces each level needs: Part 2 will cover it.', title: 'Continue' },
    ] },
    { heading: `${n}  ${name}: role in the set and notes`, points: [], blocks: [
      { banner: banners[2] },
      { img: `icebound/${key}-m`, caption: 'The 12-artifact matrix (4 troop groups x ATK / DEF / HP). This artifact is highlighted.', aspect: MATRIX },
      { label: LEVELS },
      { h: 'Good to know' },
      { ul: [good, what, GATHER] },
    ] },
  ];
}

/** One later artifact: a single page with its card and a short description. */
function later(n: string, key: string, name: string, stars: string, stat: string, window: string, status: string, what: string, banner?: string): GuideSection {
  const blocks: GuideBlock[] = [{ ul: [stat, `Window ${window}`, status] }];
  if (banner) blocks.push({ banner });
  blocks.push(
    { img: `icebound/${key}`, caption: 'Artifact screen (Lv.0, not yet owned). Tap this card in game to see it.', aspect: SHOT },
    { h: 'Key facts: what it does' },
    { p: what },
  );
  return { heading: `${n}  ${name}  ${stars}`, points: [], blocks };
}

export const iceboundGuide: Guide = {
  id: 'icebound-court-xa',
  title: 'Icebound Court',
  summary: 'December Theme Event: all 12 artifacts, every event, every date · By K302 [EGM] XA (Discord: simpleark)',
  doc: {
    kicker: 'December Theme Event',
    subtitle: 'The Complete Guide  |  Part 1',
    tagline: 'All 12 Artifacts, every event, every date. Everwinter Sanctuary  |  Everwinter Frostcrown. Prepared by K302 [EGM] XA · Discord: simpleark',
    author: 'K302 [EGM] XA',
    updated: '10 December 2026',
    footer: 'Community guide prepared by K302 [EGM] XA (Discord: simpleark), reproduced with credit. Screenshots were taken on Dec 9-10; timers and statuses change, so always check the game.',
  },
  sections: [
    { heading: 'Most important note', points: [], blocks: [
      { p: 'Hello friends, thank you very much for reading this guide. I hope it will be helpful for you. I am sorry I did not start writing from the beginning of the event, as I had some work, but I will keep writing about the other artifacts: what they are and how you can get them.' },
      { h: 'My thoughts and opinions on this event' },
      { p: 'This is a long-lasting event, not a short one. As you can see on your screen, it runs for one month, and inside it you get many other events. From those events you have to collect the artifacts. It is not something completely rare, but of course it does not come back every few weeks either.' },
      { p: 'If you are thinking you can get all the artifacts cheaply, then from my experience I want to tell you that this is one of the most expensive events. While you chase the artifacts you will also receive many other rewards that help you grow, so look carefully at what you really need.' },
      { p: 'These artifacts do not give anything you cannot get from other sources. Passive attributes are nothing new, and you can get them from different things. Still, it is not too hard to get some of the artifacts, so you can give it a chance. Passive attributes are always a good thing to have, whether they come from a hero, an artifact or something else.' },
      { p: 'If your goal is the castle skin, then be ready to spend a lot throughout the whole month. I also hope you already have the three artifacts from the earlier events that have now ended.' },
      { h: 'Important things to remember' },
      { ol: [
        'Levels: When you tap an artifact, the screen shows the Level 3 values. When you first get an artifact it starts at Level 0, and you have to enhance it all the way to Level 3 to get those attributes.',
        'One attribute each: Every artifact gives only one attribute. At the bottom of the artifact screen there are three more attributes. You get those only when you complete the collection, the full set of artifacts.',
        'Choose by troop type: Many players focus on one troop type, so they do not need all the artifacts. There are 12 artifacts, and each troop type has three dedicated ones: one for attack, one for defence and one for HP. Collecting the ones for your troop type is also a good option.',
      ] },
      { p: 'That is all I have for this part. See you in the next one. Read on below to learn more about the artifacts.' },
    ] },
    { heading: 'Welcome to the Icebound Court', points: [], blocks: [
      { h: 'What is inside this guide' },
      { ul: [
        'This is Part 1 of the Icebound Court guide.',
        'It explains what every artifact is and when each one is available.',
        'Part 2 will explain, step by step, how to actually get each one.',
        'Everything is in the order of the calendar: the early events (already finished) first, then the events that are running now, then the ones that are still locked.',
        'After each early event, the artifact it gives is explained on three pages.',
      ] },
      { h: 'Route map of the month' },
      { table: [
        ['#', 'Artifact window', 'Event', 'Artifact', 'Status (Dec 9-10)'],
        ['1', 'Dec 1 - 3', 'Snowbrew Journey', 'Raven’s Ring', 'Ended'],
        ['2', 'Dec 3 - 5', 'Gingerbread Secret Recipe', 'Lakelight Prism', 'Ended'],
        ['3', 'Dec 4 - 6', 'Arcane Puzzle', 'Ranger’s Snowboots', 'Ended'],
        ['4', 'Dec 7 - 13', 'Top Up Rewards', 'Stoneheart Sword Stele', 'Ongoing'],
        ['5', 'Dec 7 - 20', 'Evernight Frost Crown', 'Lakeveil Cloak', 'Ongoing'],
        ['6', 'Dec 9 - 11', 'Rally to the Snow Realm', 'Frostweave Crest', 'Ongoing'],
        ['7', 'Dec 14 - 16', 'Oath of Frost', 'Hound’s Fang', 'Locked'],
        ['8', 'Dec 17 - 19', 'Astrology', 'Covenant Amber', 'Locked'],
        ['9', 'Dec 18 - 20', 'Snow Mountain Legend Lunar Phase', 'White Dragon’s Breath', 'Locked'],
        ['10-12', 'Dec 21 - 27', 'Christmas Carnival', 'Icebreaker Pickaxe, Oathbreaker’s Astrolabe, Crown of Frost', 'Locked'],
      ] },
      { h: 'About this guide' },
      { ul: [
        'All times are UTC. Events reset at 00:00 UTC.',
        'Screenshots were taken on Dec 9-10.',
        'Timers and statuses change, so always check the game.',
        'Things the screenshots did not show are marked. They are not guesses presented as facts.',
      ] },
    ] },
    { heading: 'The Event at a Glance', points: [], blocks: [
      { label: 'December Theme Event - Icebound Court' },
      { banner: 'icebound/banner1' },
      { img: 'icebound/court', caption: 'The Icebound Court screen: Collection Progress and Frost Secrets buttons, "total 12 Artifacts".', aspect: 658 / 1500 },
      { h: 'What is it?' },
      { ul: [
        'The Icebound Court is a one-month event.',
        'It is not a single event but a collection of many smaller events.',
        'Each small event, one after the other, gives one or more "Treasures" (artifacts) that fill the glass cases in the Court.',
        'The official announcement: the event brings a series of limited-time events, exclusive Treasures and challenges.',
        'Rarity count: 6 three-star, 3 four-star, 2 five-star, 1 red-star (top tier).',
      ] },
    ] },
    { heading: 'The Three Final Rewards', points: [], blocks: [
      { label: 'What the whole month is for' },
      { banner: 'icebound/banner4' },
      { img: 'icebound/chatbg', caption: 'Chat Background, "Everwinter Sanctuary": a new background for your chat window.', aspect: 900 / 620 },
      { img: 'icebound/bubble', caption: 'Chat Bubble, "Everwinter Frostcrown": a new chat-bubble style.', aspect: 900 / 620 },
      { img: 'icebound/skin', caption: 'Castle Skin, "Everwinter Sanctuary" (Permanent): a castle skin that, according to the announcement, is permanent. The Gather x12 screen shows an ice castle with a 10-star marker.', aspect: 900 / 620 },
    ] },
    { heading: 'Where to Find It', points: [], blocks: [
      { label: 'Event Center and the timers' },
      { banner: 'icebound/banner2' },
      { img: 'icebound/eventcenter', caption: 'Event Center, Festival Event tab (red arrows added).', aspect: 658 / 1500 },
      { h: 'Finding the event' },
      { ol: ['Open the Event Center.', 'Tap the middle tab, Festival Event.', 'The first big banner is Icebound Court.'] },
      { p: 'The other events in the list (Top Up, Evernight, Frostcrown Trial, Golden Frostbrew) run at the same time as the Court. Only some of them give Court artifacts.' },
      { note: 'The Court timer counts down to Jan 1, 00:00 UTC.', title: 'Remember' },
    ] },
    { heading: 'The Calendar', points: [], blocks: [
      { label: 'December 1 - January 1 on one page' },
      { banner: 'icebound/banner1' },
      { img: 'icebound/calendar', caption: 'Grey = ended. The red line is the date of the last screenshots.', aspect: 1600 / 843 },
      { ul: [
        'The artifact windows match their event windows exactly, so an artifact can only be earned while its event is open.',
        'Busiest days: Dec 7 (Top Up + Evernight + the Stele and Cloak), and Dec 21 (the Carnival with three artifacts).',
        'Between Dec 12 and Dec 14 no new artifact starts, a good time to catch up.',
        'The Court itself stays open until Jan 1, 00:00 UTC, a few days after the last artifact window closes (Dec 28).',
      ] },
    ] },
    { heading: 'Gather Rewards', points: [], blocks: [
      { label: 'Collect 3, 6, 9 and 12 artifacts' },
      { banner: 'icebound/banner4' },
      { img: 'icebound/gather', caption: 'Gather Rewards screen (the right side of each row is cut off in the game screen).', aspect: SHOT },
      { p: 'By getting the artifacts you also get rewards. After getting 6, 9 and 12 artifacts you get the main 3 rewards.' },
      { note: 'You have to claim all rewards to get the castle!', title: 'Milestones' },
    ] },
    { heading: 'Attribute Preview', points: [], blocks: [
      { label: 'What the 12 artifacts add up to' },
      { banner: 'icebound/banner1' },
      { img: 'icebound/preview1', caption: 'Attribute Preview, top of the list.', aspect: SHOT },
      { img: 'icebound/preview2', caption: 'Attribute Preview, middle of the list.', aspect: SHOT },
      { h: 'Collect Attributes (bottom of the screen)' },
      { ul: ['Troop ATK +25%', 'Troop DEF +25%', 'Troop HP +25%'] },
      { ul: [
        'The lines are greyed out in the screenshot because the player owns no artifact yet.',
        'The collection attributes activate when you have a combination of three artifacts or more, not a single artifact.',
      ] },
    ] },
    { heading: 'The Troop-Type Matrix', points: [], blocks: [
      { label: 'Which artifact covers which stat' },
      { banner: 'icebound/banner2' },
      { p: 'All 12 artifacts at Lv.0 (the percentage is the Lv.0 bonus).' },
      { table: [
        ['', 'ATK', 'DEF', 'HP'],
        ['Archer', 'Raven’s Ring +10%', 'Icebreaker Pickaxe +5%', 'Ranger’s Snowboots +5%'],
        ['Cavalry', 'Lakeveil Cloak +10%', 'Hound’s Fang +5%', 'Frostweave Crest +5%'],
        ['Infantry', 'Oathbreaker’s Astrolabe +10%', 'Lakelight Prism +5%', 'Covenant Amber +5%'],
        ['All troops', 'Crown of Frost +40%', 'White Dragon’s Breath +20%', 'Stoneheart Sword Stele +20%'],
      ] },
      { img: 'icebound/preview3', caption: 'Attribute Preview, bottom of the list.', aspect: SHOT },
      { h: 'How to read the matrix' },
      { ul: [
        'Each of the three troop groups (Archer, Cavalry, Infantry) has one ATK, one DEF and one HP artifact.',
        'A fourth row covers ALL troops: Crown of Frost (ATK +40%), White Dragon’s Breath (DEF +20%), Stoneheart Sword Stele (HP +20%).',
        'Per-troop ATK pieces are 4-star (+10%); the DEF and HP pieces are 3-star (+5%).',
        'At Lv.3 every bonus is three times the Lv.0 value (+30%, +15%, +60%, +120%).',
        'Full set at Lv.3: Troop ATK +75%, Troop DEF +75%, Troop HP +75%. This is shown on every Treasure screen.',
      ] },
      { note: 'When you first get an artifact it is not at Level 3, so you have to upgrade it. Tapping an artifact shows the Level 3 attributes by default; the Attribute Preview section shows what you get at the lower level. Each artifact gives only one type of attribute, and the bottom 3 attributes come from the collection, not from a single artifact.', title: 'One important thing to remember' },
    ] },
    ...early('01', 'ring', 'Raven’s Ring', '★★★★  4-STAR', 'Archer ATK', 'Dec 1 - Dec 3', 'Snowbrew Journey', 'Dec 4',
      'The first artifact of the month and the first of the three Archer ATK/DEF/HP pieces. It is the only Archer attack piece in the set.',
      'It is the opening piece of the month. Its window had already closed in the screenshots, so a player who missed it needs Part 2 to see whether any other route exists.',
      ['icebound/banner2', 'icebound/banner3', 'icebound/banner3']),
    ...early('02', 'prism', 'Lakelight Prism', '★★★  3-STAR', 'Infantry DEF', 'Dec 3 - Dec 5', 'Gingerbread Secret Recipe', 'Dec 6',
      'The Infantry defence piece. A small 3-star piece, but every one of the 12 counts towards the Gather Rewards (3 / 6 / 9 / 12).',
      'Starts one day before Raven’s Ring ends, so the first three events overlap slightly.',
      ['icebound/banner3', 'icebound/banner3', 'icebound/banner3']),
    ...early('03', 'boots', 'Ranger’s Snowboots', '★★★  3-STAR', 'Archer HP', 'Dec 4 - Dec 6', 'Arcane Puzzle', 'Dec 7',
      'The Archer HP piece. Together with Raven’s Ring and Icebreaker Pickaxe it completes the Archer group (ATK, DEF, HP).',
      'The last of the three early, already-ended artifacts.',
      ['icebound/banner3', 'icebound/banner3', 'icebound/banner3']),
    { heading: 'Artifacts 4 to 12', points: [], blocks: [
      { label: 'A short look at each one' },
      { p: 'Below is a short review of the artifacts that are running now or opening soon, and that you can collect during the event. Each artifact has its own page with its pictures and a brief description.' },
      { p: 'In the next part we will go through each and every artifact in detail: its attributes, and exactly how you can get it, step by step.' },
    ] },
    later('04', 'stele', 'Stoneheart Sword Stele', '★★★★★  5-STAR', 'Troop HP (all troops)', 'Dec 7 - Dec 13', 'ONGOING',
      'The first 5-star piece. Its bonus applies to ALL troop types (Troop HP), so it is worth more than a single-troop piece: +20% at Lv.0, +60% at Lv.3.'),
    later('06', 'crest', 'Frostweave Crest', '★★★  3-STAR', 'Cavalry HP', 'Dec 9 - Dec 11', 'ONGOING',
      'The Cavalry HP piece. It comes from a team (rally) event, so it is the one that most depends on your alliance.', 'icebound/banner2'),
    later('07', 'fang', 'Hound’s Fang', '★★★  3-STAR', 'Cavalry DEF', 'Dec 14 - Dec 16', 'LOCKED (starts Dec 14)',
      'The Cavalry defence piece. With the Cloak and the Frostweave Crest it completes the Cavalry group.', 'icebound/banner2'),
    later('08', 'amber', 'Covenant Amber', '★★★  3-STAR', 'Infantry HP', 'Dec 17 - Dec 19', 'LOCKED (starts Dec 17)',
      'The Infantry HP piece. It completes the Infantry group together with the Astrolabe and the Prism.', 'icebound/banner2'),
    later('09', 'breath', 'White Dragon’s Breath', '★★★★★  5-STAR', 'Troop DEF (all troops)', 'Dec 18 - Dec 20', 'LOCKED (starts Dec 18)',
      'The second 5-star piece. Its bonus applies to ALL troop types (Troop DEF): +20% at Lv.0, +60% at Lv.3.'),
    { heading: 'Event: Christmas Carnival', points: [], blocks: [
      { label: 'Dec 21 00:00 - Dec 28 00:00 UTC  |  gives THREE artifacts' },
      { img: 'icebound/carnival', caption: 'Frost Secrets: Christmas Carnival (locked at the time of the screenshot).', aspect: EVENT },
      { h: 'Rewards' },
      { ul: ['Crown of Frost (red star, top tier)', 'Oathbreaker’s Astrolabe (4-star)', 'Icebreaker Pickaxe (3-star)', 'All three have the same window: Dec 21 - Dec 27.'] },
    ] },
    later('10', 'pickaxe', 'Icebreaker Pickaxe', '★★★  3-STAR', 'Archer DEF', 'Dec 21 - Dec 27', 'LOCKED (starts Dec 21)',
      'The Archer defence piece. It finishes the Archer group (ATK, DEF and HP).', 'icebound/banner3'),
    later('11', 'astrolabe', 'Oathbreaker’s Astrolabe', '★★★★  4-STAR', 'Infantry ATK', 'Dec 21 - Dec 27', 'LOCKED (starts Dec 21)',
      'The Infantry attack piece. It finishes the Infantry group (ATK, DEF and HP).'),
    later('12', 'crown', 'Crown of Frost', '★ (red)  TOP TIER (RED STAR)', 'Troop ATK (all troops)', 'Dec 21 - Dec 27', 'LOCKED (starts Dec 21)',
      'The top-tier piece and the centre of the Court. 200,000 power at Lv.0 (40 times a 3-star piece) and +40% Troop ATK at Lv.0, which becomes +120% at Lv.3.'),
    { heading: 'All 12 at a Glance', points: [], blocks: [
      { label: 'Quick-reference table' },
      { table: [
        ['#', 'Artifact', 'Stars', 'Power', 'Lv.0 > Lv.3', 'Window', 'Event'],
        ['1', 'Raven’s Ring', '★★★★', '10,000', 'Archer ATK +10% > +30%', 'Dec 1 - 3', 'Snowbrew Journey'],
        ['2', 'Lakelight Prism', '★★★', '5,000', 'Infantry DEF +5% > +15%', 'Dec 3 - 5', 'Gingerbread Secret Recipe'],
        ['3', 'Ranger’s Snowboots', '★★★', '5,000', 'Archer HP +5% > +15%', 'Dec 4 - 6', 'Arcane Puzzle'],
        ['4', 'Stoneheart Sword Stele', '★★★★★', '20,000', 'Troop HP +20% > +60%', 'Dec 7 - 13', 'Top Up Rewards'],
        ['5', 'Lakeveil Cloak', '★★★★', '10,000', 'Cavalry ATK +10% > +30%*', 'Dec 7 - 20', 'Evernight Frost Crown'],
        ['6', 'Frostweave Crest', '★★★', '5,000', 'Cavalry HP +5% > +15%', 'Dec 9 - 11', 'Rally to the Snow Realm'],
        ['7', 'Hound’s Fang', '★★★', '5,000', 'Cavalry DEF +5% > +15%', 'Dec 14 - 16', 'Oath of Frost'],
        ['8', 'Covenant Amber', '★★★', '5,000', 'Infantry HP +5% > +15%', 'Dec 17 - 19', 'Astrology'],
        ['9', 'White Dragon’s Breath', '★★★★★', '20,000', 'Troop DEF +20% > +60%', 'Dec 18 - 20', 'Snow Mountain Legend Lunar Phase'],
        ['10', 'Icebreaker Pickaxe', '★★★', '5,000', 'Archer DEF +5% > +15%', 'Dec 21 - 27', 'Christmas Carnival'],
        ['11', 'Oathbreaker’s Astrolabe', '★★★★', '10,000', 'Infantry ATK +10% > +30%', 'Dec 21 - 27', 'Christmas Carnival'],
        ['12', 'Crown of Frost', '★ (red)', '200,000', 'Troop ATK +40% > +120%', 'Dec 21 - 27', 'Christmas Carnival'],
      ] },
      { p: '* Lakeveil Cloak Lv.3 was not shown in the screenshots; +30% is the pattern of the other 4-star pieces.' },
      { p: 'Totals: 300,000 power at Lv.0. Troop ATK / DEF / HP +25% each from the Lv.0 collection, +75% each at Lv.3.' },
    ] },
    { heading: 'What Comes Next', points: [], blocks: [
      { label: 'Part 2 and my notes' },
      { banner: 'icebound/banner4' },
      { p: 'Part 2 will go through every artifact and every event, step by step: what to do, what to spend, and which ones are worth the most effort. Part 1 only shows what exists and when.' },
      { h: 'Part 2 will answer' },
      { ul: [
        'How do I get each of the 12 artifacts?',
        'How does an artifact go from Lv.0 to Lv.3?',
        'What do the Top Up tiers cost in real money?',
        'How does the Christmas Carnival ball game work?',
        'What are the last-day tips for each window?',
      ] },
      { note: 'I’m sorry I wasn’t able to provide this guide while the three events were still running due to some personal reasons. However, I’ll try my best to prepare a guide explaining how you can obtain these items easily, whether they are worth investing in, and other useful tips. I’ll try to make it available as soon as possible. Thank you for your patience!', title: 'My notes' },
    ] },
  ],
};
