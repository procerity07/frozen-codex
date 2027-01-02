/**
 * Recommended march from the player's own heroes.
 *
 * Rules (from experienced players):
 * - Civil heroes never go in a march.
 * - A 3★+ hero at +5 always comes before any hero below +5.
 * - Enhancement beats stars: the main troop skill is 100/120/150/200/300/500% of troop ATK from Hero0 to +5,
 *   so a +5 hero (500%) outranks a higher-star hero at +2 (150%).
 * - Beginner: five heroes of the chosen troop type.
 * - Advanced: four of the chosen type + one off-type. In Monster Dens only four same-type troop skills
 *   activate, so the fifth slot goes to a "hybrid" (another type whose unlocked skill buffs the chosen type,
 *   e.g. Selantia: Infantry with Cavalry ATK), else to a general Troop ATK buffer (Sodoma, Freya, …).
 * - Type-specific ATK beats general Troop ATK (Tania 250% Cavalry ATK vs Sodoma 125% Troop ATK at 6★ +8),
 *   so all-troop heroes like Sodoma only take a core slot when no better type-focused hero is available.
 * - A buff skill only counts once the hero's level has reached its unlock level.
 */
import type { Hero } from '@/types/game';
import { clampEntry, enhancementLabel, shardsBetween, type RosterEntry } from './roster';
import { currentTier, parseTierText } from './tiers';

export type MarchType = 'Infantry' | 'Cavalry' | 'Archer';
export type MarchMode = 'beginner' | 'advanced';
export const MARCH_TYPES: MarchType[] = ['Infantry', 'Cavalry', 'Archer'];

/** Main troop skill share of troop ATK by enhancement (capped at +5). */
export const MAIN_SKILL_PCT = [100, 120, 150, 200, 300, 500];
export const mainSkillPct = (enhancement: number) => MAIN_SKILL_PCT[Math.min(5, Math.max(0, enhancement))]!;

export interface Buff { skill: string; target: MarchType | 'Troop'; stat: 'ATK' | 'DEF' | 'HP'; unlocked: boolean; unlockLevel: number | null }

const TYPE_WORD: Record<string, MarchType | 'Troop'> = { infantry: 'Infantry', cavalry: 'Cavalry', rider: 'Cavalry', archer: 'Archer', troop: 'Troop' };

/** Stat buffs among a hero's march skills, and whether each is unlocked at the hero's level. */
export function heroBuffs(hero: Hero, level: number): Buff[] {
  const out: Buff[] = [];
  for (const m of hero.marchSkills) {
    const k = /^(infantry|cavalry|rider|archer|troop)s?\s+(atk|def|hp)\b/i.exec(m.name.trim());
    if (!k) continue;
    const lv = /unlocks at lv\.\s*(\d+)/i.exec(m.description);
    const unlockLevel = lv ? Number(lv[1]) : null;
    out.push({ skill: m.name, target: TYPE_WORD[k[1]!.toLowerCase()]!, stat: k[2]!.toUpperCase() as Buff['stat'], unlocked: unlockLevel === null || level >= unlockLevel, unlockLevel });
  }
  return out;
}

export interface MarchPick {
  hero: Hero;
  entry: RosterEntry;
  role: 'core' | 'hybrid' | 'troop-buffer';
  mainPct: number;
  /** Buffs that help the chosen troop type (unlocked or not). */
  helps: Buff[];
  /** Troop skills this hero hasn't unlocked yet (needs more levels). */
  locked: Buff[];
  reason: string;
}

const isMilitary = (h: Hero) => h.unitType !== 'Civil';

function score(p: { entry: RosterEntry; mainPct: number; helps: Buff[] }, type: MarchType): number {
  // Type-specific ATK is worth far more than general Troop ATK; locked skills count for half until unlocked.
  const w = (b: Buff) => (b.target === type ? (b.stat === 'ATK' ? 100 : 30) : b.stat === 'ATK' ? 40 : 15) * (b.unlocked ? 1 : 0.5);
  const buffs = p.helps.reduce((t, b) => t + w(b), 0);
  // Enhancement drives the main troop skill (100/120/150/200/300/500%), but lower-star heroes have much lower
  // base stats, so the skill is weighted by star rarity: a 4★ +5 (500 x 0.8 = 400) beats a 5★ +3 (200), and a
  // 5★ +4 (300) beats a 2★ +5 (500 x 0.4 = 200). Stars break exact ties, then skills for the type, then level.
  const starWeight = ({ 2: 0.4, 3: 0.6, 4: 0.8, 5: 1, 6: 1.2 } as Record<number, number>)[p.entry.stars] ?? 1;
  // A 3★ or higher hero at +5 always comes before any hero below +5 (whatever its stars).
  const maxed = p.entry.enhancement >= 5 && p.entry.stars >= 3 ? 1e12 : 0;
  return maxed + p.mainPct * starWeight * 1_000_000 + p.entry.stars * 10_000 + buffs + p.entry.level / 100;
}

export interface MarchPlan { type: MarchType; mode: MarchMode; picks: MarchPick[]; notes: string[] }

/**
 * Best march from the player's own heroes. Ranked by enhancement (troop skill %), then stars, then skills and level.
 * Beginner: the five best heroes of the chosen type.
 * Advanced: the four best of the type, plus a fifth that boosts the type from another troop type:
 * a hybrid (its own skill for the chosen type's ATK) first, otherwise a Troop ATK hero. Heroes whose skills
 * only boost a different type (e.g. Dolly's Archer stats in an Infantry march) are never used.
 */
export function recommendMarch(heroes: Hero[], roster: Record<string, RosterEntry>, type: MarchType, mode: MarchMode): MarchPlan {
  const owned = heroes.filter((h) => roster[h.id] && isMilitary(h)).map((h) => {
    const entry = clampEntry(h, roster[h.id]);
    const buffs = heroBuffs(h, entry.level);
    const helps = buffs.filter((b) => b.target === type || b.target === 'Troop');
    return { hero: h, entry, mainPct: mainSkillPct(entry.enhancement), helps, locked: buffs.filter((b) => !b.unlocked) };
  });
  type O = typeof owned[number];
  const byScore = (a: O, b: O) => score(b, type) - score(a, type);

  const core = owned.filter((o) => o.hero.unitType === type).sort(byScore);
  const others = owned.filter((o) => o.hero.unitType !== type);
  const hybrids = others.filter((o) => o.helps.some((b) => b.target === type && b.stat === 'ATK')).sort(byScore);
  const buffers = others.filter((o) => !hybrids.includes(o) && o.helps.some((b) => b.target === 'Troop' && b.stat === 'ATK')).sort(byScore);

  const why = (o: O, role: MarchPick['role']): string => {
    const base = `${o.entry.stars}★ ${enhancementLabel(o.entry.enhancement)} · Lv ${o.entry.level} · troop skill ${o.mainPct}%`;
    if (role === 'hybrid') return `${base} · ${o.hero.unitType} hero whose ${o.helps.filter((b) => b.target === type && b.stat === 'ATK').map((b) => b.skill).join(', ')} boosts your ${type}`;
    if (role === 'troop-buffer') return `${base} · ${o.hero.unitType} hero with ${o.helps.filter((b) => b.target === 'Troop' && b.stat === 'ATK').map((b) => b.skill).join(', ')} for all troops`;
    const extra = o.helps.map((b) => b.skill);
    return extra.length ? `${base} · ${extra.join(', ')}` : base;
  };
  const pick = (o: O, role: MarchPick['role']): MarchPick => ({ hero: o.hero, entry: o.entry, role, mainPct: o.mainPct, helps: o.helps, locked: o.locked, reason: why(o, role) });

  const picks: MarchPick[] = [];
  const notes: string[] = [];
  if (mode === 'advanced') {
    core.slice(0, 4).forEach((o) => picks.push(pick(o, 'core')));
    const fifth = hybrids[0] ? pick(hybrids[0], 'hybrid') : buffers[0] ? pick(buffers[0], 'troop-buffer') : null;
    if (fifth) picks.push(fifth);
    else if (core[4]) { picks.push(pick(core[4], 'core')); notes.push(`No hybrid or Troop ATK hero of another type yet, so the fifth slot uses another ${type} hero.`); }
    if (core.length < 4) notes.push(`You have ${core.length} ${type} hero${core.length === 1 ? '' : 'es'} in My Heroes; an advanced march uses four.`);
    if (!hybrids.length && fifth) notes.push(`No hybrid for ${type} yet (another type with a ${type} ATK skill), so the fifth is a Troop ATK hero.`);
  } else {
    core.slice(0, 5).forEach((o) => picks.push(pick(o, 'core')));
  }

  // Every hero should have all troop skills unlocked: say who needs levels, and for what.
  for (const p of picks) {
    if (!p.locked.length) continue;
    const need = Math.max(...p.locked.map((b) => b.unlockLevel ?? 0));
    notes.push(`Level up ${p.hero.name} to Lv. ${need} (now ${p.entry.level}) to unlock ${p.locked.map((b) => b.skill).join(', ')}.`);
  }
  if (picks.length < 5) notes.push(`Add more ${type} heroes (or a hybrid / Troop ATK hero of another type) to fill all five slots.`);
  return { type, mode, picks, notes };
}

export interface MarchTip {
  hero: Hero;
  entry: RosterEntry;
  /** Shards from the current enhancement to +5. */
  shards: number;
  mainFrom: number;
  /** ATK skills that help the chosen troop type, now and at +5 (only values the app has). */
  atk: { skill: string; from: number; to: number }[];
  /** The hero it would push out of the march; null when it is already in it or fills an empty slot. */
  replaces: Hero | null;
  inMarch: boolean;
}

/**
 * 3★ and 4★ heroes worth taking to +5 for this march: already in it, or good enough at +5 to get in over a hero below +5.
 * In order: each tip assumes the ones above it are done, so two tips never fight over the same place.
 * 5★ and higher heroes are left out because their shards are much harder to get.
 */
export function marchTips(heroes: Hero[], roster: Record<string, RosterEntry>, type: MarchType, mode: MarchMode, limit = 3): MarchTip[] {
  const tips: MarchTip[] = [];
  let have = roster;
  while (tips.length < limit) {
    const best = nextTip(heroes, have, type, mode);
    if (!best) break;
    tips.push(best);
    have = { ...have, [best.hero.id]: { ...best.entry, enhancement: 5 } };
  }
  return tips;
}

/** The tip that adds the most troop skill for each shard (then more stars, then higher level), or null. */
function nextTip(heroes: Hero[], roster: Record<string, RosterEntry>, type: MarchType, mode: MarchMode): MarchTip | null {
  const now = recommendMarch(heroes, roster, type, mode).picks;
  const tips: { tip: MarchTip; gain: number }[] = [];
  for (const hero of heroes) {
    if (!roster[hero.id] || !isMilitary(hero) || (hero.rarity !== 3 && hero.rarity !== 4)) continue;
    const entry = clampEntry(hero, roster[hero.id]);
    if (entry.enhancement >= 5) continue;
    const then = recommendMarch(heroes, { ...roster, [hero.id]: { ...entry, enhancement: 5 } }, type, mode).picks;
    if (!then.some((p) => p.hero.id === hero.id)) continue;
    const inMarch = now.some((p) => p.hero.id === hero.id);
    const out = inMarch ? undefined : now.find((p) => !then.some((q) => q.hero.id === p.hero.id));
    const mainFrom = mainSkillPct(entry.enhancement);
    const gain = MAIN_SKILL_PCT[5]! - (out ? out.mainPct : inMarch ? mainFrom : 0);
    if (gain <= 0) continue;
    const atk = heroBuffs(hero, entry.level).filter((b) => b.unlocked && b.stat === 'ATK' && (b.target === type || b.target === 'Troop')).flatMap((b) => {
      const grid = parseTierText(hero.marchSkills.find((m) => m.name === b.skill)?.description ?? '');
      const to = grid ? currentTier(grid, entry.stars, 5) : null;
      const from = grid ? currentTier(grid, entry.stars, entry.enhancement) : null;
      return from !== null && to !== null && to > from ? [{ skill: b.skill, from, to }] : [];
    });
    tips.push({ tip: { hero, entry, shards: shardsBetween(entry.enhancement, 5), mainFrom, atk, replaces: out?.hero ?? null, inMarch }, gain });
  }
  return tips.sort((a, b) => b.gain / b.tip.shards - a.gain / a.tip.shards || b.tip.entry.stars - a.tip.entry.stars || b.tip.entry.level - a.tip.entry.level)[0]?.tip ?? null;
}

/** Troop skill that counts in dens, added up: `total` for the hybrid march, `same` for five of one type (its best four). */
export interface RankedMarch { type: MarchType; total: number; same: number }
/**
 * The troop types the player has heroes for, strongest hybrid march first: most added-up troop skill, then stars.
 * Monster Dens only activate four troop skills of one type, so the hybrid formation is the one for dens.
 */
export function denMarches(heroes: Hero[], roster: Record<string, RosterEntry>): RankedMarch[] {
  return MARCH_TYPES.map((type) => ({ type, picks: recommendMarch(heroes, roster, type, 'advanced').picks }))
    .filter((m) => m.picks.some((p) => p.role === 'core'))
    .map((m) => ({ type: m.type, total: m.picks.reduce((t, p) => t + p.mainPct, 0), stars: m.picks.reduce((t, p) => t + p.entry.stars, 0) }))
    .sort((a, b) => b.total - a.total || b.stars - a.stars)
    .map(({ type, total }) => ({ type, total, same: recommendMarch(heroes, roster, type, 'beginner').picks.slice(0, 4).reduce((t, p) => t + p.mainPct, 0) }));
}
