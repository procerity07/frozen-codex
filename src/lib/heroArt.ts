/**
 * The Codex Collection: which heroes have an enhanced illustration, resolved by hero id only (never guessed from
 * names or images). The resolver picks the best file for a purpose, so higher-resolution originals can be added
 * for the viewer later without changing the viewer. Every app surface (HeroPortrait, gallery, viewer, avatars) uses
 * this resolver with local files only. Unknown ids get no image (an initial is shown), never another hero's picture.
 */
export const ART_W = 320;
export const ART_H = 448;
export const ART_RATIO = ART_W / ART_H; // 5:7

export type ArtPurpose = 'viewer' | 'grid' | 'thumb';
export interface ArtTables { art: Record<string, number>; thumb: Record<string, number>; hires: Record<string, number> }
export interface ResolvedArt { kind: 'enhanced' | 'hires' | 'none'; source?: number; width: number; height: number }

export const has = (t: Record<string, number>, id: string) => Object.prototype.hasOwnProperty.call(t, id);

export function resolveArt(t: ArtTables, id: string, purpose: ArtPurpose): ResolvedArt {
  if (purpose === 'viewer' && has(t.hires, id)) return { kind: 'hires', source: t.hires[id], width: 0, height: 0 };
  if (purpose === 'thumb' && has(t.thumb, id)) return { kind: 'enhanced', source: t.thumb[id], width: 120, height: 168 };
  if (has(t.art, id)) return { kind: 'enhanced', source: t.art[id], width: ART_W, height: ART_H };
  return { kind: 'none', width: 0, height: 0 };
}

/** Largest 5:7 box that fits the space, never scaled past `maxScale` × the file size (avoids heavy upscaling). */
export function fitArt(availW: number, availH: number, natW = ART_W, natH = ART_H, maxScale = 2.5): { width: number; height: number } {
  if (availW <= 0 || availH <= 0) return { width: 0, height: 0 };
  const s = Math.min(availW / natW, availH / natH, maxScale);
  return { width: Math.floor(natW * s), height: Math.floor(natH * s) };
}

/** Index after a step, wrapping around; -1 when the collection is empty. */
export function step(i: number, by: number, n: number): number { return n ? (((i + by) % n) + n) % n : -1; }

/** Deterministic shuffle order (so pausing/resuming keeps the same sequence) that starts at `start`. */
export function shuffleOrder(n: number, start: number, seed: number): number[] {
  const rest = [...Array(n).keys()].filter((i) => i !== start);
  let x = seed >>> 0 || 1;
  for (let i = rest.length - 1; i > 0; i--) { x = (x * 1664525 + 1013904223) >>> 0; const j = x % (i + 1); [rest[i], rest[j]] = [rest[j]!, rest[i]!]; }
  return n ? [start, ...rest] : [];
}

export const SHOWCASE_INTERVALS = [5, 8, 12, 20] as const;
export type ShowcaseInterval = (typeof SHOWCASE_INTERVALS)[number];

export const TRANSPARENCY = 'The Codex Collection features enhanced, AI-assisted illustrations inspired by in-game character references. These unofficial interpretations may differ from the original artwork in Puzzles & Chaos.';

/** Gesture intent from a finished drag at default zoom: horizontal swipe navigates, a clear downward swipe closes. */
export function swipeIntent(dx: number, dy: number, vx: number, vy: number, zoomed: boolean): 'next' | 'prev' | 'close' | null {
  if (zoomed) return null;
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (ax > 60 && ax > ay * 1.5) return dx < 0 ? 'next' : 'prev';
  if (Math.abs(vx) > 800 && ax > 25 && ax > ay * 1.5) return vx < 0 ? 'next' : 'prev';
  if (dy > 120 && ay > ax * 1.5) return 'close';
  if (vy > 1000 && dy > 60 && ay > ax * 1.5) return 'close';
  return null;
}

/** The viewer's collection label for the gallery's current filters, e.g. "Cavalry Heroes". Never a fixed count. */
export function collectionLabel(f: { query?: string; units?: string[]; elements?: string[]; rarities?: number[]; own?: string; favourites?: boolean; enhancedOnly?: boolean }): string {
  const units = f.units ?? [], els = f.elements ?? [], rars = f.rarities ?? [];
  const others = (f.query?.trim() ? 1 : 0) + els.length + rars.length + (f.own && f.own !== 'all' ? 1 : 0) + (f.enhancedOnly ? 1 : 0);
  if (f.favourites && !others && !units.length) return 'Favourite Heroes';
  if (!f.favourites && !others && units.length === 1) return `${units[0]} Heroes`;
  if (!f.favourites && units.length === 0 && others === 1 && f.own === 'owned') return 'Owned Heroes';
  if (!f.favourites && !others && !units.length) return 'All Heroes';
  return 'Filtered Heroes';
}

/** Local sources to try in order for a portrait slot: the preferred size, then the other size for the same id. */
export function portraitSources(t: ArtTables, id: string, small: boolean): number[] {
  const a = has(t.art, id) ? t.art[id]! : undefined, th = has(t.thumb, id) ? t.thumb[id]! : undefined;
  return (small ? [th, a] : [a, th]).filter((x): x is number => x != null);
}

/** Focal point for square and circle crops (CSS object-position percentages). Default keeps the face in frame. */
export const DEFAULT_FOCUS = { x: 50, y: 25 };
export const HERO_FOCUS: Record<string, { x: number; y: number }> = {
  // Paired portrait: Ivy sits above Snowball, so frame higher to keep both faces.
  'snowball-and-ivy': { x: 50, y: 10 },
};
export const heroFocus = (id: string) => (has(HERO_FOCUS as unknown as Record<string, number>, id) ? HERO_FOCUS[id]! : DEFAULT_FOCUS);

/** Hero Gallery columns from the measured content width (independent of the app-wide useColumns). */
export function galleryColumns(width: number, gap = 8): number {
  if (width <= 0) return 3;
  const min = width < 340 ? 130 : width < 560 ? 104 : width < 1000 ? 140 : 148;
  return Math.max(2, Math.min(8, Math.floor((width + gap) / (min + gap))));
}
