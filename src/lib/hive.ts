/**
 * Pure hive-planner logic (no React Native imports, so it is testable in Node).
 * The plan is a grid of map tiles. Castles, the Fort, the Gate and Alliance Gather cover 2×2 tiles;
 * outposts and blocked spots cover 1 tile. Coordinates step 1 per tile.
 */

export type PieceKind = 'member' | 'fort' | 'gate' | 'gather' | 'warehouse' | 'hospital' | 'outpost' | 'blocked';
export type HiveColor = 'gold' | 'red' | 'orange' | 'purple' | 'green' | 'blue' | 'pink' | 'grey';

export interface HivePiece { id: string; kind: PieceKind; col: number; row: number; size: number; name?: string; color?: HiveColor }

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
}

export const KIND_LABELS: Record<PieceKind, string> = {
  member: 'Member castle', fort: 'Fort', gate: 'Gate', gather: 'Alliance Gather', warehouse: 'Alliance Warehouse', hospital: 'Alliance Hospital', outpost: 'Outpost', blocked: 'Blocked',
};
export const KIND_SIZE: Record<PieceKind, number> = { member: 2, fort: 3, gate: 2, gather: 2, warehouse: 2, hospital: 2, outpost: 1, blocked: 1 };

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
export const ZONE = { lake: { from: -6, to: 5 }, forest: { from: -20, to: 19 } };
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
export function offMap(h: Hive): string | null {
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
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(Number.isFinite(n) ? n : lo)));
let seq = 0;
export const pieceId = () => `p${Date.now().toString(36)}${(seq++).toString(36)}`;

export function newHive(id: string, name = 'Main hive', cols = 24, rows = 24): Hive {
  const c = clamp(cols, 2, MAX_SIDE);
  const r = clamp(rows, 2, MAX_SIDE);
  const fort: HivePiece = { id: pieceId(), kind: 'fort', col: Math.floor((c - 3) / 2), row: Math.floor((r - 3) / 2), size: 3, color: 'blue' };
  return { v: 2, id, name, cols: c, rows: r, pieces: [fort], ref: { col: 0, row: r - 2, x: 0, y: 0 }, yDown: true, members: [], legend: { ...DEFAULT_LEGEND } };
}

const covers = (p: HivePiece, col: number, row: number) => col >= p.col && col < p.col + p.size && row >= p.row && row < p.row + p.size;
export const pieceAt = (h: Hive, col: number, row: number) => h.pieces.find((p) => covers(p, col, row)) ?? null;

/** True when a piece of `size` fits at col/row inside the plan without overlapping others (except `ignoreId`). */
export function canPlace(h: Hive, col: number, row: number, size: number, ignoreId?: string): boolean {
  if (col < 0 || row < 0 || col + size > h.cols || row + size > h.rows) return false;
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
export function putPiece(h: Hive, p: Partial<HivePiece> & { kind: PieceKind; col: number; row: number }): Hive | null {
  const piece = cleanPiece(p);
  if (piece.kind === 'member' && !piece.name) return null;
  if (!canPlace(h, piece.col, piece.row, piece.size, piece.id)) return null;
  return { ...h, pieces: [...h.pieces.filter((x) => x.id !== piece.id), piece] };
}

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

/** Splits pasted text (one name per line, or comma-separated) into unique names. */
export function parseMembers(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of text.split(/[\n,;]+/)) {
    const n = raw.trim().slice(0, 40);
    if (n && !seen.has(n.toLowerCase())) { seen.add(n.toLowerCase()); out.push(n); }
  }
  return out.slice(0, 300);
}

export function findName(h: Hive, query: string): HivePiece[] {
  const q = query.trim().toLowerCase();
  return q ? h.pieces.filter((p) => p.kind === 'member' && p.name?.toLowerCase().includes(q)) : [];
}

/** Tile ranges covered by each outpost's territory, clipped to the plan. */
export function outpostAreas(h: Hive): { col0: number; row0: number; col1: number; row1: number }[] {
  const span = Math.max(1, h.outpostTiles ?? DEFAULT_OUTPOST_TILES);
  const before = Math.floor((span - 1) / 2);
  const after = span - 1 - before;
  return h.pieces.filter((p) => p.kind === 'outpost').map((p) => ({
    col0: Math.max(0, p.col - before), row0: Math.max(0, p.row - before),
    col1: Math.min(h.cols - 1, p.col + after), row1: Math.min(h.rows - 1, p.row + after),
  }));
}

/** Fills in any missing colour labels (older plans and imports). */
export function normalizeLegend(raw: unknown): Record<HiveColor, string> {
  const r = (typeof raw === 'object' && raw ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_LEGEND };
  for (const c of HIVE_COLORS) {
    const v = typeof r[c] === 'string' ? (r[c] as string).trim() : '';
    if (v && v !== OLD_DEFAULTS[c]) out[c] = v.slice(0, 24);
  }
  return out;
}

/** Brings any saved or imported plan (including first-version square plans) to the tile format. */
/**
 * Places a piece from an older plan. The Fort grew from 2×2 to 3×3, so an old Fort that no longer
 * fits is nudged up/left by a tile, or the plan grows by one tile, instead of being lost.
 */
function placeOld(out: Hive, p: Partial<HivePiece> & { kind: PieceKind; col: number; row: number }): Hive {
  const direct = putPiece(out, p);
  if (direct || p.kind !== 'fort') return direct ?? out;
  for (const [dc, dr] of [[-1, -1], [-1, 0], [0, -1]] as const) {
    const n = putPiece(out, { ...p, col: p.col + dc, row: p.row + dr });
    if (n) return n;
  }
  const grown: Hive = { ...out, cols: Math.min(MAX_SIDE, out.cols + 1), rows: Math.min(MAX_SIDE, out.rows + 1) };
  return putPiece(grown, p) ?? out;
}

export function migrateHive(raw: unknown): Hive {
  const h = (typeof raw === 'object' && raw ? raw : {}) as Record<string, unknown>;
  const id = typeof h.id === 'string' ? h.id : pieceId();
  const name = typeof h.name === 'string' && h.name.trim() ? h.name.trim().slice(0, 40) : 'Hive';
  const ref = (typeof h.ref === 'object' && h.ref ? h.ref : {}) as Record<string, unknown>;
  const members = Array.isArray(h.members) ? parseMembers(h.members.filter((m) => typeof m === 'string').join('\n')) : [];
  const base = { v: 2 as const, id, name, yDown: h.yDown !== false, members, legend: normalizeLegend(h.legend), outpostTiles: clamp(Number(h.outpostTiles ?? DEFAULT_OUTPOST_TILES), 2, 40), ...(h.dark === true ? { dark: true } : {}) };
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
  // Forts last, so a grown Fort only moves around pieces that are already placed.
  list.sort((a, b) => Number(a.kind === 'fort') - Number(b.kind === 'fort'));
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
  return PREFIX2 + JSON.stringify({ n: h.name, c: h.cols, r: h.rows, p, ref: h.ref, yd: h.yDown, l: h.members, lg: h.legend, ot: h.outpostTiles ?? DEFAULT_OUTPOST_TILES });
}

/** Reads a shared code (tile codes and first-version square codes). Throws a readable error when invalid. */
export function importCode(text: string, id: string): Hive {
  const t = text.trim();
  const i2 = t.indexOf(PREFIX2);
  const i1 = t.indexOf(PREFIX1);
  if (i2 < 0 && i1 < 0) throw new Error('This is not a hive plan code.');
  const start = i2 >= 0 ? i2 + PREFIX2.length : i1 + PREFIX1.length;
  let raw: Record<string, unknown>;
  try { raw = JSON.parse(t.slice(start)) as Record<string, unknown>; } catch { throw new Error('The code is incomplete. Copy the whole message.'); }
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
  const pieces = (Array.isArray(raw.p) ? raw.p : []).map((x) => {
    const a = Array.isArray(x) ? x : [];
    return { kind: FROM_CODE[String(a[0])], col: Number(a[1]), row: Number(a[2]), name: typeof a[3] === 'string' ? a[3] : undefined, color: a[4] || undefined };
  });
  return migrateHive({ id, name: raw.n, cols: raw.c, rows: raw.r, pieces, ref: raw.ref, yDown: raw.yd, members: raw.l, legend: raw.lg, outpostTiles: raw.ot });
}

/**
 * Starter hive template (24×26 tiles), laid out from a community plan: fort in the middle, gate just below it,
 * alliance gather in the top-right corner with the warehouse and hospital beside it, and five outposts. Castle spots are numbered from the gate side
 * outwards, row by row, so the top of the member list lands closest to the gate.
 * Spots are [col, rowFromBottom] in tiles; each template row is 2 tiles tall.
 */
const T_ROWS: number[][] = [
  [0, 2, 4, 6, 8, 10, 12, 14, 16, 18],
  [0, 2, 4, 6, 8, 10, 12, 14, 16, 18],
  [0, 2, 5, 7, 11, 13, 16, 18],
  [0, 2, 4, 6, 8, 10, 12, 14, 16, 18],
  [0, 2, 4, 6, 12, 14, 16, 18],
  [0, 2, 4, 6, 12, 14, 16, 18],
  [0, 2, 4, 6, 8, 10, 12, 14, 16, 18],
  [0, 2, 5, 7, 9, 11, 13, 16, 18],
  [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22],
  [0, 2, 4, 6, 8, 10, 12, 14, 16, 20, 22],
  [16, 18, 20, 22],
  [16, 18, 20],
];
export const TEMPLATE_W = 24;
export const TEMPLATE_H = 26; // one extra row at the top for the warehouse and hospital beside the gather
export const TEMPLATE_SPOTS = T_ROWS.reduce((n, r) => n + r.length, 0);

/** Replaces the plan's pieces with the template and places members in list order (top of the list nearest the gate). */
export function applyTemplate(h: Hive): Hive {
  const base = h.cols < TEMPLATE_W || h.rows < TEMPLATE_H ? resize(h, Math.max(h.cols, TEMPLATE_W), Math.max(h.rows, TEMPLATE_H)) : h;
  return autoLayout({ ...base, pieces: [] }, { col0: 0, row0: 0, col1: TEMPLATE_W, row1: TEMPLATE_H }, true).hive;
}

/** A rectangle of plan tiles, inclusive of col0/row0 and exclusive of col1/row1. */
export type Area = { col0: number; row0: number; col1: number; row1: number };
type Box = { kind: PieceKind; col: number; row: number; size: number; slot?: number };

/** Template pieces in a TEMPLATE_W × TEMPLATE_H box, gate facing +row (towards the bottom). slot = list position for castles. */
function templateBoxes(): Box[] {
  const top = (rb: number) => TEMPLATE_H - 2 * (rb + 1);
  const out: Box[] = [
    { kind: 'fort', col: 8, row: top(5), size: 3 },
    { kind: 'gate', col: 9, row: top(2), size: 2 },
    { kind: 'gather', col: 22, row: top(11), size: 2 },
    { kind: 'hospital', col: 22, row: top(12), size: 2 },
    { kind: 'warehouse', col: 20, row: top(12), size: 2 },
    { kind: 'outpost', col: 4, row: top(2) + 1, size: 1 },
    { kind: 'outpost', col: 15, row: top(2) + 1, size: 1 },
    { kind: 'outpost', col: 4, row: top(7), size: 1 },
    { kind: 'outpost', col: 15, row: top(7), size: 1 },
    { kind: 'outpost', col: 19, row: top(9), size: 1 },
  ];
  let slot = 0;
  T_ROWS.forEach((cols, rb) => cols.forEach((col) => out.push({ kind: 'member', col, row: top(rb), size: 2, slot: slot++ })));
  return out;
}

/** Turns template boxes so the gate faces dir (0 = +row, 1 = -col, 2 = -row, 3 = +col). Returns the boxes and the new box size. */
function turn(boxes: Box[], dir: number): { boxes: Box[]; w: number; h: number } {
  let w = TEMPLATE_W, h = TEMPLATE_H, b = boxes;
  for (let k = 0; k < dir; k++) {
    // Quarter turn: (col, row) -> (row, w - col - size); width and height swap.
    b = b.map((x) => ({ ...x, col: x.row, row: w - x.col - x.size }));
    [w, h] = [h, w];
  }
  return { boxes: b, w, h };
}

/** Which way the gate should face: towards the Hall of Might when coordinates are set, otherwise the front of the screen. */
function gateDir(h: Hive, cx: number, cy: number): number {
  if (!(h.ref.x || h.ref.y)) return 0;
  const hall = tileOf(h, CENTER.x, CENTER.y);
  const dc = hall.col - cx, dr = hall.row - cy;
  if (Math.abs(dr) >= Math.abs(dc)) return dr >= 0 ? 0 : 2;
  return dc >= 0 ? 3 : 1;
}

/** True when a tile is forest or lake (only known once the plan has coordinates). */
function blockedTile(h: Hive, col: number, row: number): boolean {
  if (!(h.ref.x || h.ref.y)) return false;
  const hall = tileOf(h, CENTER.x, CENTER.y);
  const u = col - Math.round(hall.col), v = row - Math.round(hall.row);
  return u >= ZONE.forest.from && u <= ZONE.forest.to && v >= ZONE.forest.from && v <= ZONE.forest.to;
}

/**
 * Lays out a hive inside `area`: clears what is there, then uses the template (turned so the gate faces the Hall)
 * when it fits on open ground, otherwise fills the area itself — fort in the middle, gate on the Hall side,
 * castles in member-list order outwards from the gate, gather with warehouse and hospital at the far side.
 * Members already placed outside the area keep their spots. Returns the new plan and how many castles were placed.
 */
export function autoLayout(h: Hive, area: Area, fixed = false): { hive: Hive; placed: number; usedTemplate: boolean; left: number } {
  const a = { col0: Math.max(0, area.col0), row0: Math.max(0, area.row0), col1: Math.min(h.cols, area.col1), row1: Math.min(h.rows, area.row1) };
  const inside = (p: { col: number; row: number; size: number }) => p.col >= a.col0 && p.row >= a.row0 && p.col + p.size <= a.col1 && p.row + p.size <= a.row1;
  const touches = (p: HivePiece) => p.col < a.col1 && p.col + p.size > a.col0 && p.row < a.row1 && p.row + p.size > a.row0;
  const kept = h.pieces.filter((p) => !touches(p));
  const keptNames = new Set(kept.filter((p) => p.kind === 'member' && p.name).map((p) => p.name!.toLowerCase()));
  const names = h.members.filter((m) => !keptNames.has(m.toLowerCase()));
  const taken = new Set<number>();
  const mark = (p: { col: number; row: number; size: number }) => { for (let c = p.col; c < p.col + p.size; c++) for (let r = p.row; r < p.row + p.size; r++) taken.add(c * 1000 + r); };
  kept.forEach(mark);
  const free = (p: { col: number; row: number; size: number }) => {
    if (!inside(p)) return false;
    for (let c = p.col; c < p.col + p.size; c++) for (let r = p.row; r < p.row + p.size; r++) if (taken.has(c * 1000 + r) || (!fixed && blockedTile(h, c, r))) return false;
    return true;
  };
  const cx = (a.col0 + a.col1) / 2, cy = (a.row0 + a.row1) / 2;
  const dir = fixed ? 0 : gateDir(h, cx, cy);
  // Castle spots line up with the plan's bold grid (lined up with the Hall when coordinates are set).
  const hall = h.ref.x || h.ref.y ? tileOf(h, CENTER.x, CENTER.y) : { col: 0, row: 0 };
  const pc = ((Math.round(hall.col) % 2) + 2) % 2, pr = ((Math.round(hall.row) % 2) + 2) % 2;
  const out: HivePiece[] = [];
  const add = (b: Box, name?: string) => { const p = cleanPiece({ kind: b.kind, col: b.col, row: b.row, ...(name ? { name, color: MEMBER_COLOR } : {}) }); out.push(p); mark(p); };

  // 1) Template, if it fits somewhere in the area (closest to the area's centre wins). Only used when the list nearly
  // fills it: with far fewer members the gather and outposts would sit apart from the castles, so rings fit better.
  const t = turn(templateBoxes(), dir);
  let best: { dc: number; dr: number; d: number } | null = null;
  const wantTemplate = fixed || names.length >= TEMPLATE_SPOTS - 13;
  for (let r0 = a.row0; wantTemplate && r0 + t.h <= a.row1; r0++) for (let c0 = a.col0; c0 + t.w <= a.col1; c0++) {
    if (!fixed && ((c0 - pc) % 2 || (r0 - pr) % 2)) continue;
    const d = Math.hypot(c0 + t.w / 2 - cx, r0 + t.h / 2 - cy);
    if (best && d >= best.d) continue;
    if (t.boxes.every((b) => free({ col: b.col + c0, row: b.row + r0, size: b.size }))) best = { dc: c0, dr: r0, d };
  }
  if (best) {
    const used = t.boxes.filter((b) => b.kind !== 'member' || (b.slot ?? 0) < names.length);
    used.forEach((b) => add({ ...b, col: b.col + best!.dc, row: b.row + best!.dr }, b.kind === 'member' ? names[b.slot!] : undefined));
    const placed = used.filter((b) => b.kind === 'member').length;
    return { hive: { ...h, pieces: [...kept, ...out] }, placed, usedTemplate: true, left: names.length - placed };
  }

  // 2) Free fill. Fort as near the middle as it fits, gate right in front of it on the Hall side.
  const near = (size: number, x: number, y: number, parity: boolean) => {
    let pick: { col: number; row: number; d: number } | null = null;
    for (let r = a.row0; r + size <= a.row1; r++) for (let c = a.col0; c + size <= a.col1; c++) {
      if (parity && ((c - pc) % 2 || (r - pr) % 2)) continue;
      const d = Math.hypot(c + size / 2 - x, r + size / 2 - y);
      if ((!pick || d < pick.d) && free({ col: c, row: r, size })) pick = { col: c, row: r, d };
    }
    return pick;
  };
  const fort = near(3, cx, cy, false);
  if (!fort) return { hive: { ...h, pieces: kept }, placed: 0, usedTemplate: false, left: names.length };
  add({ kind: 'fort', col: fort.col, row: fort.row, size: 3 });
  const fx = fort.col + 1.5, fy = fort.row + 1.5;
  const step = [[0, 1], [-1, 0], [0, -1], [1, 0]][dir] as [number, number];
  const gate = near(2, fx + step[0] * 3, fy + step[1] * 3, true);
  const gx = gate ? gate.col + 1 : fx, gy = gate ? gate.row + 1 : fy;
  if (gate) add({ kind: 'gate', col: gate.col, row: gate.row, size: 2 });
  // Castles: every free 2×2 spot, nearest the gate first, filled in list order.
  const spots: { col: number; row: number; d: number }[] = [];
  for (let r = a.row0; r + 2 <= a.row1; r++) for (let c = a.col0; c + 2 <= a.col1; c++) {
    if ((c - pc) % 2 || (r - pr) % 2) continue;
    spots.push({ col: c, row: r, d: Math.hypot(c + 1 - gx, r + 1 - gy) });
  }
  spots.sort((p, q) => p.d - q.d);
  let i = 0;
  for (const s of spots) { if (i >= names.length) break; if (free({ ...s, size: 2 })) add({ kind: 'member', col: s.col, row: s.row, size: 2 }, names[i++]); }
  // Alliance gather goes just behind the back row of castles (opposite the gate), warehouse and hospital right beside it.
  const reach = out.filter((p) => p.kind === 'member').reduce((m, p) => Math.max(m, Math.hypot(p.col + 1 - gx, p.row + 1 - gy)), 4);
  const back = near(2, gx - step[0] * (reach + 2), gy - step[1] * (reach + 2), true);
  if (back) {
    add({ kind: 'gather', col: back.col, row: back.row, size: 2 });
    for (const kind of ['warehouse', 'hospital'] as const) { const s2 = near(2, back.col + 1, back.row + 1, true); if (s2) add({ kind, col: s2.col, row: s2.row, size: 2 }); }
  }
  return { hive: { ...h, pieces: [...kept, ...out] }, placed: i, usedTemplate: false, left: names.length - i };
}
