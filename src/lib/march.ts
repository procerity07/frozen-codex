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
import { clampEntry, enhancementLabel, type RosterEntry } from './roster';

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

  const low = picks.filter((p) => p.entry.enhancement < 5 && p.role === 'core');
  if (low.length) notes.push(`${low.map((p) => p.hero.name).join(', ')} ${low.length === 1 ? 'is' : 'are'} below +5. Reaching +5 raises the troop skill to 500%, the biggest single upgrade.`);
  // Every hero should have all troop skills unlocked: say who needs levels, and for what.
  for (const p of picks) {
    if (!p.locked.length) continue;
    const need = Math.max(...p.locked.map((b) => b.unlockLevel ?? 0));
    notes.push(`Level up ${p.hero.name} to Lv. ${need} (now ${p.entry.level}) to unlock ${p.locked.map((b) => b.skill).join(', ')}.`);
  }
  if (picks.length < 5) notes.push(`Add more ${type} heroes (or a hybrid / Troop ATK hero of another type) to fill all five slots.`);
  return { type, mode, picks, notes };
}
