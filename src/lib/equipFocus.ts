import { gearSlots } from '@/data/seed/progression';
import type { TroopFocus } from '@/types/game';

export const SLOTS = ['Weapon', 'Shield', 'Armour', 'Helm', 'Ring', 'Boots'];
/** Every piece levelled on its own, as in Lord Info: 6 gear pieces, 6 rune sets (tabs) of 4 runes, 3 totems (Bear, Eagle, Wolf) per set I–V, 3 holystones per set I–IV. */
export const PIECES: Record<string, { group: string; items: string[] }[]> = {
  gear: [{ group: 'Gear', items: SLOTS }],
  rune: SLOTS.map((g, i) => ({ group: `Set ${i + 1}`, items: ['1', '2', '3', '4'] })),
  totem: ['I', 'II', 'III', 'IV', 'V'].map((g) => ({ group: `Set ${g}`, items: ['Bear', 'Eagle', 'Wolf'] })),
  holystone: ['I', 'II', 'III', 'IV'].map((g) => ({ group: `Set ${g}`, items: ['Strength', 'Eternal', 'Life'] })),
};
/** Column names for the 4 runes in each set, left to right as in-game. */
export const RUNE_NAMES = ['Infantry', 'Archer', 'Cavalry', 'Troop'];
export const TOTEM_TROOP: Record<string, TroopFocus> = { Bear: 'Infantry', Eagle: 'Archer', Wolf: 'Cavalry' };
/** Whether a piece boosts the chosen troop type (Troop runes, holystones and unknowns count for every type). */
export function forTroop(kind: string, item: string, focus: TroopFocus) {
  if (focus === 'All') return true;
  if (kind === 'rune') { const n = RUNE_NAMES[Number(item) - 1]; return n === focus || n === 'Troop'; }
  if (kind === 'totem') return TOTEM_TROOP[item] === focus;
  if (kind === 'gear') { const g = gearSlots[SLOTS.indexOf(item)]; return !g || g.attack === focus || g.defense === focus; }
  return true;
}
export const pieceKey = (kind: string, group: string, item: string) => `${kind}.${group}.${item}`;

export const EQUIP_NAME: Record<string, string> = { gear: 'Gear', rune: 'Runes', totem: 'Totems', holystone: 'Holystones' };

export interface FocusPick { key: string; name: string; group: string; item: string; lv: number; st: number }

/** Which piece to raise next for a troop type: gear ATK pieces first, then DEF/HP; runes and totems for that troop kept even (Troop runes later); holystones even but after runes and totems. */
export function pickFocus(kind: string, levels: Record<string, number> | undefined, stars: Record<string, number> | undefined, focus: TroopFocus): { pick?: FocusPick; why: string; rule: string } {
  const all = PIECES[kind]!.flatMap((g) => g.items.map((i) => { const key = pieceKey(kind, g.group, i); return { key, group: g.group, item: i, lv: levels?.[key], st: stars?.[key] ?? 0 }; }));
  const label = (p: { group: string; item: string }) => kind === 'gear' ? p.item : kind === 'rune' ? `${RUNE_NAMES[Number(p.item) - 1]} rune (${p.group})` : kind === 'totem' ? `${p.item} totem (${p.group})` : `${p.item} holystone (${p.group})`;
  const lowest = (list: typeof all): FocusPick | undefined => { const p = [...list].filter((x) => x.lv !== undefined).sort((x, y) => x.lv! - y.lv! || x.st - y.st)[0]; return p ? { ...p, lv: p.lv!, name: label(p) } : undefined; };
  if (focus === 'All') return { why: '', rule: 'Pick your main troop type at the top to get a suggestion.' };
  if (kind === 'gear') {
    const atk = all.filter((p) => gearSlots[SLOTS.indexOf(p.item)]?.attack === focus);
    const rest = all.filter((p) => !atk.includes(p) && forTroop('gear', p.item, focus));
    const a = lowest(atk); const r = lowest(rest); const otherTop = Math.max(-1, ...rest.map((p) => p.lv ?? -1));
    const rule = `Raise the gear that gives ${focus} ATK before anything else, then the pieces that give ${focus} DEF and HP.`;
    if (a && (a.lv <= otherTop || !r)) return { pick: a, why: `Boosts ${focus} ATK`, rule };
    return { pick: r ?? a, why: r ? `Boosts ${focus} DEF and HP` : `Boosts ${focus} ATK`, rule };
  }
  if (kind === 'rune') return { pick: lowest(all.filter((p) => RUNE_NAMES[Number(p.item) - 1] === focus)), why: `Your lowest ${focus} rune`, rule: `Keep your ${focus} runes level with each other. Troop runes can wait, as their essence is harder to get.` };
  if (kind === 'totem') return { pick: lowest(all.filter((p) => TOTEM_TROOP[p.item] === focus)), why: `Your lowest ${focus} totem`, rule: `Keep your ${focus} totems level with each other.` };
  return { pick: lowest(all), why: 'Your lowest holystone', rule: 'Keep holystones fairly even too, but they come after runes and totems, as their materials are harder to get.' };
}
