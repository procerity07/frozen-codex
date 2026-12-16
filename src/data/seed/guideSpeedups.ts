import type { Guide } from '@/types/game';

/** Community guide by Bestsmoky, reproduced with credit. Text follows the original document. */
export const speedupsGuide: Guide = {
  id: 'speedups-bestsmoky',
  title: 'Speedups',
  summary: 'The Best Ways to Stockpile Speedups · By Bestsmoky',
  doc: {
    kicker: 'Progression Player Guide',
    subtitle: 'Speedup Guide: The Best Ways to Stockpile Speedups',
    tagline: 'Trial Turret, the Black Market, Glory Codex into Astronomy Tomes and comparing offers. Written by Bestsmoky',
    author: 'Bestsmoky',
    updated: '16 December 2026',
    footer: 'Community guide written by Bestsmoky, reproduced with credit.',
  },
  sections: [
    { heading: 'Speedup Guide: The Best Ways to Stockpile Speedups', points: [], blocks: [
      { p: 'As you progress into the mid game and unlocking combat 2 or formations research, you will start noticing that speedups become a bigger problem than RSS. Early on, you might struggle to keep enough resources for building, research, and troop training. But eventually, RSS becomes easier to maintain while speedups become the limiting factor for your progression.' },
      { p: 'Whether you\'re trying to push your castle, finish research, or keep up with events, having a large supply of speedups makes a big difference.' },
      { p: 'The good news is that there are several ways to build up your speedup inventory without directly purchasing speedups. Some of the best methods involve Trial Turret, the Black Market, and converting Glory Codex into Astronomy Tomes.' },
    ] },
    { heading: '1. Free Speedups: Trial Turret', points: [], blocks: [
      { p: 'One of the best free sources of speedups is Trial Turret.' },
      { p: '100h of speed ups for 1200 currency.' },
    ] },
    { heading: '2. Convert Glory Codex Into Astronomy Tomes', points: [], blocks: [
      { p: 'You can get these tome choice chests from participating in CoL and obtaining personal 12k points.' },
      { p: 'At first glance it seems like you should just select the speed ups from the chest.' },
      { p: 'However you should be selecting the Glory Codex and then salvaging them into Astronomy Tomes and then salvaging those tomes into speedups.' },
      { p: 'The conversion process is:' },
      { ul: ['Obtain Glory Codex.', 'Salvage the codex into Astronomy Tomes.', 'Salvage the Astronomy Tomes into speedups.'] },
      { p: 'This method can provide significantly more speedup hours than choosing the speedups directly.' },
    ] },
    { heading: '3. Use the Black Market Every 3 Hours', points: [], blocks: [
      { p: 'The Black Market is another easy way to turn excess RSS into speedups.' },
      { p: 'You can refresh or check the Black Market every 3 hours to look for opportunities to trade resources for speedups.' },
    ] },
    { heading: 'Now we Start talking money', points: [], blocks: [
      { h: '4. Buying Speedups Directly vs. Buying Codex' },
      { p: 'If you normally purchase speedups, the standard offer is approximately $5 for 200 hours of speedups.' },
      { p: 'However, before buying that offer, you should compare it against the value of purchasing codex or tome choice chests and salvaging those codex into speeds.' },
      { p: 'In many cases, converting codex into Astronomy Tomes and then into speedups gives you substantially more hours for your money.' },
      { p: 'Here are two offers worth considering:' },
      { table: [
        ['Offer', 'Cost', 'Speedup value after salvaging'],
        ['Weekly Codex pass', '$20', '~3,500 hours'],
        ['Weekly chest', '$10', '~800 hours'],
        ['Direct speedup offer', '$5', '200 hours'],
      ] },
      { h: 'Weekly Codex Offer — $20' },
      { p: 'This is one of the best options if your goal is to obtain a large amount of speedups.' },
      { p: 'If you purchase the weekly codex offer and salvage all the tomes, you can get approximately 3,500 hours of speedups.' },
      { p: 'That is equivalent to roughly 145 days of speedups.' },
      { p: 'For comparison, purchasing direct speedup offers at $5 for 200 hours would require $87.50 to obtain the same 3,500 hours.' },
      { h: 'Weekly Chest — $10' },
      { p: 'Another option is the weekly chest, which provides 320 Astronomy Tomes.' },
      { p: 'If you salvage all 320 tomes into speedups, you can obtain approximately 800 hours of speedups for $10.' },
      { p: 'Compare that with the direct speedup offer: $10 would normally get you only 400 hours.' },
      { p: 'That means the weekly chest provides about twice as many speedup hours for the same amount of money.' },
    ] },
    { heading: '5. How I Recommend Prioritizing Speedups', points: [], blocks: [
      { p: 'If you\'re trying to build up your speedup inventory, I would approach it in this order:' },
      { ul: [
        'Collect free speedups: Take advantage of Trial Turret and other free rewards.',
        'Check the Black Market: Every 3 hours, look for opportunities to trade excess RSS for speedups.',
        'Salvage codex and tome rewards: Check your progress for pushing castle before using them for speeds',
        'Compare weekly offers: The $20 weekly codex offer and $10 weekly chest can provide significantly more speedup hours than direct purchases.',
        'Avoid buying direct speedups without comparing: The standard $5 offer for 200 hours is convenient, but it may not be the best value.',
      ] },
      { p: 'The biggest thing to remember is that you should evaluate offers based on the total speedup hours you receive, not just the number of items in the package.' },
    ] },
    { heading: 'Final Takeaway', points: [], blocks: [
      { p: 'As you reach the mid game, speedups often become a bigger obstacle to progression than RSS. Instead of constantly purchasing direct speedup packs, look for ways to convert resources and rewards into speedups.' },
      { p: 'Trial Turret and the Black Market are two of the best free methods. For spending, converting Glory Codex into Astronomy Tomes and then salvaging those tomes into speedups can provide much better value than buying speedups directly.' },
      { p: 'The $20 weekly codex offer can provide approximately 3,500 hours of speedups, while the $10 weekly chest can provide around 800 hours. Both are significantly better value than the standard $5 offer for 200 hours.' },
      { note: 'Bottom line: If your main goal is speedup hours, salvaging codex and tomes will usually give you more value than directly purchasing speedups.' },
    ] },
  ],
};
