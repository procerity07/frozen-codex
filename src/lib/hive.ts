/**
 * Pure hive-planner logic (no React Native imports, so it is testable in Node).
 * The plan is a grid of map tiles. Castles, the Fort, the Gate and Alliance Gather cover 2×2 tiles;
 * outposts cover 2×2 tiles and blocked spots 1 tile. Coordinates step 1 per tile.
 */

export type PieceKind = 'member' | 'fort' | 'gate' | 'gather' | 'warehouse' | 'hospital' | 'outpost' | 'blocked';
export type HiveColor = 'gold' | 'red' | 'orange' | 'purple' | 'green' | 'blue' | 'pink' | 'grey';

export interface HivePiece { id: string; kind: PieceKind; col: number; row: number; size: number; name?: string; color?: HiveColor }

export interface StrayPiece extends HivePiece { reason: string }
/** A piece an app update moved to a new tile, so the player can check it. */
export interface MovedPiece { id: string; kind: PieceKind; name?: string; from: { col: number; row: number }; to: { col: number; row: number } }

/** A rectangle of plan tiles held by another alliance (col1/row1 exclusive). */
export interface OtherArea { id: string; name: string; col0: number; row0: number; col1: number; row1: number }

export interface Hive {
  v: 2;
  id: string;
  name: string;
  /** Plan size in map tiles. */
  cols: number;
  rows: number;
  pieces: HivePiece[];
  /** A tile whose in-game coordinates are known. */
  ref: { col: number; row: number; x: number; y: number };
  /** Whether in-game Y grows going down the plan (true) or up (false). */
  yDown: boolean;
  members: string[];
  /** What each colour means in this plan (editable). */
  legend: Record<HiveColor, string>;
  /** Width of an outpost's territory in map tiles (shown as a green outline). */
  outpostTiles?: number;
  /** Map background: white (default) or dark. Kept on this phone only. */
  dark?: boolean;
  /** Flat 2D view (coloured tiles with names) instead of 3D buildings. Kept on this phone only. */
  flat?: boolean;
  /** X:Y written on every square. Kept on this phone only. */
  coords?: boolean;
  /** Pieces an app update couldn't put back (the rules changed and there was no room). Kept, never deleted,
   *  until the player places or removes them. */
  stray?: StrayPiece[];
  /** Pieces an app update moved, shown once so the player can check them; cleared when they tap OK. */
  moved?: MovedPiece[];
  /** Ground held by other alliances' hives: shown on the map, and nothing of ours is placed there. */
  others?: OtherArea[];
  /** Terrain nobody can move to or build on (mountains, water…): shown on the map, kept clear by placing and auto layout. */
  terrain?: OtherArea[];
  /** True for plans on the shared world grid (every plan since the world map); older plans are moved onto it on load. */
  world?: boolean;
}

export const KIND_LABELS: Record<PieceKind, string> = {
  member: 'Member castle', fort: 'Fort', gate: 'Gate', gather: 'Alliance Gather', warehouse: 'Alliance Warehouse', hospital: 'Alliance Hospital', outpost: 'Outpost', blocked: 'Blocked',
};
export const KIND_SIZE: Record<PieceKind, number> = { member: 2, fort: 3, gate: 3, gather: 2, warehouse: 2, hospital: 2, outpost: 2, blocked: 1 };

/** Order shown in the picker: Alliance member, Farm, Alliance building first. */
export const HIVE_COLORS: HiveColor[] = ['gold', 'green', 'blue', 'red', 'orange', 'purple', 'pink', 'grey'];
export const HIVE_COLOR_HEX: Record<HiveColor, string> = {
  gold: '#F5B83D', red: '#EF4444', orange: '#F97316', purple: '#A855F7', green: '#22C55E', blue: '#38BDF8', pink: '#EC4899', grey: '#94A3B8',
};
export const DEFAULT_LEGEND: Record<HiveColor, string> = {
  gold: 'Alliance member', green: 'Farm', blue: 'Alliance building', red: 'R4 / R5', orange: 'Rally leader', purple: 'Ally / guest', pink: 'Other', grey: 'Inactive',
};
/** Colour every new member castle gets automatically. */
export const MEMBER_COLOR: HiveColor = 'gold';
/** Labels from the first version; plans still using them get the new defaults. */
const OLD_DEFAULTS: Record<HiveColor, string> = {
  gold: 'R4 / R5', red: 'Rally leader', orange: 'Fighter', purple: 'Support', green: 'Farm', blue: 'Alliance building', pink: 'Ally / guest', grey: 'Inactive',
};
const isColor = (c: unknown): c is HiveColor => typeof c === 'string' && (HIVE_COLORS as string[]).includes(c);
const KINDS = Object.keys(KIND_SIZE) as PieceKind[];
const isKind = (k: unknown): k is PieceKind => typeof k === 'string' && (KINDS as string[]).includes(k);

export const MAX_SIDE = 60;
/** Realm map edges seen in-game (corners X:1 Y:1, X:533 Y:1, X:1 Y:1065, X:533 Y:~1061-1065). */
export const MAP_X = { min: 1, max: 533 };
export const MAP_Y = { min: 1, max: 1065 };

/** Landmarks read from in-game screens (Realm 453). */
export const LANDMARKS: { name: string; x: number; y: number }[] = [
  { name: 'Hall of Might', x: 267, y: 533 },
  { name: 'North Spire', x: 267, y: 521 },
  { name: 'East Spire', x: 278, y: 532 },
  { name: 'South Spire', x: 267, y: 543 },
  { name: 'West Spire', x: 256, y: 532 },
];
export const CENTER = { x: 267, y: 533 };
/**
 * Grass starts at the forest's edge and runs GRASS_R X/Y steps out from each side of it (the same diamond shape as
 * the forest, so 40 + GRASS_R steps from the Hall of Might, added). Beyond that the map is left blank.
 */
export const GRASS_R = 400;
/**
 * Zones as tile squares around the Hall of Might, in tiles along the game's two diagonal directions
 * (u = (dX + dY) / 2, v = (dY - dX) / 2). The lake runs -6..5 each way: the four spires sit exactly on its
 * corners and shore tiles 261:525, 274:526, 261:541, 273:541 are just outside. The forest runs -20..19, from
 * the corners seen in-game at 227:533, 307:533, 267:493 and 267:573 (within a tile). Both are an even number
 * of tiles, so their edges fall on the 2×2 castle grid.
 */
export const ZONE = { lake: { from: -6, to: 5 }, forest: { from: -20, to: 20 } };
/**
 * Lakes and mountains out on the grass, in the same tile directions from the Hall of Might (u, v). Nobody can move
 * there. Each was read from in-game teleport screens (Realm 453): the tiles round it are open, the block between them
 * is not. In order: the lake 242:498 to 242:506 (5×5); the lake 270:472 to 269:479 (4×5; the game's own teleport
 * preview marks 270:472 and 271:473 as blocked); the mountain 281:481 to 281:485 (3×3); the mountain 307:499 to
 * 307:503 (3×3; its lower right side was not tapped, the edge there comes from the matching picture); the lake
 * 309:489 to 308:496 (4×5); the big mountain 313:525 to 312:530 (3×4); the small one 317:527 to 317:529 (2×2);
 * the biggest one 313:563 to 313:569 (4×4); 283:567 to 282:572 (3×4); 294:584 to 294:588 (3×3).
 * The lake below that last one: 293:591 to 292:598 (4×5). The mountain 229:571 to 229:577 (4×4);
 * the small lake 250:574 to 249:579 (3×4); the lake 214:556 to 214:564 (5×5);
 * the mountain 195:529 to 195:533 (3×3) and the small one above it 195:525 to 195:527 (2×2).
 */
export const LANDFORMS: readonly { kind: 'lake' | 'mountain'; u0: number; v0: number; u1: number; v1: number }[] = [
  { kind: 'lake', u0: -30, v0: -5, u1: -26, v1: -1 },
  { kind: 'lake', u0: -29, v0: -32, u1: -26, v1: -28 },
  { kind: 'mountain', u0: -19, v0: -33, u1: -17, v1: -31 },
  { kind: 'mountain', u0: 3, v0: -37, u1: 5, v1: -35 },
  { kind: 'lake', u0: -1, v0: -43, u1: 2, v1: -39 },
  { kind: 'mountain', u0: 19, v0: -27, u1: 21, v1: -24 },
  { kind: 'mountain', u0: 22, v0: -28, u1: 23, v1: -27 },
  { kind: 'mountain', u0: 38, v0: -8, u1: 41, v1: -5 },
  { kind: 'mountain', u0: 25, v0: 9, u1: 27, v1: 12 },
  { kind: 'mountain', u0: 39, v0: 12, u1: 41, v1: 14 },
  { kind: 'lake', u0: 42, v0: 16, u1: 45, v1: 20 },
  { kind: 'mountain', u0: 0, v0: 38, u1: 3, v1: 41 },
  { kind: 'lake', u0: 12, v0: 29, u1: 14, v1: 32 },
  { kind: 'lake', u0: -15, v0: 38, u1: -11, v1: 42 },
  { kind: 'mountain', u0: -38, v0: 34, u1: -36, v1: 36 },
  { kind: 'mountain', u0: -40, v0: 32, u1: -39, v1: 33 },
];
/** Legend steps (X and Y added) from the Hall for the forest band, rounded. */
export const ZONE_R = { hall: 12, forest: 40 };
/** Map zone of a coordinate. */
export function zoneOf(x: number, y: number): 'Hall of Might area' | 'Forest ring' | 'Outer realm' {
  const dx = x - CENTER.x, dy = y - CENTER.y;
  const u = Math.floor((dx + dy) / 2), v = Math.floor((dy - dx) / 2);
  const inside = (z: { from: number; to: number }) => u >= z.from && u <= z.to && v >= z.from && v <= z.to;
  if (inside(ZONE.lake)) return 'Hall of Might area';
  if (inside(ZONE.forest)) return 'Forest ring';
  return 'Outer realm';
}

/** Describes any part of the plan that falls off the realm map, or null when it all fits. */
/** True when a tile's in-game coordinates are inside the realm. */
export function onMap(h: Hive, col: number, row: number): boolean {
  const c = coordsOf(h, col, row);
  return c.x >= MAP_X.min && c.x <= MAP_X.max && c.y >= MAP_Y.min && c.y <= MAP_Y.max;
}

export function offMap(h: Hive): string | null {
  if (h.world) return null; // world plans cannot hold anything off the map
  if (h.ref.x === 0 && h.ref.y === 0) return null; // coordinates not set yet
  const cs = [coordsOf(h, 0, 0), coordsOf(h, h.cols - 1, 0), coordsOf(h, 0, h.rows - 1), coordsOf(h, h.cols - 1, h.rows - 1)];
  const xs = [Math.min(...cs.map((c) => c.x)), Math.max(...cs.map((c) => c.x))];
  const ys = [Math.min(...cs.map((c) => c.y)), Math.max(...cs.map((c) => c.y))];
  const out: string[] = [];
  if (xs[0]! < MAP_X.min || xs[1]! > MAP_X.max) out.push(`X ${xs[0]}–${xs[1]} (map is ${MAP_X.min}–${MAP_X.max})`);
  if (ys[0]! < MAP_Y.min || ys[1]! > MAP_Y.max) out.push(`Y ${ys[0]}–${ys[1]} (map is ${MAP_Y.min}–${MAP_Y.max})`);
  return out.length ? `Part of this plan is off the map: ${out.join(', ')}.` : null;
}
export const DEFAULT_OUTPOST_TILES = 10;
/** The Alliance Fort's own territory, in tiles wide (in-game: 15×15, centred on the 3×3 Fort). */
export const FORT_TERRITORY_TILES = 15;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number.isFinite(n) ? n : lo)));
let seq = 0;
export const pieceId = () => `p${Date.now().toString(36)}${(seq++).toString(36)}`;

/** Every plan is the whole map: the Hall of Might, the forest and the grass out to GRASS_R past the forest's edge. */
// Fixed so saved whole-map plans keep their tiles (the forest edge was corrected from 19 to 20 after plans were saved).
export const WORLD_HALF = 220;
export const WORLD = WORLD_HALF * 2;
/** World tile of the Hall of Might, whose coordinates anchor every plan. */
export const WORLD_REF = { col: WORLD_HALF, row: WORLD_HALF, x: CENTER.x, y: CENTER.y };

export function newHive(id: string, name = 'Main hive'): Hive {
  return { v: 2, id, name, cols: WORLD, rows: WORLD, pieces: [], ref: { ...WORLD_REF }, yDown: true, members: [], legend: { ...DEFAULT_LEGEND }, world: true };
}

/** A small plan (the old fixed-size grid) for code that still needs one, e.g. tests and first-version imports. */
export function smallHive(id: string, name: string, cols: number, rows: number): Hive {
  const c = clamp(cols, 2, MAX_SIDE), r = clamp(rows, 2, MAX_SIDE);
  return { v: 2, id, name, cols: c, rows: r, pieces: [], ref: { col: 0, row: r - 2, x: 0, y: 0 }, yDown: true, members: [], legend: { ...DEFAULT_LEGEND } };
}

const covers = (p: HivePiece, col: number, row: number) => col >= p.col && col < p.col + p.size && row >= p.row && row < p.row + p.size;
export const pieceAt = (h: Hive, col: number, row: number) => h.pieces.find((p) => covers(p, col, row)) ?? null;

/** True when any tile of a size×size piece at col/row is in the forest ring or the lake (nothing can be built there). */
export function inForest(h: Hive, col: number, row: number, size: number): boolean {
  // Only whole-map plans have the real forest; small plans exist only briefly while old saves are converted.
  if (!h.world || !(h.ref.x || h.ref.y)) return false;
  const hall = tileOf(h, CENTER.x, CENTER.y);
  const hc = Math.round(hall.col), hr = Math.round(hall.row), F = ZONE.forest;
  // The piece overlaps the forest square when their column and row ranges both overlap.
  return col - hc <= F.to && col + size - 1 - hc >= F.from && row - hr <= F.to && row + size - 1 - hr >= F.from;
}

/** True when any tile of a size×size piece at col/row is on one of the lakes or mountains out on the grass. */
export function inLandform(h: Hive, col: number, row: number, size: number): boolean {
  if (!h.world || !(h.ref.x || h.ref.y)) return false;
  const hall = tileOf(h, CENTER.x, CENTER.y), u = col - Math.round(hall.col), v = row - Math.round(hall.row);
  return LANDFORMS.some((l) => u <= l.u1 && u + size - 1 >= l.u0 && v <= l.v1 && v + size - 1 >= l.v0);
}

/** True when a piece of `size` fits at col/row inside the plan without overlapping others (except `ignoreId`)
 *  and without touching the forest or lake. */
/** The other alliance's area covering this tile, if any. */
export const otherAt = (h: Hive, col: number, row: number) => (h.others ?? []).find((o) => col >= o.col0 && col < o.col1 && row >= o.row0 && row < o.row1) ?? null;
/** True when a size×size piece at col/row overlaps another alliance's area. */
export const inOther = (h: Hive, col: number, row: number, size: number) => (h.others ?? []).some((o) => col < o.col1 && col + size > o.col0 && row < o.row1 && row + size > o.row0);
/** Names offered when marking terrain (any other name can be typed). */
export const TERRAIN_NAMES = ['Unavailable', 'Mountain', 'Water', 'Rocks'] as const;
/** The terrain area covering this tile, if any. */
export const terrainAt = (h: Hive, col: number, row: number) => (h.terrain ?? []).find((o) => col >= o.col0 && col < o.col1 && row >= o.row0 && row < o.row1) ?? null;
/** Terrain is often marked square by square, so a plan holds many more pieces of it than other alliances' areas. */
export const MAX_TERRAIN = 2000;
let tseq = 0;
const terrainId = () => `t${Date.now().toString(36)}${(tseq++).toString(36)}`;
/** Marks a box of tiles as terrain (merged on the map with any terrain of the same name). Null when the limit is reached. */
export function addTerrain(h: Hive, box: Area, name: string): Hive | null {
  const list = h.terrain ?? [];
  if (list.length >= MAX_TERRAIN) return null;
  const n = name.trim().slice(0, 30) || 'Unavailable';
  return { ...h, terrain: [...list, { id: terrainId(), name: n, col0: box.col0, row0: box.row0, col1: box.col1, row1: box.row1 }] };
}
/**
 * Tapping one square in terrain mode: an open square becomes terrain; a terrain square is cleared, splitting any
 * box it was part of into the pieces around it, so the rest of that terrain stays.
 */
export function toggleTerrainTile(h: Hive, col: number, row: number, name: string): Hive | null {
  const list = h.terrain ?? [];
  const hit = list.filter((o) => col >= o.col0 && col < o.col1 && row >= o.row0 && row < o.row1);
  if (!hit.length) return addTerrain(h, { col0: col, row0: row, col1: col + 1, row1: row + 1 }, name);
  const out = list.filter((o) => !hit.includes(o));
  for (const o of hit) {
    const parts: Area[] = [
      { col0: o.col0, row0: o.row0, col1: o.col1, row1: row }, // above
      { col0: o.col0, row0: row + 1, col1: o.col1, row1: o.row1 }, // below
      { col0: o.col0, row0: row, col1: col, row1: row + 1 }, // left
      { col0: col + 1, row0: row, col1: o.col1, row1: row + 1 }, // right
    ];
    for (const a of parts) if (a.col1 > a.col0 && a.row1 > a.row0) out.push({ id: terrainId(), name: o.name, ...a });
  }
  if (out.length > MAX_TERRAIN) return null;
  if (out.length) return { ...h, terrain: out };
  const { terrain: _cleared, ...rest } = h; // eslint-disable-line @typescript-eslint/no-unused-vars
  return rest;
}
/** True when a size×size piece at col/row overlaps terrain. */
export const inTerrain = (h: Hive, col: number, row: number, size: number) => (h.terrain ?? []).some((o) => col < o.col1 && col + size > o.col0 && row < o.row1 && row + size > o.row0);

export function canPlace(h: Hive, col: number, row: number, size: number, ignoreId?: string): boolean {
  if (col < 0 || row < 0 || col + size > h.cols || row + size > h.rows) return false;
  if (inForest(h, col, row, size) || inLandform(h, col, row, size)) return false;
  if (inOther(h, col, row, size)) return false;
  if (inTerrain(h, col, row, size)) return false;
  // On the world grid, the grass reaches past the realm's east and west edges: nothing can go there.
  if (h.world && !(onMap(h, col, row) && onMap(h, col + size - 1, row) && onMap(h, col, row + size - 1) && onMap(h, col + size - 1, row + size - 1))) return false;
  return !h.pieces.some((p) => p.id !== ignoreId && p.col < col + size && col < p.col + p.size && p.row < row + size && row < p.row + p.size);
}

function cleanPiece(p: Partial<HivePiece> & { kind: PieceKind; col: number; row: number }): HivePiece {
  const name = p.name?.trim().slice(0, 40);
  return {
    id: p.id ?? pieceId(), kind: p.kind, col: p.col, row: p.row, size: KIND_SIZE[p.kind],
    ...(p.kind === 'member' && name ? { name } : {}),
    ...(isColor(p.color) ? { color: p.color } : {}),
  };
}

/** Adds or replaces a piece. Returns null when it does not fit there (or a member castle has no name). */
/** The game allows an alliance at most 5 outposts. */
export const MAX_OUTPOSTS = 5;
export const outpostCount = (h: Hive) => h.pieces.filter((p) => p.kind === 'outpost').length;

export function putPiece(h: Hive, p: Partial<HivePiece> & { kind: PieceKind; col: number; row: number }): Hive | null {
  const piece = cleanPiece(p);
  if (piece.kind === 'outpost' && !h.pieces.some((x) => x.id === piece.id) && outpostCount(h) >= MAX_OUTPOSTS) return null;
  if (piece.kind === 'member' && !piece.name) return null;
  if (!canPlace(h, piece.col, piece.row, piece.size, piece.id)) return null;
  const stray = h.stray?.filter((x) => x.id !== piece.id);
  return { ...h, pieces: [...h.pieces.filter((x) => x.id !== piece.id), piece], ...(stray ? { stray } : {}) };
}

/** Removes a waiting piece for good (the player chose to). */
/** Clears the list of pieces an update moved, once the player has seen it. */
export const clearMoved = (h: Hive): Hive => { const { moved: _m, ...rest } = h; return rest; };
export const removeStray = (h: Hive, id: string): Hive => ({ ...h, stray: (h.stray ?? []).filter((p) => p.id !== id) });

export const removePiece = (h: Hive, id: string): Hive => ({ ...h, pieces: h.pieces.filter((p) => p.id !== id) });

/**
 * The game's tiles run diagonally to X and Y: one tile along the plan's columns is X+1 Y+1, one tile along its
 * rows is X-1 Y+1 (every real coordinate has an even X+Y). The game screen shows X across and Y at half scale,
 * so the plan is drawn as diamonds at the same angle as the game.
 */
export function coordsOf(h: Hive, col: number, row: number): { x: number; y: number } {
  const dc = col - h.ref.col, dr = row - h.ref.row;
  return { x: h.ref.x + (dc - dr), y: h.ref.y + (h.yDown ? 1 : -1) * (dc + dr) };
}

/** Plan tile (may be outside the plan, may be fractional) holding an in-game coordinate. */
export function tileOf(h: Hive, x: number, y: number): { col: number; row: number } {
  const dx = x - h.ref.x, dy = (y - h.ref.y) * (h.yDown ? 1 : -1);
  return { col: h.ref.col + (dx + dy) / 2, row: h.ref.row + (dy - dx) / 2 };
}

/** Resizes the plan; pieces that no longer fit are removed. */
export function resize(h: Hive, cols: number, rows: number): Hive {
  const c = clamp(cols, 2, MAX_SIDE);
  const r = clamp(rows, 2, MAX_SIDE);
  return {
    ...h, cols: c, rows: r,
    pieces: h.pieces.filter((p) => p.col + p.size <= c && p.row + p.size <= r),
    ref: { ...h.ref, col: Math.min(h.ref.col, c - 1), row: Math.min(h.ref.row, r - 1) },
  };
}

export const placedNames = (h: Hive) => new Set(h.pieces.filter((p) => p.kind === 'member' && p.name).map((p) => p.name!.toLowerCase()));
export const unplaced = (h: Hive) => { const p = placedNames(h); return h.members.filter((m) => !p.has(m.toLowerCase())); };

/** The member list keeps at most this many names. */
export const MAX_LIST_NAMES = 300;

/** All the unique names in pasted text (one per line, or comma-separated), before the list limit. */
function allNames(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/[\n,;]+/)) {
    const n = raw.trim().slice(0, 40);
    if (n && !seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); out.push(n); }
  }
  return out;
}

/** Splits pasted text (one name per line, or comma-separated) into unique names. */
export function parseMembers(text: string): string[] {
  return allNames(text).slice(0, MAX_LIST_NAMES);
}

/** How many names in the pasted text are past the list limit and so left out. */
export const namesOverLimit = (text: string) => Math.max(0, allNames(text).length - MAX_LIST_NAMES);

export function findName(h: Hive, query: string): HivePiece[] {
  const q = query.trim().toLowerCase();
  return q ? h.pieces.filter((p) => p.kind === 'member' && p.name?.toLowerCase().includes(q)) : [];
}

/** Tile ranges covered by each outpost's and the Fort's territory (the green outlines), clipped to the plan. */
export function outpostAreas(h: Hive): { col0: number; row0: number; col1: number; row1: number }[] {
  return [...territory(h, 'outpost', Math.max(1, h.outpostTiles ?? DEFAULT_OUTPOST_TILES)), ...territory(h, 'fort', FORT_TERRITORY_TILES)];
}

/** Tile ranges of one kind's territory: `span` tiles wide, centred on the piece, never into the forest. */
function territory(h: Hive, kind: 'outpost' | 'fort', span: number): { col0: number; row0: number; col1: number; row1: number }[] {
  const size = KIND_SIZE[kind];
  const before = Math.floor(Math.max(0, span - size) / 2);
  const after = Math.max(0, span - size) - before + size - 1;
  const real = !!h.world && !!(h.ref.x || h.ref.y);
  const hall = real ? tileOf(h, CENTER.x, CENTER.y) : null;
  const F = ZONE.forest;
  const fc0 = hall ? Math.round(hall.col) + F.from : 0, fc1 = hall ? Math.round(hall.col) + F.to : -1;
  const fr0 = hall ? Math.round(hall.row) + F.from : 0, fr1 = hall ? Math.round(hall.row) + F.to : -1;
  return h.pieces.filter((p) => p.kind === kind).map((p) => {
    const a = {
      col0: Math.max(0, p.col - before), row0: Math.max(0, p.row - before),
      col1: Math.min(h.cols - 1, p.col + after), row1: Math.min(h.rows - 1, p.row + after),
    };
    // The territory never reaches into the forest: cut it back at the forest edge, on the side the outpost faces.
    if (!hall || a.col1 < fc0 || a.col0 > fc1 || a.row1 < fr0 || a.row0 > fr1) return a;
    const cuts: typeof a[] = [];
    if (p.col > fc1) cuts.push({ ...a, col0: fc1 + 1 });
    if (p.col + size - 1 < fc0) cuts.push({ ...a, col1: fc0 - 1 });
    if (p.row > fr1) cuts.push({ ...a, row0: fr1 + 1 });
    if (p.row + size - 1 < fr0) cuts.push({ ...a, row1: fr0 - 1 });
    const area = (r: typeof a) => (r.col1 - r.col0 + 1) * (r.row1 - r.row0 + 1);
    return cuts.sort((x, y) => area(y) - area(x))[0] ?? a;
  });
}

/** Fills in any missing colour labels (older plans and imports). */
export function normalizeLegend(raw: unknown): Record<HiveColor, string> {
  const r = (typeof raw === 'object' && raw ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_LEGEND };
  // A plan still holding most of the first version's names is that old; one or two of them were chosen by the player.
  const changed = HIVE_COLORS.filter((c) => OLD_DEFAULTS[c] !== DEFAULT_LEGEND[c]);
  const old = changed.filter((c) => r[c] === OLD_DEFAULTS[c]).length >= 3;
  for (const c of HIVE_COLORS) {
    const v = typeof r[c] === 'string' ? (r[c] as string).trim() : '';
    if (v && !(old && v === OLD_DEFAULTS[c])) out[c] = v.slice(0, 24);
  }
  return out;
}

/** Brings any saved or imported plan (including first-version square plans) to the tile format. */
/**
 * Places a piece from an older plan. The Fort grew from 2×2 to 3×3, so an old Fort that no longer
 * fits is nudged up/left by a tile, or the plan grows by one tile, instead of being lost.
 */
const offsetCache = new Map<number, [number, number][]>();
function offsets(radius: number): [number, number][] {
  let list = offsetCache.get(radius);
  if (!list) {
    list = [];
    for (let dc = -radius; dc <= radius; dc++) for (let dr = -radius; dr <= radius; dr++) if (dc || dr) list.push([dc, dr]);
    list.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
    offsetCache.set(radius, list);
  }
  return list;
}

/** A plan where more pieces than this don't fit is damaged: the rest wait to be placed by hand, because searching for a
 *  spot for each would freeze the page. */
const MAX_SEARCHES = 200;

function placeOld(out: Hive, p: Partial<HivePiece> & { kind: PieceKind; col: number; row: number }): Hive {
  const direct = putPiece(out, p);
  if (direct) return direct;
  if ((out.moved?.length ?? 0) + (out.stray?.length ?? 0) >= MAX_SEARCHES) return p.kind === 'member' && !p.name?.trim() ? out : { ...out, stray: [...(out.stray ?? []), { ...cleanPiece(p), reason: 'no free space nearby' }] };
  const placed = placeMoved(out, p);
  if (placed.pieces.length <= out.pieces.length) return placed; // dropped (no name) or kept aside
  // Note where it went.
  const np = placed.pieces[placed.pieces.length - 1]!;
  const rec: MovedPiece = { id: np.id, kind: np.kind, ...(np.name ? { name: np.name } : {}), from: { col: p.col, row: p.row }, to: { col: np.col, row: np.row } };
  return { ...placed, moved: [...(placed.moved ?? []).filter((m) => m.id !== np.id), rec] };
}

function placeMoved(out: Hive, p: Partial<HivePiece> & { kind: PieceKind; col: number; row: number }): Hive {
  if (p.kind === 'member' && !p.name?.trim()) return out; // A castle with no name holds nothing to keep.
  // Closest free spot first.
  const near = (radius: number, plan: Hive) => {
    for (const [dc, dr] of offsets(radius)) { const n = putPiece(plan, { ...p, col: p.col + dc, row: p.row + dr }); if (n) return n; }
    return null;
  };
  const forest = inForest(out, p.col, p.row, KIND_SIZE[p.kind]);
  // A piece saved inside the forest (allowed before) moves out to the nearest open ground.
  if (forest) { const n = near(50, out); if (n) return n; }
  // Anything else that no longer fits (it grew, or a neighbour grew into it) goes to the nearest free spot; if
  // there is none, the plan grows a tile at a time (small plans only).
  let plan = out;
  for (let grow = 0; grow < 4; grow++) {
    const n = near(6, plan);
    if (n) return n;
    if (out.world) break;
    plan = { ...plan, cols: Math.max(plan.cols, Math.min(MAX_SIDE, plan.cols + 1)), rows: Math.max(plan.rows, Math.min(MAX_SIDE, plan.rows + 1)) };
  }
  // Still no room: keep it aside for the player to place, never drop it.
  const piece = cleanPiece(p);
  const reason = piece.kind === 'member' && !piece.name ? 'no name'
    : piece.kind === 'outpost' && outpostCount(out) >= MAX_OUTPOSTS ? `only ${MAX_OUTPOSTS} outposts fit`
    : forest ? 'was in the forest' : 'no free space nearby';
  return { ...out, stray: [...(out.stray ?? []).filter((x) => x.id !== piece.id), { ...piece, reason }] };
}

/** Waiting pieces from a saved plan, checked. */
function readStray(raw: unknown): StrayPiece[] {
  if (!Array.isArray(raw)) return [];
  const out: StrayPiece[] = [];
  for (const q of raw) {
    if (typeof q !== 'object' || !q) continue;
    const r = q as Record<string, unknown>;
    if (!isKind(r.kind)) continue;
    const piece = cleanPiece({ id: typeof r.id === 'string' ? r.id : undefined, kind: r.kind, col: Number(r.col) || 0, row: Number(r.row) || 0, name: typeof r.name === 'string' ? r.name : undefined, color: isColor(r.color) ? r.color : undefined });
    out.push({ ...piece, reason: typeof r.reason === 'string' ? r.reason.slice(0, 60) : 'no free space nearby' });
  }
  return out;
}

function readMoved(raw: unknown): MovedPiece[] {
  if (!Array.isArray(raw)) return [];
  const tile = (v: unknown) => { const o = (typeof v === 'object' && v ? v : {}) as Record<string, unknown>; return { col: Number(o.col) || 0, row: Number(o.row) || 0 }; };
  const out: MovedPiece[] = [];
  for (const q of raw) {
    if (typeof q !== 'object' || !q) continue;
    const r = q as Record<string, unknown>;
    if (typeof r.id !== 'string' || !isKind(r.kind)) continue;
    out.push({ id: r.id, kind: r.kind, ...(typeof r.name === 'string' ? { name: r.name.slice(0, 40) } : {}), from: tile(r.from), to: tile(r.to) });
  }
  return out;
}

function readOthers(raw: unknown[], fallback = 'Other alliance', max = 50): OtherArea[] {
  const out: OtherArea[] = [];
  for (const x of raw.slice(0, max)) {
    const o = (typeof x === 'object' && x ? x : {}) as Record<string, unknown>;
    const n = [o.col0, o.row0, o.col1, o.row1].map(Number);
    if (n.some((v) => !Number.isFinite(v))) continue;
    const [c0, r0, c1, r1] = n as [number, number, number, number];
    if (c1 <= c0 || r1 <= r0) continue;
    out.push({ id: typeof o.id === 'string' ? o.id : pieceId(), name: typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, 30) : fallback, col0: Math.round(c0), row0: Math.round(r0), col1: Math.round(c1), row1: Math.round(r1) });
  }
  return out;
}

function migratePlan(raw: unknown): Hive {
  const h = (typeof raw === 'object' && raw ? raw : {}) as Record<string, unknown>;
  const id = typeof h.id === 'string' ? h.id : pieceId();
  const name = typeof h.name === 'string' && h.name.trim() ? h.name.trim().slice(0, 40) : 'Hive';
  const ref = (typeof h.ref === 'object' && h.ref ? h.ref : {}) as Record<string, unknown>;
  const members = Array.isArray(h.members) ? parseMembers(h.members.filter((m) => typeof m === 'string').join('\n')) : [];
  const base = { v: 2 as const, id, name, yDown: h.yDown !== false, members, legend: normalizeLegend(h.legend), outpostTiles: clamp(Number(h.outpostTiles ?? DEFAULT_OUTPOST_TILES), 2, 40), ...(h.dark === true ? { dark: true } : {}), ...(h.flat === true ? { flat: true } : {}), ...(h.coords === true ? { coords: true } : {}), ...(Array.isArray(h.stray) && h.stray.length ? { stray: readStray(h.stray) } : {}), ...(Array.isArray(h.moved) && h.moved.length ? { moved: readMoved(h.moved) } : {}), ...(Array.isArray(h.others) && h.others.length ? { others: readOthers(h.others) } : {}), ...(Array.isArray(h.terrain) && h.terrain.length ? { terrain: readOthers(h.terrain, 'Unavailable', MAX_TERRAIN) } : {}) };
  const refXY = { x: clamp(Number(ref.x), 0, MAP_X.max), y: clamp(Number(ref.y), 0, MAP_Y.max) };

  if (Array.isArray(h.cells)) {
    // First version: one square = one 2×2 castle.
    const cols = clamp(Number(h.cols), 1, 30);
    const rows = clamp(Number(h.rows), 1, 30);
    let out: Hive = { ...base, cols: cols * 2, rows: rows * 2, pieces: [], ref: { col: clamp(Number(ref.col), 0, cols - 1) * 2, row: clamp(Number(ref.row), 0, rows - 1) * 2, ...refXY } };
    (h.cells as unknown[]).forEach((cell, i) => {
      const c = (typeof cell === 'object' && cell ? cell : {}) as Record<string, unknown>;
      const col = (i % cols) * 2;
      const row = Math.floor(i / cols) * 2;
      const color = isColor(c.color) ? c.color : undefined;
      const kind = c.kind === 'marker' ? 'outpost' : c.kind;
      const add = (p: Partial<HivePiece> & { kind: PieceKind; col: number; row: number }) => { out = placeOld(out, p); };
      if (kind === 'member' && typeof c.name === 'string') add({ kind: 'member', col, row, name: c.name, color });
      else if (kind === 'fort' || kind === 'gate' || kind === 'gather' || kind === 'outpost') add({ kind, col, row, color });
      else if (kind === 'blocked') for (const [dc, dr] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) add({ kind: 'blocked', col: col + dc, row: row + dr });
    });
    return out;
  }

  const cols = clamp(Number(h.cols ?? 24), 2, MAX_SIDE);
  const rows = clamp(Number(h.rows ?? 24), 2, MAX_SIDE);
  let out: Hive = { ...base, cols, rows, pieces: [], ref: { col: clamp(Number(ref.col), 0, cols - 1), row: clamp(Number(ref.row), 0, rows - 1), ...refXY } };
  const list = (Array.isArray(h.pieces) ? h.pieces : []).map((p) => (typeof p === 'object' && p ? p : {}) as Record<string, unknown>);
  // Pieces that grew (Forts and Gates to 3×3, outposts to 2×2) go last, so only they move around pieces already placed.
  const big = (k: unknown) => (k === 'fort' || k === 'gate' ? 2 : k === 'outpost' ? 1 : 0);
  list.sort((a, b) => big(a.kind) - big(b.kind));
  for (const q of list) {
    if (!isKind(q.kind)) continue;
    out = placeOld(out, { id: typeof q.id === 'string' ? q.id : undefined, kind: q.kind, col: Number(q.col), row: Number(q.row), name: typeof q.name === 'string' ? q.name : undefined, color: isColor(q.color) ? q.color : undefined });
  }
  return out;
}

const PREFIX2 = 'FCHIVE2:';
const PREFIX1 = 'FCHIVE1:';
const CODE: Record<PieceKind, string> = { member: 'm', fort: 'F', gate: 'G', gather: 'A', warehouse: 'W', hospital: 'H', outpost: 'T', blocked: 'X' };
const FROM_CODE = Object.fromEntries(Object.entries(CODE).map(([k, v]) => [v, k])) as Record<string, PieceKind>;

/** Text code to share a plan in chat; paste it into Import on another phone. */
export function exportCode(h: Hive): string {
  const p = h.pieces.map((x) => [CODE[x.kind], x.col, x.row, x.name ?? '', x.color ?? '']);
  return PREFIX2 + JSON.stringify({ n: h.name, c: h.cols, r: h.rows, p, ref: h.ref, yd: h.yDown, l: h.members, lg: h.legend, ot: h.outpostTiles ?? DEFAULT_OUTPOST_TILES, ...(h.world ? { w: 1 } : {}),
    // Pieces waiting for a new spot travel with the plan too.
    ...(h.stray?.length ? { s: h.stray.map((x) => [CODE[x.kind], x.col, x.row, x.name ?? '', x.color ?? '', x.reason]) } : {}),
    ...(h.others?.length ? { o: h.others.map((x) => [x.name, x.col0, x.row0, x.col1, x.row1]) } : {}),
    ...(h.terrain?.length ? { tr: h.terrain.map((x) => [x.name, x.col0, x.row0, x.col1, x.row1]) } : {}) });
}

/** Far more than a full 100-member plan needs; bigger codes would freeze the page. */
const MAX_CODE = 200_000;
const MAX_CODE_PIECES = 2_000;

/** The JSON object at the start of `t`, without anything pasted after it (such as a chat signature). */
function firstObject(t: string): string {
  let depth = 0, quoted = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) { if (c === '\\') i++; else if (c === '"') quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return t.slice(0, i + 1);
  }
  return t;
}

/** Reads a shared code (tile codes and first-version square codes). Throws a readable error when invalid. */
export function importCode(text: string, id: string): Hive {
  const t = text.trim();
  if (t.length > MAX_CODE) throw new Error('This code is too big for a hive plan.');
  const i2 = t.indexOf(PREFIX2);
  const i1 = t.indexOf(PREFIX1);
  if (i2 < 0 && i1 < 0) throw new Error('This is not a hive plan code.');
  const start = i2 >= 0 ? i2 + PREFIX2.length : i1 + PREFIX1.length;
  let raw: Record<string, unknown>;
  try { raw = JSON.parse(firstObject(t.slice(start))) as Record<string, unknown>; } catch { throw new Error('The code is incomplete. Copy the whole message.'); }
  if (i2 < 0) {
    // First-version code: squares.
    const cols = clamp(Number(raw.c), 1, 30);
    const rows = clamp(Number(raw.r), 1, 30);
    const grid = typeof raw.g === 'string' ? raw.g : '';
    const names = (typeof raw.m === 'object' && raw.m ? raw.m : {}) as Record<string, unknown>;
    const colors = (typeof raw.k === 'object' && raw.k ? raw.k : {}) as Record<string, unknown>;
    const old: Record<string, string> = { '.': 'empty', m: 'member', F: 'fort', G: 'gate', A: 'gather', T: 'marker', X: 'blocked' };
    const cells = Array.from({ length: cols * rows }, (_, i) => ({ kind: old[grid[i] ?? '.'] ?? 'empty', name: names[i], color: colors[i] }));
    return migrateHive({ id, name: raw.n, cols, rows, cells, ref: raw.ref, yDown: raw.yd, members: raw.l, legend: raw.lg, outpostTiles: raw.ot });
  }
  if ([raw.p, raw.s, raw.o, raw.tr].some((l) => Array.isArray(l) && l.length > MAX_CODE_PIECES)) throw new Error('This code has too many pieces for a hive plan.');
  const pieces = (Array.isArray(raw.p) ? raw.p : []).map((x) => {
    const a = Array.isArray(x) ? x : [];
    return { kind: FROM_CODE[String(a[0])], col: Number(a[1]), row: Number(a[2]), name: typeof a[3] === 'string' ? a[3] : undefined, color: a[4] || undefined };
  });
  const stray = (Array.isArray(raw.s) ? raw.s : []).map((x) => {
    const a = Array.isArray(x) ? x : [];
    return { kind: FROM_CODE[String(a[0])], col: Number(a[1]), row: Number(a[2]), name: typeof a[3] === 'string' ? a[3] : undefined, color: a[4] || undefined, reason: a[5] };
  });
  return migrateHive({ id, name: raw.n, cols: raw.c, rows: raw.r, pieces, ref: raw.ref, yDown: raw.yd, members: raw.l, legend: raw.lg, outpostTiles: raw.ot, world: raw.w === 1, ...(stray.length ? { stray } : {}),
    others: (Array.isArray(raw.o) ? raw.o : []).map((x) => { const a = Array.isArray(x) ? x : []; return { name: a[0], col0: a[1], row0: a[2], col1: a[3], row1: a[4] }; }),
    terrain: (Array.isArray(raw.tr) ? raw.tr : []).map((x) => { const a = Array.isArray(x) ? x : []; return { name: a[0], col0: a[1], row0: a[2], col1: a[3], row1: a[4] }; }) });
}

/** Alliances hold at most 100 members. */
export const MAX_MEMBERS = 100;
/** Name given to an unnamed castle spot; the number is its place in the list order (1 = nearest the gate). */
export const spotName = (n: number) => `Spot ${n}`;
const SPOT_RE = /^Spot (\d+)$/;

/** A rectangle of plan tiles, inclusive of col0/row0 and exclusive of col1/row1. */
export type Area = { col0: number; row0: number; col1: number; row1: number };
export type LayoutWhat = 'all' | 'buildings' | 'castles';
export type LayoutResult = { hive: Hive; castles: number; outposts: number; uncovered: number; short: number; ok: boolean; /** Castles that fit inside green in this layout, counting free spots (room to grow). */ room?: number; /** Side buildings a lake or mountain left no green spot for. */ buildingsOut?: number; };

/** Which way the gate should face: towards the Hall of Might when coordinates are set, otherwise the front of the screen. */
function gateStep(h: Hive, cx: number, cy: number): [number, number] {
  if (!(h.ref.x || h.ref.y)) return [0, 1];
  const hall = tileOf(h, CENTER.x, CENTER.y);
  const dc = hall.col - cx, dr = hall.row - cy;
  if (Math.abs(dr) >= Math.abs(dc)) return dr >= 0 ? [0, 1] : [0, -1];
  return dc >= 0 ? [1, 0] : [-1, 0];
}

/**
 * Lays out a hive inside `area`.
 * - 'all': fort (with a clear 1-tile ring so enemy circles can spawn inside), gate on the Hall side, castles in
 *   member-list order outwards from the gate, gather with warehouse and hospital at the back, and outposts so every
 *   castle sits inside outpost territory.
 * - 'buildings': the alliance buildings only, with outposts covering the ground the castles will need.
 * - 'castles': castles only, around the plan's existing gate (or fort), kept inside existing outpost territory.
 * Castles take names from the member list in order, nearest the gate first; spots beyond the list are named "Spot N" to rename later.
 * Never builds on the forest or lake; pieces outside the area are kept.
 */
/** Every arrangement (with each square in turn on the gate) of 5 territory squares that touch side by side (all pentominoes, every turn and flip). */
const PENTOMINOES: number[][][] = (() => {
  const norm = (cells: number[][]) => { const mx = Math.min(...cells.map((c) => c[0]!)), my = Math.min(...cells.map((c) => c[1]!)); return cells.map(([x, y]) => [x! - mx, y! - my]).sort((p, q) => p[0]! - q[0]! || p[1]! - q[1]!); };
  const seen = new Set<string>(); let shapes: number[][][] = [[[0, 0]]];
  for (let n = 1; n < 5; n++) {
    const next: number[][][] = [];
    for (const sh of shapes) for (const [x, y] of sh) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = [x! + dx!, y! + dy!]; if (sh.some((q) => q[0] === c[0] && q[1] === c[1])) continue;
      const ns = norm([...sh, c]); const k = JSON.stringify(ns); if (seen.has(k)) continue; seen.add(k); next.push(ns);
    }
    shapes = next;
  }
  // Centre each shape on its middle square so the gate sits inside.
  // Every square of every shape in turn holds the gate.
  return shapes.flatMap((sh) => sh.map((m) => sh.map(([x, y]) => [x! - m[0]!, y! - m[1]!])));
})();

/**
 * Solver-found hive patterns, smallest first (no set width: each is as wide as its shape needs). Spots and outposts are
 * relative to the gate's top-left tile; the fort's too. The planner uses the first pattern with room for the alliance.
 */
interface HivePattern { /** Two castles deep all round the gate kept for castles. */ ring?: boolean; w: number; d: number; gu: number; gv: number; fort: [number, number]; out: [number, number][]; spots: [number, number][] }
const PATTERNS: HivePattern[] = [
  /*TWO RINGS*/{ ring: true, w: 28, d: 22, gu: 13, gv: 8, fort: [0, 7], out: [[-9, -4], [-6, 0], [1, -4], [5, -1], [9, -3]], spots: [[-13, -8], [-13, -6], [-13, -4], [-13, -2], [-12, 0], [-11, -8], [-11, -6], [-11, -4], [-11, -2], [-10, 0], [-10, 2], [-10, 4], [-9, -8], [-9, -6], [-9, -4], [-9, -2], [-8, 0], [-8, 2], [-8, 4], [-7, -8], [-7, -6], [-7, -4], [-7, -2], [-6, 0], [-6, 2], [-6, 4], [-6, 6], [-5, -8], [-5, -6], [-5, -4], [-5, -2], [-5, 8], [-5, 10], [-5, 12], [-4, 0], [-4, 2], [-4, 4], [-4, 6], [-3, -8], [-3, -6], [-3, -4], [-3, -2], [-3, 8], [-3, 10], [-3, 12], [-2, 0], [-2, 2], [-2, 4], [-2, 6], [-1, -8], [-1, -6], [-1, -4], [-1, -2], [-1, 10], [-1, 12], [0, 3], [1, -8], [1, -6], [1, -4], [1, -2], [1, 10], [1, 12], [2, 3], [3, -7], [3, -5], [3, -3], [3, -1], [3, 1], [3, 5], [3, 7], [3, 9], [3, 11], [4, 3], [5, -7], [5, -5], [5, -3], [5, -1], [5, 1], [5, 5], [5, 7], [5, 9], [6, 3], [7, -7], [7, -5], [7, -3], [7, -1], [7, 1], [7, 5], [7, 7], [7, 9], [8, 3], [9, -7], [9, -5], [9, -3], [9, -1], [9, 1], [11, -7], [11, -5], [11, -3], [11, -1], [11, 1], [13, -7], [13, -5], [13, -3], [13, -1], [13, 1]] },
  /*ONE RING*/{ w: 28, d: 22, gu: 13, gv: 8, fort: [0, 5], out: [[-9,-4],[-6,0],[1,-4],[5,-1],[9,-3]], spots: [[-13,-8],[-13,-6],[-13,-4],[-13,-2],[-12,0],[-11,-8],[-11,-6],[-11,-4],[-11,-2],[-10,0],[-10,2],[-10,4],[-9,-8],[-9,-6],[-9,-4],[-9,-2],[-8,0],[-8,2],[-8,4],[-7,-8],[-7,-6],[-7,-4],[-7,-2],[-6,0],[-6,2],[-6,4],[-6,6],[-5,-8],[-5,-6],[-5,-4],[-5,-2],[-5,8],[-5,10],[-5,12],[-4,0],[-4,2],[-4,4],[-4,6],[-3,-8],[-3,-6],[-3,-4],[-3,-2],[-3,8],[-3,10],[-3,12],[-2,0],[-2,2],[-2,4],[-2,6],[-1,-8],[-1,-6],[-1,-4],[-1,-2],[-1,8],[-1,10],[-1,12],[0,3],[1,-8],[1,-6],[1,-4],[1,-2],[1,8],[1,10],[1,12],[2,3],[3,-7],[3,-5],[3,-3],[3,-1],[3,1],[3,5],[3,7],[3,9],[3,11],[4,3],[5,-7],[5,-5],[5,-3],[5,-1],[5,1],[5,5],[5,7],[5,9],[6,3],[7,-7],[7,-5],[7,-3],[7,-1],[7,1],[7,5],[7,7],[7,9],[8,3],[9,-7],[9,-5],[9,-3],[9,-1],[9,1],[11,-7],[11,-5],[11,-3],[11,-1],[11,1],[13,-7],[13,-5],[13,-3],[13,-1],[13,1]] },
];

export function autoLayout(h: Hive, area: Area, what: LayoutWhat = 'all', count?: number, opts: { lane?: boolean } = {}): LayoutResult {
  const before = new Set(h.pieces);
  const lay = (a: Area) => {
    const res = placeHive(h, a, what, count, opts);
    return res.ok && nearLandform(h, area) ? intoTerritory(res, a, before) : res;
  };
  let best = lay(area);
  if (what === 'all' && best.ok && nearLandform(h, area)) {
    // Something blocks part of the area: when the hive doesn't fit neatly round it, try the clear ground beside it.
    let bestOut = leftOut(best, before);
    for (const a of clearSides(h, area, best.castles)) {
      if (bestOut < 5) break; // every castle is in the green and has its place
      const res = lay(a), out = res.ok ? leftOut(res, before) : Infinity;
      if (out < bestOut) { best = res; bestOut = out; }
    }
  }
  return best.ok ? { ...best, hive: strongestByGate(best.hive, before) } : best;
}

/** How far a layout falls short: castles with no spot count most, then castles outside the green, then buildings (the gate may stand
 * outside) and anything but castles close to the gate. */
function leftOut(res: LayoutResult, before: ReadonlySet<HivePiece>): number {
  const g = outpostAreas(res.hive);
  const covered = (p: HivePiece) => { for (let i = 0; i < p.size; i++) for (let j = 0; j < p.size; j++) if (!g.some((t) => p.col + i >= t.col0 && p.col + i <= t.col1 && p.row + j >= t.row0 && p.row + j <= t.row1)) return false; return true; };
  const out = res.hive.pieces.filter((p) => !before.has(p) && p.kind !== 'gate' && !covered(p));
  const crowding = res.hive.pieces.filter((p) => !before.has(p) && besideGate(res.hive, p)).length;
  return res.short * 1000 + crowding * 5 + out.reduce((n, p) => n + (p.kind === 'member' ? 10 : 1), 0);
}

/** Anything but a castle within the two rows of castles kept round the gate. */
function besideGate(h: Hive, p: { kind: string; col: number; row: number; size: number }): boolean {
  const g = h.pieces.find((q) => q.kind === 'gate');
  return !!g && p.kind !== 'member' && p.kind !== 'gate' && p.col + p.size > g.col - 4 && p.col < g.col + g.size + 4 && p.row + p.size > g.row - 4 && p.row < g.row + g.size + 4;
}

/** Up to three parts of the area beside a lake or mountain that are big enough for the hive, the clearest first. */
function clearSides(h: Hive, a: Area, castles: number): Area[] {
  const hall = tileOf(h, CENTER.x, CENTER.y), hc = Math.round(hall.col), hr = Math.round(hall.row);
  const at = LANDFORMS.map((l) => ({ col0: hc + l.u0, col1: hc + l.u1 + 1, row0: hr + l.v0, row1: hr + l.v1 + 1 }));
  const hits = (b: Area) => at.filter((l) => l.col0 < b.col1 && l.col1 > b.col0 && l.row0 < b.row1 && l.row1 > b.row0);
  const size = (b: Area) => (b.col1 - b.col0) * (b.row1 - b.row0);
  return hits(a)
    .flatMap((l) => [{ ...a, col1: l.col0 }, { ...a, col0: l.col1 }, { ...a, row1: l.row0 }, { ...a, row0: l.row1 }])
    .filter((b) => Math.min(b.col1 - b.col0, b.row1 - b.row0) >= 16 && size(b) >= castles * 9.5)
    .sort((x, y) => hits(x).length - hits(y).length || size(y) - size(x))
    .slice(0, 3);
}

const nearLandform = (h: Hive, a: Area) => { for (let c = a.col0; c < a.col1; c++) for (let r = a.row0; r < a.row1; r++) if (inLandform(h, c, r, 1)) return true; return false; };

/**
 * A lake or mountain breaks up the usual block, which can leave castles and the small buildings outside the green. Moves each
 * of those into a free spot inside it, the one with the most neighbours first, so the hive stays in one piece.
 */
function intoTerritory(res: LayoutResult, a: Area, before: ReadonlySet<HivePiece>): LayoutResult {
  let h = res.hive;
  const green = new Set<number>(), key = (c: number, r: number) => c * 1000 + r;
  for (const t of outpostAreas(h)) for (let c = t.col0; c <= t.col1; c++) for (let r = t.row0; r <= t.row1; r++) green.add(key(c, r));
  const covered = (c: number, r: number, size: number) => { for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) if (!green.has(key(c + i, r + j))) return false; return true; };
  const out = h.pieces.filter((p) => !before.has(p) && p.size === 2 && p.kind !== 'outpost' && !covered(p.col, p.row, 2));
  const fort = h.pieces.find((p) => p.kind === 'fort') ?? h.pieces[0];
  for (const p of out.sort((x, y) => Number(x.kind === 'member') - Number(y.kind === 'member'))) {
    const taken = new Set<number>();
    for (const q of h.pieces) if (q !== p) for (let i = 0; i < q.size; i++) for (let j = 0; j < q.size; j++) taken.add(key(q.col + i, q.row + j));
    let best: { col: number; row: number; n: number; d: number } | null = null;
    for (const k of green) {
      const col = Math.floor(k / 1000), row = k % 1000;
      if (col < a.col0 || row < a.row0 || col + 2 > a.col1 || row + 2 > a.row1 || !covered(col, row, 2)) continue;
      if (taken.has(k) || taken.has(key(col + 1, row)) || taken.has(key(col, row + 1)) || taken.has(key(col + 1, row + 1)) || !canPlace(h, col, row, 2, p.id) || besideGate(h, { ...p, col, row })) continue;
      let n = 0;
      for (let i = 0; i < 2; i++) n += Number(taken.has(key(col + i, row - 1))) + Number(taken.has(key(col + i, row + 2))) + Number(taken.has(key(col - 1, row + i))) + Number(taken.has(key(col + 2, row + i)));
      const d = Math.hypot(col - fort!.col, row - fort!.row);
      if (!best || n > best.n || (n === best.n && d < best.d)) best = { col, row, n, d };
    }
    if (!best) continue;
    const to = best;
    h = { ...h, pieces: h.pieces.map((q) => (q === p ? { ...q, col: to.col, row: to.row } : q)) };
  }
  return { ...res, hive: h, uncovered: h.pieces.filter((p) => !before.has(p) && p.kind === 'member' && !covered(p.col, p.row, 2)).length,
    buildingsOut: h.pieces.filter((p) => !before.has(p) && p.kind !== 'member' && p.kind !== 'gate' && p.kind !== 'outpost' && !covered(p.col, p.row, p.size)).length };
}

/**
 * Gives the castles just laid out to the member list in order of distance from the gate (the fort when there is no
 * gate): the castles touching it first, then ring by ring outwards. Castles that were already there stay put.
 */
function strongestByGate(h: Hive, before: ReadonlySet<HivePiece>): Hive {
  const hub = h.pieces.find((p) => p.kind === 'gate') ?? h.pieces.find((p) => p.kind === 'fort');
  const fresh = h.pieces.filter((p) => p.kind === 'member' && !before.has(p));
  if (!hub || fresh.length < 2) return h;
  const mid = hub.size / 2, [sc, sr] = gateStep(h, hub.col + mid, hub.row + mid);
  const spots = fresh.map((p) => {
    const dc = p.col + p.size / 2 - hub.col - mid, dr = p.row + p.size / 2 - hub.row - mid;
    return { col: p.col, row: p.row, ring: gateRing(p, hub), d: Math.hypot(dc, dr), front: dc * sc + dr * sr };
  }).sort((p, q) => p.ring - q.ring || p.d - q.d || q.front - p.front || p.col - q.col || p.row - q.row);
  const to = new Map(fresh.map((p, i) => [p, spots[i]!]));
  return { ...h, pieces: h.pieces.map((p) => { const s = to.get(p); return s ? { ...p, col: s.col, row: s.row } : p; }) };
}
/** How many castles deep a piece sits from the gate: 0 touches it (corners included), then 1 for the next two tiles out, and so on. */
export const gateRing = (p: HivePiece, hub: HivePiece) => Math.ceil(Math.max(hub.col - p.col - p.size, p.col - hub.col - hub.size, hub.row - p.row - p.size, p.row - hub.row - hub.size, 0) / 2);

function placeHive(h: Hive, area: Area, what: LayoutWhat, count: number | undefined, opts: { lane?: boolean }): LayoutResult {
  const a = { col0: Math.max(0, area.col0), row0: Math.max(0, area.row0), col1: Math.min(h.cols, area.col1), row1: Math.min(h.rows, area.row1) };
  const hasRef = !!(h.ref.x || h.ref.y);
  const hall = hasRef ? tileOf(h, CENTER.x, CENTER.y) : { col: 0, row: 0 };
  const hc = Math.round(hall.col), hr = Math.round(hall.row);
  const pc = ((hc % 2) + 2) % 2, pr = ((hr % 2) + 2) % 2; // castle spots line up with the bold grid
  // Round the fort, castles line up with its edges instead, so they touch it on every side with no gap:
  // spots left of / above the fort end at its edge, spots right of / below it start at its edge.
  let ring0: { col: number; row: number } | null = null;
  const gridOk = (c: number, r: number) => {
    if (!ring0) return !((c - pc) % 2) && !((r - pr) % 2);
    // Beside the 3-tile fort a castle lines up with its top (or left) edge; the third row is a 1-tile seam.
    // Elsewhere castles keep one grid, so only the rows and columns beside the fort shift.
    const even = (v: number) => ((v % 2) + 2) % 2 === 0;
    const side = (v: number, o: number) => (v <= o ? even(o - v) : v >= o + 3 ? even(v - o - 3) : false);
    const inBand = (v: number, o: number) => v >= o - 1 && v <= o + 2;
    const okC = inBand(r, ring0.row) ? side(c, ring0.col) : even(c - ring0.col - 3);
    const okR = inBand(c, ring0.col) ? side(r, ring0.row) : even(r - ring0.row - 3);
    return okC && okR;
  };
  const touches = (p: HivePiece) => p.col < a.col1 && p.col + p.size > a.col0 && p.row < a.row1 && p.row + p.size > a.row0;
  // What gets cleared: everything in the area, or only castles ('castles' keeps the buildings already there).
  // An alliance has one fort, gate, gather, warehouse and hospital: a new layout with buildings moves them here.
  const single = new Set<PieceKind>(['fort', 'gate', 'gather', 'warehouse', 'hospital']);
  // Tiles the player marked blocked are never cleared or built on (Clear area or the eraser removes them).
  const kept = h.pieces.filter((p) => p.kind === 'blocked' || (what === 'castles' ? !touches(p) || p.kind !== 'member' : !touches(p) && !single.has(p.kind)));
  const keptMembers = kept.filter((p) => p.kind === 'member');
  const keptNames = new Set(keptMembers.filter((p) => p.name).map((p) => p.name!.toLowerCase()));
  const room = Math.max(0, MAX_MEMBERS - keptMembers.length);
  const names = h.members.filter((m) => !keptNames.has(m.toLowerCase()));
  // Default: every name not yet placed; with no list at all, a full set of numbered spots to rename later.
  const want = Math.min(room, count ?? (h.members.length ? names.length : room));

  const taken = new Set<number>();
  const key = (c: number, r: number) => c * 1000 + r;
  // Forest square in plan tiles (same test as inForest, worked out once).
  const fhall = h.world && (h.ref.x || h.ref.y) ? tileOf(h, CENTER.x, CENTER.y) : null;
  const fz = (c: number, r: number) => !!fhall && c - Math.round(fhall.col) >= ZONE.forest.from && c - Math.round(fhall.col) <= ZONE.forest.to && r - Math.round(fhall.row) >= ZONE.forest.from && r - Math.round(fhall.row) <= ZONE.forest.to;
  const mark = (col: number, row: number, size: number) => { for (let c = col; c < col + size; c++) for (let r = row; r < row + size; r++) taken.add(key(c, r)); };
  kept.forEach((p) => mark(p.col, p.row, p.size));
  const ground = (c: number, r: number) => {
    if (h.world && !onMap(h, c, r)) return false;
    if (otherAt(h, c, r) || terrainAt(h, c, r)) return false; // another alliance's hive, or terrain
    if (!hasRef) return true;
    const u = c - hc, v = r - hr;
    if (h.world && LANDFORMS.some((l) => u >= l.u0 && u <= l.u1 && v >= l.v0 && v <= l.v1)) return false;
    return !(u >= ZONE.forest.from && u <= ZONE.forest.to && v >= ZONE.forest.from && v <= ZONE.forest.to);
  };
  const free = (col: number, row: number, size: number) => {
    if (col < a.col0 || row < a.row0 || col + size > a.col1 || row + size > a.row1) return false;
    for (let c = col; c < col + size; c++) for (let r = row; r < row + size; r++) if (taken.has(key(c, r)) || !ground(c, r)) return false;
    return true;
  };
  // Tiles between a size×size piece and the forest (0 = inside it, 1 = right on its edge).
  const forestGap = (c: number, r: number, size: number) => {
    if (!hasRef) return 99;
    const u = c - hc, v = r - hr, F = ZONE.forest;
    return Math.max(F.from - (u + size - 1), u - F.to, F.from - (v + size - 1), v - F.to, 0);
  };
  const near = (size: number, x: number, y: number, parity: boolean, cost?: (c: number, r: number) => number) => {
    let pick: { col: number; row: number; d: number } | null = null;
    for (let r = a.row0; r + size <= a.row1; r++) for (let c = a.col0; c + size <= a.col1; c++) {
      if (parity && !gridOk(c, r)) continue;
      const d = Math.hypot(c + size / 2 - x, r + size / 2 - y) + (cost ? cost(c, r) : 0);
      if ((!pick || d < pick.d) && free(c, r, size)) pick = { col: c, row: r, d };
    }
    return pick;
  };
  const out: HivePiece[] = [];
  const add = (kind: PieceKind, col: number, row: number, name?: string) => {
    const p = cleanPiece({ kind, col, row, ...(name ? { name, color: MEMBER_COLOR } : {}) });
    out.push(p); mark(col, row, p.size); return p;
  };
  const fail = (): LayoutResult => ({ hive: h, castles: 0, outposts: 0, uncovered: 0, short: want, ok: false });

  // Two castles deep round the gate when everything still fits inside green; otherwise the one-ring pattern.
  if (what === 'all') {
    let best: LayoutResult | null = null; const taken0 = [...taken];
    for (const pat of PATTERNS) {
      if (!pat.ring && pat.spots.length - pat.out.length < want + 3) continue; // the tiling adds spots past the pattern when needed
      out.length = 0; taken.clear(); taken0.forEach((k) => taken.add(k)); // each try starts from a clean map
      const b = blockLayout(pat); if (!b) continue;
      const bad = (x: LayoutResult) => {
        const g = new Set<number>(); for (const ar of outpostAreas(x.hive)) for (let c = ar.col0; c <= ar.col1; c++) for (let r = ar.row0; r <= ar.row1; r++) g.add(c * 1000 + r);
        // Buildings wholly inside green; a castle at least half inside.
        return x.hive.pieces.filter((p) => { if (['gate', 'fort', 'outpost', 'blocked'].includes(p.kind)) return false; const n = [...Array(p.size * p.size).keys()].filter((i) => g.has((p.col + (i % p.size)) * 1000 + p.row + Math.floor(i / p.size))).length; return p.kind === 'member' ? n * 2 < p.size * p.size : n < p.size * p.size; }).length;
      };
      if (!best || bad(b) < bad(best)) best = b;
      if (!bad(b)) break;
    }
    if (best) return best;
    out.length = 0; taken.clear(); taken0.forEach((k) => taken.add(k));
  }

  /**
   * Full hive as a block, like a hand-drawn alliance plan (front = the forest, or the Hall side):
   * two castle rows along the front, the gate, one castle row, the fort, then the remaining rows. The gate is closed
   * in by castles on every side (the first, strongest names; never an outpost), and it never touches the fort. Placed in order of importance: fort, gate, outposts,
   * member castles, then gather / warehouse / hospital in the back corner. Names are given out afterwards, nearest the gate first (strongestByGate).
   */
  function blockLayout(PAT: HivePattern): LayoutResult | null {
    const gs = gateStep(h, (a.col0 + a.col1) / 2, (a.row0 + a.row1) / 2);
    const aw: [number, number] = [-gs[0], -gs[1]]; // away from the front
    const pp: [number, number] = [-aw[1], aw[0]]; // along the front
    const proj = (c: number, r: number, v: [number, number]) => c * v[0] + r * v[1];
    const U = PAT.w;
    // Gate, fort and castle spots come from the chosen solver-found pattern. 3×3 pieces in a grid of 2×2 castles always
    // leave a few spare tiles; the patterns keep them on the outer edge, never inside the hive.
    const G = { u: PAT.gu, v: PAT.gv }, F = { u: PAT.gu + PAT.fort[0], v: PAT.gv + PAT.fort[1] };
    const inSq = (u: number, v: number, q: { u: number; v: number }) => u >= q.u && u < q.u + 3 && v >= q.v && v < q.v + 3;
    const besideSq = (u: number, v: number, q: { u: number; v: number }) => !inSq(u, v, q) && ((u >= q.u && u < q.u + 3 && (v === q.v - 1 || v === q.v + 3)) || (v >= q.v && v < q.v + 3 && (u === q.u - 1 || u === q.u + 3)));
    const PINWHEEL: [number, number][] = PAT.spots.map(([u, v]) => [G.u + u, G.v + v]);
    const slotsFor = (D: number) => {
      if (D < PAT.d) return null; // the fixed pattern is PAT.d tiles deep
      const occ = new Uint8Array(U * D);
      for (let u = 0; u < U; u++) for (let v = 0; v < D; v++) if (inSq(u, v, G) || inSq(u, v, F)) occ[v * U + u] = 1;
      const put = (k: number, on: 0 | 1) => { occ[k] = occ[k + 1] = occ[k + U] = occ[k + U + 1] = on; };
      for (const [u, v] of PINWHEEL) put(v * U + u, 1);
      // Cost of leaving a tile spare: on the outer side / back edge 1, beside the fort 2, elsewhere 10;
      // never in the front (forest) row or beside the gate. The cheapest complete tiling wins.
      // No spare tile may touch the gate or the castles that close it in (not even corner to corner).
      // Nothing may be left empty within 2 castles (4 tiles) of the gate.
      const nearGate = (u: number, v: number) => u >= G.u - 4 && u <= G.u + 6 && v >= G.v - 4 && v <= G.v + 6;
      const cost = (u: number, v: number) => (besideSq(u, v, G) ? Infinity : nearGate(u, v) ? (PAT.ring ? 40 : Infinity) : v === 0 ? 5 : u === 0 || u === U - 1 || v === D - 1 ? 1 : besideSq(u, v, F) ? 2 : 10);
      let best = Infinity, bestSol: number[] | null = null, steps = 0; const cur: number[] = [];
      const rec = (i: number, c: number) => {
        if (++steps > 400000) return;
        while (i < U * D && occ[i]) i++;
        if (c >= best) return;
        if (i >= U * D) { best = c; bestSol = [...cur]; return; }
        const u = i % U, v = Math.floor(i / U);
        if (u + 1 < U && v + 1 < D && !occ[i + 1] && !occ[i + U] && !occ[i + U + 1]) { put(i, 1); cur.push(i); rec(i + 1, c); cur.pop(); put(i, 0); }
        const k = cost(u, v);
        if (k < Infinity) { occ[i] = 1; rec(i + 1, c + k); occ[i] = 0; }
      };
      rec(0, 0);
      if (!bestSol) return null;
      return [...PINWHEEL.map(([u, v]) => ({ u, v })), ...(bestSol as number[]).map((k) => ({ u: k % U, v: Math.floor(k / U) }))];
    };
    let D = PAT.d; let tiled = slotsFor(D);
    while (D < 40 && (!tiled || tiled.length < want + MAX_OUTPOSTS + 3)) { D += 1; tiled = slotsFor(D); }
    if (!tiled) return null;
    const midC = (a.col0 + a.col1) / 2, midR = (a.row0 + a.row1) / 2;
    const areaV0 = Math.min(proj(a.col0, a.row0, aw), proj(a.col1 - 1, a.row1 - 1, aw));
    let v0 = Math.round(proj(midC, midR, aw) - D / 2);
    // The forest rules only apply when the hive is beside the forest; anywhere else the hive sits in the middle of the area.
    let byForest = false;
    if (hasRef) {
      const edge = proj(hc, hr, aw) + ZONE.forest.to + 1; // first grass tile beyond the forest on this side
      if (proj(midC, midR, aw) - edge < D + 15) { v0 = Math.max(edge, areaV0); byForest = true; }
    }
    const u0 = Math.round(proj(midC, midR, pp) - U / 2);
    // Local (u along the front, v away from it) to plan tiles; a piece's top-left tile is the smaller corner.
    const tileAt = (u: number, v: number) => ({ col: aw[0] * (v0 + v) + pp[0] * (u0 + u), row: aw[1] * (v0 + v) + pp[1] * (u0 + u) });
    const rect = (u: number, v: number, size: number) => { const p = tileAt(u, v), q = tileAt(u + size - 1, v + size - 1); return { col: Math.min(p.col, q.col), row: Math.min(p.row, q.row) }; };
    const fr = rect(F.u, F.v, 3), gr = rect(G.u, G.v, 3);
    if (!free(fr.col, fr.row, 3) || !free(gr.col, gr.row, 3)) return null;
    const fortP = add('fort', fr.col, fr.row);
    add('gate', gr.col, gr.row);

    const span = Math.max(1, h.outpostTiles ?? DEFAULT_OUTPOST_TILES);
    const before = Math.floor((span - 1) / 2), after = span - 1 - before;
    const cov = new Set<number>();
    const fb = Math.floor((FORT_TERRITORY_TILES - 3) / 2);
    for (let c = fortP.col - fb; c < fortP.col - fb + FORT_TERRITORY_TILES; c++) for (let r = fortP.row - fb; r < fortP.row - fb + FORT_TERRITORY_TILES; r++) if (!fz(c, r) && !otherAt(h, c, r)) cov.add(key(c, r));
    const keptOut = kept.filter((p) => p.kind === 'outpost');
    const coverAt = (set: Set<number>, col: number, row: number) => { for (let c = col - before; c <= col + after; c++) for (let r = row - before; r <= row + after; r++) if (!otherAt(h, c, r)) set.add(key(c, r)); }; // green stops at other alliances
    keptOut.forEach((p) => coverAt(cov, p.col, p.row));
    const slots = tiled.map((sl) => ({ ...sl, ...rect(sl.u, sl.v, 2) })).filter((sl) => free(sl.col, sl.row, 2));
    // A castle spot that shares an edge with the gate (any side).
    // Outposts never sit where their green territory would reach into the forest.
    // Outposts may sit where their territory would reach the forest: the green just stops at the forest edge.
    const forestTerr = (_sl: { col: number; row: number }) => false;
    const inCore = (sl: { u: number; v: number }) => sl.u + 1 >= G.u - 4 && sl.u <= G.u + 6 && sl.v + 1 >= G.v - 4 && sl.v <= G.v + 6;
    const byGate = (sl: { u: number; v: number }) => [0, 1].some((i) => [0, 1].some((j) => besideSq(sl.u + i, sl.v + j, G)));
    // Two castles deep all round the gate stays castle space: no outposts or buildings within 4 tiles of it.
    const ring2 = (sl: { u: number; v: number }) => byGate(sl) || (!!PAT.ring && sl.u + 1 >= G.u - 4 && sl.u <= G.u + 6 && sl.v + 1 >= G.v - 4 && sl.v <= G.v + 6);
    const cu = (G.u + F.u) / 2 + 1, cv = G.v + 1;
    const nearC = (sl: { u: number; v: number }) => (byForest ? Math.max(Math.abs(sl.u + 0.5 - cu) / 1.5, sl.v * 0.8) + (sl.v > cv + 2 ? 4 : 0) : Math.max(Math.abs(sl.u + 0.5 - cu) / 1.5, Math.abs(sl.v + 1 - cv))); // from the forest edge up, centred on the gate and fort
    // Order: the ring round the gate, the rest of the gate's clear zone, the forest rows, then outwards from the
    // gate and fort. Small hives stay a compact block; a full hive takes nearly every spot anyway.
    // A small alliance that fits inside the Fort's own green stays there (no outposts needed); the hive then slides to the forest.
    const fortCov = new Set(cov);
    const inFort = (sl: { col: number; row: number }) => [0, 1].every((i) => [0, 1].every((j) => fortCov.has(key(sl.col + i, sl.row + j))));
    // (Only below about 22 members: from there the castles can fill the whole area round the gate, which comes first.)
    const small = want + 3 < 26 && slots.filter((sl) => !byGate(sl) && inFort(sl)).length + slots.filter(byGate).length >= want + 3 + 1;
    const tier = (sl: { u: number; v: number; col: number; row: number }) => (byGate(sl) ? 0 : small ? (inFort(sl) ? (inCore(sl) ? 1 : 2) : 3) : inCore(sl) ? 1 : byForest && sl.v < G.v - 4 && Math.abs(sl.u + 1 - cu) <= 8 ? 2 : 3);
    const inCov = (set: Set<number>, sl: { col: number; row: number }) => [0, 1].every((i) => [0, 1].every((j) => set.has(key(sl.col + i, sl.row + j))));
    const rowOf = (sl: { u: number; v: number }) => Math.floor(sl.v / 2);
    const frontOrder = (p: { u: number; v: number }, q: { u: number; v: number }) => rowOf(p) - rowOf(q) || p.u - q.u;
    slots.sort(frontOrder);
    // Outposts: each on the slot that brings the most of the castles still needed into territory.
    let outposts = 0; const used = new Set<typeof slots[number]>();
    for (let n = keptOut.length; n < MAX_OUTPOSTS; n++) {
      const need = slots.filter((sl) => !used.has(sl)).slice(0, want + (MAX_OUTPOSTS - n));
      if (need.every((sl) => inCov(cov, sl))) break;
      let best: { sl: typeof slots[number]; g: number; d: number } | null = null;
      for (const sl of slots) {
        if (used.has(sl) || ring2(sl) || forestTerr(sl) || !inCov(cov, sl)) continue; // never beside the gate; only inside green
        // Green with this outpost added, tested tile by tile without copying the set.
        const inT = (c: number, r: number) => cov.has(key(c, r)) || (c >= sl.col - before && c <= sl.col + after && r >= sl.row - before && r <= sl.row + after && !otherAt(h, c, r));
        let g = 0; for (const x of need) if (x !== sl && !inCov(cov, x) && inT(x.col, x.row) && inT(x.col + 1, x.row) && inT(x.col, x.row + 1) && inT(x.col + 1, x.row + 1)) g++;
        let f = 0; for (let c = sl.col - before; c <= sl.col + after; c++) for (let r = sl.row - before; r <= sl.row + after; r++) if (fz(c, r)) f++;
        const sc = g - f / (span * span); const d = Math.abs(sl.u + 1 - U / 2) + sl.v * 0.1;
        if (sc > 0 && (!best || sc > best.g || (sc === best.g && d < best.d))) best = { sl, g: sc, d };
      }
      if (!best) break;
      used.add(best.sl); add('outpost', best.sl.col, best.sl.row); coverAt(cov, best.sl.col, best.sl.row); outposts++;
    }
    // Then improve: move one outpost at a time to any slot that brings more castle slots (and the buildings) into territory.
    const placed = out.filter((p) => p.kind === 'outpost');
    const baseCov = new Set<number>();
    for (let c = fortP.col - fb; c < fortP.col - fb + FORT_TERRITORY_TILES; c++) for (let r = fortP.row - fb; r < fortP.row - fb + FORT_TERRITORY_TILES; r++) if (!fz(c, r) && !otherAt(h, c, r)) baseCov.add(key(c, r));
    keptOut.forEach((p) => coverAt(baseCov, p.col, p.row));
    // In the game an outpost can only be built inside green: the first ones inside the fort's square, the rest
    // branching out from those.
    const chained = (ops: { col: number; row: number }[]) => {
      const t = new Set(baseCov); const left = [...ops];
      for (let grew = true; grew && left.length; ) { grew = false; for (let i = 0; i < left.length; i++) if (inCov(t, left[i]!)) { coverAt(t, left[i]!.col, left[i]!.row); left.splice(i--, 1); grew = true; } }
      return left.length === 0;
    };
    // Scoring a set of outposts is the slow part of a layout, and the search below asks about the same sets again
    // and again: per-spot facts are worked out once, and each set's score is remembered.
    const tierOf = new Map(slots.map((sl) => [sl, tier(sl)])), coreOf = new Set(slots.filter(inCore));
    const prefOrder = [...slots].sort((p, q) => tierOf.get(p)! - tierOf.get(q)! || nearC(p) - nearC(q)); // same order the castles take
    const fzBase = [...baseCov].filter((k) => fz(Math.floor(k / 1000), k % 1000)).length;
    const scoreMemo = new Map<number | string, number>(); const slotIx = new Map(slots.map((sl, i) => [sl.col * 1000 + sl.row, i]));
    const evalSet = (ops: { col: number; row: number }[]) => {
      const ix = ops.map((o) => slotIx.get(o.col * 1000 + o.row) ?? -1).sort((a, b) => a - b);
      let id: number | string = 0; // up to five spots (of fewer than 1023) fit exactly in one number
      if (ix.length <= 5 && ix.every((x) => x >= 0 && x < 1023)) for (const x of ix) id = id * 1024 + x + 1; else id = ops.map((o) => o.col * 1000 + o.row).sort((a, b) => a - b).join();
      const hit = scoreMemo.get(id); if (hit !== undefined) return hit;
      const sc = scoreSet(ops); scoreMemo.set(id, sc); return sc;
    };
    // Tiles numbered once, so a set's green is a stamp per tile instead of a copied set.
    const dIx = new Map<number, number>(); const dense = (k: number) => { let x = dIx.get(k); if (x === undefined) { x = dIx.size; dIx.set(k, x); } return x; };
    baseCov.forEach((k) => dense(k));
    const coverD = new Map<object, number[]>(), tilesD = new Map<object, number[]>();
    for (const sl of slots) {
      const cl: number[] = []; for (let c = sl.col - before; c <= sl.col + after; c++) for (let r = sl.row - before; r <= sl.row + after; r++) if (!otherAt(h, c, r)) cl.push(dense(key(c, r)));
      coverD.set(sl, cl); tilesD.set(sl, [dense(key(sl.col, sl.row)), dense(key(sl.col + 1, sl.row)), dense(key(sl.col, sl.row + 1)), dense(key(sl.col + 1, sl.row + 1))]);
    }
    const isBase = new Uint8Array(dIx.size), fzD = new Uint8Array(dIx.size), stamp = new Int32Array(dIx.size); let gen = 0;
    baseCov.forEach((k) => { isBase[dIx.get(k)!] = 1; });
    dIx.forEach((x, k) => { if (fz(Math.floor(k / 1000), k % 1000)) fzD[x] = 1; });
    const scoreSet = (ops: { col: number; row: number }[]) => {
      // Chained (each outpost inside green already there) while stamping the green each one adds.
      gen++; let f = fzBase, green = 0; const left = [...ops];
      const inT = (sl: object) => tilesD.get(sl)!.every((x) => isBase[x] || stamp[x] === gen);
      for (let grew = true; grew && left.length; ) {
        grew = false;
        for (let i = 0; i < left.length; i++) {
          const o = left[i]!; if (!tilesD.has(o) || !inT(o)) continue;
          for (const x of coverD.get(o)!) if (!isBase[x] && stamp[x] !== gen) { stamp[x] = gen; if (fzD[x]) f++; else green++; }
          left.splice(i--, 1); grew = true;
        }
      }
      if (left.length) return -Infinity;
      const opAt = new Set(ops.map((o) => o.col * 1000 + o.row)); const isOp = (x: { col: number; row: number }) => opAt.has(x.col * 1000 + x.row);
      // The castles go in the front-most slots, so count those (plus room for the three buildings).
      // A gap in the front rows (along the forest, round the gate) counts three times as much as one further back.
      // Castles round the gate and along the front are always placed; the rest go in the front-most spots.
      // Same choice as the castles below: gate ring, gate zone, forest rows, then outwards.
      const sel = new Set<typeof slots[number]>();
      for (const sl of prefOrder) { if (sel.size >= want + 3) break; if (!isOp(sl) && (inT(sl) || coreOf.has(sl) || tierOf.get(sl) === 2)) sel.add(sl); }
      let n = 0; for (const sl of sel) n += inT(sl) ? (tierOf.get(sl)! <= 2 ? 3 : 1) : -6;
      for (const sl of coreOf) if (!sel.has(sl) && !isOp(sl)) n -= 2; // gaps by the gate
      if (byForest) for (const o of ops) if (((o as unknown as { v?: number }).v ?? 99) < 2) n -= 2; // castles, not outposts, along the forest
      // Tie-break: outposts that add nothing stay close to the hive instead of wandering off.
      let far = 0; for (const o of ops) { const x = o as unknown as { u?: number; v?: number }; if (x.u !== undefined && x.v !== undefined) far += Math.abs(x.u + 1 - cu) + Math.abs(x.v + 1 - cv); }
      // Outposts not side by side, and as many spare castle spots inside green as possible (room to grow).
      let adj = 0; const oo = ops as unknown as { u?: number; v?: number }[];
      for (let i = 0; i < oo.length; i++) for (let j = i + 1; j < oo.length; j++) { const p = oo[i]!, q = oo[j]!; if (p.u !== undefined && q.u !== undefined && Math.max(Math.abs(p.u - q.u), Math.abs(p.v! - q.v!)) <= 2) adj++; }
      let room = 0; for (const sl of slots) if (!isOp(sl) && inT(sl)) room++;
      // Then as much green as possible: spread the outposts so the territory is as big as it can be (forest doesn't count).
      return n * 1000 - adj * 4000 + room * 10 + green * 4 - f - far;
    };
    // Always look for the full set of outposts: the greedy pass can stop early on a small hive.
    const nOut = want > 0 ? Math.max(placed.length, MAX_OUTPOSTS - keptOut.length) : placed.length;
    if (nOut) {
      const climb = (start: typeof slots) => {
        let c = start; let sc0 = evalSet(c);
        for (let pass = 0; pass < 8; pass++) {
          let better = false;
          for (let i = 0; i < c.length; i++) for (const sl of slots) {
            if (c.includes(sl) || ring2(sl) || forestTerr(sl)) continue;
            const trial = c.map((x, j) => (j === i ? sl : x)); const sc = evalSet(trial);
            if (sc > sc0) { c = trial; sc0 = sc; better = true; }
          }
          if (!better) break;
        }
        return { c, sc: sc0 };
      };
      // Start from the greedy pick and from a few spread-out patterns (corners round the fort, front and back),
      // and keep the best: one start alone can get stuck leaving a front-row gap.
      const vMax = Math.max(...slots.map((x) => x.v));
      const nearest = (fu: number, fv: number) => slots.filter((x) => !ring2(x) && !forestTerr(x)).reduce((m, x) => (Math.hypot(x.u - fu * U, x.v - fv * vMax) < Math.hypot(m.u - fu * U, m.v - fv * vMax) ? x : m));
      const seeds = [
        placed.map((p) => slots.find((sl) => sl.col === p.col && sl.row === p.row)!).filter(Boolean),
        [[0.15, 0.1], [0.85, 0.1], [0.15, 0.85], [0.85, 0.85], [0.5, 1]],
        [[0.1, 0.25], [0.9, 0.25], [0.1, 0.9], [0.9, 0.9], [0.5, 0]],
        [[0.5, 0], [0.1, 0.5], [0.9, 0.5], [0.3, 1], [0.7, 1]],
        [[0.15, 0.15], [0.85, 0.15], [0.15, 0.8], [0.5, 0.85], [0.85, 0.8]],
        [[0.2, 0], [0.8, 0], [0.2, 0.75], [0.5, 0.95], [0.8, 0.75]],
        [[0.25, 0.1], [0.75, 0.1], [0.1, 0.7], [0.5, 0.75], [0.9, 0.7]],
      ].map((sd) => (Array.isArray(sd[0]) ? [...new Set((sd as number[][]).slice(0, nOut).map(([fu, fv]) => nearest(fu!, fv!)))] : (sd as typeof slots)))
        .filter((sd) => sd.length === nOut);
      // Extra starts that chain out from the fort in different directions (fixed pseudo-random, so results repeat).
      let rs = 12345; const rnd = () => ((rs = (rs * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      for (let k = 0; k < 24; k++) {
        const sd: typeof slots = []; const t = new Set(baseCov);
        for (let n = 0; n < nOut; n++) {
          const ok = slots.filter((sl) => !sd.includes(sl) && !ring2(sl) && inCov(t, sl));
          if (!ok.length) break;
          const far = ok.map((sl) => ({ sl, w: Math.abs(sl.u - G.u) + Math.abs(sl.v - G.v) + rnd() * 10 })).sort((a, b) => b.w - a.w);
          const sl = far[Math.floor(rnd() * Math.min(4, far.length))]!.sl; sd.push(sl); coverAt(t, sl.col, sl.row);
        }
        if (sd.length === nOut) seeds.push(sd);
      }
      // Beam search: build chains outward from the fort one outpost at a time, keeping the best few at each step.
      { let beam: (typeof slots)[] = [[]];
        for (let n = 0; n < nOut; n++) {
          const next: { s: typeof slots; sc: number }[] = []; const seen = new Set<string>();
          for (const b of beam) {
            const t = new Set(baseCov); b.forEach((o) => coverAt(t, o.col, o.row));
            for (const sl of slots) {
              if (b.includes(sl) || ring2(sl) || !inCov(t, sl)) continue;
              const s2 = [...b, sl]; const id = s2.map((x) => x.col * 1000 + x.row).sort().join();
              if (seen.has(id)) continue; seen.add(id); next.push({ s: s2, sc: evalSet(s2) });
            }
          }
          beam = next.sort((a, b) => b.sc - a.sc).slice(0, 10).map((x) => x.s);
        }
        beam.forEach((b) => b.length === nOut && seeds.push(b)); }
      // Outposts on the corners and edges of the green: each next one goes where it adds the most new ground
      // (not forest), trying several first picks.
      { const gain = (t: Set<number>, sl: typeof slots[number]) => { let g = 0; for (let c = sl.col - before; c <= sl.col + after; c++) for (let r = sl.row - before; r <= sl.row + after; r++) if (!t.has(key(c, r)) && !fz(c, r)) g++; return g; };
        const first = slots.filter((sl) => !ring2(sl) && !forestTerr(sl) && inCov(baseCov, sl)).sort((p, q) => gain(baseCov, q) - gain(baseCov, p)).slice(0, 8);
        for (const f0 of first) {
          const sd = [f0]; const t = new Set(baseCov); coverAt(t, f0.col, f0.row);
          while (sd.length < nOut) {
            const ok = slots.filter((sl) => !sd.includes(sl) && !ring2(sl) && !forestTerr(sl) && inCov(t, sl) && sd.every((o) => Math.max(Math.abs(o.u - sl.u), Math.abs(o.v - sl.v)) > 2));
            if (!ok.length) break;
            const nx = ok.reduce((m, x) => (gain(t, x) > gain(t, m) ? x : m)); sd.push(nx); coverAt(t, nx.col, nx.row);
          }
          if (sd.length === nOut) seeds.push(sd);
        } }
      { const po = PAT.out.map(([u, v]) => slots.find((sl) => sl.u === G.u + u && sl.v === G.v + v)).filter((x): x is typeof slots[number] => !!x);
        if (po.length === nOut) seeds.push(po); }
      seeds.splice(0, seeds.length, ...seeds.filter((sd) => sd.length === nOut && evalSet(sd) > -Infinity));
      let cur = seeds[0]; let score = -Infinity;
      for (const sd of seeds) { const r = climb(sd); if (r.sc > score) { score = r.sc; cur = r.c; } }
      // All the outposts stay: each one spreads the green, giving the hive room to grow.
      // Apply the improved outpost spots (if nothing chained was found, the greedy pick stays).
      if (cur) for (const p of placed) { out.splice(out.indexOf(p), 1); for (let c = 0; c < 2; c++) for (let r = 0; r < 2; r++) taken.delete(key(p.col + c, p.row + r)); }
      if (cur) { used.clear(); cov.clear(); baseCov.forEach((k) => cov.add(k)); }
      if (cur) outposts = cur.length;
      for (const sl of cur ?? []) { used.add(sl); add('outpost', sl.col, sl.row); coverAt(cov, sl.col, sl.row); }
    }
    // Member castles next, row by row from the front, inside territory first.
    const open = slots.filter((sl) => !used.has(sl));
    const inside = open.filter((sl) => inCov(cov, sl)), outside = open.filter((sl) => !inCov(cov, sl));
    const ring = open.filter(byGate);
    // Fill the front-most spots with castles and the three buildings together, then hand the buildings the
    // back-most of those spots: no hole is left along the front, and the buildings sit at the back.
    // Castles round the gate and along the front are always filled (no holes there), inside territory or not.
    const must = open.filter((sl) => inCore(sl) || sl.v < 4);
    // Small hives: the ring round the gate first, then the spots closest to the gate and fort, so the hive stays compact.
    // With two rings round the gate a castle may sit half inside green when space is tight (never in the forest).
    const inHalf = (set: Set<number>, sl: { col: number; row: number }) => [0, 1].flatMap((i) => [0, 1].map((j) => set.has(key(sl.col + i, sl.row + j)))).filter(Boolean).length >= 2;
    // Wholly inside green first; spots only half inside are used only when there aren't enough.
    const fullN = open.filter((sl) => inCov(cov, sl) || inCore(sl) || tier(sl) === 2).length;
    let pick0 = open.filter((sl) => (PAT.ring && fullN < want + 3 ? inHalf(cov, sl) : inCov(cov, sl)) || inCore(sl) || tier(sl) === 2).sort((p, q) => tier(p) - tier(q) || (inCov(cov, p) ? 0 : 1) - (inCov(cov, q) ? 0 : 1) || nearC(p) - nearC(q)).slice(0, want + 3);
    // Away from the forest: grow the hive outwards from the gate and fort as one solid block, so no castle is left
    // stranded away from the rest (the ring round the gate first, then the spot touching the most chosen pieces).
    if (!byForest) {
      const cand = open.filter((sl) => inCov(cov, sl) || byGate(sl));
      const chosen: typeof slots = cand.filter(byGate);
      const touch = (p: { u: number; v: number }, q: { u: number; v: number }, qs = 2) => { const du = q.u - p.u, dv = q.v - p.v; return (du === 2 || du === -qs) && dv > -qs && dv < 2 || (dv === 2 || dv === -qs) && du > -qs && du < 2; };
      const fixed = [...used].map((x) => ({ u: x.u, v: x.v, s: 2 })).concat([{ u: G.u, v: G.v, s: 3 }, { u: F.u, v: F.v, s: 3 }]);
      const cx = (G.u + F.u) / 2 + 1, cy = (G.v + F.v) / 2 + 1;
      while (chosen.length < Math.min(want + 3, cand.length)) {
        let best: typeof slots[number] | null = null, bs = -Infinity;
        for (const sl of cand) {
          if (chosen.includes(sl)) continue;
          let nb = 0; for (const c of chosen) if (touch(sl, c)) nb++; for (const f of fixed) if (touch(sl, f, f.s)) nb++;
          const sc = nb * 10 - Math.hypot(sl.u + 1 - cx, sl.v + 1 - cy) - (inCore(sl) ? 0 : 3);
          if (sc > bs) { bs = sc; best = sl; }
        }
        if (!best) break; chosen.push(best);
      }
      pick0 = chosen;
    }
    // Fill each column from the forest up: a spot behind an empty one moves forward (the gate's ring stays put).
    for (let moved = byForest && !small; moved; ) {
      moved = false;
      for (const hole of open) {
        if (pick0.includes(hole) || !inCov(cov, hole)) continue;
        const above = pick0.filter((p) => p.u === hole.u && p.v > hole.v && tier(p) >= 2).sort((p, q) => q.v - p.v)[0];
        if (above) { pick0 = pick0.map((p) => (p === above ? hole : p)); moved = true; }
      }
    }
    const backFirst = pick0.filter((sl) => !ring2(sl)).sort((p, q) => (inCov(cov, q) ? 1 : 0) - (inCov(cov, p) ? 1 : 0) || q.v - p.v || Math.abs(p.u + 1 - U / 2) - Math.abs(q.u + 1 - U / 2)); // back row, middle first: the buildings stay together
    // Keep the three buildings side by side: the first back spot, then the spots nearest to it.
    const b0 = backFirst[0];
    const backNear = b0 ? [b0, ...backFirst.slice(1).filter((sl) => sl.v >= b0.v - 2).sort((p, q) => (Math.abs(p.v - b0.v) * 1.5 + Math.abs(p.u - b0.u)) - (Math.abs(q.v - b0.v) * 1.5 + Math.abs(q.u - b0.u))), ...backFirst.slice(1).filter((sl) => sl.v < b0.v - 2)] : backFirst;
    const forBuildings = backNear.slice(0, Math.max(0, pick0.length - want));
    const pick = pick0.filter((sl) => !forBuildings.includes(sl)).slice(0, want);
    const extra = outside.filter((sl) => !must.includes(sl) && !pick.includes(sl) && !forBuildings.includes(sl) && !forestTerr(sl)).sort((p, q) => (inHalf(cov, q) ? 1 : 0) - (inHalf(cov, p) ? 1 : 0)).slice(0, Math.max(0, want - pick.length)); // half inside green first
    // Spots right round the gate first, then row by row from the front (strongestByGate gives out the names).
    const castleSlots = [...pick, ...extra].sort((p, q) => (byGate(q) ? 1 : 0) - (byGate(p) ? 1 : 0) || frontOrder(p, q));
    // Buildings never in the front rows: swap any such spot with the back-most castle.
    const bSlots = [...[...forBuildings].sort((p, q) => q.v - p.v), ...slots.filter((sl) => !ring2(sl) && !castleSlots.includes(sl) && !forBuildings.includes(sl) && !used.has(sl)).sort((p, q) => (inCov(cov, q) ? 1 : 0) - (inCov(cov, p) ? 1 : 0) || q.v - p.v)].slice(0, 3);
    for (const [k, b] of bSlots.entries()) {
      if (b.v >= 4) continue;
      const j = castleSlots.reduce((m, c, i) => (!byGate(c) && !ring2(c) && c.v >= 4 && (m < 0 || c.v > castleSlots[m]!.v) ? i : m), -1);
      if (j >= 0) { const c = castleSlots[j]!; castleSlots[j] = b; bSlots[k] = c; }
    }
    castleSlots.sort((p, q) => (byGate(q) ? 1 : 0) - (byGate(p) ? 1 : 0) || frontOrder(p, q));
    // Tight on space (two rings): a building with no spot wholly inside green takes a castle's spot that is,
    // and that castle moves to a free spot at least half inside green (never in the forest or the rings).
    if (PAT.ring) for (let k = 0; k < Math.min(3, bSlots.length); k++) {
      if (inCov(cov, bSlots[k]!)) continue;
      const busy = new Set([...castleSlots, ...bSlots.slice(0, 3)]);
      const free = slots.filter((sl) => !busy.has(sl) && !used.has(sl) && !ring2(sl) && !forestTerr(sl) && inHalf(cov, sl)); const to = free.find((sl) => inCov(cov, sl)) ?? free[0];
      const j = castleSlots.findIndex((c) => !ring2(c) && inCov(cov, c));
      if (!to || j < 0) break;
      bSlots[k] = castleSlots[j]!; castleSlots[j] = to;
    }
    castleSlots.forEach((sl, i) => { used.add(sl); add('member', sl.col, sl.row, names[i] ?? spotName(keptMembers.length + i + 1)); });
    // Gather, warehouse and hospital last: the back corner of the block, inside territory where possible.
    const rest = bSlots.filter((sl) => !used.has(sl));
    for (const kind of ['gather', 'warehouse', 'hospital'] as const) {
      const sl = rest.shift();
      if (sl) add(kind, sl.col, sl.row);
      else { const s2 = near(2, fortP.col + 1.5 + aw[0] * D, fortP.row + 1.5 + aw[1] * D, false); if (s2) add(kind, s2.col, s2.row); }
    }
    // Any castle not wholly inside green moves to free green anywhere in the territory (the back of the fort's
    // area too, which the pattern's grid may not reach), nearest the hive first; never into the rings or forest.
    { const gp = out.find((p) => p.kind === 'gate');
      const inRings = (c: number, r: number) => !!gp && c + 2 > gp.col - 4 && c < gp.col + 7 && r + 2 > gp.row - 4 && r < gp.row + 7;
      const full = (c: number, r: number) => [0, 1].every((i) => [0, 1].every((j) => cov.has(key(c + i, r + j))));
      const mid = { c: (gp?.col ?? 0) + 1, r: (gp?.row ?? 0) + 1 };
      for (const p of out) {
        if (p.kind !== 'member' || full(p.col, p.row)) continue;
        for (let c = 0; c < 2; c++) for (let r = 0; r < 2; r++) taken.delete(key(p.col + c, p.row + r));
        let best: { c: number; r: number; d: number } | null = null;
        for (const k of cov) { const c = Math.floor(k / 1000), r = k % 1000;
          if (!full(c, r) || inRings(c, r) || !free(c, r, 2) || forestGap(c, r, 2) === 0) continue;
          const d = Math.hypot(c - mid.c, r - mid.r); if (!best || d < best.d) best = { c, r, d }; }
        if (best) { p.col = best.c; p.row = best.r; }
        mark(p.col, p.row, 2);
      }
    }
    // A small hive leaves the front rows of the pattern empty: slide the whole hive up to the forest edge (only beside the forest).
    if (hasRef && byForest) {
      const edge = proj(hc, hr, aw) + ZONE.forest.to + 1;
      const low = Math.min(...out.map((p) => Math.min(proj(p.col, p.row, aw), proj(p.col + p.size - 1, p.row + p.size - 1, aw))));
      const sh = low - edge;
      if (sh > 0) {
        const keptT = new Set<number>(); kept.forEach((p) => { for (let c = 0; c < p.size; c++) for (let r = 0; r < p.size; r++) keptT.add(key(p.col + c, p.row + r)); });
        const ok = out.every((p) => { for (let c = 0; c < p.size; c++) for (let r = 0; r < p.size; r++) { const cc = p.col + c - aw[0] * sh, rr = p.row + r - aw[1] * sh; if (fz(cc, rr) || inLandform(h, cc, rr, 1) || otherAt(h, cc, rr) || terrainAt(h, cc, rr) || keptT.has(key(cc, rr)) || cc < a.col0 || rr < a.row0 || cc >= a.col1 || rr >= a.row1) return false; } return true; });
        if (ok) for (let i = 0; i < out.length; i++) out[i] = { ...out[i]!, col: out[i]!.col - aw[0] * sh, row: out[i]!.row - aw[1] * sh };
      }
    }
    const room = castleSlots.filter((sl) => inCov(cov, sl)).length + slots.filter((sl) => !used.has(sl) && !bSlots.includes(sl) && !castleSlots.includes(sl) && inCov(cov, sl)).length;
    return { room, hive: { ...h, pieces: [...kept, ...out] }, castles: castleSlots.length, outposts, uncovered: out.filter((p) => p.kind === 'member' && ![0, 1].every((i) => [0, 1].every((j) => cov.has(key(p.col + i, p.row + j))))).length, short: want - castleSlots.length, ok: true };
  }

  let cx = (a.col0 + a.col1) / 2, cy = (a.row0 + a.row1) / 2;
  let fort = kept.find((p) => p.kind === 'fort') ?? null;
  let gate = kept.find((p) => p.kind === 'gate') ?? null;
  let step = gateStep(h, fort ? fort.col + 1.5 : cx, fort ? fort.row + 1.5 : cy);
  if (what !== 'castles' && hasRef) {
    // If the area reaches the forest, build the hive against it: move the fort toward the forest so the outer
    // castles (about 11 tiles out for a full hive) sit right on the edge, with the gather side away from it.
    // Like a hand-drawn hive plan: two rows of castles along the forest, then the gate, one row, then the fort
    // (9 tiles from the forest to the fort). Smaller hives sit a little closer.
    const reachOut = want >= 40 ? 10 : Math.ceil(Math.sqrt(Math.max(want, 1) * 4) / 2) + 1;
    const g = forestGap(Math.round(cx - 1.5), Math.round(cy - 1.5), 3);
    // Positive: move toward the forest; negative: back away from it (only when the area reaches the forest).
    const room = g < 30 ? g - reachOut : 0;
    const nx = cx + step[0] * room, ny = cy + step[1] * room;
    if (nx >= a.col0 && nx <= a.col1 && ny >= a.row0 && ny <= a.row1) { cx = nx; cy = ny; }
    else { cx = Math.min(a.col1 - 2, Math.max(a.col0 + 2, nx)); cy = Math.min(a.row1 - 2, Math.max(a.row0 + 2, ny)); }
  }
  if (what !== 'castles') {
    // Fort with castles right up against it (like the reference template, without the gap).
    // On the castle grid, so the castles beyond the fort line up with the forest edge and sit right against it.
    const spot = near(3, cx, cy, true);
    if (!spot) return fail();
    fort = add('fort', spot.col, spot.row);
    ring0 = { col: fort.col, row: fort.row };
    step = gateStep(h, fort.col + 1.5, fort.row + 1.5);
    // Like the reference template: one row of castles between the fort and the gate.
    const g = near(3, fort.col + 1.5 + step[0] * 5, fort.row + 1.5 + step[1] * 5, false);
    gate = g ? add('gate', g.col, g.row) : null;
  } else if (fort) {
    ring0 = { col: fort.col, row: fort.row };
  }
  const ax = gate ? gate.col + 1.5 : fort ? fort.col + 1.5 : cx, ay = gate ? gate.row + 1.5 : fort ? fort.row + 1.5 : cy;

  // The hive is built round the fort (a little toward the gate), like the reference template; names still go
  // nearest the gate first.
  const mx = fort ? fort.col + 1.5 : ax, my = fort ? fort.row + 1.5 : ay;
  // Castle spots: free 2×2 squares on the bold grid, nearest the gate first.
  const spots: { col: number; row: number; d: number }[] = [];
  for (let r = a.row0; r + 2 <= a.row1; r++) for (let c = a.col0; c + 2 <= a.col1; c++) {
    // Spots touching the fort or gate go first (on or off the grid) so both are closed in with no empty tiles.
    const contactWith = (q: HivePiece | null) => {
      if (!q) return 0;
      const rows = Math.min(r + 2, q.row + q.size) - Math.max(r, q.row), cols = Math.min(c + 2, q.col + q.size) - Math.max(c, q.col);
      if ((c + 2 === q.col || c === q.col + q.size) && rows > 0) return rows;
      if ((r + 2 === q.row || r === q.row + q.size) && cols > 0) return cols;
      return 0;
    };
    const contact = contactWith(fort) + contactWith(gate);
    const onEdge = forestGap(c, r, 2) === 1;
    if (!gridOk(c, r) && !contact && !onEdge) continue;
    // Square block round the fort (like a hand-drawn hive plan): rows parallel to the forest, no rounded corners.
    const sq = Math.max(Math.abs(c + 1 - mx), Math.abs(r + 1 - my)) + 0.01 * Math.hypot(c + 1 - mx, r + 1 - my);
    // Off-grid spots on the forest edge only fill in where the grid itself leaves a gap there.
    spots.push({ col: c, row: r, d: contact ? -contact - (gridOk(c, r) ? 0.5 : 0) : sq + (gridOk(c, r) ? 0 : 50) });
  }
  spots.sort((p, q) => p.d - q.d);
  const firstFree = (n: number, ok: (s: { col: number; row: number }) => boolean = () => true) => {
    const res: { col: number; row: number; d: number }[] = [];
    // Spots can sit off one grid beside the fort, so make sure picked spots do not overlap each other.
    const used = new Set<number>();
    const clear = (s: { col: number; row: number }) => !used.has(key(s.col, s.row)) && !used.has(key(s.col + 1, s.row)) && !used.has(key(s.col, s.row + 1)) && !used.has(key(s.col + 1, s.row + 1));
    for (const s of spots) {
      if (res.length >= n) break;
      if (free(s.col, s.row, 2) && clear(s) && ok(s)) { res.push(s); for (let c = 0; c < 2; c++) for (let r = 0; r < 2; r++) used.add(key(s.col + c, s.row + r)); }
    }
    return res;
  };

  // Outpost territory, tile by tile.
  const span = Math.max(1, h.outpostTiles ?? DEFAULT_OUTPOST_TILES);
  const before = Math.floor((span - 1) / 2), after = span - 1 - before;
  const covered = new Set<number>();
  // An outpost's green exactly as the map draws it (cut back at the forest edge), so a planned outpost is never "inside"
  // green that the map does not show.
  const greenOf = (col: number, row: number) => territory({ ...h, pieces: [{ id: '', kind: 'outpost', col, row, size: KIND_SIZE.outpost } as HivePiece] }, 'outpost', span)[0]!;
  const cover = (col: number, row: number) => { const g = greenOf(col, row); for (let c = g.col0; c <= g.col1; c++) for (let r = g.row0; r <= g.row1; r++) covered.add(key(c, r)); };
  [...kept, ...out].filter((p) => p.kind === 'outpost').forEach((p) => cover(p.col, p.row));
  // The Fort has its own 15×15 territory: castles inside it are covered without an outpost.
  const fortTiles = new Set<number>();
  for (const f of [...kept, ...out].filter((p) => p.kind === 'fort')) {
    const fb = Math.floor((FORT_TERRITORY_TILES - f.size) / 2), fa = FORT_TERRITORY_TILES - f.size - fb + f.size - 1;
    for (let c = f.col - fb; c <= f.col + fa; c++) for (let r = f.row - fb; r <= f.row + fa; r++) if (!fz(c, r)) fortTiles.add(key(c, r));
  }
  fortTiles.forEach((k) => covered.add(k));
  const inside = (s: { col: number; row: number }) => covered.has(key(s.col, s.row)) && covered.has(key(s.col + 1, s.row)) && covered.has(key(s.col, s.row + 1)) && covered.has(key(s.col + 1, s.row + 1));
  let outposts = 0;
  const have = [...kept, ...out].filter((p) => p.kind === 'outpost').length;

  if (what !== 'castles' && have === 0) {
    // Only 5 outposts are allowed, so plan their territory first: try compact shapes of whole territory squares
    // round the gate (lined up with the castle grid) and keep the one that holds the most castle spots nearby.
    const shapes = PENTOMINOES;
    // Room for a full 100 castles plus the gather, warehouse and hospital, all inside territory.
    const target = Math.min(MAX_MEMBERS + 3, MAX_OUTPOSTS * Math.floor(span / 2) ** 2);
    let best: { tiles: { col: number; row: number }[]; n: number; f: number; d: number } | null = null;
    const gc = Math.floor(ax), gr = Math.floor(ay);
    for (const shape of shapes.slice(0, MAX_OUTPOSTS >= 5 ? shapes.length : 0)) for (let dy = 0; dy < span; dy++) for (let dx = 0; dx < span; dx++) {
      const ox = gc - dx, oy = gr - dy;
      const tiles = shape.map(([u, v]) => ({ col: ox + u! * span + before, row: oy + v! * span + before }));
      if (!tiles.every((t) => free(t.col, t.row, KIND_SIZE.outpost))) continue;
      // Keep outposts off the first row of castles round the fort so the gap stays even.
      if (ring0 && tiles.some((t) => t.col >= ring0!.col - 2 && t.col < ring0!.col + 5 && t.row >= ring0!.row - 2 && t.row < ring0!.row + 5)) continue;
      const cov = new Set<number>(fortTiles);
      for (const t of tiles) for (let c = t.col - before; c <= t.col + after; c++) for (let r = t.row - before; r <= t.row + after; r++) cov.add(key(c, r));
      // The fort and gate must sit inside the territory too.
      const covers = (q: HivePiece | null) => !q || [...Array(q.size * q.size)].every((_, i) => cov.has(key(q.col + (i % q.size), q.row + Math.floor(i / q.size))));
      if (!covers(fort) || !covers(gate)) continue;
      // In the game an outpost can only be built inside green: the first inside the Fort's territory, each next one
      // inside green that is already there. A shape whose outposts cannot be built in some order is skipped.
      {
        const g = new Set<number>(fortTiles); const left = [...tiles];
        const inG = (t: { col: number; row: number }) => g.has(key(t.col, t.row)) && g.has(key(t.col + 1, t.row)) && g.has(key(t.col, t.row + 1)) && g.has(key(t.col + 1, t.row + 1));
        for (let grew = true; grew && left.length; ) { grew = false; for (let i = 0; i < left.length; i++) if (inG(left[i]!)) { const a = greenOf(left[i]!.col, left[i]!.row); for (let c = a.col0; c <= a.col1; c++) for (let r = a.row0; r <= a.row1; r++) g.add(key(c, r)); left.splice(i--, 1); grew = true; } }
        if (left.length) continue;
      }
      tiles.forEach((t) => taken.add(key(t.col, t.row)));
      let n = 0, d = 0;
      for (const sp of spots) {
        if (n >= target + 12) break;
        if (cov.has(key(sp.col, sp.row)) && cov.has(key(sp.col + 1, sp.row + 1)) && free(sp.col, sp.row, 2)) { n++; d += sp.d; }
      }
      tiles.forEach((t) => taken.delete(key(t.col, t.row)));
      // Territory that falls in the forest is wasted: once enough castles fit, prefer the shape with the least of it.
      let f = 0; for (const k of cov) if (fz(Math.floor(k / 1000), k % 1000)) f++;
      const nn = Math.min(n, target);
      if (!best || nn > Math.min(best.n, target) || (nn === Math.min(best.n, target) && (f < best.f || (f === best.f && (n > best.n || (n === best.n && d < best.d)))))) best = { tiles, n, f, d };
    }
    if (best && best.n > 0) for (const t of best.tiles) { add('outpost', t.col, t.row); cover(t.col, t.row); outposts++; }
  }

  if (what !== 'castles') {
    // Gather just behind where the back row of castles will be, warehouse and hospital beside it.
    const plan = firstFree(want, outposts ? inside : undefined);
    const reach = plan.reduce((m, s) => Math.max(m, s.d), 4);
    // Kept well away from the forest edge where possible (castles go on the edge instead).
    // Alliance buildings must be inside outpost territory; within it, kept well away from the forest edge.
    const outside = (c: number, r: number) => (covered.size && !inside({ col: c, row: r }) ? 1000 : 0);
    const awayFromForest = (c: number, r: number) => Math.max(0, 10 - forestGap(c, r, 2)) * 3 + outside(c, r);
    const back = near(2, ax - step[0] * (reach + 2), ay - step[1] * (reach + 2), true, awayFromForest);
    if (back) {
      add('gather', back.col, back.row);
      for (const kind of ['warehouse', 'hospital'] as const) { const s = near(2, back.col + 1, back.row + 1, true, (c, r) => Math.max(0, 10 - forestGap(c, r, 2)) + outside(c, r)); if (s) add(kind, s.col, s.row); }
    }
  }

  if (what !== 'castles') {
    // Add outposts until the castle ground is covered: each one goes on the free tile that covers the most
    // still-uncovered castle spots (ties go to the tile nearest the gate).
    for (let guard = 0; guard < 40 && have + outposts < MAX_OUTPOSTS; guard++) {
      const need = firstFree(want);
      const open = need.filter((s) => !inside(s));
      if (!open.length) break;
      let best: { col: number; row: number; n: number; d: number } | null = null;
      const minC = Math.min(...open.map((s) => s.col)) - after, maxC = Math.max(...open.map((s) => s.col)) + 1 + before;
      const minR = Math.min(...open.map((s) => s.row)) - after, maxR = Math.max(...open.map((s) => s.row)) + 1 + before;
      for (let r = Math.max(a.row0, minR); r <= Math.min(a.row1 - 1, maxR); r++) for (let c = Math.max(a.col0, minC); c <= Math.min(a.col1 - 1, maxC); c++) {
        if (!free(c, r, KIND_SIZE.outpost)) continue;
        if (!inside({ col: c, row: r })) continue; // only inside green that is already there
        if ([...kept, ...out].some((q) => q.kind === 'outpost' && Math.max(Math.abs(q.col - c), Math.abs(q.row - r)) <= 2)) continue; // outposts kept apart
        // An outpost on a castle spot costs that spot, so prefer gaps.
        const onSpot = need.some((s) => c >= s.col && c < s.col + 2 && r >= s.row && r < s.row + 2);
        let n = 0;
        for (const s of open) if (s.col >= c - before && s.col + 1 <= c + after && s.row >= r - before && s.row + 1 <= r + after) n++;
        if (onSpot) n -= 0.5;
        // Territory in the forest is wasted: a little less score for each forest tile it would cover.
        let f = 0; for (let cc = c - before; cc <= c + after; cc++) for (let rr = r - before; rr <= r + after; rr++) if (fz(cc, rr)) f++;
        n -= f / (span * span);
        const d = Math.hypot(c - ax, r - ay);
        if (n > 0 && (!best || n > best.n || (n === best.n && d < best.d))) best = { col: c, row: r, n, d };
      }
      if (!best) break;
      add('outpost', best.col, best.row); cover(best.col, best.row); outposts++;
    }
  }

  let castles = 0, uncovered = 0;
  if (what !== 'buildings') {
    const anyOutpost = covered.size > 0;
    const pick = firstFree(want, anyOutpost ? inside : undefined);
    // If outposts do not reach far enough, fill the rest outside territory and say so.
    // No gaps along the forest: any empty spot on the forest edge, within the hive and inside territory, takes the
    // place of the furthest castle that is not itself on the edge or against the fort or gate.
    if (hasRef && pick.length) {
      const c0 = Math.min(...pick.map((q) => q.col)), c1 = Math.max(...pick.map((q) => q.col)) + 2;
      const r0 = Math.min(...pick.map((q) => q.row)), r1 = Math.max(...pick.map((q) => q.row)) + 2;
      const used = new Set<number>();
      const take = (q: { col: number; row: number }) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) used.add(key(q.col + i, q.row + j)); };
      pick.forEach(take);
      const clear = (q: { col: number; row: number }) => [0, 1].every((i) => [0, 1].every((j) => !used.has(key(q.col + i, q.row + j))));
      const swappable = () => { let k = -1; pick.forEach((q, i) => { if (q.d >= 0 && forestGap(q.col, q.row, 2) > 1 && (k < 0 || q.d > pick[k]!.d)) k = i; }); return k; };
      for (const e of spots) {
        if (forestGap(e.col, e.row, 2) !== 1 || e.col < c0 - 1 || e.col + 2 > c1 + 1 || e.row < r0 - 1 || e.row + 2 > r1 + 1) continue;
        if (!free(e.col, e.row, 2) || !clear(e) || (anyOutpost && !inside(e))) continue;
        const k = swappable(); if (k < 0) break;
        const old = pick[k]!; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) used.delete(key(old.col + i, old.row + j));
        pick[k] = e; take(e);
      }
    }
    pick.forEach((s) => mark(s.col, s.row, 2));
    const extra = pick.length < want ? firstFree(want - pick.length) : [];
    uncovered = anyOutpost ? extra.length : 0;
    // In rows from the front (the forest, or the gate side); strongestByGate gives out the names afterwards.
    const front = (q: { col: number; row: number }) => -((q.col + 1) * step[0] + (q.row + 1) * step[1]);
    const along = (q: { col: number; row: number }) => (q.col + 1) * step[1] - (q.row + 1) * step[0];
    const order = (p: { col: number; row: number }, q: { col: number; row: number }) => Math.round(front(p) / 2) - Math.round(front(q) / 2) || along(p) - along(q);
    pick.sort(order); extra.sort(order);
    [...pick, ...extra].forEach((s, i) => add('member', s.col, s.row, names[i] ?? spotName(keptMembers.length + i + 1)));
    castles = pick.length + extra.length;
  }
  return { hive: { ...h, pieces: [...kept, ...out] }, castles, outposts, uncovered, short: what === 'buildings' ? 0 : want - castles, ok: true };
}

/** Puts list names on "Spot N" castles, in spot order, skipping names already on the plan. */
export function fillSpots(h: Hive): { hive: Hive; filled: number } {
  const used = placedNames(h);
  const queue = h.members.filter((m) => !used.has(m.toLowerCase()));
  const spots = h.pieces.filter((p) => p.kind === 'member' && p.name && SPOT_RE.test(p.name))
    .sort((p, q) => Number(SPOT_RE.exec(p.name!)![1]) - Number(SPOT_RE.exec(q.name!)![1]));
  let filled = 0;
  const rename = new Map<string, string>();
  for (const s of spots) { const n = queue[filled]; if (!n) break; rename.set(s.id, n); filled++; }
  return { hive: { ...h, pieces: h.pieces.map((p) => (rename.has(p.id) ? { ...p, name: rename.get(p.id)! } : p)) }, filled };
}

/** Builds a full hive in a 36×36-tile area centred on a world tile (usually the middle of the screen). */
export function applyTemplate(h: Hive, center: { col: number; row: number }, opts: { lane?: boolean } = {}): LayoutResult {
  const half = 18;
  return autoLayout(h, { col0: Math.round(center.col) - half, row0: Math.round(center.row) - half, col1: Math.round(center.col) + half, row1: Math.round(center.row) + half }, 'all', undefined, opts);
}

/**
 * Loads a saved or shared plan onto the world grid. World plans load as they are; older fixed-size plans keep
 * every piece's in-game X:Y. An old plan that never had coordinates is placed on the grass just south of the
 * forest (the same spot the "Place beside the forest" button used).
 */
export function migrateHive(raw: unknown): Hive {
  const h = (typeof raw === 'object' && raw ? raw : {}) as Record<string, unknown>;
  if (h.world === true) {
    const plan = migratePlan({ ...h, cols: MAX_SIDE, rows: MAX_SIDE, pieces: [], ref: { col: 0, row: 0, x: 0, y: 0 } });
    // Other alliances' areas are put back after the pieces, so marking an area never moves anything of ours.
    const { others, terrain, ...planNoOthers } = plan;
    let out: Hive = { ...planNoOthers, cols: WORLD, rows: WORLD, ref: { ...WORLD_REF }, yDown: h.yDown !== false, pieces: [], world: true };
    const list = (Array.isArray(h.pieces) ? h.pieces : []).map((p) => (typeof p === 'object' && p ? p : {}) as Record<string, unknown>);
    const big = (k: unknown) => (k === 'fort' || k === 'gate' ? 2 : k === 'outpost' ? 1 : 0);
    list.sort((a, b) => big(a.kind) - big(b.kind));
    for (const q of list) {
      if (!isKind(q.kind)) continue;
      out = placeOld(out, { id: typeof q.id === 'string' ? q.id : undefined, kind: q.kind, col: Number(q.col), row: Number(q.row), name: typeof q.name === 'string' ? q.name : undefined, color: isColor(q.color) ? q.color : undefined });
    }
    return { ...out, ...(others?.length ? { others } : {}), ...(terrain?.length ? { terrain } : {}) };
  }
  const old = migratePlan(raw);
  const world: Hive = { ...old, cols: WORLD, rows: WORLD, ref: { ...WORLD_REF }, pieces: [], world: true };
  const hasRef = !!(old.ref.x || old.ref.y);
  // Where each old tile lands on the world grid.
  const u0 = -Math.floor(old.cols / 2), v0 = ZONE.forest.to + 1;
  const place = (col: number, row: number) => {
    if (!hasRef) return { col: WORLD_HALF + u0 + col, row: WORLD_HALF + v0 + row };
    const g = coordsOf(old, col, row);
    const t = tileOf(world, g.x, g.y);
    return { col: Math.floor(t.col), row: Math.floor(t.row) };
  };
  // Waiting pieces get the same conversion, so their saved tile means the same place on the world grid.
  let out: Hive = { ...world, ...(old.stray?.length ? { stray: old.stray.map((s) => ({ ...s, ...place(s.col, s.row) })) } : {}), ...(old.moved?.length ? { moved: old.moved.map((m) => ({ ...m, from: place(m.from.col, m.from.row), to: place(m.to.col, m.to.row) })) } : {}) };
  for (const p of old.pieces) {
    const t = place(p.col, p.row);
    out = placeOld(out, { ...p, col: t.col, row: t.row });
  }
  return out;
}

/** Where each placed piece is in the game, for messages to alliance members: members by name, then buildings. */
export function relocationRows(h: Hive): { name: string; kind: PieceKind; x: number; y: number }[] {
  const rows = h.pieces.filter((p) => p.kind !== 'blocked').map((p) => {
    const c = coordsOf(h, p.col, p.row);
    return { name: p.kind === 'member' ? p.name ?? 'Castle' : KIND_LABELS[p.kind], kind: p.kind, x: c.x, y: c.y };
  });
  return rows.sort((a, b) => (a.kind === 'member' ? 0 : 1) - (b.kind === 'member' ? 0 : 1) || a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

/** Ready-to-paste relocation message for alliance chat or Discord. */
export function relocationText(h: Hive): string {
  const rows = relocationRows(h);
  const members = rows.filter((r) => r.kind === 'member');
  const buildings = rows.filter((r) => r.kind !== 'member');
  return [
    `${h.name}: where to move`,
    ...members.map((r) => `${r.name} → X:${r.x} Y:${r.y}`),
    ...(buildings.length ? ['', 'Alliance buildings', ...buildings.map((r) => `${r.name} → X:${r.x} Y:${r.y}`)] : []),
  ].join('\n');
}

/**
 * Undoes one map change (`before` to `after`). When the plan changed elsewhere since (another tab, a linked device),
 * only what that one change touched goes back and everything else stays.
 */
export function undoHive(now: Hive, before: Hive, after: Hive): Hive {
  const key = (v: unknown) => JSON.stringify(v ?? null);
  const list = <T extends { id: string }>(cur: T[] = [], was: T[] = [], did: T[] = []): T[] => {
    if (key(cur) === key(did)) return was;
    const w = new Map(was.map((x) => [x.id, x])), d = new Map(did.map((x) => [x.id, x])), c = new Map(cur.map((x) => [x.id, x]));
    const out: T[] = [];
    for (const x of cur) {
      if (key(w.get(x.id)) === key(d.get(x.id)) || key(x) !== key(d.get(x.id))) { out.push(x); continue; } // not touched by this change, or changed again since
      const old = w.get(x.id);
      if (old) out.push(old);
    }
    for (const x of was) if (!d.has(x.id) && !c.has(x.id)) out.push(x); // removed by this change
    return out;
  };
  const same = (['cols', 'rows', 'ref', 'world'] as const).every((k) => key(now[k]) === key(after[k]));
  return {
    ...(same ? before : now),
    pieces: list(now.pieces, before.pieces, after.pieces),
    stray: list(now.stray, before.stray, after.stray), others: list(now.others, before.others, after.others), terrain: list(now.terrain, before.terrain, after.terrain),
    moved: now.moved,
  };
}
