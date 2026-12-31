/**
 * Builder, Tech and Training gear: six pieces each, 3★ to 7★.
 * Source: community wiki, Gear page. Checked in-game (Dec 2026): 6★ Tech pieces, 6★ Builder totals, 3★ Training pieces.
 */
import { applyCost } from '@/lib/modifiers';

export type SetGearId = 'build' | 'tech' | 'train';
type Res = 'food' | 'wood' | 'stone' | 'iron';
export interface SetGearCut { flat: Partial<Record<Res, number>>; pct: Partial<Record<Res, number>>; goldStatue: number; ancientTome: number; inscription: number; trainSpeed: number }

export const SET_GEAR_STARS = [3, 4, 5, 6, 7] as const;
export const SET_GEAR_SLOTS = ['hand', 'offhand', 'body', 'head', 'ring', 'boots'] as const;
export type SetGearSlot = (typeof SET_GEAR_SLOTS)[number];
interface SetGear { name: string; about: string; checked: string; slots: Record<SetGearSlot, { label: string; names: [string, string, string, string, string] }> }

export const SET_GEAR: Record<SetGearId, SetGear> = {
  build: {
    name: 'Builder', about: 'Cuts what each building upgrade costs', checked: 'The 6★ totals match an in-game screenshot; the rest is from the community wiki.',
    slots: {
      hand: { label: 'Sword', names: ['Rapier', 'Ceremonial Sword', 'Sword of Merit', 'King’s Sword', 'Divine General’s Sword'] },
      offhand: { label: 'Scepter', names: ['Scepter', 'Ruby Scepter', 'Duke’s Scepter', 'Lord of Holy Light', 'Flame Genesis'] },
      body: { label: 'Gown', names: ['Silk Gown', 'Velvet Robe', 'Leader Cape', 'Golden Coronation Gown', 'Divine Grace Dress'] },
      head: { label: 'Hat', names: ['Aristocrat Wig', 'Bowler Hat', 'Royal Crown', 'Eternal Mount Paradise', 'Artisan’s Hat'] },
      ring: { label: 'Ring', names: ['Clover Bracelet', 'Agate Scepter', 'Gem Brooch', 'Cube of Age', 'Eternal Ring'] },
      boots: { label: 'Shoes', names: ['Long Shoes', 'Alligator Shoes', 'Golden High Heels', 'Follower of the Gods', 'Artisan’s Boots'] },
    },
  },
  tech: {
    name: 'Tech', about: 'Cuts what each research costs', checked: '6★ pieces checked in-game; the other star levels are from the community wiki.',
    slots: {
      hand: { label: 'Scroll', names: ['Papyrus', 'Parchment', 'Engraved Crystal', 'Arcane Scroll', 'Scroll of Spells'] },
      offhand: { label: 'Pen', names: ['Reed Pen', 'Charcoal Pencil', 'Quill', 'Wisdom Sparkle', 'Flame of Reason'] },
      body: { label: 'Cloak', names: ['Apprentice Robe', 'Mage Robe', 'Magic Cloak', 'Phoenix’s Rebirth', 'Immortal Cloak'] },
      head: { label: 'Hat', names: ['Bonnet', 'Pointy Hat', 'Wisdom Toque', 'Tower of Knowledge', 'Tower of Wisdom'] },
      ring: { label: 'Ring', names: ['Wooden Ring', 'Thorium Ring', 'Elemental Ring', 'Eye of the Void', 'Eye of Omniscience'] },
      boots: { label: 'Boots', names: ['Apprentice Shoes', 'Soft Long Boots', 'Stargazer’s Boots', 'Ether Walker', 'Master’s Boots'] },
    },
  },
  train: {
    name: 'Training', about: 'Raises Training Speed', checked: '3★ pieces checked in-game; the other star levels are from the community wiki.',
    slots: {
      hand: { label: 'Order', names: ['Recruitment Order', 'Haste Recruitment Order', 'Legion Recruitment Order', 'Dauntless Recruitment Order', 'Imperial Recruitment Order'] },
      offhand: { label: 'Watch', names: ['Recruit’s Pocket Watch', 'Sergeant’s Pocket Watch', 'Legion Pocket Watch', 'Governor’s Pocket Watch', 'Commander’s Pocket Watch'] },
      body: { label: 'Coat', names: ['Recruit’s Coat', 'Sergeant’s Coat', 'Legion Coat', 'Governor’s Coat', 'Commander’s Coat'] },
      head: { label: 'Helmet', names: ['Apprentice Helmet', 'Officer Helmet', 'Legion Helmet', 'Governor Helmet', 'Imperial Helmet'] },
      ring: { label: 'Ring', names: ['Inferior Ash Ring', 'Standard Blood Ring', 'Refined Incineration Ring', 'Legendary Corrosion Ring', 'Immortal Devouring Ring'] },
      boots: { label: 'Boots', names: ['Training Boots', 'Private’s Boots', 'Ceremonial Boots', 'Conqueror’s War Boots', 'Scourge War Boots'] },
    },
  },
};

// Per piece, 3★ to 7★. A cost piece cuts food and stone, or wood and iron, by a flat amount, and one resource by a percentage.
const FLAT: Record<'build' | 'tech', Record<Res, number[]>> = {
  build: { food: [1e6, 2e6, 4e6, 4.8e6, 4.8e6], stone: [2e5, 4e5, 8e5, 1e6, 1e6], wood: [5e5, 1e6, 2e6, 2.4e6, 2.4e6], iron: [1e5, 2e5, 4e5, 4.8e5, 4.8e5] },
  tech: { food: [4e5, 8e5, 1.6e6, 2e6, 2e6], stone: [8e4, 1.6e5, 3.2e5, 4e5, 4e5], wood: [8e5, 1.6e6, 3.2e6, 4e6, 4e6], iron: [2e4, 4e4, 8e4, 1e5, 1e5] },
};
/** The whole percentage sits on one piece for food and stone, and is split over two pieces for wood and iron. */
const PCT = { build: [5, 10, 20, 30, 40], tech: [3, 6, 12, 18, 30] };
const SPEED = [2.5, 5, 15, 25, 30];
const CUTS: Record<SetGearSlot, { flat: [Res, Res]; pct: Res; share: number }> = {
  hand: { flat: ['food', 'stone'], pct: 'food', share: 1 }, head: { flat: ['food', 'stone'], pct: 'stone', share: 1 }, boots: { flat: ['food', 'stone'], pct: 'iron', share: 0.5 },
  offhand: { flat: ['wood', 'iron'], pct: 'wood', share: 0.5 }, body: { flat: ['wood', 'iron'], pct: 'wood', share: 0.5 }, ring: { flat: ['wood', 'iron'], pct: 'iron', share: 0.5 },
};

export type Worn = Record<string, number> | undefined;
export const gearKey = (set: SetGearId, slot: SetGearSlot) => `${set}.${slot}`;
/** The star level worn in a slot, or undefined for an empty slot or a level the game doesn't have. */
export const wornStars = (worn: Worn, set: SetGearId, slot: SetGearSlot) => { const n = worn?.[gearKey(set, slot)]; return n && (SET_GEAR_STARS as readonly number[]).includes(n) ? n : undefined; };
export const pieceName = (set: SetGearId, slot: SetGearSlot, stars: number) => SET_GEAR[set].slots[slot].names[stars - 3] ?? '';

const none = (): SetGearCut => ({ flat: {}, pct: {}, goldStatue: 0, ancientTome: 0, inscription: 0, trainSpeed: 0 });

export function pieceCut(set: SetGearId, slot: SetGearSlot, stars: number | undefined): SetGearCut {
  const out = none(); const i = (stars ?? 0) - 3;
  if (SPEED[i] === undefined) return out;
  if (set === 'train') return { ...out, trainSpeed: SPEED[i]! };
  const c = CUTS[slot];
  for (const r of c.flat) out.flat[r] = FLAT[set][r][i]!;
  out.pct[c.pct] = PCT[set][i]! * c.share;
  if (set === 'tech' && stars! >= 6) out.inscription = 5;
  if (set === 'build' && stars! >= 6) out.goldStatue = 5;
  if (set === 'build' && stars! >= 7) out.ancientTome = 5;
  return out;
}

/** Everything worn from one set, added up (without the bonus for a full set). */
export function gearCut(worn: Worn, set: SetGearId): SetGearCut {
  const t = none();
  for (const slot of SET_GEAR_SLOTS) {
    const c = pieceCut(set, slot, wornStars(worn, set, slot));
    for (const k of ['flat', 'pct'] as const) for (const [r, v] of Object.entries(c[k])) t[k][r as Res] = (t[k][r as Res] ?? 0) + v;
    for (const k of ['goldStatue', 'ancientTome', 'inscription', 'trainSpeed'] as const) t[k] += c[k];
  }
  return t;
}

/** The star level of all six pieces when they match: 0 when nothing is worn, undefined when they differ. */
export function sameStars(worn: Worn, set: SetGearId): number | undefined {
  const all = SET_GEAR_SLOTS.map((s) => wornStars(worn, set, s) ?? 0);
  return all.every((n) => n === all[0]) ? all[0] : undefined;
}

/** Extra for wearing six pieces of one star level. */
export function setBonus(set: SetGearId, stars: number | undefined): [string, string][] {
  if (set === 'train') {
    const cap = stars === 5 ? '+300' : stars === 6 ? '+1,000' : stars === 7 ? '+2,000' : '';
    return [...(cap ? [['Barracks Training Capacity', cap] as [string, string]] : []), ...(stars === 7 ? [['Training Speed', '+30%'] as [string, string]] : [])];
  }
  if (stars !== 7) return [];
  return set === 'tech' ? [['Research Speed', '+120%']] : [['Construction Speed', '+60%'], ['Gold Statue', '−30%']];
}

const LABEL: Record<Res, string> = { food: 'Food', wood: 'Wood', stone: 'Stone', iron: 'Iron' };
/** One line per thing the gear changes. */
export function cutLines(c: SetGearCut): [string, string][] {
  const out: [string, string][] = (Object.keys(LABEL) as Res[]).filter((r) => c.flat[r] || c.pct[r])
    .map((r) => [LABEL[r], [c.pct[r] ? `−${c.pct[r]}%` : '', c.flat[r] ? `−${c.flat[r]!.toLocaleString('en-US')}` : ''].filter(Boolean).join(' and ')]);
  if (c.goldStatue) out.push(['Gold Statue', `−${c.goldStatue}%`]);
  if (c.ancientTome) out.push(['Ancient Tome', `−${c.ancientTome}%`]);
  if (c.inscription) out.push(['Inscription', `−${c.inscription}%`]);
  if (c.trainSpeed) out.push(['Training Speed', `+${c.trainSpeed}%`]);
  return out;
}

/** One research's cost with Tech gear on. Percentage first, then the flat cut, as the game does for buildings. */
export const researchCostWith = (base: number, material: string, cut: SetGearCut) =>
  applyCost(base, material === 'inscription' ? cut.inscription : cut.pct[material as Res] ?? 0, cut.flat[material as Res] ?? 0);
