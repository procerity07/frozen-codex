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
 * Starter hive template (24×24 tiles), laid out from a community plan: fort in the middle, gate just below it,
 * alliance gather in the top-right corner and five outposts. Castle spots are numbered from the gate side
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
export const TEMPLATE_SIZE = 24;
export const TEMPLATE_SPOTS = T_ROWS.reduce((n, r) => n + r.length, 0);

/** Replaces the plan's pieces with the template and places members in list order (top of the list nearest the gate). */
export function applyTemplate(h: Hive): Hive {
  const S = TEMPLATE_SIZE;
  const top = (rb: number) => S - 2 * (rb + 1); // plan row of a template row's upper tile
  const base = h.cols < S || h.rows < S ? resize(h, Math.max(h.cols, S), Math.max(h.rows, S)) : h;
  const pieces: HivePiece[] = [
    cleanPiece({ kind: 'fort', col: 8, row: top(5) }),
    cleanPiece({ kind: 'gate', col: 9, row: top(2) }),
    cleanPiece({ kind: 'gather', col: 22, row: top(11) }),
    cleanPiece({ kind: 'outpost', col: 4, row: top(2) + 1 }),
    cleanPiece({ kind: 'outpost', col: 15, row: top(2) + 1 }),
    cleanPiece({ kind: 'outpost', col: 4, row: top(7) }),
    cleanPiece({ kind: 'outpost', col: 15, row: top(7) }),
    cleanPiece({ kind: 'outpost', col: 19, row: top(9) }),
  ];
  let i = 0;
  T_ROWS.forEach((cols, rb) => cols.forEach((col) => {
    const name = base.members[i++];
    if (name) pieces.push(cleanPiece({ kind: 'member', col, row: top(rb), name, color: MEMBER_COLOR }));
  }));
  return { ...base, pieces };
}
