import type { Guide } from '@/types/game';

/** Community guide by Bestsmoky, reproduced with credit. Text follows the original document. */
export const monsterDenGuide: Guide = {
  id: "monster-den-rallies-bestsmoky",
  title: "Monster Den Rallies",
  summary: "Reduce Wounded Soldiers in Monster Den Rallies · By Bestsmoky",
  doc: {
    kicker: "Quick Tip",
    subtitle: "Quick Tip: Reduce Wounded Soldiers in Monster Den Rallies",
    tagline: "Solo when you can, skip catapults, and send your best march with heroes. Written by Bestsmoky",
    author: 'Bestsmoky',
    updated: '16 December 2026',
    footer: 'Community guide written by Bestsmoky, reproduced with credit.',
  },
  sections: [
    { heading: "Quick Tip: Reduce Wounded Soldiers in Monster Den Rallies", points: [], blocks: [
      { p: "The best way to clear Monster Dens is by soloing them. When you can defeat a den on your own, you'll usually take the fewest wounded troops and won't have to rely on anyone else." },
      { p: "However, everyone reaches a point where they need alliance help to clear higher-level Monster Dens. If that's you, there are a few simple tricks that can reduce wounded troops and improve your rally success." },
      { h: "Never send Catapults" },
      { p: "This is the main takeaway for you. Never send catapults to the den rallies." },
    ] },
    { heading: "Send your strongest heros", points: [], blocks: [
      { p: "One of the most effective strategies is to send your highest tier troops" },
      { p: "For example:" },
      { p: "If you're an archer and can solo a 35 and your mate is a cav and can solo a 36. Together you both can duo a 37." },
      { p: "There is no need to specifically have your mate match your archer troops. The damage is based off his stats and his cav stats will be higher than his archer stats. The rally to the den is not a super rally where the leaders stats are applied to everyone" },
      { p: "Send your best march with your heroes. For example if you main cav but the leader is archer. Just send your best cav march." },
    ] },
    { heading: "Don't Forget Your Heroes", points: [], blocks: [
      { p: "From my own testing, I've consistently had better results by sending heroes along with my march." },
      { p: "This should be because the heroes add to your stats and this helps contribute to den damage." },
      { p: "Although the game doesn't fully explain how rally bonuses are calculated, heroes provide troop buffs in normal PvE combat, and many players continue to include them when sending full marches to Monster Dens." },
      { p: "If you are significantly weaker than the rally leader, it is better to save team morale when fighting the monster den and just send one troop unit." },
    ] },
    { heading: "Coordinate With Your Alliance", points: [], blocks: [
      { p: "If your alliance is helping someone clear a difficult Monster Den, try to coordinate beforehand." },
      { p: "Instead of everyone sending random troop types, have everyone match the rally leader's primary troop type whenever possible." },
      { p: "This keeps your rallies more consistent and often produces better results, especially on higher-level dens where every bit of damage matters." },
    ] },
    { heading: "Learn From Your Battle Reports", points: [], blocks: [
      { p: "One of the best ways to improve is by comparing battle reports." },
      { p: "If you have screenshots from different rallies, compare:" },
      { ul: ["Damage dealt", "Number of wounded troops", "Troop composition", "Hero lineup"] },
      { p: "Small changes to your march can sometimes make a noticeable difference. Don't be afraid to experiment until you find what works best for your account." },
    ] },
    { heading: "Quick Tips", points: [], blocks: [
      { ul: ["Solo Monster Dens whenever possible.", "If you need alliance help, ask for a duo and send your best march", "Bring your heroes when sending a full helping march.", "Compare battle reports to see which combinations perform best.", "Work with your alliance to standardize rally joins for more consistent results.", "If you are ever in doubt, send 1 troop"] },
      { p: "Every alliance develops its own rally strategy, but matching the rally leader's troop type is one of the most consistently recommended practices in the community. Combined with a strong hero lineup and good coordination, it can help your alliance clear tougher Monster Dens while keeping wounded troops to a minimum." },
    ] },
  ],
};
