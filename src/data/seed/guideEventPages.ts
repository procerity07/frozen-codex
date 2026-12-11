import type { Guide } from '@/types/game';

/** Community guide by K302 [EGM] XA (Discord: simpleark), reproduced with credit. Text and pictures follow the original document. */
export const eventPagesGuide: Guide = {
  id: 'event-pages-xa',
  title: 'How Event Pages Work',
  summary: 'One guide for every event: the 7 pages that keep coming back · By K302 [EGM] XA (Discord: simpleark)',
  doc: {
    kicker: 'Beginner Player Guide',
    subtitle: 'One Guide for Every Event',
    tagline: 'Learn it once, use it in every event. Prepared by K302 [EGM] XA · Discord: simpleark',
    author: 'K302 [EGM] XA',
    updated: '11 December 2026',
    footer: 'Community guide prepared by K302 [EGM] XA (Discord: simpleark), reproduced with credit. If you have any questions or doubts, you can message the author on Discord or in game without hesitation.',
  },
  sections: [
    { heading: 'Introduction', points: [], blocks: [
      { label: 'Puzzles & Chaos – Frozen Castle | Beginner guide | Learn it once, use it in every event' },
      { p: 'Many events in Puzzles & Chaos look different on the outside, but the pages inside are the same. Only the name, the pictures and the rewards change.' },
      { p: 'The Thanksgiving event (Season of Gratitude Blessings) is a good example: it had 7 tabs, and the same kind of tabs come back in other events with a new theme.' },
      { p: 'If you understand these 7 pages once, you can read any new event in a few minutes and decide fast what is worth your time and your vouchers.' },
      { note: 'All costs in this guide are written in vouchers, because real-money prices are different in each country. Server time is UTC. For example, 00:00 UTC is 4:00 AM in UAE.' },
    ] },
    { heading: 'The 7 pages that come back again and again', points: [], blocks: [
      { table: [
        ['Page', 'What it is', 'What stays the same', 'What changes'],
        ['Points track + Daily Quests', 'You collect event points and claim rewards by level', 'Free column and locked Pass columns, Claim All button', 'Name, point steps, rewards, Pass price'],
        ['Dice board', 'You throw dice and walk on a board', 'Dice cost, progress bar, tile types', 'Board picture, reward amounts'],
        ['Points ranking event', 'You collect the item of the day to get points', 'Daily rank, total rank, step rewards', 'The item of the day, the point steps'],
        ['Limited offer packs', 'Special packs for a short time', 'Each pack can be bought a limited number of times', 'Pack names and contents'],
        ['Top-up progress', 'A bar that fills when you top up diamonds', 'Reward steps and a big castle skin prize', 'The skin, the step numbers'],
        ['Event shop', 'You spend event currency on items', 'Lower items are the same', 'Top items (skins, ambience)'],
        ['Puzzle', 'Quest pieces and chests', 'Lines and columns give chests, grand reward', 'Picture and some quests'],
      ] },
      { img: 'eventpages/pic1', caption: 'Picture 1: Left = the event icon on the castle with its timer. Right = the event page. 1 = your points, 2 = Pass price, 3 = Harvest Festival and Daily Quest tabs, 4 = the tabs at the top.', aspect: 1261 / 1348 },
    ] },
    { heading: 'Quick check for any new event (5 minutes)', points: [], blocks: [
      { ol: [
        'Check the end time. Tap the event icon on your castle. The timer shows how long is left.',
        'Open every tab one by one. Do not buy anything yet.',
        'Tap items. Tapping an item shows its name, what it does, and how many points it gives. This is the fastest way to learn.',
        'Decide your goal. Free rewards only, more dice, a castle skin, or a high rank. Different goals need different spending.',
        'Do the free tasks every day. Log in, Alliance Help and other daily quests are easy points.',
      ] },
    ] },
    { heading: 'Page 1: Points track and Daily Quests', points: [], blocks: [
      { p: 'You do small tasks (log in, use speedups, help your alliance) and get event points.' },
      { ul: ['Points open levels on a track.', 'Everyone can use the free column.', 'The other columns are locked until you buy the Pass.'] },
      { p: 'In the Thanksgiving event, the Passes cost 499 vouchers and 1,999 vouchers. The pop-up shows what you get for all levels and for your current level.' },
      { p: 'In my opinion the 499 voucher Pass is cheap and worth it, because it gives many dice for a small price.' },
      { p: 'Some tracks also have an Infinite Chest that you can claim again and again after a number of points.' },
    ] },
    { heading: 'Page 2: The dice board', points: [], blocks: [
      { p: 'Dice are the key of this page. One throw uses 1 dice. Each throw fills a progress bar, and a full bar gives a chest. After you claim, the next target is bigger.' },
      { p: 'The board has 3 kinds of tiles: Treasure tiles (event currency), Item tiles (they level up when you land on them) and Event tiles (a random good or bad event, like moving back a few steps). A special Magic Dice may exist: it lets you choose the number you walk. Tap any tile to see the full list of rewards.' },
      { note: 'Use the Skip box to skip the animation. It saves a lot of time.', title: 'Tip' },
      { h: 'Where do dice come from?' },
      { p: 'Tap the + button near the dice count. The list shows all places: the event track, the puzzle, special packs and normal packs. If you have time, free dice come from quests. If you do not have time, packs are the fast way.' },
      { img: 'eventpages/pic2', caption: 'Picture 2: A dice board. 1 = dice count, 2 = Redeem (shop), 3 = progress bar, 4 = Throw 1 time, 5 = Throw 10 times, 6 = Magic Dice button.', aspect: 639 / 1400 },
    ] },
    { heading: 'Page 3: Points ranking event', points: [], blocks: [
      { p: 'Here you get points by collecting the item of the day, for example Energy Stones or Lucky Star Coins. The item changes every day. Tap an item to see how many points it gives.' },
      { p: 'You will see 3 parts:' },
      { ul: ['Phase Pts (reward steps)', 'Phase Rank (daily rank)', 'Total Rank (the whole event)'] },
      { p: 'You need a minimum number of points to get rank rewards (in the Thanksgiving event: 100,000 for the daily rank and 1,000,000 for the total rank).' },
      { note: 'Join only if you already own a lot of the needed items. High ranks are very hard because many realms compete. If you are not sure, skip it.', title: 'Advice' },
      { note: 'In the Thanksgiving event the daily ranking ended at 23:30 UTC, which is 30 minutes before the daily reset. Points after that do not count. Check the end time of every ranking event, and do not wait for the last minute.', title: 'Watch the time' },
      { img: 'eventpages/pic3', caption: 'Picture 3: A points ranking event. 1 = your points and steps, 2 = How to Earn Points (tap items to see points), 3 = reward steps.', aspect: 1400 / 1044 },
    ] },
    { heading: 'Page 4: Limited offer packs and vouchers', points: [], blocks: [
      { ul: [
        'Vouchers are bought with real money.',
        'The normal voucher packs are 99, 499, 999, 1,499, 1,999, 4,999 and 9,999 vouchers.',
        'Limited offers are packs with many items for a short time.',
        'The big percent sign (for example 3900%) is the game’s own deal label.',
        'Always read what is inside before you buy, and check the pack timer.',
        'The smallest pack is 99 vouchers, and some packs give 1,000 diamonds at once. You can compare them in the shop.',
      ] },
      { img: 'eventpages/pic4', caption: 'Picture 4: Left = limited offer packs (1 and 2 are two different packs). Middle = on the home page, tap your diamonds to enter the shop. Right = shop offers.', aspect: 1400 / 1017 },
    ] },
    { heading: 'Page 5: Top-up progress', points: [], blocks: [
      { ul: [
        'When you top up and get diamonds, a bar goes up.',
        'At each step you get a chest and golden items.',
        'The last big step gives a castle skin.',
        'In my opinion, going up to about 300,000 – 600,000 diamonds is fair.',
        'Above that you need a lot of real money, so be careful.',
      ] },
      { img: 'eventpages/pic5', caption: 'Picture 5: Top-up progress. 1 = the castle skin prize, 2 = Total Top Up, 3 = Top Up Now button, 4 = reward steps.', aspect: 640 / 1400 },
    ] },
    { heading: 'Page 6: The event shop', points: [], blocks: [
      { ul: [
        'You spend event currency here (in the Thanksgiving event it was Maple Syrup).',
        'The top items change in every event: castle skins, castle ambience and hero skin shards.',
        'The lower items stay the same: scrolls, chests, upgrade items and dice.',
        'Each item shows how much you have and how much you need.',
        'Tap an item to read its effect before you spend.',
      ] },
      { img: 'eventpages/pic6', caption: 'Picture 6: Left = the top items (these change in every event). Right = the lower items (these stay the same).', aspect: 1168 / 1298 },
    ] },
    { heading: 'Page 7: The puzzle', points: [], blocks: [
      { ul: [
        'The puzzle has many pieces and each piece is a quest.',
        'Finish all quests in one line to open its chest.',
        'Finish all quests in one column to open its chest too.',
        'Finish everything for the grand reward.',
        'Chests can give dice, speedups and resources.',
        'Most quests are free.',
        'Some need packs, so check them with a tap before you start.',
        'You can finish the pack quests with about 200 vouchers at most.',
      ] },
      { p: 'Pack quests can also be finished with packs from the limited offer page, so do not buy the same kind of pack twice.' },
      { img: 'eventpages/pic7', caption: 'Picture 7: The puzzle. 1 = the pieces (tap one to see its quest), 2 = right chests (lines), 3 = bottom chests (columns), 4 = grand reward. Right picture = what one chest gives.', aspect: 1168 / 1298 },
    ] },
    { heading: 'Simple spending rules', points: [], blocks: [
      { ul: [
        'Spend only what you want to. Everything is optional.',
        'Check the end time first.',
        'Read the pop-up of every Pass and pack.',
        'If you want dice and have little money, the 499 voucher Pass is the best start.',
        'If you have no time, packs are faster than quests.',
        'Do not chase a top rank unless you are ready for it.',
      ] },
    ] },
    { heading: 'Common mistakes', points: [], blocks: [
      { ul: [
        'Buying before reading the pop-up.',
        'Forgetting the daily free quests.',
        'Forgetting to throw your dice before the event ends.',
        'Waiting too long: the same event does not stay forever, but a new event with the same pages comes again.',
      ] },
      { note: 'If you have any questions or doubts, you can message me on Discord (simpleark) or in game without hesitation.' },
    ] },
  ],
};
