/**
 * Build the Codex: the open requests for screenshots, built from real gaps in the app's data.
 * Published in the online data pack, so requests can be added or closed without a new APK.
 * To close one, set status 'done' and completedOn (it then shows under "Recently completed" for a while).
 */
import type { CodexRequest } from '@/lib/codex';
import type { BagDayKey } from '@/types/game';
import { bagDayLabels, bagItems } from './cycles';
import { ascendCosts, dragonExpToLevel, gloryBuildings } from './progression';
import { bondGroups } from './heroSystems';

const ADDED = '2026-12-14';
const TYPE_NAME: Record<string, string> = { gear: 'Gear', rune: 'Rune', totem: 'Totem', holystone: 'Holystone' };
const TYPE_CAT: Record<string, CodexRequest['category']> = { gear: 'Equipment', rune: 'Runes', totem: 'Totems', holystone: 'Equipment' };

const fixed: CodexRequest[] = [
  {
    id: 'citadel-35-requirements', category: 'Citadel', title: 'Confirm the Citadel Lv. 35 upgrade requirements', activity: 'building', status: 'verify', priority: 1,
    detail: 'The app lists Wall, Wishing Pool and Dragon Lair at Lv. 34. An earlier player table listed Posthouse instead of Dragon Lair.',
    evidence: 'Wiki: Wall, Dragon Lair, Wishing Pool. Earlier table: Wall, Wishing Pool, Posthouse.',
    where: 'Tap the Citadel → Upgrade, while at Citadel Lv. 34.', capture: ['The Citadel level (34 → 35)', 'Every required building and its level', 'The resource and item costs'],
    records: ['citadel', 'citadel:35'], match: { citadelMin: 34, citadelMax: 34 }, added: ADDED,
  },
  {
    id: 'citadel-41-45-requirements', category: 'Citadel', title: 'Confirm Citadel Lv. 41–45 requirements', activity: 'building', status: 'verify', priority: 2,
    detail: 'Requirements above Citadel 40 come from community sources and have not been seen in a screenshot.',
    where: 'Tap the Citadel → Upgrade, at Citadel Lv. 40 or higher.', capture: ['The current and next Citadel level', 'Every required building and its level', 'The resource and item costs'],
    records: ['citadel', 'citadel:41', 'citadel:42', 'citadel:43', 'citadel:44', 'citadel:45'], match: { citadelMin: 40 }, added: ADDED,
  },
  {
    id: 'hero-promotion-6-7', category: 'Heroes', title: 'Hero promotion from 6★ to 7★', activity: 'hero', status: 'missing', priority: 1,
    detail: 'The app knows what 5★ → 6★ needs (Lv. 310, +5, hero EXP and T6 books) but not the requirements for 7★.',
    where: 'Open a 6★ hero → Promote (or Star up).', capture: ['The hero name and current stars', 'The level and enhancement needed', 'Every material and quantity'],
    records: ['hero-promotion'], match: { heroStarsMin: 6 }, added: ADDED,
  },
  {
    id: 'hero-level-cap-2-star', category: 'Heroes', title: 'Level cap for 2★ heroes', activity: 'hero', status: 'missing', priority: 3,
    detail: 'The highest level a 2★ hero can reach is not recorded.',
    where: 'Open any 2★ hero at its maximum level → Level up.', capture: ['The hero stars', 'The level and the cap shown'],
    records: ['hero-promotion'], added: ADDED,
  },
  {
    id: 'hero-bond-levels', category: 'Heroes', title: 'Bond EXP for levels 2 to 94', activity: 'hero', status: 'verify', priority: 2,
    detail: 'Bond Lv. 1 (1,000 EXP) and Lv. 95 (330,000 EXP) are known; the levels in between are estimated.',
    where: 'Open a hero → Bond. Any level helps; note the level and the EXP bar.', capture: ['The bond level', 'The EXP needed for the next level (e.g. 1,250 / 4,000)'],
    records: ['hero-bond'], match: { heroStarsMin: 4 }, added: ADDED,
  },
  {
    id: 'curio-ascension-unlocks', category: 'Heroes', title: 'What each Curio ascension step unlocks', activity: 'hero', status: 'missing', priority: 3,
    detail: 'Curio ascension costs are known; which star each step reaches and what it unlocks are not.',
    where: 'Open a hero → Curio → Ascend → Attribute Preview.', capture: ['The current and next star', 'The Spinel and Crystal cost', 'What unlocks at the next star'],
    records: ['curio'], match: { heroStarsMin: 5 }, added: ADDED,
  },
  {
    id: 'vip-16-plus', category: 'VIP', title: 'VIP 16 and above privileges', status: 'missing', priority: 3,
    detail: 'The app lists VIP 1–15 from in-game screens. Higher VIP levels, if the game has them, are not recorded.',
    where: 'VIP → swipe to VIP 16 or higher.', capture: ['The VIP level', 'The full list of privileges at that level'],
    records: ['vip'], added: ADDED,
  },
  {
    id: 'building-level-1-time', category: 'Buildings', title: 'Build time for new camps and buildings at Lv. 1', activity: 'building', status: 'missing', priority: 3,
    detail: 'The Lv. 1 build time is missing for Medical Tent, Dragon Lair, the three troop camps, Vehicle Workshop and Wishing Pool.',
    where: 'Build menu → pick one of those buildings, before placing it.', capture: ['The building name', 'The build time and cost'],
    records: ['buildings'], added: ADDED,
  },
  {
    id: 'training-cost-stacking', category: 'Training', title: 'How training cost reductions add up', activity: 'training', status: 'verify', priority: 3,
    detail: 'The Training calculator adds cost reductions together. The game might combine them differently.',
    where: 'A troop camp → Train, with a known cost-reduction bonus active.', capture: ['The troop tier and amount', 'The cost shown', 'Your training cost reduction (Lord Details)'],
    records: ['training'], added: ADDED,
  },
  {
    id: 'sophia-new-questions', category: "Sophia's Test", title: "Sophia's Test questions the app doesn't know", status: 'missing', priority: 3,
    detail: "If a question isn't found by the search, a screenshot of it (and the right answer, if you know it) lets everyone find it.",
    where: "Sophia's Test, on a question the app's search can't find.", capture: ['The full question', 'All answer options'],
    records: ['sophia'], added: ADDED,
  },
];

// Star promotion costs not yet known, per equipment type.
const ascend: CodexRequest[] = Object.entries(ascendCosts).flatMap(([kind, data]) => {
  const out: CodexRequest[] = [];
  for (let f = data.start; f <= 7; f++) {
    if (data.steps[f]) continue;
    out.push({
      id: `ascend-${kind}-${f}`, category: TYPE_CAT[kind] ?? 'Equipment', activity: 'equipment', title: `${TYPE_NAME[kind]} ${f}★ → ${f + 1}★ ascension cost`, status: 'missing', priority: 2,
      detail: `The Spinel and Crystal needed to take a ${TYPE_NAME[kind]} piece from ${f}★ to ${f + 1}★ are not recorded.`,
      where: `Lord Info → ${TYPE_NAME[kind]} → tap a ${f}★ piece → Ascend.`, capture: ['The piece and its current stars', 'The Spinel and Crystal amounts needed'],
      records: [kind, `ascend:${kind}`], added: ADDED,
    });
  }
  return out;
});

// Essence cost per enhance level: the app uses estimates.
const enhance: CodexRequest[] = Object.keys(ascendCosts).map((kind) => ({
  id: `enhance-${kind}`, category: TYPE_CAT[kind] ?? 'Equipment', activity: 'equipment' as const, title: `${TYPE_NAME[kind]} Essence cost per Enhance level`, status: 'verify', priority: 1,
  detail: `The Essence needed for each ${TYPE_NAME[kind]} Enhance level is estimated. Any level you can see helps.`,
  where: `Lord Info → ${TYPE_NAME[kind]} → tap a piece → Enhance.`, capture: ['The current and next Enhance level', 'The Essence needed', 'Any other material and quantity'],
  records: [kind, `enhance:${kind}`], match: { equipLevelMin: 1 }, added: ADDED,
}));

const glory: CodexRequest[] = gloryBuildings.filter((g) => !g.verified).map((g) => ({
  id: `glory-${g.building.toLowerCase().replace(/[^a-z]+/g, '-')}`, category: 'Buildings', title: `${g.building}: which stat Glory raises`, status: 'verify', priority: 3,
  detail: `The app shows "${g.stat}" for ${g.building} Glory, which has not been confirmed.`,
  where: `Tap ${g.building} → Glory.`, capture: ['The building name', 'The stat and value Glory raises'],
  records: ['buildings', 'glory'], match: { citadelMin: 30 }, added: ADDED,
}));

const missingDragon = Array.from({ length: 68 }, (_, i) => i + 2).filter((l) => !(l in dragonExpToLevel));
const dragon: CodexRequest[] = missingDragon.length ? [{
  id: 'dragon-exp-levels', category: 'Dragon', title: `Dragon EXP for Lv. ${missingDragon.join(', ')}`, status: 'missing', priority: 2,
  detail: 'The EXP needed to reach these dragon levels is not recorded.',
  where: "Dragon's Lair → Dragon → Level up, at one of those levels.", capture: ['The dragon level', 'The EXP bar (current / needed)'],
  records: ['dragon'], added: ADDED,
}] : [];

const bonds: CodexRequest[] = bondGroups.filter((b) => !b.verified || !b.bonusesVerified).map((b) => ({
  id: `bond-group-${b.id}`, category: 'Heroes', title: `${b.name} bond group members and bonuses`, status: 'verify', priority: 2,
  detail: `The ${b.name} members or bonuses have not been confirmed in-game.`,
  where: 'Hero → Bond → Bond group.', capture: ['The group name', 'Every member', 'The bonus at each level'],
  records: ['hero-bond', ...b.members.map((m) => `hero:${m}`)], match: { heroOwned: b.members[0] }, added: ADDED,
}));

// Event point values not yet confirmed in-game, per Ace Lord / Arms Race day.
const scoring: CodexRequest[] = (Object.keys(bagDayLabels) as BagDayKey[]).flatMap((d) => {
  const items = bagItems.filter((i) => i.points[d] && !i.verifiedDays?.includes(d));
  if (!items.length) return [];
  const al = d.startsWith('AL');
  return [{
    id: `scoring-${d.toLowerCase()}`, category: 'Events' as const, activity: 'event' as const, title: `${bagDayLabels[d]}: confirm point values`, status: 'verify' as const, priority: 1 as const,
    detail: `Points per item are estimated for: ${items.map((i) => i.label).join(', ')}.`,
    evidence: items.map((i) => `${i.label}: ${i.points[d]} per ${i.unit}`).join(' · '),
    where: `${al ? 'Ace Lord' : 'Arms Race'} event → Day ${d.slice(2)} → tap the (i) or points table.`, capture: ['The day and its theme', 'Each item with its points'],
    records: ['bag-points', `bag:${d}`, al ? 'event:ace-lord' : 'event:arms-race'], added: ADDED,
  }];
});

export const codexRequests: CodexRequest[] = [...fixed, ...scoring, ...enhance, ...ascend, ...bonds, ...dragon, ...glory];
