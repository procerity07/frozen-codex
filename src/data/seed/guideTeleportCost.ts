import type { Guide } from '@/types/game';

/** Global Teleport cost for migration, from the in-game Immigration Cost Rules screen (player screenshot, 20 Dec 2026). */
const BASE: [number, number][] = [[18, 1], [19, 1], [20, 1], [21, 2], [22, 2], [23, 4], [24, 4], [25, 5], [26, 6], [27, 8], [28, 10], [29, 12], [30, 15], [31, 20], [32, 25], [33, 30], [34, 35], [35, 40], [36, 45], [37, 50], [38, 55], [39, 60], [40, 70]];
const EXTRA: [string, number][] = [['1', 100], ['2–3', 60], ['4–5', 40], ['6–10', 20]];
const withExtra = (n: number, pct: number) => String(Math.ceil(n * (1 + pct / 100)));

export const teleportCostGuide: Guide = {
  id: 'global-teleport-cost',
  title: 'Migration: Global Teleport Cost',
  summary: 'How many Global Teleports you need to change realm, by Citadel level and Power rank · Frozen Codex',
  doc: {
    kicker: 'Realm Player Guide',
    subtitle: 'Global Teleport Cost for Migration',
    tagline: 'Base Cost by Citadel Level, the Top 10 Power Increase & Saving Alliance Coins',
    author: 'Frozen Codex',
    updated: '20 December 2026',
    footer: 'Written for Frozen Codex from the in-game Immigration Cost Rules screen. Always check the cost shown in the game before you move.',
  },
  sections: [
    { heading: 'How the Cost Works', points: [], blocks: [
      { p: 'Moving your castle to another realm uses Global Teleports. How many you need depends on two things:' },
      { ol: ['Your Citadel level sets the base cost.', 'If your highest recorded Power would put you in the top 10 of the target realm, extra Global Teleports are added on top.'] },
      { p: 'The game shows these rules on the Immigration Cost Rules screen when you look at a realm to move to.' },
    ] },
    { heading: 'Base Cost by Citadel Level', points: [], blocks: [
      { table: [['Citadel level', 'Global Teleports'], ...BASE.map(([l, c]) => [`Lv. ${l}`, String(c)])] },
      { note: 'The cost uses your current Citadel level, so an upgrade that is still in progress does not raise it.', title: 'Upgrading?' },
    ] },
    { heading: 'Top 10 Power Increase', points: [], blocks: [
      { p: 'Your highest recorded Power is compared with the players in the target realm. If you would rank in its top 10, the base cost goes up:' },
      { table: [['Your rank in the target realm', 'Extra Global Teleports'], ...EXTRA.map(([r, p]) => [r, `+${p}%`])] },
      { h: 'Example' },
      { p: 'A Citadel Lv. 30 player has a base cost of 15. Ranked 1st in the target realm (+100%), they need 30. Ranked 6th to 10th (+20%), they need 18.' },
      { label: 'Total cost at Lv. 30 to 40, by rank (rounded up; the game shows the exact figure)' },
      { table: [['Level', 'Rank 6–10', 'Rank 4–5'], ...BASE.filter(([l]) => l >= 30).map(([l, c]) => [`Lv. ${l}`, withExtra(c, 20), withExtra(c, 40)])] },
      { table: [['Level', 'Rank 2–3', 'Rank 1'], ...BASE.filter(([l]) => l >= 30).map(([l, c]) => [`Lv. ${l}`, withExtra(c, 60), withExtra(c, 100)])] },
    ] },
    { heading: 'Spend Alliance Coins on Global Teleports First', points: [], blocks: [
      { p: 'Global Teleports are sold in the Alliance Shop. Buy them with your Alliance Coins before anything else.' },
      { ul: ['The cost climbs fast once your Citadel passes Lv. 30, so a stock saved early covers a move later.', 'Migration can be needed at short notice: a realm in trouble, or your alliance moving together.', 'Coins spent on other items now cannot be turned back into teleports when you need them.'] },
      { note: 'Keep taking part in the Alliance Convoy and other alliance activities to keep your Alliance Coins coming in.', title: 'Tip' },
    ] },
  ],
};
