import type { Guide } from '@/types/game';

/** Community guide by Bestsmoky, reproduced with credit. Text follows the original document. */
export const farmAccountGuide: Guide = {
  id: 'farm-account-bestsmoky',
  title: 'Farm Account Speedups',
  summary: 'Maximize Training Speedups for Ace Lord Phases · By Bestsmoky',
  doc: {
    kicker: 'Event Player Guide',
    subtitle: 'Farm Account Guide: Maximize Training Speedups for Ace Lord Phases',
    tagline: 'Train just above the speedup tier below, then use the bigger speedup. Written by Bestsmoky',
    author: 'Bestsmoky',
    updated: '16 December 2026',
    footer: 'Community guide written by Bestsmoky, reproduced with credit.',
  },
  sections: [
    { heading: 'Farm Account Guide: Maximize Training Speedups for Ace Lord Phases', points: [], blocks: [
      { p: 'If you have a farm account, you know you are swimming in speed ups.' },
      { p: 'Well with about 5 minutes of effort you can use these speed ups to unlock phases in the ace week during tuesday and sunday’s development day.' },
      { p: 'There is a little trick you can do to maximize the reward and minimize the amount of rss you need to spend for training.' },
      { p: 'This will allow you to earn 100k event points and claim the juicy large rss box' },
      { p: 'The trick is to set your troop training time just below the speedup you want to use. By doing this, you can get the full value of a larger speedup while spending only a small amount of RSS to train the troops.' },
      { img: 'farmaccount/pic1', caption: 'Training set to 1h 1m: the 3-hour speedup is offered.', aspect: 900 / 1948 },
      { img: 'farmaccount/pic2', caption: 'After the 3-hour speedups run out, the 8-hour, 15-hour and 24-hour ones are offered.', aspect: 900 / 1948 },
      { p: '*Set to just above 1h time gives option to use 3h. After using all of 3h it will auto let you use 8h.' },
    ] },
    { heading: '1. The Basic Strategy', points: [], blocks: [
      { p: 'Normally, you might train troops for 3 hours and then use a 3-hour speedup to finish the training.' },
      { p: 'However, this is not the most efficient way to use your resources.' },
      { p: 'Instead, set your training time to one speedup option below the speedup you intend to use, then add a little extra time.' },
      { p: 'For example:' },
      { ul: ['Instead of training troops for 3 hours and using a 3-hour speedup, train troops for 1 hour and 10 seconds.', 'The game will allow you to use a 3-hour speedup to complete the training.'] },
      { p: 'You are still using the 3-hour speedup, but you only had to spend enough RSS to train troops for approximately 1 hour.' },
      { p: 'This allows you to maximize the amount of speedup time used for the least amount of RSS.' },
    ] },
    { heading: '2. Work Your Way Through the Speedup Tiers', points: [], blocks: [
      { p: 'The same strategy applies to the larger training speedups.' },
      { p: 'Start by using your 3-hour speedups. Once those are all exhausted, the game automatically moves to the next available speedup option.' },
      { p: 'The progression is:' },
      { ul: ['3-hour speedups', '8-hour speedups', '15-hour speedups', '24-hour speedups'] },
      { p: 'As you move through each tier, you don\'t even need to adjust your normal setting of 1h and 10 seconds of troop training time.' },
      { p: 'The important part is to avoid training troops for the full duration of the speedup you are about to use. You want to spend as little RSS as possible while still consuming the larger speedup.' },
    ] },
    { heading: '3. Why This Works So Well on Farm Accounts', points: [], blocks: [
      { p: 'Farm accounts are swimming in speed ups. Buildings or research do take significant rss. Training T1 is cheap.' },
      { p: 'This strategy is particularly effective because:' },
      { ul: ['You can complete training phases on Tuesday and Sunday.', 'You consume speedups that might otherwise sit unused in your bag.', 'You spend significantly less RSS than you would by training troops for the full speedup duration.', 'You earn Ace of Empire rewards, including RSS boxes, at relatively low resource cost.'] },
      { p: 'Essentially, you are converting speedups into event points while minimizing the amount of RSS required to do so.' },
    ] },
    { heading: '4. How to Use This During Ace of Empire', points: [], blocks: [
      { p: 'I recommend saving your training speedups specifically for the Tuesday and Sunday training phases.' },
      { p: 'During the event:' },
      { ul: ['Activate Cost down', 'Start by setting T1 troop training just above the duration of the speedup tier below the one you want to consume.', 'Use the larger speedup to finish the training.', 'Continue until you have exhausted that speedup tier.', 'Keep training setting locked and let the game move to the next available speedup duration.', 'Continue until you complete 120k points for the event phases'] },
      { p: 'This lets you progress through the phases quickly without needing to spend a large amount of RSS on troop training.' },
    ] },
    { heading: 'Final Takeaway', points: [], blocks: [
      { p: 'For farm accounts, this is one of the easiest ways to complete the Tuesday and Sunday training phases of Ace of Empire without spending excessive RSS.' },
      { p: 'The trick is simple: train just above the previous speedup tier, then use the larger speedup. Start with your 3-hour speedups, then move through the 8-hour, 15-hour, and 24-hour options as the game automatically selects them.' },
      { p: 'You can complete your Ace phases quickly, use up saved training speedups, and collect RSS boxes for relatively little resource cost.' },
    ] },
  ],
};
