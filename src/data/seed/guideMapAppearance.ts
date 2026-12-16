import type { Guide } from '@/types/game';

/** Community guide by Bestsmoky, reproduced with credit. Text and pictures follow the original document. */
export const mapAppearanceGuide: Guide = {
  id: 'map-appearance-bestsmoky',
  title: 'Map Appearance',
  summary: 'Collecting Blue Stars & Permanent Boosts · By Bestsmoky',
  doc: {
    kicker: 'Collection Player Guide',
    subtitle: 'Map Appearance Guide: Collecting Blue Stars & Permanent Boosts',
    tagline: 'What blue stars are, how to get them, what they cost and the hidden 300-star achievement. Written by Bestsmoky',
    author: 'Bestsmoky',
    updated: '16 December 2026',
    footer: 'Community guide written by Bestsmoky, reproduced with credit.',
  },
  sections: [
    { heading: 'Map Appearance Guide: Collecting Blue Stars & Permanent Boosts', points: [], blocks: [
      { p: 'Map Appearance is one of those collectible progression systems in Puzzles & Chaos that can be easy to overlook, especially if you\'re focused on heroes, castle upgrades, or troop development. These blue stars represent your collection of cosmetic appearances, but they also provide stat bonuses as you accumulate them.' },
      { p: 'The system rewards collecting appearances across nameplates, marches, ambiances, trails, and castles. While some appearances are purely cosmetic, collecting them contributes toward your Map Appearance progression, which provides increasingly valuable bonuses.' },
      { img: 'mapappearance/pic1', caption: 'Average Joe on the left.', aspect: 828 / 1187 },
      { img: 'mapappearance/pic2', caption: 'K63 DAW RakRak on the right.', aspect: 828 / 1208 },
    ] },
    { heading: '1. What Are Map Appearance Stars?', points: [], blocks: [
      { p: 'Map Appearance stars, commonly referred to as blue stars, are earned by collecting different cosmetic items throughout the game. These include:' },
      { ul: ['Nameplates', 'March appearances', 'Ambiances', 'Trails', 'Castle skins'] },
      { p: 'Each appearance contributes stars toward your total Map Appearance progression. As you collect more stars, you unlock additional stat bonuses that benefit your account.' },
      { p: 'Every 10 stars you collect provides a small boost, but the bigger milestones are every 50 stars. These milestone checkpoints provide more important boosts, including:' },
      { ul: ['Troop capacity', 'Hero match-3 attributes', 'Troop damage increases'] },
      { p: 'This is what makes Map Appearance more than just a cosmetic collection. Over time, these bonuses contribute directly toward your overall combat progression.' },
    ] },
    { heading: '2. How to Obtain Map Appearance Stars', points: [], blocks: [
      { p: 'There are several ways to obtain blue stars, but most of them come from limited-time events, special rewards, and spending.' },
      { h: 'Holiday Events' },
      { p: 'Usually just logging in can get you a star or two during these 7 day events.' },
      { h: 'Arcane Puzzle' },
      { p: 'Sweat mahjong like Prism or spend a couple of bucks on some withdraws' },
      { h: 'Save Event Tokens' },
      { p: 'One of the better strategies is to save currencies from recurring events instead of spending them immediately.' },
      { p: 'Some of the events worth planning around include:' },
      { ul: ['Soulfice', 'Dwarf Treasure', 'AP / Stamina events'] },
    ] },
    { heading: '3. How Much Does It Cost to Collect Stars?', points: [], blocks: [
      { p: 'For players who are spending, Map Appearance can become an expensive collection system. Just ask RakRak.' },
      { p: 'In a typical 3-day or 7-day event, it can take approximately 16,000 event points to unlock around 8–10 appearance stars, depending on the event and its reward structure.' },
      { p: 'For a spender, reaching that level of progression can generally cost around $500.' },
    ] },
    { heading: '4. The Hidden Achievement: 300 Permanent Stars', points: [], blocks: [
      { p: 'There is a hidden achievement associated with collecting 300 Map Appearance stars, which corresponds to reaching Map Appearance level 30.' },
      { p: 'This is something worth knowing if you\'re working toward long-term collection goals.' },
      { p: 'However, there is an important distinction between permanent appearances and temporary appearances.' },
      { p: 'Certain temporary skins can increase your total blue stars while they are active. This can temporarily boost your Map Appearance level and allow you to benefit from the additional progression while the skin is equipped or active.' },
      { p: 'But these temporary stars do not count toward the hidden 300-star achievement.' },
      { h: 'Temporary Stars vs. Permanent Stars' },
      { p: 'For example, The Apex Arena provides a castle skin that lasts for a few days and contributes 6 Map Appearance stars.' },
      { p: 'While that skin is active, you can receive a temporary +6 blue stars toward your Map Appearance total. This can increase your displayed progression and temporarily help you reach a higher star milestone.' },
      { p: 'However, once the skin expires, those 6 stars are removed from your total.' },
      { p: 'The hidden achievement requires 300 permanent stars, meaning temporary appearances cannot be used to complete the achievement.' },
      { p: 'If you\'re working toward level 30 and the hidden achievement, make sure you are tracking your permanent appearances rather than relying on temporary skins to inflate your total.' },
    ] },
    { heading: '5. My Recommended Strategy', points: [], blocks: [
      { p: 'If you\'re looking to increase your Map Appearance stars without spending excessively, I recommend the following:' },
      { ul: [
        'Take advantage of holiday events: These are some of your best opportunities to collect appearances.',
        'Sweat Arcane Puzzle: A withdrawal pack could get you to level 16',
        'Save event currencies: Soulfice, Dwarf Treasure, and AP / Stamina events can provide opportunities to obtain appearances.',
        'Track permanent stars: If you\'re targeting the hidden 300-star achievement, temporary appearances won\'t count toward the requirement.',
      ] },
    ] },
  ],
};
