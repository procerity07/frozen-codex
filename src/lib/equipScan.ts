/**
 * Reading equipment levels from Lord Info screenshots.
 * Positions are measured between two steady anchors on the screen: the "LORD INFO" title (top) and the
 * GEAR / RUNE / TOTEM / HOLYSTONE tab row (bottom), so phones with other screen shapes still line up.
 * x is a share of the screenshot width; t is 0 at the title and 1 at the tab row.
 */
export type EquipKind = 'gear' | 'rune' | 'totem' | 'holystone';

export interface SlotSpot { x: number; t: number }

/** Where the "+N" label of each piece sits (left edge x, middle of the label t), in game order. */
export const SLOT_SPOTS: Record<EquipKind, SlotSpot[]> = {
  // Left column top→bottom: Weapon, Shield, Armour; right column: Helm, Ring, Boots.
  gear: [{ x: 0.03, t: 0.268 }, { x: 0.03, t: 0.404 }, { x: 0.03, t: 0.54 }, { x: 0.83, t: 0.268 }, { x: 0.83, t: 0.404 }, { x: 0.83, t: 0.54 }],
  // Infantry, Archer, Cavalry, Troop rune, left to right.
  rune: [{ x: 0.095, t: 0.617 }, { x: 0.315, t: 0.658 }, { x: 0.54, t: 0.658 }, { x: 0.765, t: 0.617 }],
  // Bear, Eagle, Wolf.
  totem: [{ x: 0.14, t: 0.535 }, { x: 0.43, t: 0.546 }, { x: 0.715, t: 0.535 }],
  // Strength, Eternal, Life.
  holystone: [{ x: 0.18, t: 0.404 }, { x: 0.43, t: 0.439 }, { x: 0.69, t: 0.404 }],
};

/** Size of the box read around each label, as a share of the screenshot width. */
const BOX_W = 0.15;
const BOX_H = 0.065;

export interface Word { text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }
export interface Anchors { titleY: number; tabsY: number }
export interface Rect { x: number; y: number; w: number; h: number }

const cy = (w: Word) => (w.bbox.y0 + w.bbox.y1) / 2;

/** Finds the title and tab row. Returns null when the screenshot is not a Lord Info screen. */
export function findAnchors(words: Word[], height: number): Anchors | null {
  const title = words.find((w) => /^LORD$/i.test(w.text.trim()) && cy(w) < height * 0.2)
    ?? words.find((w) => /LORD\s*INFO/i.test(w.text) && cy(w) < height * 0.2);
  const tabs = words.filter((w) => /^(GEAR|RUNE|TOTEM|HOLYSTONE)$/i.test(w.text.trim()) && cy(w) > height * 0.4);
  if (!title || tabs.length < 2) return null;
  const tabsY = tabs.map(cy).sort((a, b) => a - b)[Math.floor(tabs.length / 2)]!;
  return { titleY: cy(title), tabsY };
}

export function slotRects(kind: EquipKind, a: Anchors, width: number): Rect[] {
  const span = a.tabsY - a.titleY;
  return SLOT_SPOTS[kind].map((s) => {
    const y = a.titleY + s.t * span;
    return { x: Math.max(0, (s.x - 0.02) * width), y: y - (BOX_H / 2) * width, w: BOX_W * width, h: BOX_H * width };
  });
}

/** "+16", "+ 9", "#10" → number; anything else → null. */
export function parsePlus(text: string): number | null {
  const m = /[+#]\s?(\d{1,2})(?!\d)/.exec(text.replace(/[Oo]/g, '0').replace(/[lI|]/g, '1'));
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 0 && n <= 60 ? n : null;
}

const inside = (w: Word, r: Rect) => { const x = (w.bbox.x0 + w.bbox.x1) / 2; const y = cy(w); return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; };

export interface SlotRead { value: number | null; sure: boolean }

/**
 * Combines two readings per piece: "+N" words from the whole screenshot that fall in the piece's box,
 * and a separate close-up read of the box. Both agreeing = sure; only one = please check.
 */
export function combineReads(rects: Rect[], words: Word[], crops: (string | null)[]): SlotRead[] {
  return rects.map((r, i) => {
    const fromWord = words.filter((w) => inside(w, r)).map((w) => parsePlus(w.text)).find((v) => v !== null) ?? null;
    const fromCrop = crops[i] ? parsePlus(crops[i]!) : null;
    if (fromWord !== null && fromCrop !== null) return { value: fromCrop, sure: fromWord === fromCrop };
    const v = fromWord ?? fromCrop;
    return { value: v, sure: false };
  });
}

/** One step of the guided scan: which screen and tab to screenshot. */
export interface ScanStep { id: string; kind: EquipKind; group: string; label: string; how: string }

export const SCAN_STEPS: ScanStep[] = [
  { id: 'gear', kind: 'gear', group: 'Gear', label: 'Gear', how: 'Lord Info → GEAR tab (Combat Set).' },
  ...[1, 2, 3, 4, 5, 6].map((n): ScanStep => ({ id: `rune.${n}`, kind: 'rune', group: `Set ${n}`, label: `Rune set ${n}`, how: `Lord Info → RUNE tab → tap the ${['Weapon', 'Shield', 'Armour', 'Helm', 'Ring', 'Boots'][n - 1]} icon (set ${n}).` })),
  ...['I', 'II', 'III', 'IV', 'V'].map((g): ScanStep => ({ id: `totem.${g}`, kind: 'totem', group: `Set ${g}`, label: `Totem ${g}`, how: `Lord Info → TOTEM tab → tap ${g}.` })),
  ...['I', 'II', 'III', 'IV'].map((g): ScanStep => ({ id: `holystone.${g}`, kind: 'holystone', group: `Set ${g}`, label: `Holystone ${g}`, how: `Lord Info → HOLYSTONE tab → tap ${g}.` })),
];
