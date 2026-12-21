/**
 * Build the Codex: the open requests for screenshots, built from real gaps in the app's data.
 * Published in the online data pack, so requests can be added or closed without a new APK.
 *
 * Most requests are generated: each table is compared with what has been confirmed in-game
 * (codexConfirmed.ts, BOND_IN_GAME, verified flags), and only the levels still missing are asked for,
 * grouped into short runs of consecutive levels. Confirming a level removes it from the request on the
 * next data pack; a request with nothing left disappears. Nothing here is ever accepted automatically:
 * screenshots are checked by hand before any value changes.
 *
 * Fixed requests: to close one, set status 'done' and completedOn (it then shows under "Recently completed").
 */
import type { CodexRequest } from '@/lib/codex';
import { keysForId } from '@/lib/contributions';
import { andList, enhanceSteps, groupRuns, levelSpan, missingLevels } from '@/lib/codexGaps';
import type { BagDayKey } from '@/types/game';
import { bagDayLabels, bagItems } from './cycles';
import { ascendCosts, dragonExpToLevel, gloryBuildings, research, upgradeTable } from './progression';
import { BOND_IN_GAME, bondGroups, bondLevels } from './heroSystems';
import { heroes } from './heroes';
import { events } from './events';
import { DRAGON_CONFIRMED, ENHANCE_CONFIRMED, ENHANCE_MAX } from './codexConfirmed';

const ADDED = '2026-12-14';
const ADDED_V2 = '2026-12-21';
const n = (x: number) => x.toLocaleString('en-US');
const TYPE_NAME: Record<string, string> = { gear: 'Gear', rune: 'Rune', totem: 'Totem', holystone: 'Holystone' };
const TYPE_CAT: Record<string, CodexRequest['category']> = { gear: 'Equipment', rune: 'Runes', totem: 'Totems', holystone: 'Equipment' };

const fixed: CodexRequest[] = [
  {
    id: 'citadel-35-requirements', category: 'Citadel', title: 'Citadel Lv. 34 → 35: upgrade requirements', activity: 'building', status: 'done', priority: 1,
    detail: 'Two sources disagree on which buildings Citadel Lv. 35 needs at Lv. 34.',
    evidence: 'Wiki: Wall, Dragon Lair, Wishing Pool. Earlier player table: Wall, Wishing Pool, Posthouse.',
    why: 'The Citadel Planner uses this list to tell you what to build first.',
    where: 'Tap your Citadel → Upgrade, while it is Lv. 34. The requirements show before you upgrade.',
    capture: ['The Citadel level, 34 → 35', 'Every required building and the level it needs', 'The food, wood, stone, iron and item costs'],
    shots: 'One screenshot; two if the list scrolls.', noSpend: true,
    records: ['citadel', 'citadel:35'], match: { citadelMin: 34, citadelMax: 34 }, added: ADDED,
  },
  {
    id: 'citadel-41-45-requirements', category: 'Citadel', title: 'Citadel Lv. 41–45: upgrade requirements and costs', activity: 'building', status: 'done', priority: 2,
    detail: 'Requirements and costs for Citadel Lv. 41 to 45 come from community tables and have not been seen in a screenshot.',
    why: 'The Citadel Planner and Buildings use these to plan the late game.',
    where: 'Tap your Citadel → Upgrade, at Citadel Lv. 40 to 44. Any one of these levels helps.',
    capture: ['The current and next Citadel level (for example 41 → 42)', 'Every required building and the level it needs', 'The food, wood, stone, iron, Gold Statue and other item costs', 'The upgrade time'],
    shots: 'One screenshot per Citadel level; two if the list scrolls.', noSpend: true,
    records: ['citadel', 'citadel:41', 'citadel:42', 'citadel:43', 'citadel:44', 'citadel:45'], match: { citadelMin: 40, citadelMax: 44 }, added: ADDED,
  },
  {
    id: 'curio-ascension-unlocks', category: 'Heroes', title: 'Curio 7★ → 8★ ascension', activity: 'hero', status: 'done', priority: 3,
    detail: 'Confirmed in-game (Dec 2026): 7★ → 8★ costs 10,000 Spinel + 500 Crystal and raises the Legion Troop ATK/DEF/HP (+48% → +68% at Enhance +16).',
    where: 'Open a hero → Curio → Ascend → Attribute Preview.', capture: ['A 7★ curio and the 8★ preview', 'The Spinel and Crystal cost', 'The Legion attributes before and after'],
    records: ['curio'], match: { heroStarsMin: 5 }, added: ADDED,
  },
  {
    id: 'training-cost-stacking', category: 'Training', title: 'Training cost with a known cost reduction', activity: 'training', status: 'verify', priority: 3,
    detail: 'The Training calculator adds training cost reductions together. The game might combine them another way, so the totals could be off.',
    why: 'Shows whether the Training calculator totals are right when several reductions are active.',
    where: 'Any troop camp → Train. Pick a tier and amount; the cost shows before you train. Then Lord Info → Lord Details for your training cost reduction.',
    capture: ['The troop name, tier and amount', 'The food, wood, stone and iron cost shown', 'Your training cost reduction (Lord Details)'],
    shots: 'Two screenshots: the training screen and Lord Details.', noSpend: true,
    records: ['training'], added: ADDED,
  },
  {
    id: 'sophia-new-questions', category: "Sophia's Test", title: "Sophia's Test questions the app doesn't know", status: 'missing', priority: 3,
    detail: "A question the search can't find. A screenshot of it, and the right answer if you know it, lets everyone find it.",
    why: "Adds the question to the Sophia's Test search.",
    where: "Sophia's Test, on a question the app's search can't find.", capture: ['The full question', 'All answer options', 'The correct answer, if shown after answering'],
    shots: 'One screenshot per question.', records: ['sophia'], added: ADDED,
  },
];

// ---------------------------------------------------------------- Enhance costs, per kind and level range
/** Runs of up to 5 levels: one request per run, any one level in it helps. */
const enhance: CodexRequest[] = (Object.keys(ENHANCE_CONFIRMED) as (keyof typeof ENHANCE_CONFIRMED)[]).flatMap((kind) => {
  const name = TYPE_NAME[kind]!;
  const table = upgradeTable(kind);
  const known = Object.keys(ENHANCE_CONFIRMED[kind]).map(Number);
  return groupRuns(missingLevels(2, ENHANCE_MAX, known), 5).map(([a, b]): CodexRequest => {
    const est = table.filter((r) => r.level >= a && r.level <= b).map((r) => `+${r.level} ${n(r.essence)}`).join(' · ');
    const from = a === b ? `+${a - 1}` : `+${a - 1} to +${b - 1}`;
    return {
      id: `enhance-${kind}-${a}${a === b ? '' : `-${b}`}`, category: TYPE_CAT[kind] ?? 'Equipment', activity: 'equipment',
      title: `${name} Enhance ${enhanceSteps(a, b)}`, status: 'verify', priority: a <= 25 ? 1 : a <= 32 ? 2 : 3,
      detail: `The 1★ ${name} Essence needed for ${a === b ? 'this step' : `each step, ${enhanceSteps(a, b)},`} is estimated. ${a === b ? 'A screenshot of it' : 'Any one of these steps'} helps.`,
      evidence: `Estimated 1★ Essence: ${est}.`,
      why: `Replaces estimates in the ${name} upgrade costs and the Royal Armoury totals.`,
      where: `Lord Info → ${name} → tap a piece at ${from} → Enhance.`,
      capture: [
        `The piece's name and star rating`,
        'The current and next Enhance level (for example +15 → +16)',
        'The whole Enhance bar with the points needed (for example 0 / 82,000). The bar counts points: 10 per 1★ Essence',
        'Any other material shown and its amount',
      ],
      shots: 'One screenshot per level.', noSpend: true,
      records: [kind, `enhance:${kind}`], match: { equipKind: kind, equipLevelMin: a - 1, equipLevelMax: b - 1 },
      legacyIds: [`enhance-${kind}`], added: ADDED_V2,
    };
  });
});

// ---------------------------------------------------------------- Star promotion, if any step is unknown
const ascend: CodexRequest[] = Object.entries(ascendCosts).flatMap(([kind, data]) => {
  const out: CodexRequest[] = [];
  for (let f = data.start; f <= 7; f++) {
    if (data.steps[f]) continue;
    const name = TYPE_NAME[kind];
    out.push({
      id: `ascend-${kind}-${f}`, category: TYPE_CAT[kind] ?? 'Equipment', activity: 'equipment', title: `${name} ${f}★ → ${f + 1}★ ascension cost`, status: 'missing', priority: 2,
      detail: `The Spinel and Crystal needed to take a ${name} piece from ${f}★ to ${f + 1}★ are not recorded.`,
      why: `Completes the ${name} star costs in the Royal Armoury.`,
      where: `Lord Info → ${name} → tap a ${f}★ piece → Ascend.`, capture: ['The piece and its current stars', 'The Spinel and Crystal amounts needed', 'Any other item needed'],
      shots: 'One screenshot.', noSpend: true,
      records: [kind, `ascend:${kind}`], added: ADDED,
    });
  }
  return out;
});

// ---------------------------------------------------------------- Hero Bond EXP, per level range
const bondKnown = [1, 95, ...Object.keys(BOND_IN_GAME).map(Number)];
const bondReq: CodexRequest[] = groupRuns(missingLevels(2, 94, bondKnown), 5).map(([a, b]) => ({
  id: `hero-bond-${a}${a === b ? '' : `-${b}`}`, category: 'Heroes', activity: 'hero', title: `Hero Bond EXP, ${levelSpan(a, b)}`, status: 'verify', priority: a <= 20 ? 1 : a <= 60 ? 2 : 3,
  detail: `The EXP each bond level needs is estimated for ${levelSpan(a, b)}. Any hero at any one of these levels helps.`,
  evidence: `Estimated EXP to the next level: ${bondLevels.filter((l) => l.level >= a && l.level <= b).map((l) => `Lv. ${l.level} ${n(l.expToNext)}`).join(' · ')}.`,
  why: 'Replaces estimates in the Hero Bond costs on hero pages.',
  where: `Heroes → a hero → Favorability (Bond), while the hero's bond level is ${a === b ? a : `between ${a} and ${b}`}.`,
  capture: ["The hero's bond level number", 'The EXP bar with the amount needed (for example 1,250 / 4,000)', 'The bond title under the bar (for example Familiar I)'],
  shots: 'One screenshot per level. Several heroes at different levels are welcome in one send.',
  records: ['hero-bond'], match: { heroStarsMin: a <= 30 ? 1 : 4 }, legacyIds: ['hero-bond-levels'], added: ADDED_V2,
}));

// ---------------------------------------------------------------- Dragon EXP
const dragonMissing = missingLevels(2, 69, Object.keys(dragonExpToLevel).map(Number));
const dragonRound = Object.entries(dragonExpToLevel).map(([l, e]) => [Number(l), e] as const)
  .filter(([l, e]) => l >= 62 && !DRAGON_CONFIRMED.includes(l) && e % 10_000_000 === 0).map(([l]) => l);
const dragonReq = (levels: number[], status: CodexRequest['status'], detail: string, showValues = false): CodexRequest[] => groupRuns(levels, 5).map(([a, b]) => ({
  id: `dragon-exp-${a}${a === b ? '' : `-${b}`}`, category: 'Dragon', title: `Dragon EXP for ${levelSpan(a, b)}`, status, priority: 2,
  detail, ...(showValues ? { evidence: `Current values: ${levels.filter((l) => l >= a && l <= b).map((l) => `Lv. ${l} ${n(dragonExpToLevel[l]!)}`).join(' · ')}.` } : {}),
  why: "Completes the Dragon's Lair level costs.",
  where: `Dragon's Lair → your dragon → Level Up, while the dragon is at ${a === b ? `Lv. ${a - 1}` : `Lv. ${a - 1} to ${b - 1}`}.`,
  capture: ['The dragon level', 'The EXP bar with the amount needed (current / needed)'],
  shots: 'One screenshot per level.',
  records: ['dragon'], legacyIds: ['dragon-exp-levels'], added: ADDED_V2,
}));
const dragon: CodexRequest[] = [
  ...dragonReq(dragonMissing, 'missing', 'The EXP needed to reach these dragon levels is not recorded.'),
];

// ---------------------------------------------------------------- Research, per category
const research_: CodexRequest[] = research.categories.map((c) => {
  const items = research.items.filter((i) => i.category === c.id);
  const inst = Math.min(...items.flatMap((i) => i.levels.map((l) => l.institute)).filter((x) => x > 0));
  return {
    id: `research-${c.id}`, category: 'Research', activity: 'research', title: `Research costs: ${c.name}`, status: 'verify', priority: 3,
    detail: `The ${items.length} ${c.name} research items have costs, times and power that have not been checked in-game. Any research in this tree helps, at any level.`,
    why: 'Confirms the Research calculator. Each confirmed level shows whether the whole tree is right.',
    where: `Institute → Research → ${c.name} → tap any research → the upgrade details (before you start it).`,
    capture: ['The research name and its level (for example Lv. 2 → 3)', 'Every cost shown: food, wood, stone, iron and any book or material', 'The research time', 'The power it adds, if shown'],
    shots: 'One screenshot per research level; several in one send are fine.', noSpend: true,
    records: ['research', `research:${c.id}`], ...(Number.isFinite(inst) ? { match: { citadelMin: inst } } : {}), added: ADDED_V2,
  };
});

// ---------------------------------------------------------------- Hero skills not yet confirmed
const SKILL_LABEL = { match3Skill: 'match-3 tactical skill', marchSkills: 'march military skills', civilSkills: 'passive civil skills' } as const;
const heroSkills: CodexRequest[] = heroes.flatMap((h) => {
  const miss = (Object.keys(SKILL_LABEL) as (keyof typeof SKILL_LABEL)[]).filter((f) => {
    const v = h[f] as unknown;
    return (Array.isArray(v) ? v.length > 0 : !!v) && !h.audit?.verified.includes(f);
  });
  if (!miss.length) return [];
  const list = miss.map((f) => SKILL_LABEL[f]);
  return [{
    id: `hero-skills-${h.id}`, category: 'Heroes', activity: 'hero', title: `${h.name}: confirm skills`, status: 'verify', priority: h.rarity >= 5 ? 2 : 3,
    detail: `${h.name}'s ${andList(list)} ${miss.length === 1 && miss[0] === 'match3Skill' ? 'is' : 'are'} not confirmed in-game.`,
    why: `Marks ${h.name}'s skills as verified on the hero page.`,
    where: `Heroes → ${h.name} → tap each skill icon to open its details.`,
    capture: ["The hero's name and stars", ...miss.map((f) => `The ${SKILL_LABEL[f]}: name, level and full description`), 'The skill values at your level (percentages and durations)'],
    shots: `One screenshot per skill (${miss.length === 1 ? 'one' : `about ${miss.length}`}).`,
    records: [`hero:${h.id}`], match: { heroOwned: h.id }, added: ADDED_V2,
  }];
});

// ---------------------------------------------------------------- Building Glory, bond groups, event points
const glory: CodexRequest[] = gloryBuildings.filter((g) => !g.verified).map((g) => ({
  id: `glory-${g.building.toLowerCase().replace(/[^a-z]+/g, '-')}`, category: 'Buildings', title: `${g.building} Glory: which stat it raises`, status: 'verify', priority: 3,
  detail: `The app shows "${g.stat}" for ${g.building} Glory. This has not been confirmed.`,
  why: 'Shows the right stat on the Building Glory list.',
  where: `Tap ${g.building} → Glory.`, capture: ['The building name', 'The stat Glory raises and its value at your level', 'The value at the next level'],
  shots: 'One screenshot.', noSpend: true,
  records: ['buildings', 'glory'], match: { citadelMin: 30 }, added: ADDED,
}));

const bonds: CodexRequest[] = bondGroups.filter((b) => !b.verified || !b.bonusesVerified).map((b) => ({
  id: `bond-group-${b.id}`, category: 'Heroes', activity: 'hero', title: `${b.name}: members and bonuses`, status: 'verify', priority: 2,
  detail: `The ${b.name} ${!b.verified && !b.bonusesVerified ? 'members and bonuses have' : !b.verified ? 'members have' : 'bonuses have'} not been confirmed in-game.`,
  why: 'Shows the right bond group and bonuses on hero pages.',
  where: 'Heroes → any member of the group → Favorability (Bond) → the bond group panel.', capture: ['The group name', 'Every member hero', 'The bonus at each level'],
  shots: 'One or two screenshots.',
  records: ['hero-bond', ...b.members.map((m) => `hero:${m}`)], match: { heroOwned: b.members[0] }, added: ADDED,
}));

const scoring: CodexRequest[] = (Object.keys(bagDayLabels) as BagDayKey[]).flatMap((d) => {
  const items = bagItems.filter((i) => i.points[d] && !i.verifiedDays?.includes(d));
  if (!items.length) return [];
  const al = d.startsWith('AL');
  return [{
    id: `scoring-${d.toLowerCase()}`, category: 'Events' as const, activity: 'event' as const, title: `${bagDayLabels[d]}: confirm point values`, status: 'verify' as const, priority: 1 as const,
    detail: `Points per item are estimated for: ${items.map((i) => i.label).join(', ')}.`,
    evidence: items.map((i) => `${i.label}: ${n(i.points[d]!)} per ${i.unit}`).join(' · '),
    why: 'The Points Planner and item scoring use these to tell you what to save for this day.',
    where: `${al ? 'Ace Lord' : 'Arms Race'} → Day ${d.slice(2)} → tap the (i) or the points list.`,
    capture: ['The day number and its theme', 'Each item with its points', 'The whole list (scroll and take more than one if needed)'],
    shots: 'One to three screenshots, to show the whole list.',
    records: ['bag-points', `bag:${d}`, al ? 'event:ace-lord' : 'event:arms-race'], added: ADDED,
  }];
});

// Events that run every other week on their own rotation, where nobody has confirmed which week yet.
const fortnights: CodexRequest[] = events.filter((e) => e.fortnight && e.fortnight.anchorWeek === undefined).map((e) => ({
  id: `schedule-${e.id}-week`, category: 'Events' as const, activity: 'event' as const, title: `${e.name}: confirm which ${e.days.join('/')} it runs`, status: 'missing' as const, priority: 1 as const,
  detail: `${e.name} runs every other ${e.days.join(' and ')}, but which week is not confirmed, so the calendar marks every week as unconfirmed. It is not assumed to follow Ace Lord or Arms Race week.`,
  why: 'The calendar, countdowns and reminders need the right week so nobody prepares for a week it does not run.',
  where: `Open the in-game Event Schedule (or Events) in a week when ${e.name} is listed.`,
  capture: [`${e.name} and its scheduled date`, 'The Ace Lord or Arms Race event running that week', 'The server date and time shown in-game', 'Registration and battle times, if shown'],
  shots: 'One screenshot; a second from the following week helps if it is not listed.', noSpend: true,
  records: ['events', `event:${e.id}`], added: '2026-12-21',
}));

// Wiki data counts as proven (owner's rule): hero skills, bond groups, Building Glory, Citadel and dragon tables taken from the
// wiki are not asked for again. Anyone who finds a mistake uses "Report a mistake" on the event or hero page.
void heroSkills; void bonds; void glory;
/** Data pack version this built-in list matches. A downloaded list from an older pack never replaces it. Bump with the pack. */
export const CODEX_PACK_VERSION = 223;

// Research data is verified (owner confirmed), so research costs are no longer asked for.
void research_;
export const codexRequests: CodexRequest[] = [...fixed, ...fortnights, ...scoring, ...enhance, ...ascend, ...bondReq, ...dragon]
  .map((r) => ({ ...r, dataKeys: r.dataKeys ?? keysForId(r.id) }));
