/** Hero upgrade costs and "what to upgrade next" suggestions, using only sourced cost data. */
import type { Hero, TroopFocus } from '@/types/game';
import { EVOLUTION_BOOKS, LEVEL_BRACKET_EXP, PROMOTION, PROMOTION_7, SPECIALTY } from '@/data/seed/heroProgression';
import { bondLevels } from '@/data/seed/heroSystems';
import { bondExpBetween } from '@/lib/calculators';
import { clampEntry, enhancementLabel, levelCap, maxEnhancement, promotionStatus, shardsBetween, unlockLevelOf, type RosterEntry } from '@/lib/roster';
import { mainSkillPct } from '@/lib/march';

export interface ExpEstimate { exp: number; exact: boolean; unknownRange: string | null }

/** Hero EXP between two levels. The source only gives totals per bracket (Lv. 71–310), so partial brackets are pro-rated. */
export function heroExpBetween(from: number, to: number): ExpEstimate {
  if (to <= from) return { exp: 0, exact: true, unknownRange: null };
  let exp = 0; let exact = true;
  for (const b of LEVEL_BRACKET_EXP) {
    const lo = Math.max(from, b.from - 1); const hi = Math.min(to, b.to);
    if (hi <= lo) continue;
    const span = b.to - (b.from - 1);
    if (hi - lo < span) exact = false;
    exp += (b.exp * (hi - lo)) / span;
  }
  const first = LEVEL_BRACKET_EXP[0].from - 1; const last = LEVEL_BRACKET_EXP[LEVEL_BRACKET_EXP.length - 1]!.to;
  const parts: string[] = [];
  if (from < first) parts.push(`Lv. ${from}–${Math.min(to, first)}`);
  if (to > last) parts.push(`Lv. ${Math.max(from, last)}–${to}`);
  return { exp: Math.round(exp), exact, unknownRange: parts.length ? parts.join(' and ') : null };
}

export interface SkillUnlock { skill: string; level: number; kind: 'march' | 'civil' }

/** Troop (march) and civil skills with a known unlock level. */
export function skillUnlocks(hero: Hero): SkillUnlock[] {
  const out: SkillUnlock[] = [];
  for (const m of hero.marchSkills) { const lv = /unlocks at lv\.\s*(\d+)/i.exec(m.description); if (lv) out.push({ skill: m.name, level: Number(lv[1]), kind: 'march' }); }
  for (const c of hero.civilSkills) { const lv = unlockLevelOf(c); if (lv) out.push({ skill: c.name, level: lv, kind: 'civil' }); }
  return out.sort((a, b) => a.level - b.level);
}

export interface HeroPlan {
  shards: number; exp: ExpEstimate; bondExp: number;
  books: string[];
  unlocks: SkillUnlock[]; troopSkill: { from: number; to: number } | null; notes: string[];
}

export function planHeroUpgrade(hero: Hero, cur: RosterEntry, target: Partial<RosterEntry>): HeroPlan {
  const t = clampEntry(hero, { ...cur, ...target });
  const notes: string[] = [];
  const unlocks = skillUnlocks(hero).filter((u) => u.level > cur.level && u.level <= t.level);
  const military = hero.unitType !== 'Civil';
  const troopSkill = military && t.enhancement > cur.enhancement ? { from: mainSkillPct(cur.enhancement), to: mainSkillPct(t.enhancement) } : null;
  if (t.stars === 6 && cur.stars === 5) notes.push(`6★ promotion needs Lv. ${PROMOTION.level}, +${PROMOTION.enhancement}, ${PROMOTION.heroExp.toLocaleString('en-US')} Hero EXP and ${PROMOTION.t6Books.toLocaleString('en-US')} T6 books.`);
  if (t.stars >= 7 && cur.stars <= 6) notes.push(`7★ promotion needs Lv. ${PROMOTION_7.level}, +${PROMOTION_7.enhancement}, ${PROMOTION_7.heroExp.toLocaleString('en-US')} Hero EXP and ${PROMOTION_7.t6Books.toLocaleString('en-US')} T6 books (same as 6★).`);
  if (t.enhancement >= SPECIALTY.enhancement && t.level >= SPECIALTY.level && !(cur.enhancement >= SPECIALTY.enhancement && cur.level >= SPECIALTY.level)) notes.push('Unlocks Hero Specialty (+8 and Lv. 350).');
  const cap = levelCap(t.stars);
  if (target.level && cap && target.level > cap) notes.push(`${t.stars}★ heroes cap at Lv. ${cap}.`);
  if (t.bond > bondLevels.length + 1 && t.bond > cur.bond) notes.push(`Bond EXP past Lv. ${bondLevels.length + 1} isn't known yet, so it's not included.`);
  // Evolution books needed: each band (above Lv. N up to the next band) the levels pass through.
  const books = EVOLUTION_BOOKS.filter((b, i) => {
    const top = EVOLUTION_BOOKS[i + 1]?.above ?? 400;
    return t.level > b.above && cur.level < top;
  }).map((b) => `${b.tier} (Lv. ${b.above + 1}+)`);
  return { books, shards: shardsBetween(cur.enhancement, t.enhancement), exp: heroExpBetween(cur.level, t.level), bondExp: t.bond > cur.bond ? bondExpBetween(bondLevels, Math.max(1, cur.bond), t.bond) : 0, unlocks, troopSkill, notes };
}

/** `reasons` are the plain facts that put a suggestion on the list, shown to the player instead of calling it "best". */
export interface Suggestion { heroId: string; hero: string; title: string; detail: string; score: number; reasons: string[] }

const TYPE_WORD = /(infantry|cavalry|archer|troop)\s+(atk|def|hp)/i;

/** Upgrades ranked by effect for their cost across the player's roster, each with the reasons it was picked. */
export function suggestUpgrades(heroes: Hero[], roster: Record<string, RosterEntry>, focus: TroopFocus, limit = 8): Suggestion[] {
  const out: Suggestion[] = [];
  for (const h of heroes) {
    const raw = roster[h.id];
    if (!raw) continue;
    const e = clampEntry(h, raw);
    const military = h.unitType !== 'Civil';
    const onFocus = focus === 'All' || h.unitType === focus;
    const focusReason = focus !== 'All' && h.unitType === focus ? `Matches your troop type (${focus})` : null;
    const r = (...xs: (string | null | false)[]) => xs.filter((x): x is string => !!x);
    // Next skill unlock by level.
    const next = skillUnlocks(h).find((u) => u.level > e.level && u.level <= (levelCap(e.stars) ?? 400));
    if (next) {
      const gap = next.level - e.level;
      const m = TYPE_WORD.exec(next.skill);
      const word = m?.[1]?.toLowerCase();
      const helpsFocus = word === 'troop' || focus === 'All' || word === focus.toLowerCase();
      // Combat stats beat power: Troop Capacity and on-type ATK/DEF/HP count most; economy skills least.
      const capacity = /capacity|troop size|march size/i.test(next.skill);
      const impact = capacity ? 4.5 : m ? (helpsFocus ? 4 : 1.5) : next.kind === 'civil' ? 2 : 1.5;
      out.push({ heroId: h.id, hero: h.name, title: `Level to ${next.level}`, detail: `Lv. ${e.level} → ${next.level} unlocks ${next.skill}`, score: impact * 10 / (1 + gap / 20),
        reasons: r(gap <= 20 && `Close to a skill unlock (${gap} level${gap === 1 ? '' : 's'} away)`, capacity && 'Adds Troop Capacity', m && helpsFocus && `Skill boosts ${m[1]} ${m[2]}`, focusReason) });
    }
    // Enhancement towards +5 (500% troop skill) for military heroes.
    if (military && e.enhancement < Math.min(5, maxEnhancement(e.stars))) {
      const shards = shardsBetween(e.enhancement, e.enhancement + 1);
      const from = mainSkillPct(e.enhancement); const to = mainSkillPct(e.enhancement + 1);
      out.push({ heroId: h.id, hero: h.name, title: `Enhance to ${enhancementLabel(e.enhancement + 1)}`, detail: `Troop skill ${from}% → ${to}% for ${shards} shards`, score: ((to - from) / 5) * (onFocus ? 1.5 : 0.6) * (h.rarity >= 5 ? 1.3 : 1) / (1 + shards / 50),
        reasons: r(`Raises the main troop skill`, focusReason) });
    }
    // Hero Specialty: spare shards keep adding troop ATK/DEF/HP once a hero reaches +8 and Lv. 350.
    if (e.enhancement >= SPECIALTY.enhancement) {
      if (e.level >= SPECIALTY.level) out.push({ heroId: h.id, hero: h.name, title: 'Use spare shards on Specialty', detail: `Specialty is unlocked: pick ${focus === 'All' ? 'your main troop type\u2019s' : focus} ATK first, then Troop DEF and HP. Don\u2019t salvage spare shards`, score: 12, reasons: r('Specialty is unlocked', focusReason) });
      else if (e.level >= SPECIALTY.level - 40) out.push({ heroId: h.id, hero: h.name, title: `Level to ${SPECIALTY.level}`, detail: `Lv. ${e.level} → ${SPECIALTY.level} unlocks Hero Specialty`, score: 22 / (1 + (SPECIALTY.level - e.level) / 20), reasons: r(`Already +${e.enhancement}`, `${SPECIALTY.level - e.level} levels from Specialty`, focusReason) });
    }
    const promo = promotionStatus(h, e);
    if (promo.eligible) out.push({ heroId: h.id, hero: h.name, title: 'Ready for 6★', detail: `Meets Lv. ${PROMOTION.level} and +${PROMOTION.enhancement}; needs ${PROMOTION.heroExp.toLocaleString('en-US')} Hero EXP and ${PROMOTION.t6Books.toLocaleString('en-US')} T6 books`, score: 30, reasons: r('Meets the level and enhancement needed for 6★', focusReason) });
    else if (promo.possible && promo.missing.length === 1 && e.level >= PROMOTION.level - 20 && e.enhancement >= PROMOTION.enhancement) out.push({ heroId: h.id, hero: h.name, title: 'Close to 6★', detail: `Still needs ${promo.missing[0]}`, score: 18, reasons: r('Only one 6★ requirement left', focusReason) });
  }
  // Spread upgrades out: at most 2 suggestions per hero, so one hero can't fill the list.
  const per: Record<string, number> = {};
  return out.sort((a, b) => b.score - a.score).filter((x) => (per[x.heroId] = (per[x.heroId] ?? 0) + 1) <= 2).slice(0, limit);
}

/** Speedup sizes in minutes (enter 0 for sizes you don't have). */
export const SPEEDUP_SIZES = [1, 5, 10, 15, 30, 60, 180, 480, 1440] as const;
export const speedupLabel = (m: number) => (m >= 60 ? `${m / 60}h` : `${m}m`);
export const speedupMinutes = (counts: Record<string, number>) => SPEEDUP_SIZES.reduce((s, m) => s + m * (counts[String(m)] ?? 0), 0);
