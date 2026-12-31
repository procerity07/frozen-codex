import { RelatedGuides } from '@/components/library/RelatedGuides';
import React, { Fragment, memo, useEffect, useMemo, useRef, useState } from 'react';
import { HiveSnapshot, type HiveSnapshotHandle } from '@/components/domain/HiveSnapshot';
import * as Clipboard from 'expo-clipboard';
import { relocationRows, relocationText, undoHive } from '@/lib/hive';
import { downloadHiveImage, printRelocation } from '@/lib/hiveImage';
import { useDesktop } from '@/lib/layout';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Stack } from 'expo-router';
import Svg, { Circle, Defs, G, Image as SvgImage, Line, Path, Pattern, Polygon, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { useIsFocused } from 'expo-router';
import { Box, BoxSelect, Flag, Mountain, Copy, Download, Hand, Hash, LayoutGrid, Maximize, Moon, Move, Plus, Search, Settings2, Share2, Sun, Trash, Undo2, Users, X, PanelRightClose, PanelRightOpen, ZoomIn, ZoomOut } from 'lucide-react-native';
import { palette, radius, space, tint, type } from '@/theme';
import { BottomSheet, Button, Chip, ChipRow, Field, NumberField, Row, Screen, SectionHeader, haptic } from '@/components/ui';
import { useAppStore } from '@/store/useAppStore';
import { MAX_HIVES } from '@/lib/backupSchema';
import { shareText } from '@/components/ui/shareText';
import { showMessage } from '@/components/ui/showMessage';
import {
  canPlace, inForest, inLandform, coordsOf, DEFAULT_OUTPOST_TILES, exportCode, findName, HIVE_COLOR_HEX, HIVE_COLORS, importCode, KIND_LABELS, KIND_SIZE,
  CENTER, GRASS_R, LANDMARKS, LANDFORMS, ZONE, MAP_X, ZONE_R, tileOf, MAP_Y, MEMBER_COLOR, zoneOf, migrateHive, offMap, newHive, outpostAreas, parseMembers, namesOverLimit, MAX_LIST_NAMES, pieceAt, putPiece, removePiece, unplaced,
  type Hive, type HiveColor, type HivePiece, type PieceKind,
  applyTemplate, autoLayout, fillSpots, MAX_MEMBERS, MAX_OUTPOSTS, outpostCount, WORLD_HALF, type Area, type LayoutWhat,
  clearMoved, removeStray, otherAt, terrainAt, inTerrain, addTerrain, toggleTerrainTile, TERRAIN_NAMES, MAX_TERRAIN,
} from '@/lib/hive';

/** On-screen size of one map tile at 100% zoom. A castle is 2×2 tiles. */
const TILE = 34;
const ZOOM_MIN = 0.04; // low enough to see the whole map
const ZOOM_MAX = 2;
const KINDS: PieceKind[] = ['member', 'fort', 'gate', 'gather', 'warehouse', 'hospital', 'outpost', 'blocked'];
const KIND_FILL: Record<PieceKind, string> = {
  member: palette.surface, fort: palette.success, gate: palette.success, gather: palette.success, warehouse: palette.success, hospital: palette.success, outpost: palette.cyan, blocked: palette.textMuted,
};
const newId = () => `h${Date.now().toString(36)}`;
/** Map colours for the white (default) and dark backgrounds. */
const MAP = {
  light: { bg: '#9DC07A', line: '#C3DDB6', major: '#8FB487', text: '#0F172A', ruler: '#475569', member: '#94A3B8', alpha: 0.55 },
  dark: { bg: palette.bg, line: palette.border, major: palette.borderStrong, text: palette.text, ruler: palette.textMuted, member: palette.textSecondary, alpha: 0.35 },
};
/** Shorter map labels so building names fit on a 2×2 piece; the edit sheet keeps the full name. */
const SHORT_LABEL: Partial<Record<PieceKind, string>> = { warehouse: 'Warehouse', hospital: 'Hospital', gather: 'Gather' };
/** Grid ink: translucent so it reads on the realm, forest and lake colours alike. */
const GRID = { strong: 'rgba(10,30,15,0.5)', minor: 'rgba(10,30,15,0.26)', major: 'rgba(10,30,15,0.26)', cell: 'rgba(10,30,15,0.06)' };
/** Zone colours picked to look like the in-game realm map: dark pine forest, deep blue lake. */
const FOREST = '#2E6B3C';
/** Terrain nobody can move to: grey stone, hatched, so it never reads as forest, grass or another alliance. */
const TERRAIN = '#6B7280';
const TERRAIN_EDGE = '#374151';
const HALL = '#1E4FA0';
const SPIRE = '#E2B04A';
/** Darkens (f < 1) or lightens (f > 1) a #RRGGBB colour, for the shaded and lit faces of a block. */
const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
};
const STONE = '#B4BCC6', DARK = '#1E293B';
/** Map colour beyond the grass. */
const BLANK = '#2A3441';
/** Forest colour on the small overview map. */
const FOREST_MINI = '#2F6B3A';
/** An upright block on the diamond centred at (x, y): half-width w, height h; left face lit, right face shaded. */
const box = (k: string, x: number, y: number, w: number, h: number, col: string) => (
  <Fragment key={k}>
    <Polygon points={`${x - w},${y} ${x},${y + w / 2} ${x},${y + w / 2 - h} ${x - w},${y - h}`} fill={shade(col, 1.05)} stroke={DARK} strokeWidth={0.5} />
    <Polygon points={`${x},${y + w / 2} ${x + w},${y} ${x + w},${y - h} ${x},${y + w / 2 - h}`} fill={shade(col, 0.72)} stroke={DARK} strokeWidth={0.5} />
    <Polygon points={`${x - w},${y - h} ${x},${y - w / 2 - h} ${x + w},${y - h} ${x},${y + w / 2 - h}`} fill={shade(col, 1.2)} stroke={DARK} strokeWidth={0.5} />
  </Fragment>
);
/** A pointed roof of height r sitting on a block (x, y, w, h). */
const roofOn = (k: string, x: number, y: number, w: number, h: number, r: number, col: string) => {
  const top = y - h, ax = x, ay = top - r;
  return (
    <Fragment key={k}>
      <Polygon points={`${x - w * 1.12},${top} ${x},${top + w * 0.56} ${ax},${ay}`} fill={shade(col, 1.05)} stroke={DARK} strokeWidth={0.5} />
      <Polygon points={`${x},${top + w * 0.56} ${x + w * 1.12},${top} ${ax},${ay}`} fill={shade(col, 0.7)} stroke={DARK} strokeWidth={0.5} />
    </Fragment>
  );
};
/** A tower: block plus pointed roof. */
const tower = (k: string, x: number, y: number, w: number, h: number, wall: string, roof: string) => (
  <Fragment key={k}>{box(`${k}b`, x, y, w, h, wall)}{roofOn(`${k}r`, x, y, w, h, w * 1.3, roof)}</Fragment>
);
/** Battlements along the top front edges of a block. */
const crenels = (k: string, x: number, y: number, w: number, h: number, col: string) => (
  <Fragment key={k}>
    {[0.15, 0.5, 0.85].flatMap((t, i) => [
      box(`${k}l${i}`, x - w + w * t, y - h + (w / 2) * t, w * 0.09, w * 0.12, col),
      box(`${k}r${i}`, x + w * t, y - h + w / 2 - (w / 2) * t, w * 0.09, w * 0.12, col),
    ])}
  </Fragment>
);

/** Small dark windows on the lit (left) face of a block. */
const windows = (k: string, x: number, y: number, w: number, h: number, n: number) => (
  <Fragment key={k}>
    {Array.from({ length: n }, (_, i) => {
      const t = (i + 0.7) / (n + 0.4), wx = x - w + w * t, wy = y + (w / 2) * t - h * 0.55, ww = w * 0.12, wh = h * 0.22;
      return <Polygon key={i} points={`${wx},${wy} ${wx + ww},${wy + ww / 2} ${wx + ww},${wy + ww / 2 + wh} ${wx},${wy + wh}`} fill="#2B2118" />;
    })}
  </Fragment>
);
/** Ready-made castle drawings (purple, orange, blue and red roofs). A castle is over 60 shapes, too slow to draw 100 times over. */
const CASTLES = [require('../../assets/hive/castle-0.webp'), require('../../assets/hive/castle-1.webp'), require('../../assets/hive/castle-2.webp'), require('../../assets/hive/castle-3.webp')];
const PLATE = '#8E969F';

/**
 * Original 3D drawings of each piece standing on its diamond (centre cx, cy; s = half the diamond's width), in
 * the realm map's style: stone castles with steep roofs and spires, alliance buildings on a glowing base.
 * `tag` is the piece's own colour (roles), shown as a banner. Parts are drawn back to front.
 */
function building(kind: PieceKind, cx: number, cy: number, s: number, tag: string, key: string, seed: number) {
  const g = (els: React.ReactNode) => <Fragment key={key}>{els}</Fragment>;
  const at = (u: number, v: number) => [cx + (u - v) * s, cy + ((u + v) * s) / 2] as const;
  const glow = (k: string, r: number) => (
    <Polygon key={k} points={`${cx - s * r},${cy} ${cx},${cy - (s * r) / 2} ${cx + s * r},${cy} ${cx},${cy + (s * r) / 2}`} fill="#38BDF8" fillOpacity={0.28} stroke="#7DD3FC" strokeWidth={1.4} />
  );
  const banner = (k: string, x: number, y: number) => (
    <Fragment key={k}>
      <Polyline points={`${x},${y} ${x},${y - s * 0.35}`} stroke={DARK} strokeWidth={0.8} />
      <Polygon points={`${x},${y - s * 0.35} ${x + s * 0.2},${y - s * 0.3} ${x},${y - s * 0.24}`} fill={tag} stroke={DARK} strokeWidth={0.4} />
    </Fragment>
  );
  if (kind === 'member') {
    return g(<>
      <SvgImage href={CASTLES[seed % CASTLES.length]} x={cx - s * 1.1} y={cy - s * 1.45} width={s * 2.2} height={s * 2.05} preserveAspectRatio="none" />
      {banner('bn', cx, cy - s * 1.37)}
    </>);
  }
  if (kind === 'fort') {
    const [bx, by] = at(-0.52, -0.52), [lx, ly] = at(-0.52, 0.52), [rx, ry] = at(0.52, -0.52), [fx, fy] = at(0.52, 0.52);
    return g(<>
      {glow('gl', 1.0)}
      {box('pl', cx, cy + s * 0.04, s * 0.7, s * 0.08, PLATE)}
      {tower('tb', bx, by, s * 0.13, s * 0.5, '#8C96A3', '#4B5563')}
      {box('w', cx, cy - s * 0.04, s * 0.6, s * 0.24, '#9AA4B1')}
      {crenels('wc', cx, cy - s * 0.04, s * 0.6, s * 0.24, '#9AA4B1')}
      {tower('tl', lx, ly, s * 0.13, s * 0.46, '#8C96A3', '#4B5563')}
      {tower('tr', rx, ry, s * 0.13, s * 0.46, '#8C96A3', '#4B5563')}
      {box('k', cx, cy - s * 0.28, s * 0.32, s * 0.85, '#7B8592')}
      {windows('kw', cx, cy - s * 0.28, s * 0.32, s * 0.85, 3)}
      {crenels('kc', cx, cy - s * 0.28, s * 0.32, s * 0.85, '#7B8592')}
      {banner('bn', cx, cy - s * 1.29)}
      {tower('tf', fx, fy, s * 0.13, s * 0.42, '#8C96A3', '#4B5563')}
    </>);
  }
  if (kind === 'outpost') return g(<>
    {glow('gl', 1.6)}
    {box('b', cx, cy, s * 0.42, s * 0.14, PLATE)}
    {box('t', cx, cy - s * 0.14, s * 0.3, s * 1.15, '#A0A9B4')}
    {windows('tw', cx, cy - s * 0.14, s * 0.3, s * 1.15, 1)}
    {crenels('c', cx, cy - s * 0.14, s * 0.3, s * 1.15, '#A0A9B4')}
    {box('top', cx, cy - s * 1.29, s * 0.18, s * 0.2, '#7A4B3A')}
    {roofOn('tr', cx, cy - s * 1.29, s * 0.18, s * 0.2, s * 0.22, '#8B3A2E')}
  </>);
  if (kind === 'gate') {
    // The gate is a huge hooded stone statue that always faces south-east (screen right) on stepped stone, arm held out with a gold staff and lantern.
    const robe = '#8E959E', shade = '#6B727C', gold = '#D4A93A';
    const top = cy - s * 0.3; // top of the steps
    const hw = s * 0.34, sh = s * 0.17, h = s * 0.8; // robe half-width at the hem, at the shoulders, and height
    const neck = top - h;
    return g(<>
      {glow('gl', 0.95)}
      {box('s1', cx, cy + s * 0.02, s * 0.62, s * 0.14, '#7C848E')}
      {box('s2', cx, cy - s * 0.12, s * 0.46, s * 0.1, '#8D959F')}
      {box('s3', cx, cy - s * 0.22, s * 0.32, s * 0.08, '#9DA5AE')}
      {/* robe: lit left half, shaded right half, gold hem and centre seam */}
      <Polygon points={`${cx - hw},${top} ${cx - sh},${neck + s * 0.12} ${cx},${neck + s * 0.06} ${cx},${top + s * 0.08}`} fill={robe} stroke={DARK} strokeWidth={0.6} />
      <Polygon points={`${cx},${top + s * 0.08} ${cx},${neck + s * 0.06} ${cx + sh},${neck + s * 0.12} ${cx + hw},${top}`} fill={shade} stroke={DARK} strokeWidth={0.6} />
      <Polyline points={`${cx - hw},${top} ${cx},${top + s * 0.08} ${cx + hw},${top}`} stroke={gold} strokeWidth={1.4} fill="none" />
      <Polyline points={`${cx},${top + s * 0.08} ${cx},${neck + s * 0.2}`} stroke={gold} strokeWidth={1} />
      {/* hood with a dark face */}
      <Polygon points={`${cx - s * 0.2},${neck + s * 0.16} ${cx - s * 0.15},${neck - s * 0.14} ${cx},${neck - s * 0.28} ${cx + s * 0.15},${neck - s * 0.14} ${cx + s * 0.2},${neck + s * 0.16}`} fill={robe} stroke={DARK} strokeWidth={0.6} />
      <Polygon points={`${cx - s * 0.09},${neck + s * 0.12} ${cx - s * 0.08},${neck - s * 0.06} ${cx},${neck - s * 0.13} ${cx + s * 0.08},${neck - s * 0.06} ${cx + s * 0.09},${neck + s * 0.12}`} fill="#1F2430" transform={`translate(${s * 0.06} 0)`} />
      {/* arm out to the south-east (the way the statue faces), with a gold staff and a lantern hanging from it */}
      <Polygon points={`${cx + sh},${neck + s * 0.14} ${cx + s * 0.42},${neck + s * 0.3} ${cx + s * 0.4},${neck + s * 0.4} ${cx + sh},${neck + s * 0.3}`} fill={robe} stroke={DARK} strokeWidth={0.6} />
      <Polyline points={`${cx + s * 0.44},${neck - s * 0.25} ${cx + s * 0.36},${top - s * 0.05}`} stroke={gold} strokeWidth={1.6} />
      <Polyline points={`${cx + s * 0.47},${neck - s * 0.25} ${cx + s * 0.42},${neck - s * 0.33} ${cx + s * 0.37},${neck - s * 0.25}`} stroke={gold} strokeWidth={1.2} fill="none" />
      <Polyline points={`${cx + s * 0.43},${neck + s * 0.36} ${cx + s * 0.43},${neck + s * 0.46}`} stroke={DARK} strokeWidth={0.6} />
      <Rect x={cx + s * 0.39} y={neck + s * 0.46} width={s * 0.08} height={s * 0.11} fill="#F6C453" stroke={DARK} strokeWidth={0.5} />
      {/* gold trim on the shoulders */}
      <Polyline points={`${cx - sh},${neck + s * 0.12} ${cx},${neck + s * 0.06} ${cx + sh},${neck + s * 0.12}`} stroke={gold} strokeWidth={1.2} fill="none" />
    </>);
  }
  if (kind === 'warehouse') {
    const [tx, ty] = at(0.35, -0.3);
    return g(<>
      {glow('gl', 0.95)}
      {box('b', cx - s * 0.05, cy + s * 0.05, s * 0.55, s * 0.32, '#8B6B4A')}
      {windows('bw', cx - s * 0.05, cy + s * 0.05, s * 0.55, s * 0.32, 2)}
      {roofOn('r', cx - s * 0.05, cy + s * 0.05, s * 0.55, s * 0.32, s * 0.36, '#3E5F86')}
      {tower('t', tx, ty, s * 0.17, s * 0.55, '#A58A68', '#3E5F86')}
      {[[-0.5, 0.35], [-0.3, 0.45]].map(([u, v], i) => { const [bx, by] = at(u!, v!); return box(`cr${i}`, bx, by, s * 0.08, s * 0.1, '#7A5A3A'); })}
    </>);
  }
  if (kind === 'hospital') {
    const [tx, ty] = at(-0.32, -0.32);
    return g(<>
      {glow('gl', 0.95)}
      {tower('t', tx, ty, s * 0.16, s * 0.8, '#D9DCE3', '#3F4C63')}
      {box('b', cx + s * 0.05, cy + s * 0.05, s * 0.5, s * 0.4, '#E7E9EE')}
      {windows('bw', cx + s * 0.05, cy + s * 0.05, s * 0.5, s * 0.4, 2)}
      {roofOn('r', cx + s * 0.05, cy + s * 0.05, s * 0.5, s * 0.4, s * 0.32, '#3F4C63')}
      <Rect x={cx + s * 0.02} y={cy - s * 0.85} width={s * 0.06} height={s * 0.22} fill="#DC2626" stroke={DARK} strokeWidth={0.4} />
      <Rect x={cx - s * 0.04} y={cy - s * 0.79} width={s * 0.18} height={s * 0.06} fill="#DC2626" stroke={DARK} strokeWidth={0.4} />
    </>);
  }
  if (kind === 'gather') {
    const [mx, my] = at(-0.25, -0.25);
    return g(<>
      {glow('gl', 0.95)}
      <Polygon points={`${cx - s * 0.7},${cy} ${cx},${cy - s * 0.35} ${cx + s * 0.7},${cy} ${cx},${cy + s * 0.35}`} fill="#C8A24A" stroke={DARK} strokeWidth={0.5} />
      {[0.15, 0.3, 0.45].map((t, i) => <Polyline key={i} points={`${cx - s * 0.7 + s * t},${cy + s * t * 0.5} ${cx + s * t},${cy - s * 0.35 + s * t * 0.5}`} stroke="#A9842F" strokeWidth={0.8} />)}
      {box('m', mx, my, s * 0.15, s * 0.6, '#8B6B4A')}
      {roofOn('mr', mx, my, s * 0.15, s * 0.6, s * 0.25, '#5B3E2B')}
      <Polyline points={`${mx - s * 0.32},${my - s * 0.95} ${mx + s * 0.32},${my - s * 0.45}`} stroke="#E8E2D0" strokeWidth={2} />
      <Polyline points={`${mx + s * 0.32},${my - s * 0.95} ${mx - s * 0.32},${my - s * 0.45}`} stroke="#E8E2D0" strokeWidth={2} />
      {[[0.3, 0.1], [0.15, 0.35], [0.4, 0.3]].map(([u, v], i) => { const [hx, hy] = at(u!, v!); return roofOn(`h${i}`, hx, hy, s * 0.1, 0, s * 0.16, '#E0B84F'); })}
    </>);
  }
  return g(<>
    {roofOn('a', cx - s * 0.2, cy, s * 0.35, 0, s * 0.45, '#7B8592')}
    {roofOn('b', cx + s * 0.22, cy + s * 0.08, s * 0.28, 0, s * 0.35, '#9AA4B1')}
  </>);
}

/** One building on the map. Remembered, so scrolling, typing and taps only draw what changed. */
const Building = memo(function Building({ id, kind, cx, cy, s, tag, faded }: { id: string; kind: PieceKind; cx: number; cy: number; s: number; tag: string; faded: boolean }) {
  const seed = [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return <G opacity={faded ? 0.4 : 1}>{building(kind, cx, cy, s, tag, id, seed)}</G>;
});

/** The name (and, zoomed in, the X:Y) under a building. Remembered like Building. */
const PieceTag = memo(function PieceTag({ left, top, width, fs, label, color, bold, xy }: { left: number; top: number; width: number; fs: number; label: string; color: string | null; bold: boolean; xy: string | null }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left, top, width, alignItems: 'center' }}>
      <Text style={[st.pieceText, st.plate, { fontSize: fs }, bold && { fontWeight: '800' }]} numberOfLines={1}>
        {color ? <Text style={{ color }}>{'\u25C6 '}</Text> : null}
        {label}
      </Text>
      {xy ? <Text style={[st.pieceXY, st.plate]}>{xy}</Text> : null}
    </View>
  );
});

/** Numbers for the squares, drawn as simple pen strokes (5 wide, 10 high): one shape holds every number on screen,
 *  which stays quick where thousands of separate text labels would not. */
const DIGITS: Record<string, number[][]> = {
  0: [[1.2, 0, 3.8, 0, 5, 1.4, 5, 8.6, 3.8, 10, 1.2, 10, 0, 8.6, 0, 1.4, 1.2, 0]],
  1: [[0.8, 2.2, 3, 0, 3, 10]],
  2: [[0, 1.8, 1.2, 0, 3.8, 0, 5, 1.5, 5, 3.5, 0, 10, 5, 10]],
  3: [[0, 1.2, 1.2, 0, 3.8, 0, 5, 1.3, 5, 3.6, 3.7, 4.8, 2, 4.8], [3.7, 4.8, 5, 6.2, 5, 8.7, 3.8, 10, 1.2, 10, 0, 8.8]],
  4: [[3.8, 10, 3.8, 0, 0, 7, 5, 7]],
  5: [[4.6, 0, 0.6, 0, 0.2, 4.5, 3.6, 4.2, 5, 5.5, 5, 8.5, 3.6, 10, 1.2, 10, 0, 8.9]],
  6: [[4.7, 1, 3.6, 0, 1.4, 0, 0, 1.6, 0, 8.5, 1.2, 10, 3.8, 10, 5, 8.6, 5, 6, 3.8, 4.6, 1.2, 4.6, 0, 5.8]],
  7: [[0, 0, 5, 0, 1.8, 10]],
  8: [[1.2, 4.7, 0, 3.4, 0, 1.3, 1.2, 0, 3.8, 0, 5, 1.3, 5, 3.4, 3.8, 4.7, 1.2, 4.7, 0, 6.1, 0, 8.7, 1.2, 10, 3.8, 10, 5, 8.7, 5, 6.1, 3.8, 4.7]],
  9: [[0.3, 9, 1.4, 10, 3.6, 10, 5, 8.4, 5, 1.5, 3.8, 0, 1.2, 0, 0, 1.4, 0, 4, 1.2, 5.4, 3.8, 5.4, 5, 4.2]],
  ':': [[0.6, 3, 0.6, 3.2], [0.6, 7.6, 0.6, 7.8]],
};
const GAP = 2.2;
const digitWidth = (ch: string) => (ch === ':' ? 1.2 : 5) + GAP;
/** Each number as strokes at `k` pixels per unit, starting at its top left and ending where the next one starts. */
const digitStrokes = (k: number) => Object.fromEntries(Object.entries(DIGITS).map(([ch, strokes]) => {
  let d = '', x = 0, y = 0;
  const to = (op: string, nx: number, ny: number) => { const a = Math.round(nx * k * 10) / 10, b = Math.round(ny * k * 10) / 10; d += `${op}${+(a - x).toFixed(1)},${+(b - y).toFixed(1)}`; x = a; y = b; };
  for (const s of strokes) for (let i = 0; i < s.length; i += 2) to(i ? 'l' : 'm', s[i]!, s[i + 1]!);
  to('m', digitWidth(ch), 0);
  return [ch, d];
})) as Record<string, string>;
/** Zoomed out further than this the numbers would be too small to read, so they are left off. */
const COORD_ZOOM = 0.8;
/** Size in pixels of one block of numbers. */
const BLOCK = 320;
const CoordBlock = memo(function CoordBlock({ bx, by, pad, pen, ink, open, blocked, edges }: { bx: number; by: number; pad: number; pen: number; ink: string; open: string; blocked: string; edges: string }) {
  const x = bx * BLOCK - pad, y = by * BLOCK - pad, size = BLOCK + 2 * pad;
  return (
    // Its own layer on the web, so the browser moves it while scrolling instead of drawing it again.
    <View pointerEvents="none" style={[{ position: 'absolute', left: x, top: y, width: size, height: size }, Platform.OS === 'web' && ({ willChange: 'transform' } as object)]}>
      <Svg width={size} height={size} viewBox={`${x} ${y} ${size} ${size}`}>
        {blocked ? <>
          <Path d={edges} fill="none" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={0.8} />
          <Path d={blocked} fill="none" stroke="#0B1F14" strokeOpacity={0.75} strokeWidth={pen * 3} strokeLinejoin="round" strokeLinecap="round" />
          <Path d={blocked} fill="none" stroke="#FFFFFF" strokeWidth={pen} strokeLinejoin="round" strokeLinecap="round" />
        </> : null}
        {open ? <Path d={open} fill="none" stroke={ink} strokeWidth={pen} strokeLinejoin="round" strokeLinecap="round" /> : null}
      </Svg>
    </View>
  );
});

/** Half the on-screen width of one tile's diamond, per unit of TILE at 100% zoom. */
const ISO = 0.7;
const UNDO_MAX = 30;

type Editing = { piece: HivePiece } | { col: number; row: number };

/**
 * Alliance hive planner on a grid of map tiles: castles, the Fort, the Gate and Alliance Gather cover 2×2 tiles,
 * outposts 2×2, blocked spots 1 tile. Tap an empty tile to place, tap a piece to edit or move it.
 */
/**
 * Remembers a map shape until its inputs change. Not a React hook on purpose: the map's shapes are worked out after
 * the screen's early return (no plan open), and hooks there would crash React when a plan opens.
 */
const shapeCache = new Map<string, { deps: unknown[]; value: unknown }>();
function cached<T>(key: string, deps: unknown[], make: () => T): T {
  const hit = shapeCache.get(key);
  if (hit && hit.deps.length === deps.length && hit.deps.every((d, i) => Object.is(d, deps[i]))) return hit.value as T;
  const value = make();
  shapeCache.set(key, { deps, value });
  return value;
}

export default function HivePlanner() {
  const stored = useAppStore((s) => s.hives);
  const saveHive = useAppStore((s) => s.saveHive);
  const removeHive = useAppStore((s) => s.removeHive);
  const hives = useMemo(() => stored.map((h) => migrateHive(h)), [stored]);
  const [activeId, setActiveId] = useState<string | null>(hives[0]?.id ?? null);
  const hive = hives.find((h) => h.id === activeId) ?? hives[0] ?? null;
  const { width } = useWindowDimensions();
  const desktop = useDesktop();
  const isFocused = useIsFocused();
  const focusedRef = useRef(true);
  focusedRef.current = isFocused;
  const [panelOpen, setPanelOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 1366);
  const [zoom, setZoom] = useState(1);
  // Where the last touch on the map began; read on press-in, when the browser can still measure it.
  const touch = useRef({ x: NaN, y: NaN });
  // Choose-area mode: null = off, 'start' = waiting for the first corner, otherwise the first corner tapped.
  const [area, setArea] = useState<null | 'start' | { col: number; row: number }>(null);
  const [corners, setCorners] = useState({ nwx: 0, nwy: 0, sex: 0, sey: 0 });
  const [layoutWhat, setLayoutWhat] = useState<LayoutWhat>('all');
  const [busy, setBusy] = useState(false); // working out an auto layout
  const [memberCount, setMemberCount] = useState(0); // 0: go by the member list (or 100 numbered spots without one)
  const defOpts = {};
  // Colour key and help text fold away so the map gets most of a phone screen.
  const [showKey, setShowKey] = useState(false);
  // Visible part of the map in map pixels; scroll offsets are snapped to 150px steps so scrolling only re-draws trees now and then.
  const [view, setView] = useState({ x: 0, y: 0, w: 0, h: 0 }); // real size arrives from onLayout; centring waits for it
  const MAP_PAD = space.md + 6;
  const moveView = (p: Partial<typeof view>) => setView((v) => {
    const n = { ...v, ...p };
    if (p.x !== undefined) n.x = Math.floor(p.x / 150) * 150;
    if (p.y !== undefined) n.y = Math.floor(p.y / 150) * 150;
    return n.x === v.x && n.y === v.y && n.w === v.w && n.h === v.h ? v : n;
  });
  const [editing, setEditing] = useState<Editing | null>(null);
  const [previewSize, setPreviewSize] = useState(2);
  const [moving, setMoving] = useState<HivePiece | null>(null);
  const [panel, setPanel] = useState<'none' | 'settings' | 'members' | 'import'>('none');
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<{ before: Hive; after: Hive }[]>([]);
  // Desktop keyboard: Esc cancels; Ctrl/Cmd+Z undo and +/- zoom only after the map was last clicked. Not while typing.
  const keys = useRef({ undo: () => {}, step: (_f: number, _at?: { x: number; y: number }) => {}, cancel: () => {}, busy: (): boolean => false });
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const typing = () => { const el = document.activeElement as HTMLElement | null; return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable); };
    const onKey = (e: KeyboardEvent) => {
      if (typing() || !focusedRef.current || document.querySelector('[aria-modal="true"]')) return;
      if (e.key === 'Escape') keys.current.cancel();
      else if (!mapActive.current) return;
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); keys.current.undo(); }
      else if (!e.ctrlKey && !e.metaKey && (e.key === '+' || e.key === '=')) keys.current.step(1.25);
      else if (!e.ctrlKey && !e.metaKey && (e.key === '-' || e.key === '_')) keys.current.step(1 / 1.25);
    };
    const overMap = (t: EventTarget | null) => { const box = mapBox.current as unknown as HTMLElement | null; return !!box && t instanceof Node && box.contains(t); };
    // Mouse wheel over the map zooms the map; Ctrl/Cmd+wheel is left to the browser's own page zoom.
    const onWheel = (e: WheelEvent) => { if (e.ctrlKey || e.metaKey || !focusedRef.current || !overMap(e.target)) return; e.preventDefault();
      // Zoom on the point under the mouse, not the middle of the screen.
      // Measure against the visible map window (the scroll view), not the whole map canvas inside it.
      const port = (vScroll.current as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.();
      const hp = (hScroll.current as unknown as { getScrollableNode?: () => HTMLElement } | null)?.getScrollableNode?.();
      const box = { left: (hp ?? port ?? (mapBox.current as unknown as HTMLElement)).getBoundingClientRect().left, top: (port ?? (mapBox.current as unknown as HTMLElement)).getBoundingClientRect().top };
      keys.current.step(e.deltaY < 0 ? 1.15 : 1 / 1.15, { x: e.clientX - box.left, y: e.clientY - box.top }); };
    // Click and drag the map with the mouse to move around it; a click without moving still places or opens a piece.
    const onDown = (e: MouseEvent) => {
      mapActive.current = overMap(e.target);
      if (e.button !== 0 || !focusedRef.current || !overMap(e.target) || keys.current.busy()) return;
      mouse.current = { on: true, moved: false, px: e.pageX, py: e.pageY, sx: scrollPos.current.x, sy: scrollPos.current.y };
    };
    const onMove = (e: MouseEvent) => {
      const d = mouse.current; if (!d.on) return;
      if (!d.moved && Math.abs(e.pageX - d.px) + Math.abs(e.pageY - d.py) < 6) return;
      d.moved = true;
      hScroll.current?.scrollTo({ x: Math.max(0, d.sx - (e.pageX - d.px)), animated: false });
      vScroll.current?.scrollTo({ y: Math.max(0, d.sy - (e.pageY - d.py)), animated: false });
    };
    const onUp = () => { mouse.current.on = false; if (mouse.current.moved) setTimeout(() => { mouse.current.moved = false; }, 0); };
    document.addEventListener('keydown', onKey);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      document.removeEventListener('keydown', onKey); window.removeEventListener('wheel', onWheel);
      window.removeEventListener('mousedown', onDown); window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp);
    };
  }, []);
  // Exact scroll offsets (map pixels) and the world tile to bring to the middle of the screen after the next render.
  // Hand tool: drag the map around freely; taps place nothing while it is on.
  const [hand, setHand] = useState(false);
  // Area mode: typed corners are optional (off = pick on the map); a drag on the map marks the whole area at once.
  const [typeCorners, setTypeCorners] = useState(false);
  // What the picked area is for: a hive layout, or marking ground another alliance holds.
  const [areaFor, setAreaFor] = useState<'layout' | 'other' | 'terrain'>('layout');
  const [terrainName, setTerrainName] = useState<string>(TERRAIN_NAMES[0]);
  const [pendingOther, setPendingOther] = useState<Area | null>(null);
  const [otherName, setOtherName] = useState('');
  const [sel, setSel] = useState<{ a: { col: number; row: number }; b: { col: number; row: number } } | null>(null);
  const drag = useRef({ px: 0, py: 0, sx: 0, sy: 0 });
  const mouse = useRef({ on: false, moved: false, px: 0, py: 0, sx: 0, sy: 0 });
  const mapActive = useRef(false);
  const mapBox = useRef<React.ComponentRef<typeof View>>(null);
  const miniRef = useRef<React.ComponentRef<typeof View>>(null);
  const vScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const hScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollPos = useRef({ x: 0, y: 0 });
  /** World tile to bring to a screen point (default: the middle) after the next zoom; `at` is that point in the map box. */
  const pendingCenter = useRef<{ col: number; row: number; at?: { x: number; y: number } } | null>(null);
  /** Where the map was last told to scroll: a quick run of zoom steps builds on this, not on a stale scroll event. */
  const wanted = useRef<{ x: number; y: number; until: number } | null>(null);
  const retry = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [opened, setOpened] = useState<string | null>(null);
  useEffect(() => {
    const t = pendingCenter.current;
    if (!t || !view.w || !view.h) return;
    const A0 = TILE * ISO * zoom;
    const rows = hive?.rows ?? 0;
    const ax = t.at?.x ?? view.w / 2, ay = t.at?.y ?? view.h / 2;
    const x = Math.max(0, (t.col - t.row + rows) * A0 + MAP_PAD - ax);
    const y = Math.max(0, ((t.col + t.row) * A0) / 2 + MAP_PAD - ay);
    pendingCenter.current = null;
    wanted.current = { x, y, until: Date.now() + 700 };
    const go = () => { hScroll.current?.scrollTo({ x, y: 0, animated: false }); vScroll.current?.scrollTo({ y, animated: false }); };
    // Again once the bigger map has been laid out (the first try can be cut short while it is still growing).
    // These retries belong to this zoom step and are only replaced by the next one, not cancelled by any redraw.
    retry.current.forEach(clearTimeout);
    go(); requestAnimationFrame(go); retry.current = [setTimeout(go, 60), setTimeout(go, 150), setTimeout(go, 400)];
  });
  useEffect(() => () => retry.current.forEach(clearTimeout), []);

  /** Shows another plan. Anything half-done on the old one (a move, an area being drawn) is dropped, not carried over. */
  const openPlan = (id: string | null) => { setMoving(null); setEditing(null); setArea(null); setPendingOther(null); setActiveId(id); };
  /** Adds a plan, unless there are already as many as backups and linked devices can hold. */
  const addPlan = (h: Hive) => {
    if (hives.length >= MAX_HIVES && !hives.some((x) => x.id === h.id)) { showMessage('Too many hive plans', `You can keep ${MAX_HIVES}. Delete one you no longer need first.`); return; }
    saveHive(h); openPlan(h.id);
  };
  const freeName = () => { let n = hives.length + 1; while (hives.some((x) => x.name === `Hive ${n}`)) n++; return `Hive ${n}`; };
  const create = () => { const h = newHive(newId(), hives.length ? freeName() : 'Main hive'); addPlan(h); };

  if (!hive) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Hive Planner' }} />
        <Text style={type.bodySecondary}>Plan where every alliance member's castle goes around the fort. The plan is the whole map, with the forest and Hall of Might: castles, the Alliance Warehouse and Alliance Hospital cover 2×2 tiles, the Fort and Gate 3×3, outposts 2×2. Every tile shows its in-game X:Y, so you can build exactly where your hive goes.</Text>
        <View style={{ marginTop: space.md, gap: space.sm }}>
          <Button icon={Plus} label="New hive plan" onPress={create} />
          <Button icon={Download} variant="secondary" label="Import a shared plan" onPress={() => setPanel('import')} />
        </View>
        <RelatedGuides tool="hive" title="How to use the Hive Planner" />
        <ImportSheet open={panel === 'import'} onClose={() => setPanel('none')} onImport={addPlan} />
      </Screen>
    );
  }

  /** Saves a map change and remembers the previous version for Undo. */
  const deletePlan = () => Alert.alert('Delete this plan?', `"${hive.name}" will be removed from this device. This can't be undone.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => { removeHive(hive.id); openPlan(null); setHistory([]); setPanel('none'); } },
  ]);
  const commit = (next: Hive) => { setHistory((hs) => [...hs.slice(-(UNDO_MAX - 1)), { before: hive, after: next }]); saveHive(next); };
  const undo = () => { const last = history[history.length - 1]; if (!last || last.before.id !== hive.id) { setHistory([]); return; } haptic(); setHistory((hs) => hs.slice(0, -1));
    // Only the map goes back: names, colours and the member list aren't map changes.
    // Changes made meanwhile in another tab or on a linked device stay.
    const prev = undoHive(hive, last.before, last.after);
    saveHive({ ...prev, name: hive.name, legend: hive.legend, members: hive.members, yDown: hive.yDown, outpostTiles: hive.outpostTiles, dark: hive.dark, flat: hive.flat, coords: hive.coords }); };
  const canUndo = history.length > 0 && history[history.length - 1]!.before.id === hive.id;
  const m = hive.dark ? MAP.dark : MAP.light;
  // What to show: the plan's pieces, or (empty plan) the grass just south of the forest.
  const extent = (() => {
    if (!hive.pieces.length) { const c = WORLD_HALF, r = WORLD_HALF + ZONE.forest.to + 14; return { c0: c - 14, r0: r - 14, c1: c + 14, r1: r + 14 }; }
    return { c0: Math.min(...hive.pieces.map((p) => p.col)), r0: Math.min(...hive.pieces.map((p) => p.row)), c1: Math.max(...hive.pieces.map((p) => p.col + p.size)), r1: Math.max(...hive.pieces.map((p) => p.row + p.size)) };
  })();
  const fitZoom = Math.max(0.2, Math.min(ZOOM_MAX, (Math.max(200, view.w || width) - 40) / (TILE * ISO * ((extent.c1 - extent.c0) + (extent.r1 - extent.r0) + 4))));
  const fit = () => { pendingCenter.current = { col: (extent.c0 + extent.c1) / 2, row: (extent.r0 + extent.r1) / 2 }; setZoom(fitZoom); };
  // Open each plan centred on its hive.
  if (opened !== hive.id) { setOpened(hive.id); fit(); }
  // Diamond (game-angle) layout: plan tile (c, r) sits at screen ((c - r) * A, (c + r) * A / 2), like the game's map.
  const A = TILE * ISO * zoom;
  const W = (hive.cols + hive.rows) * A;
  const H = W / 2;
  const P = (c: number, r: number) => `${(c - r + hive.rows) * A},${(c + r) * A / 2}`;
  const quad = (c0: number, r0: number, c1: number, r1: number) => `${P(c0, r0)} ${P(c1, r0)} ${P(c1, r1)} ${P(c0, r1)}`;
  // Green territory stops at another alliance's ground: a plain box when nothing cuts it, else traced tile by tile.
  const greenShapes = cached('green', [hive.pieces, hive.others, hive.outpostTiles, A, hive.rows], () => outpostAreas(hive).map((a) => {
    const cut = (hive.others ?? []).some((o) => o.col0 <= a.col1 && o.col1 > a.col0 && o.row0 <= a.row1 && o.row1 > a.row0);
    if (!cut) return { rect: quad(a.col0, a.row0, a.col1 + 1, a.row1 + 1), fill: '', edge: '' };
    const inA = (c: number, r: number) => c >= a.col0 && c <= a.col1 && r >= a.row0 && r <= a.row1 && !otherAt(hive, c, r);
    let fill = '', edge = '';
    for (let c = a.col0; c <= a.col1; c++) for (let r = a.row0; r <= a.row1; r++) {
      if (!inA(c, r)) continue;
      fill += `M${P(c, r)}L${P(c + 1, r)}L${P(c + 1, r + 1)}L${P(c, r + 1)}Z`;
      if (!inA(c, r - 1)) edge += `M${P(c, r)}L${P(c + 1, r)}`;
      if (!inA(c + 1, r)) edge += `M${P(c + 1, r)}L${P(c + 1, r + 1)}`;
      if (!inA(c, r + 1)) edge += `M${P(c, r + 1)}L${P(c + 1, r + 1)}`;
      if (!inA(c - 1, r)) edge += `M${P(c, r)}L${P(c, r + 1)}`;
    }
    return { rect: '', fill, edge };
  }));
  // Other alliances: every box under one name drawn as one shape (one fill, outline only on the outside edge),
  // so overlapping or touching boxes merge seamlessly.
  const mergedShapes = (list: { name: string; col0: number; row0: number; col1: number; row1: number }[]) => {
    const byName = new Map<string, Set<number>>();
    const K = 100000;
    for (const o of list) {
      const set = byName.get(o.name) ?? new Set<number>(); byName.set(o.name, set);
      for (let c = o.col0; c < o.col1; c++) for (let r = o.row0; r < o.row1; r++) set.add(c * K + r);
    }
    return [...byName.entries()].map(([name, set]) => {
      let fill = '', edge = '';
      const has = (c: number, r: number) => set.has(c * K + r);
      for (const k of set) {
        const c = Math.floor(k / K), r = k % K;
        fill += `M${P(c, r)}L${P(c + 1, r)}L${P(c + 1, r + 1)}L${P(c, r + 1)}Z`;
        if (!has(c, r - 1)) edge += `M${P(c, r)}L${P(c + 1, r)}`;
        if (!has(c + 1, r)) edge += `M${P(c + 1, r)}L${P(c + 1, r + 1)}`;
        if (!has(c, r + 1)) edge += `M${P(c, r + 1)}L${P(c + 1, r + 1)}`;
        if (!has(c - 1, r)) edge += `M${P(c, r)}L${P(c, r + 1)}`;
      }
      return { name, fill, edge };
    });
  };
  const otherShapes = cached('others', [hive.others, A, hive.rows], () => mergedShapes(hive.others ?? []));
  // Terrain: the same merged shapes, so squares tapped one by one join up into one area.
  const terrainShapes = cached('terrain', [hive.terrain, A, hive.rows], () => mergedShapes(hive.terrain ?? []));
  // A small mountain (two peaks) on every terrain square, once squares are big enough on screen to read it.
  const terrainPeaks = cached('peaks', [hive.terrain, A, hive.rows], () => {
    if (A < 7 || !hive.terrain?.length) return null;
    const seen = new Set<number>(); let d = '', caps = '';
    for (const o of hive.terrain) for (let c = o.col0; c < o.col1; c++) for (let r = o.row0; r < o.row1; r++) {
      const k = c * 100000 + r; if (seen.has(k)) continue; seen.add(k);
      if (seen.size > 4000) return null; // very large areas: the hatch alone is clearer
      const x = (c - r + hive.rows) * A, y = (c + r + 1) * A / 2; // centre of the tile's diamond
      d += `M${x - 0.55 * A},${y + 0.22 * A}L${x - 0.12 * A},${y - 0.36 * A}L${x + 0.3 * A},${y + 0.22 * A}Z`;
      d += `M${x + 0.02 * A},${y + 0.22 * A}L${x + 0.3 * A},${y - 0.14 * A}L${x + 0.6 * A},${y + 0.22 * A}Z`;
      caps += `M${x - 0.24 * A},${y - 0.2 * A}L${x - 0.12 * A},${y - 0.36 * A}L${x},${y - 0.2 * A}Z`; // snow cap
    }
    return { d, caps };
  });
  // A piece's footprint pulled in a little on every side, so neighbouring castles show a strip of grass between them.
  const GAP = 0.09;
  const pieceQuad = (p: { col: number; row: number; size: number }) => quad(p.col + GAP, p.row + GAP, p.col + p.size - GAP, p.row + p.size - GAP);
  const tileAtPoint = (sx: number, sy: number) => {
    const u = sx / A - hive.rows, v = (2 * sy) / A;
    return { col: Math.floor((u + v) / 2), row: Math.floor((v - u) / 2) };
  };
  const hits = findName(hive, query);
  const hitIds = new Set(hits.map((p) => p.id));
  const waiting = unplaced(hive);
  const used = HIVE_COLORS.filter((c) => hive.pieces.some((p) => p.color === c));
  const placed = hive.pieces.filter((p) => p.kind === 'member').length;
  /** World tile in the middle of the screen right now. */
  const centerTile = (at?: { x: number; y: number }) => {
    // Mid-zoom (the map is still settling), use where it is heading rather than where the last scroll event left it.
    const w = wanted.current && Date.now() < wanted.current.until ? wanted.current : scrollPos.current;
    const mx = w.x - MAP_PAD + (at?.x ?? view.w / 2), my = w.y - MAP_PAD + (at?.y ?? view.h / 2);
    const u = mx / A - hive.rows, v = (2 * my) / A;
    return { col: (u + v) / 2, row: (v - u) / 2 };
  };
  // Zooming keeps the point being looked at (the mouse, or the middle of the screen) where it is.
  const step = (f: number, at?: { x: number; y: number }) => { const nz = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(zoom * f * 100) / 100)); if (nz === zoom) return; pendingCenter.current = { ...centerTile(at), at }; setZoom((z) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(z * f * 100) / 100))); };
  keys.current = { undo, step, cancel: () => { setMoving(null); setArea(null); setEditing(null); }, busy: () => hand || !!area };
  const goTo = (x: number, y: number) => { const t = tileOf(hive, x, y); pendingCenter.current = t; setZoom((z) => Math.max(z, 0.5)); setPanel('none'); };

  const tapTile = (col: number, row: number) => {
    if (col < 0 || row < 0 || col >= hive.cols || row >= hive.rows) return;
    haptic();
    if (area === 'start' && areaFor === 'terrain') {
      if (inLandform(hive, col, row, 1)) return; // already a lake or mountain
      // Terrain mode: each tap marks one square, or clears it if it is already terrain.
      const next = toggleTerrainTile(hive, col, row, terrainName);
      if (next) commit(next); else Alert.alert('Terrain limit', `A plan can hold ${MAX_TERRAIN} terrain pieces. Drag across bigger areas to mark them in one go.`);
      return;
    }
    if (area === 'start') { setArea({ col, row }); return; }
    if (area) { layoutBetween(area, { col, row }); return; }
    const o = !moving && !pieceAt(hive, col, row) ? otherAt(hive, col, row) : null;
    if (o) {
      Alert.alert(o.name, 'Another alliance holds this ground. Nothing of yours is placed here, and auto layout keeps clear of it.', [
        { text: 'Keep', style: 'cancel' },
        { text: 'Remove this piece', style: 'destructive', onPress: () => commit({ ...hive, others: (hive.others ?? []).filter((x) => x.id !== o.id) }) },
        ...((hive.others ?? []).filter((x) => x.name === o.name).length > 1 ? [{ text: `Remove all of ${o.name}`, style: 'destructive' as const, onPress: () => commit({ ...hive, others: (hive.others ?? []).filter((x) => x.name !== o.name) }) }] : []),
      ]);
      return;
    }
    const tr = !moving && !pieceAt(hive, col, row) ? terrainAt(hive, col, row) : null;
    if (tr) {
      Alert.alert(tr.name, 'Terrain: nobody can move to or build here. Nothing of yours is placed here, and auto layout keeps clear of it.', [
        { text: 'Keep', style: 'cancel' },
        { text: 'Clear this square', style: 'destructive', onPress: () => { const n = toggleTerrainTile(hive, col, row, tr.name); if (n) commit(n); } },
        { text: `Clear all ${tr.name}`, style: 'destructive', onPress: () => commit({ ...hive, terrain: (hive.terrain ?? []).filter((x) => x.name !== tr.name) }) },
      ]);
      return;
    }
    tapPiece(col, row);
  };

  // Lay out a hive in the box between two corner tiles (tapped, or typed as X:Y).
  const layoutBetween = (p: { col: number; row: number }, q: { col: number; row: number }) => {
    {
      const box: Area = { col0: Math.max(0, Math.min(p.col, q.col)), row0: Math.max(0, Math.min(p.row, q.row)), col1: Math.min(hive.cols, Math.max(p.col, q.col) + 1), row1: Math.min(hive.rows, Math.max(p.row, q.row) + 1) };
      setArea(null);
      if (areaFor === 'other') { setPendingOther(box); return; }
      if (areaFor === 'terrain') {
        setArea('start'); // stay in terrain mode: keep dragging or tapping
        const next = addTerrain(hive, box, terrainName);
        if (next) commit(next); else Alert.alert('Terrain limit', `A plan can hold ${MAX_TERRAIN} terrain pieces. Clear some first.`);
        return;
      }
      // A full layout can take a moment on a phone: show that it is working, then work it out.
      setBusy(true);
      setTimeout(() => {
        let res: ReturnType<typeof autoLayout>;
        try { res = autoLayout(hive, box, layoutWhat, memberCount > 0 ? memberCount : undefined, defOpts); } finally { setBusy(false); }
        if (!res.ok) { Alert.alert('Area too small', 'There is no open ground for the fort there. Pick a bigger area, away from the forest.'); return; }
        const parts = [
          layoutWhat !== 'castles' ? `Gate facing ${hasRef ? 'the forest' : 'the front'} with castles on every side, a row of castles, then the fort; gather with warehouse and hospital, and ${res.outposts} outpost${res.outposts === 1 ? '' : 's'}.` : '',
          layoutWhat !== 'buildings' ? `${res.castles} castle${res.castles === 1 ? '' : 's'} in list order, strongest nearest the gate${res.castles > waiting.length ? ' (spots past your list are named "Spot 1", "Spot 2"… to rename or fill later)' : ''}.` : '',
          res.uncovered ? `${res.uncovered} castle${res.uncovered === 1 ? ' is' : 's are'} outside outpost territory. You can have at most ${MAX_OUTPOSTS} outposts, so try a more compact area or move castles closer together.` : '',
          res.buildingsOut ? `${res.buildingsOut} building${res.buildingsOut === 1 ? ' is' : 's are'} outside outpost territory: there is no room left beside the lake or mountain. Try a different area.` : '',
          res.short ? `${res.short} did not fit.` : '',
          layoutWhat !== 'buildings' && res.room ? `Room inside green for ${Math.min(res.room, MAX_MEMBERS)} castle${res.room === 1 ? '' : 's'} with these outposts, so the alliance can grow.` : '',
          'Anything already in the area is replaced, except tiles you marked blocked (Undo brings it back).',
        ].filter(Boolean).join(' ');
        Alert.alert('Lay out here?', parts, [{ text: 'Cancel', style: 'cancel' }, { text: 'Lay out', onPress: () => commit(res.hive) }]);
      }, 30);
    }
  };

  const tapPiece = (col: number, row: number) => {
    if (moving) {
      // Place the moving piece with its top-left on the tapped tile (nudged back inside the plan).
      const c = Math.min(col, hive.cols - moving.size);
      const r = Math.min(row, hive.rows - moving.size);
      const next = putPiece(hive, { ...moving, col: c, row: r });
      if (!next) { Alert.alert('No room there', inForest(hive, c, r, moving.size) || inLandform(hive, c, r, moving.size) ? 'Nothing can be built in the forest, on a lake or on a mountain. Pick a spot on the grass.' : `A ${KIND_LABELS[moving.kind].toLowerCase()} needs ${moving.size}×${moving.size} free tiles.`); return; }
      commit(next);
      setMoving(null);
      return;
    }
    const p = pieceAt(hive, col, row);
    setEditing(p ? { piece: p } : { col, row });
  };

  const hasRef = !!(hive.ref.x || hive.ref.y);
  // Tiles covered by a piece, so trees are left off them (one lookup per tile instead of scanning every piece).
  const occupied = cached('occupied', [hive.pieces], () => {
    const set = new Set<number>();
    for (const p of hive.pieces) for (let dc = 0; dc < p.size; dc++) for (let dr = 0; dr < p.size; dr++) set.add((p.col + dc) * 1000 + p.row + dr);
    return set;
  });
  const hall = hasRef ? tileOf(hive, CENTER.x, CENTER.y) : null;
  const hc = hall ? Math.round(hall.col) : 0, hr = hall ? Math.round(hall.row) : 0;
  // The grid is the game's own 1×1 tiles, so every edge (forest, Fort, Gate, outposts) falls on a line. Every 10th
  // line from the Hall is bold to help count tiles. A castle's 2×2 shows as an outline while you place it.
  const half = (v: number, h: number) => v - h;
  // Grid lines along both tile directions (no hook: this code runs after the early return above).
  // Only the part of the map on screen is drawn. Zoomed far out, lines thin to every 2nd, 10th or 20th tile so the
  // whole map stays quick to draw.
  const vis = (() => {
    const pad = A * 2 + 150;
    const x0 = Math.max(0, view.x - pad), x1 = Math.min(W, view.x + view.w + pad), y0 = Math.max(0, view.y - pad), y1 = Math.min(H, view.y + view.h + pad);
    const cs = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => tileAtPoint(x!, y!));
    const clampC = (n: number, max: number) => Math.max(0, Math.min(max, n));
    return { x0, y0, x1, y1, c0: clampC(Math.min(...cs.map((t) => t.col)) - 1, hive.cols), c1: clampC(Math.max(...cs.map((t) => t.col)) + 2, hive.cols), r0: clampC(Math.min(...cs.map((t) => t.row)) - 1, hive.rows), r1: clampC(Math.max(...cs.map((t) => t.row)) + 2, hive.rows) };
  })();
  const every = zoom < 0.08 ? 20 : zoom < 0.15 ? 10 : zoom < 0.3 ? 2 : 1;
  const gridPath = cached('grid', [vis.c0, vis.c1, vis.r0, vis.r1, every, hc, hr, A, hive.rows], () => {
    let d = '';
    for (let c = vis.c0; c <= vis.c1; c++) if (half(c, hc) % every === 0) d += `M${P(c, vis.r0)}L${P(c, vis.r1)}`;
    for (let r = vis.r0; r <= vis.r1; r++) if (half(r, hr) % every === 0) d += `M${P(vis.c0, r)}L${P(vis.c1, r)}`;
    return d;
  });
  /** The middle of a piece, in map pixels. */
  const middle = (p: HivePiece) => ({ cx: (p.col - p.row + hive.rows) * A, cy: ((p.col + p.row + p.size) * A) / 2 });
  // Pieces on screen (plus a margin for tall buildings), drawn back to front.
  const shown = cached('shown', [hive.pieces, vis.x0, vis.x1, vis.y0, vis.y1, A, hive.rows], () => hive.pieces
    .filter((p) => { const { cx, cy } = middle(p); return cx > vis.x0 - 5 * A && cx < vis.x1 + 5 * A && cy > vis.y0 - 3 * A && cy < vis.y1 + 7 * A; })
    .sort((a, b) => (a.col + a.row + a.size) - (b.col + b.row + b.size)));

  // Tiles on screen right now (plus a margin), so trees fill the whole visible forest without drawing the off-screen part.
  // Inverts P(): c - r = x / A - rows, c + r = 2y / A.
  const visibleTiles = () => {
    const pad = A * 2 + 150; // covers the 150px scroll snapping too
    const x0 = Math.max(0, view.x - pad), x1 = Math.min(W, view.x + view.w + pad);
    const y0 = Math.max(0, view.y - pad), y1 = Math.min(H, view.y + view.h + pad);
    const out: [number, number][] = [];
    for (let sum = Math.floor((2 * y0) / A) - 1; sum <= Math.ceil((2 * y1) / A) + 1; sum++) {
      for (let d = Math.floor(x0 / A - hive.rows) - 1; d <= Math.ceil(x1 / A - hive.rows) + 1; d++) {
        if ((sum + d) % 2) continue;
        out.push([(sum + d) / 2, (sum - d) / 2]);
      }
    }
    return out;
  };
  // X:Y on every square on screen, except under castles and buildings (their name tag shows it). White on forest,
  // water and mountains, where the squares are outlined too because the grid is drawn underneath them, and white
  // over the towers that rise in front of the squares behind a building.
  // Drawn in blocks that stay put while the map scrolls, so only the blocks coming into view are new work.
  const showCoords = !!hive.coords && zoom >= COORD_ZOOM;
  const coordBlocks = cached('coords', [showCoords, hive.pieces, hive.ref, hive.yDown, !!hive.flat, !!hall && !hive.dark, A, hive.rows, hive.cols], () => {
    const hidden = new Set<number>(), behind = new Set<number>();
    if (showCoords) for (const p of hive.pieces) if (p.size > 1) {
      for (let dc = 0; dc < p.size; dc++) for (let dr = 0; dr < p.size; dr++) hidden.add((p.col + dc) * 1000 + p.row + dr);
      // 3D buildings rise over the squares behind them.
      if (!hive.flat) for (let dc = -p.size; dc < p.size; dc++) for (let dr = -p.size; dr < p.size; dr++) {
        const across = Math.abs(dc - dr), up = p.size - 1 - dc - dr; // half-squares sideways and up from the middle of the building
        if (across <= p.size && up > 0 && up <= p.size * (across < 1 ? 2.3 : 1.2)) behind.add((p.col + dc) * 1000 + p.row + dr);
      }
    }
    return { hidden, behind, glyph: digitStrokes((A * 0.25) / 10), made: new Map<string, { open: string; blocked: string; edges: string }>() };
  });
  const coordBlock = (bx: number, by: number) => {
    const id = `${bx}:${by}`, had = coordBlocks.made.get(id);
    if (had) return had;
    const k = (A * 0.25) / 10, g = GRASS_R / 2;
    let open = '', blocked = '', edges = '';
    for (let sum = Math.floor((2 * by * BLOCK) / A) - 1; sum <= Math.ceil((2 * (by + 1) * BLOCK) / A); sum++) for (let dif = Math.floor((bx * BLOCK) / A - hive.rows); dif <= Math.ceil(((bx + 1) * BLOCK) / A - hive.rows); dif++) {
      if ((sum + dif) % 2) continue;
      const c = (sum + dif) / 2, r = (sum - dif) / 2, x = (dif + hive.rows) * A, y = ((sum + 1) * A) / 2;
      if (Math.floor(x / BLOCK) !== bx || Math.floor(y / BLOCK) !== by) continue; // each square belongs to one block
      if (c < 0 || r < 0 || c >= hive.cols || r >= hive.rows || coordBlocks.hidden.has(c * 1000 + r)) continue;
      const u = c - hc, v = r - hr;
      if (hall && !hive.dark && (u < ZONE.forest.from - g || v < ZONE.forest.from - g || u > ZONE.forest.to + g || v > ZONE.forest.to + g)) continue;
      const at = coordsOf(hive, c, r), text = `${at.x}:${at.y}`;
      let w = -GAP; for (const ch of text) w += digitWidth(ch);
      let d = `M${(x - (w * k) / 2).toFixed(1)},${(y - 5 * k).toFixed(1)}`;
      for (const ch of text) d += coordBlocks.glyph[ch] ?? '';
      if (hall && ((u >= ZONE.forest.from && u <= ZONE.forest.to && v >= ZONE.forest.from && v <= ZONE.forest.to) || LANDFORMS.some((l) => u >= l.u0 && u <= l.u1 && v >= l.v0 && v <= l.v1))) {
        blocked += d; edges += `M${P(c, r)}L${P(c + 1, r)}L${P(c + 1, r + 1)}L${P(c, r + 1)}Z`;
      } else if (coordBlocks.behind.has(c * 1000 + r)) blocked += d;
      else open += d;
    }
    const made = { open, blocked, edges };
    coordBlocks.made.set(id, made);
    return made;
  };
  // Trees across the forest's open tiles and ripples on the lake. Each row is a few big shapes instead of several per tree.
  const scenery = cached('scenery', [!!hall && !hive.flat && zoom >= 0.3, occupied, hc, hr, vis.x0, vis.x1, vis.y0, vis.y1, A, hive.rows], () => {
    if (!hall || hive.flat || zoom < 0.3) return null;
    const layers: { fill: string; d: string; line?: boolean }[] = [];
    const circle = (x: number, y: number, r: number) => `M${x - r},${y}a${r},${r} 0 1,0 ${2 * r},0a${r},${r} 0 1,0 ${-2 * r},0Z`;
    // Zoomed out: one simple tree per tile (none overlap, so all rows are one shape); closer: two trees with trunks, row by row.
    const full = zoom >= 0.6;
    let row = NaN, trunk = '', dark = '', darker = '', light = '', water = '';
    const endRow = () => {
      if (trunk) layers.push({ fill: '#3B2F25', d: trunk });
      if (dark) layers.push({ fill: '#1F4A28', d: dark });
      if (darker) layers.push({ fill: '#24552E', d: darker });
      if (light) layers.push({ fill: '#3A7442', d: light });
      trunk = dark = darker = light = '';
    };
    for (const [c, r] of visibleTiles()) {
      const u = c - hc, v = r - hr;
      const lake = (u >= ZONE.lake.from && u <= ZONE.lake.to && v >= ZONE.lake.from && v <= ZONE.lake.to) || LANDFORMS.some((l) => l.kind === 'lake' && u >= l.u0 && u <= l.u1 && v >= l.v0 && v <= l.v1);
      const forest = !lake && u >= ZONE.forest.from && u <= ZONE.forest.to && v >= ZONE.forest.from && v <= ZONE.forest.to;
      if ((!forest && !lake) || occupied.has(c * 1000 + r)) continue;
      const x = (c - r + hive.rows) * A, y = ((c + r + 1) * A) / 2;
      const h = ((c * 73856093) ^ (r * 19349663)) >>> 0;
      if (lake) { if (h % 5 === 0) water += `M${x - A * 0.35},${y}L${x - A * 0.12},${y - A * 0.08}L${x + A * 0.12},${y}L${x + A * 0.35},${y - A * 0.08}`; continue; }
      if (full && c + r !== row) { endRow(); row = c + r; }
      for (const j of full ? [0, 1] : [0]) {
        const hh = (h >>> (j * 5)) & 1023;
        const rr = A * (0.24 + (hh % 4) * 0.035);
        const tx = x + ((hh % 9) - 4) * A * 0.09 + (j ? A * 0.25 : -A * 0.2), ty = y + (((hh >> 4) % 5) - 2) * A * 0.06 + (j ? A * 0.08 : -A * 0.05);
        const leaf = full ? circle(tx, ty - rr * 0.9, rr) : circle(x, y - A * 0.3, A * 0.42);
        if (hh % 3) dark += leaf; else darker += leaf;
        if (!full) continue;
        trunk += `M${tx - A * 0.035},${ty - A * 0.04}h${A * 0.07}v${A * 0.16}h${-A * 0.07}Z`;
        light += circle(tx - rr * 0.32, ty - rr * 1.2, rr * 0.5);
      }
    }
    endRow();
    if (water) layers.unshift({ fill: '#7FA8E0', d: water, line: true });
    return layers;
  });

  return (
    <View style={{ flex: 1, flexDirection: desktop ? 'row' : 'column', backgroundColor: palette.bg }}>
    <View style={{ flex: 1, minWidth: 0, backgroundColor: palette.bg }}>
      <Stack.Screen options={{ title: 'Hive Planner' }} />
      {/* Scrolls when space is short (keyboard open), so the box being typed in stays above the keyboard. */}
      <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.sm }} keyboardShouldPersistTaps="handled">
        <ChipRow>
          {hives.map((h) => <Chip key={h.id} label={h.name} active={h.id === hive.id} onPress={() => openPlan(h.id)} />)}
          <Chip label="+ New" onPress={create} />
          <Chip label="Delete" leading={<Trash size={14} color={palette.danger} />} onPress={deletePlan} />
        </ChipRow>
        {desktop ? null : <Row style={{ marginTop: space.xs }}>
          {desktop ? null : <View style={st.search}>
            <Search size={15} color={palette.textMuted} />
            <TextInput value={query} onChangeText={setQuery} placeholder="Find a member" placeholderTextColor={palette.textMuted} style={[type.body, { flex: 1, paddingVertical: 8 }]} autoCapitalize="none" />
          </View>}
          {desktop ? null : <IconPill icon={Users} label={`${waiting.length}`} a11y={`Members, ${waiting.length} not placed`} onPress={() => setPanel('members')} />}
          <IconPill icon={Settings2} a11y="Plan settings" onPress={() => setPanel('settings')} />
          <IconPill icon={Share2} a11y="Share plan" onPress={() => { void shareText(exportCode(hive), 'The plan code is'); }} />
        </Row>}
        <Row style={{ marginTop: space.xs, alignItems: 'center', flexWrap: 'wrap', rowGap: space.xs }}>
          <IconPill icon={ZoomOut} a11y="Zoom out" onPress={() => step(1 / 1.25)} />
          <IconPill icon={ZoomIn} a11y="Zoom in" onPress={() => step(1.25)} />
          <IconPill icon={Maximize} label="Fit" onPress={fit} />
          <IconPill icon={hive.flat ? Box : LayoutGrid} label={hive.flat ? '3D' : '2D'} a11y={hive.flat ? 'Show 3D buildings' : 'Show flat 2D map with names'} onPress={() => saveHive({ ...hive, flat: !hive.flat })} />
          <IconPill icon={Hash} label="X:Y" a11y={hive.coords ? 'Hide the coordinates on the squares' : 'Show the coordinates on the squares'} active={!!hive.coords} onPress={() => {
            // Turning them on zooms in to where they can be read.
            if (!hive.coords && zoom < COORD_ZOOM) { pendingCenter.current = centerTile(); setZoom(1.4); }
            saveHive({ ...hive, coords: !hive.coords });
          }} />
          <IconPill icon={Hand} a11y={hand ? 'Stop dragging the map' : 'Drag the map'} active={hand} onPress={() => setHand(!hand)} />
          <IconPill icon={BoxSelect} a11y="Choose an area for the hive" active={!!area && areaFor === 'layout'} onPress={() => { setAreaFor('layout'); setArea(area && areaFor === 'layout' ? null : 'start'); }} />
          <IconPill icon={Flag} a11y="Mark another alliance's hive" active={!!area && areaFor === 'other'} onPress={() => { setAreaFor('other'); setArea(area && areaFor === 'other' ? null : 'start'); }} />
          <IconPill icon={Mountain} a11y="Mark terrain nobody can move to" active={!!area && areaFor === 'terrain'} onPress={() => { setAreaFor('terrain'); setArea(area && areaFor === 'terrain' ? null : 'start'); }} />
          <IconPill icon={hive.dark ? Sun : Moon} a11y={hive.dark ? 'Light map' : 'Dark map'} onPress={() => saveHive({ ...hive, dark: !hive.dark })} />
          <IconPill icon={Undo2} label="Undo" onPress={undo} disabled={!canUndo} />
          {desktop ? <>
          <IconPill icon={Settings2} a11y="Plan settings" onPress={() => setPanel('settings')} />
          <IconPill icon={Share2} a11y="Share plan" onPress={() => { void shareText(exportCode(hive), 'The plan code is'); }} />
          <IconPill icon={panelOpen ? PanelRightClose : PanelRightOpen} label={panelOpen ? 'Hide members' : 'Members'} a11y={panelOpen ? 'Hide the members panel' : 'Show the members panel'} onPress={() => setPanelOpen(!panelOpen)} />
          </> : null}
        </Row>
        <Row style={{ marginTop: 4, justifyContent: 'space-between' }}>
          <Text style={[type.caption, { flexShrink: 1 }]}>{Math.round(zoom * 100)}% zoom · {placed} castle{placed === 1 ? '' : 's'}{hive.coords && !showCoords ? ' · zoom in to see X:Y' : ''}</Text>
          <Pressable onPress={() => setShowKey((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: showKey }} hitSlop={8}>
            <Text style={[type.caption, { color: palette.cyan }]}>{showKey ? 'Hide map key ▴' : 'Map key ▾'}</Text>
          </Pressable>
        </Row>
        {showKey && used.length ? (
          <Row style={{ marginTop: 6, flexWrap: 'wrap' }} gap={8}>
            {used.map((c) => <Row key={c} gap={4}><View style={[st.dot, { backgroundColor: HIVE_COLOR_HEX[c] }]} /><Text style={type.caption}>{hive.legend[c]}</Text></Row>)}
          </Row>
        ) : null}
        {showKey && hasRef ? (
          <Row style={{ marginTop: 4, flexWrap: 'wrap' }} gap={8}>
            <Row gap={4}><View style={[st.dot, { backgroundColor: MAP.light.bg }]} /><Text style={type.caption}>Grass: 400 out from the forest</Text></Row>
            <Row gap={4}><View style={[st.dot, { backgroundColor: FOREST }]} /><Text style={type.caption}>Dark green: forest ({ZONE_R.hall + 2}–{ZONE_R.forest} from the Hall)</Text></Row>
            <Row gap={4}><View style={[st.dot, { backgroundColor: HALL }]} /><Text style={type.caption}>Blue: water, nobody can move there</Text></Row>
            <Row gap={4}><View style={[st.dot, { backgroundColor: TERRAIN }]} /><Text style={type.caption}>Grey peak: mountain, nobody can move there</Text></Row>
            <Row gap={4}><View style={[st.dot, { backgroundColor: SPIRE }]} /><Text style={type.caption}>Hall and spires</Text></Row>
            {hive.others?.length ? <Row gap={4}><View style={[st.dot, { backgroundColor: '#8B5E3C' }]} /><Text style={type.caption}>Brown: other alliances' hives</Text></Row> : null}
            {hive.terrain?.length ? <Row gap={4}><View style={[st.dot, { backgroundColor: TERRAIN }]} /><Text style={type.caption}>Grey squares: terrain you marked</Text></Row> : null}
          </Row>
        ) : null}
        {offMap(hive) ? <Text style={[type.caption, { color: palette.warning, marginTop: 4 }]}>{offMap(hive)} Check the coordinates in Plan settings.</Text> : null}
        {pendingOther ? (
          <View style={{ marginTop: space.xs }}>
            <Text style={type.caption}>Name of the alliance holding this area (optional)</Text>
            <TextInput value={otherName} onChangeText={setOtherName} placeholder="Other alliance" placeholderTextColor={palette.textMuted} maxLength={30} style={[type.body, st.otherInput]} />
            <Row style={{ marginTop: space.xs }}>
              <View style={{ flex: 1 }}><Button label="Mark area" onPress={() => {
                const b = pendingOther; setPendingOther(null);
                const ours = hive.pieces.filter((p) => p.col < b.col1 && p.col + p.size > b.col0 && p.row < b.row1 && p.row + p.size > b.row0).length;
                commit({ ...hive, others: [...(hive.others ?? []), { id: `o${Date.now().toString(36)}`, name: otherName.trim() || 'Other alliance', ...b }] });
                setArea('start'); // keep marking: irregular hives are built from several boxes under one name
                if (ours) Alert.alert('Area marked', `${ours} of your pieces ${ours === 1 ? 'is' : 'are'} inside it. They stay where they are: move them if they need to go.`);
              }} /></View>
              <View style={{ flex: 1 }}><Button label="Cancel" variant="secondary" onPress={() => setPendingOther(null)} /></View>
            </Row>
            <Text style={[type.caption, { marginTop: 4 }]}>Hives are rarely neat boxes: after this one, keep dragging to add more pieces (even single squares) under the same name. Tap the flag button when done.</Text>
          </View>
        ) : null}
        {area && areaFor === 'terrain' ? (
          <View style={{ marginTop: space.xs }}>
            <ChipRow>
              {TERRAIN_NAMES.map((n) => <Chip key={n} label={n} active={terrainName === n} onPress={() => setTerrainName(n)} />)}
            </ChipRow>
            <TextInput value={(TERRAIN_NAMES as readonly string[]).includes(terrainName) ? '' : terrainName} onChangeText={(t) => setTerrainName(t || TERRAIN_NAMES[0])} placeholder="Or type a name (optional)" placeholderTextColor={palette.textMuted} maxLength={30} style={[type.body, st.otherInput]} />
          </View>
        ) : null}
        {area && areaFor === 'layout' ? (
          <ChipRow>
            {([['all', 'Buildings + castles'], ['buildings', 'Alliance buildings only'], ['castles', 'Castles only']] as const).map(([k, label]) => (
              <Chip key={k} label={label} active={layoutWhat === k} onPress={() => setLayoutWhat(k)} />
            ))}
            {area === 'start' ? <Chip label="Type X:Y corners" active={typeCorners} onPress={() => setTypeCorners(!typeCorners)} /> : null}
          </ChipRow>
        ) : null}
        {area && areaFor === 'layout' && layoutWhat !== 'buildings' ? (
          <View>
            <Row>
              <NumberField label="Members in your alliance" value={memberCount || (hive.members.length || 100)} onChange={(v) => setMemberCount(Math.max(0, Math.min(MAX_MEMBERS, v || 0)))} min={1} max={MAX_MEMBERS} />
            </Row>
            <Text style={[type.caption, { marginTop: 4 }]}>The layout makes room for this many castles and only places the outposts it needs to cover them.</Text>
          </View>
        ) : null}
        {area === 'start' && typeCorners ? (
          <View>
            <Row>
              <NumberField label="North-west X" value={corners.nwx} onChange={(v) => setCorners((c) => ({ ...c, nwx: v || 0 }))} min={MAP_X.min} max={MAP_X.max} />
              <NumberField label="North-west Y" value={corners.nwy} onChange={(v) => setCorners((c) => ({ ...c, nwy: v || 0 }))} min={MAP_Y.min} max={MAP_Y.max} />
            </Row>
            <Row>
              <NumberField label="South-east X" value={corners.sex} onChange={(v) => setCorners((c) => ({ ...c, sex: v || 0 }))} min={MAP_X.min} max={MAP_X.max} />
              <NumberField label="South-east Y" value={corners.sey} onChange={(v) => setCorners((c) => ({ ...c, sey: v || 0 }))} min={MAP_Y.min} max={MAP_Y.max} />
            </Row>
            <View style={{ marginTop: space.xs }}>
              <Button label="Use these corners" onPress={() => {
                const { nwx, nwy, sex, sey } = corners;
                if (!nwx || !nwy || !sex || !sey) { Alert.alert('Add both corners', 'Type the X and Y of the north-west and south-east corners from the game.'); return; }
                const a = tileOf(hive, nwx, nwy), b = tileOf(hive, sex, sey);
                layoutBetween({ col: Math.round(a.col), row: Math.round(a.row) }, { col: Math.round(b.col), row: Math.round(b.row) });
              }} />
            </View>
          </View>
        ) : null}
        {hive.moved?.length && !moving ? (
          <View style={[st.banner, { marginTop: 6, flexDirection: 'column', alignItems: 'stretch', gap: 6 }]}>
            <Text style={type.body}>{`Plan updated: ${hive.moved.length} piece${hive.moved.length === 1 ? ' was' : 's were'} moved`}</Text>
            <Text style={type.caption}>An app update changed the placement rules, so these went to the nearest free spot. Check they still suit your hive.</Text>
            {hive.moved.map((m) => { const a = coordsOf(hive, m.from.col, m.from.row), b = coordsOf(hive, m.to.col, m.to.row); return (
              <Text key={m.id} style={type.bodySecondary} numberOfLines={1}>{`${m.kind === 'member' ? m.name ?? 'Castle' : KIND_LABELS[m.kind]} · X:${a.x} Y:${a.y} → X:${b.x} Y:${b.y}`}</Text>
            ); })}
            <Button compact variant="secondary" label="OK" onPress={() => commit(clearMoved(hive))} />
          </View>
        ) : null}
        {hive.stray?.length && !moving ? (
          <View style={[st.banner, { marginTop: 6, flexDirection: 'column', alignItems: 'stretch', gap: 6 }]}>
            <Text style={type.body}>{`${hive.stray.length} piece${hive.stray.length === 1 ? '' : 's'} need${hive.stray.length === 1 ? 's' : ''} a new spot`}</Text>
            <Text style={type.caption}>An app update changed the placement rules and there was no room for these where they were. Nothing was deleted: tap Place, then tap the map.</Text>
            {hive.stray.map((p) => (
              <Row key={p.id} style={{ justifyContent: 'space-between', gap: 8 }}>
                <Text style={[type.bodySecondary, { flex: 1 }]} numberOfLines={1}>{`${p.kind === 'member' ? p.name : KIND_LABELS[p.kind]} · ${p.reason}`}</Text>
                <Button compact variant="secondary" label="Place" onPress={() => setMoving(p)} />
                <Button compact variant="ghost" label="Remove" onPress={() => Alert.alert('Remove this piece?', `${p.kind === 'member' ? p.name : KIND_LABELS[p.kind]} will be taken off this plan.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => commit(removeStray(hive, p.id)) }])} />
              </Row>
            ))}
          </View>
        ) : null}
        {moving ? (
          <Row style={[st.banner, { marginTop: 6 }]}>
            <Move size={15} color={palette.gold} />
            <Text style={[type.body, { flex: 1 }]}>Tap where {moving.kind === 'member' ? moving.name : KIND_LABELS[moving.kind]} should go (top-left tile).</Text>
            <Pressable onPress={() => setMoving(null)} accessibilityLabel="Cancel move"><X size={18} color={palette.textSecondary} /></Pressable>
          </Row>
        ) : !area && !query && !showKey ? null : (
          <Text style={[type.caption, { marginTop: 4 }]}>
            {area === 'start' && areaFor === 'terrain' ? `Mark terrain (${terrainName}): tap squares to make them unavailable, tap again to clear one, or drag across a bigger area. Your pieces and auto layout keep clear of it. Tap the mountain button when done.`
              : area === 'start' && areaFor === 'other' ? 'Mark another alliance\'s hive: drag across ground they hold, or tap one corner then the opposite one. Add as many pieces as you need for an uneven shape (a single tap-tap marks one square). Your pieces and auto layout keep clear of it. Tap the flag button when done.'
              : area === 'start' ? `Choose area: drag across the map from one corner to the other, or tap one corner then the opposite one${typeCorners ? ', or type the north-west and south-east X:Y above' : '. To type X:Y instead, turn on Type X:Y corners'}. Use the hand button to move the map, and the dashed-box button again to cancel.`
              : area ? 'Now tap the opposite corner.'
              : query
              ? (hits.length ? hits.map((p) => { const c = coordsOf(hive, p.col, p.row); return `${p.name} X:${c.x} Y:${c.y}`; }).join(' · ') : 'No member with that name')
              : `Drag to move around the map. Tap an empty tile to place a castle; tap a castle to edit or move it. The dashed-box button lays out a whole hive in an area you pick.`}
          </Text>
        )}
      </ScrollView>

      <View style={{ flex: 1, marginTop: space.sm }}>
      <ScrollView ref={vScroll} style={{ flex: 1, overflow: 'hidden' }} contentContainerStyle={{ paddingBottom: space.xxl }} scrollEventThrottle={100}
        onLayout={(e) => moveView({ h: e.nativeEvent.layout.height })} onScroll={(e) => { scrollPos.current.y = e.nativeEvent.contentOffset.y; moveView({ y: e.nativeEvent.contentOffset.y - MAP_PAD }); }}>
        <ScrollView ref={hScroll} horizontal style={{ overflow: 'hidden' }} contentContainerStyle={{ padding: space.md }} scrollEventThrottle={100}
          onLayout={(e) => moveView({ w: e.nativeEvent.layout.width })} onScroll={(e) => { scrollPos.current.x = e.nativeEvent.contentOffset.x; moveView({ x: e.nativeEvent.contentOffset.x - MAP_PAD }); }}>
          <View style={{ backgroundColor: hall && !hive.dark ? BLANK : m.bg, borderRadius: radius.sm, padding: 6 }}>
          {/* Clipped so the map drawing can never spill over the page on phone browsers. */}
          <View ref={mapBox} style={[{ width: W, height: H, overflow: 'hidden' }, desktop && ({ cursor: 'grab' } as object)]}>
            <Pressable style={StyleSheet.absoluteFill} onPressIn={(e) => { touch.current = { x: e.nativeEvent.locationX, y: e.nativeEvent.locationY }; }}
              onPress={() => { if (mouse.current.moved) return; const t = tileAtPoint(touch.current.x, touch.current.y); if (Number.isFinite(t.col) && Number.isFinite(t.row)) tapTile(t.col, t.row); }}>
              {/* Only the on-screen window of the map is one SVG (with the same coordinates via viewBox): a single
                  map-sized SVG gets tens of thousands of pixels wide zoomed in, and phone browsers then draw it wrong. */}
              <Svg width={Math.max(0, vis.x1 - vis.x0)} height={Math.max(0, vis.y1 - vis.y0)} viewBox={`${vis.x0} ${vis.y0} ${Math.max(0, vis.x1 - vis.x0)} ${Math.max(0, vis.y1 - vis.y0)}`} pointerEvents="none" style={{ position: 'absolute', left: vis.x0, top: vis.y0 }}>
                <Defs>
                  <Pattern id="terrainHatch" patternUnits="userSpaceOnUse" width={8} height={8} patternTransform="rotate(45)">
                    <Line x1={0} y1={0} x2={0} y2={8} stroke={TERRAIN_EDGE} strokeWidth={2} strokeOpacity={0.6} />
                  </Pattern>
                </Defs>
                {hall && !hive.dark ? (() => {
                  // Grass: from the forest's edge out GRASS_R steps on every side (GRASS_R / 2 tiles), same shape as the forest.
                  const g = GRASS_R / 2;
                  // A clear line where the grass ends, so the edge of the map is obvious when you reach it.
                  return <Polygon points={quad(hc + ZONE.forest.from - g, hr + ZONE.forest.from - g, hc + ZONE.forest.to + 1 + g, hr + ZONE.forest.to + 1 + g)} fill={MAP.light.bg} stroke="#334155" strokeWidth={4} />;
                })() : <Polygon points={quad(0, 0, hive.cols, hive.rows)} fill={hive.dark ? 'rgba(255,255,255,0.03)' : MAP.light.bg} stroke="#64748B" strokeWidth={4} />}
                <Path d={gridPath} stroke={hive.dark ? m.major : showCoords ? GRID.strong : GRID.minor} strokeWidth={showCoords ? 1 : 0.6} fill="none" />
                {editing && !('piece' in editing) ? (() => {
                  // Outline of the tiles the new piece will cover (nudged inside the plan like the save does).
                  const sz = previewSize, pc0 = Math.min(editing.col, hive.cols - sz), pr0 = Math.min(editing.row, hive.rows - sz);
                  const ok = canPlace(hive, pc0, pr0, sz);
                  return <Polygon points={quad(pc0, pr0, pc0 + sz, pr0 + sz)} fill={ok ? 'rgba(250,204,21,0.25)' : 'rgba(239,68,68,0.3)'} stroke={ok ? '#FACC15' : '#EF4444'} strokeWidth={2} strokeDasharray="6 4" />;
                })() : null}
                {/* Forest and lake drawn over the grid with a solid base, so grid lines only show where you can build. */}
                {hall ? <>
                  <Polygon points={quad(hc + ZONE.forest.from, hr + ZONE.forest.from, hc + ZONE.forest.to + 1, hr + ZONE.forest.to + 1)} fill={hive.dark ? m.bg : MAP.light.bg} />
                  <Polygon points={quad(hc + ZONE.forest.from, hr + ZONE.forest.from, hc + ZONE.forest.to + 1, hr + ZONE.forest.to + 1)} fill={FOREST} fillOpacity={hive.dark ? 0.6 : 0.62} stroke="#1F4D2A" strokeWidth={2} />
                  <Polygon points={quad(hc + ZONE.lake.from, hr + ZONE.lake.from, hc + ZONE.lake.to + 1, hr + ZONE.lake.to + 1)} fill={HALL} fillOpacity={0.85} stroke="#0F2D5E" strokeWidth={2} />
                  {LANDFORMS.map((l) => {
                    const water = l.kind === 'lake';
                    const base = <Polygon key={`${l.u0}:${l.v0}`} points={quad(hc + l.u0, hr + l.v0, hc + l.u1 + 1, hr + l.v1 + 1)} fill={water ? HALL : TERRAIN} fillOpacity={water && hive.dark ? 0.85 : 1} stroke={water ? '#0F2D5E' : TERRAIN_EDGE} strokeWidth={2} />;
                    if (water) return base;
                    // One big snow-capped peak filling the block.
                    const c = hc + (l.u0 + l.u1 + 1) / 2, rr = hr + (l.v0 + l.v1 + 1) / 2, n = ((l.u1 - l.u0 + l.v1 - l.v0 + 2) / 2) * A;
                    const x = (c - rr + hive.rows) * A, y = ((c + rr) * A) / 2;
                    const at = (dx: number, dy: number) => `${x + dx * n},${y + dy * n}`;
                    return <G key={`${l.u0}:${l.v0}`}>
                      {base}
                      <Polygon points={[at(-0.78, 0.08), at(-0.3, -0.38), at(-0.05, -0.62), at(0.22, -0.32), at(0.78, 0.08), at(0, 0.36)].join(' ')} fill="#8A94A6" stroke={TERRAIN_EDGE} strokeWidth={1} strokeLinejoin="round" />
                      <Polygon points={[at(-0.05, -0.62), at(0.22, -0.32), at(0.78, 0.08), at(0, 0.36), at(0.04, -0.2)].join(' ')} fill="#5B6678" />
                      <Polygon points={[at(-0.05, -0.62), at(0.22, -0.32), at(0.1, -0.24), at(0.01, -0.34), at(-0.1, -0.22), at(-0.3, -0.38)].join(' ')} fill="#F8FAFC" />
                    </G>;
                  })}
                </> : null}
                {hive.world ? (() => {
                  // The realm ends at X 1 and X 533 (straight up-and-down lines at this angle): past them is blank.
                  const sx = (x: number) => (x - hive.ref.x + hive.ref.col - hive.ref.row + hive.rows) * A;
                  const l = sx(MAP_X.min - 0.5), r = sx(MAP_X.max + 0.5);
                  return <>
                    {l > 0 ? <Rect x={0} y={0} width={l} height={H} fill={BLANK} /> : null}
                    {r < W ? <Rect x={r} y={0} width={W - r} height={H} fill={BLANK} /> : null}
                  </>;
                })() : null}
                {sel ? <Polygon points={quad(Math.min(sel.a.col, sel.b.col), Math.min(sel.a.row, sel.b.row), Math.max(sel.a.col, sel.b.col) + 1, Math.max(sel.a.row, sel.b.row) + 1)} fill={palette.cyan} fillOpacity={0.2} stroke={palette.cyan} strokeWidth={2} /> : null}
                {terrainShapes.map((g) => <G key={`ts${g.name}`}>
                  <Path d={g.fill} fill={TERRAIN} fillOpacity={0.55} />
                  {terrainPeaks ? null : <Path d={g.fill} fill="url(#terrainHatch)" />}
                  <Path d={g.edge} stroke={TERRAIN_EDGE} strokeWidth={2} fill="none" />
                </G>)}
                {terrainPeaks ? <>
                  <Path d={terrainPeaks.d} fill={TERRAIN_EDGE} stroke="#E5E7EB" strokeWidth={Math.max(0.5, A * 0.03)} strokeLinejoin="round" />
                  <Path d={terrainPeaks.caps} fill="#F8FAFC" />
                </> : null}
                {otherShapes.map((g) => <G key={`os${g.name}`}>
                  <Path d={g.fill} fill="#8B5E3C" fillOpacity={0.3} />
                  <Path d={g.edge} stroke="#5C3A1E" strokeWidth={2} strokeDasharray="8 5" fill="none" />
                </G>)}
                {pendingOther ? <Polygon points={quad(pendingOther.col0, pendingOther.row0, pendingOther.col1, pendingOther.row1)} fill="#8B5E3C" fillOpacity={0.45} stroke="#5C3A1E" strokeWidth={2} /> : null}
                {area && area !== 'start' ? <Polygon points={quad(area.col, area.row, area.col + 1, area.row + 1)} fill={palette.cyan} fillOpacity={0.5} stroke={palette.cyan} strokeWidth={2} /> : null}
                {greenShapes.map((g, i) => g.rect
                  ? <Polygon key={`o${i}`} points={g.rect} fill={palette.success} fillOpacity={0.1} stroke={palette.success} strokeWidth={2} />
                  : <G key={`o${i}`}><Path d={g.fill} fill={palette.success} fillOpacity={0.1} /><Path d={g.edge} stroke={palette.success} strokeWidth={2} fill="none" /></G>)}
                {shown.map((p) => {
                  const fill = p.color ? HIVE_COLOR_HEX[p.color] : p.kind === 'member' ? m.member : KIND_FILL[p.kind];
                  const isRef = hive.ref.col === p.col && hive.ref.row === p.row;
                  const stroke = hitIds.has(p.id) ? m.text : isRef ? palette.cyan : fill;
                  // Alternate a lighter and darker shade castle to castle, so a block of same-coloured castles still reads as separate ones.
                  const alt = p.kind === 'member' && (Math.floor(p.col / 2) + Math.floor(p.row / 2)) % 2 === 1;
                  return <Polygon key={p.id} points={pieceQuad(p)} fill={fill} fillOpacity={(hive.flat ? (alt ? 0.68 : 0.95) : (alt ? 0.3 : 0.5)) * (moving?.id === p.id ? 0.4 : 1)}
                    stroke={hive.flat && !hitIds.has(p.id) && !isRef ? 'rgba(15,23,42,0.6)' : stroke} strokeWidth={hitIds.has(p.id) ? 3 : isRef ? 2.5 : 1.5} />;
                })}
                {/* Trees across the forest's open tiles and ripples on the lake, drawn back to front. */}
                {scenery?.map((l, i) => <Path key={`t${i}`} d={l.d} {...(l.line ? { stroke: l.fill, strokeWidth: 1, fill: 'none' } : { fill: l.fill })} />)}
                {/* 2D shows flat coloured tiles only; the name tags below sit in the middle instead. */}
                {zoom >= 0.2 && !hive.flat ? shown.map((p) => {
                  const { cx, cy } = middle(p);
                  return <Building key={`b${p.id}`} id={p.id} kind={p.kind} cx={cx} cy={cy} s={p.size * A * 0.8} faded={moving?.id === p.id}
                    tag={p.color ? HIVE_COLOR_HEX[p.color] : p.kind === 'member' ? '#94A3B8' : '#2563EB'} />;
                }) : null}
                {hall ? LANDMARKS.map((l) => {
                  const t = tileOf(hive, l.x, l.y);
                  if (t.col < 0 || t.row < 0 || t.col >= hive.cols || t.row >= hive.rows) return null;
                  const [x, y] = P(t.col + 0.5, t.row + 0.5).split(',').map(Number) as [number, number];
                  return <Fragment key={l.name}>
                    <Circle cx={x} cy={y} r={Math.max(4, A * 0.45)} fill={SPIRE} stroke="#0F172A" strokeWidth={1} />
                    {zoom >= 0.4 ? <SvgText x={x} y={y - A * 0.7} fontSize={Math.max(8, Math.round(10 * zoom))} fontWeight="700" fill="#FFFFFF" stroke="#0F172A" strokeWidth={0.4} textAnchor="middle" fontFamily="sans-serif">{l.name}</SvgText> : null}
                  </Fragment>;
                }) : null}
              </Svg>
            </Pressable>
            {showCoords ? (() => {
              const out: React.ReactNode[] = [], pen = Math.max(0.9, 0.034 * A);
              for (let bx = Math.floor(vis.x0 / BLOCK); bx * BLOCK < vis.x1; bx++) for (let by = Math.floor(vis.y0 / BLOCK); by * BLOCK < vis.y1; by++) {
                const b = coordBlock(bx, by);
                if (b.open || b.blocked) out.push(<CoordBlock key={`xy${bx}:${by}`} bx={bx} by={by} pad={Math.ceil(A)} pen={pen} ink={hive.dark ? '#FFFFFF' : '#0F172A'} {...b} />);
              }
              return out;
            })() : null}
            {hand ? (
              <View style={[StyleSheet.absoluteFill, { cursor: 'grab' } as object]}
                onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
                onResponderGrant={(e) => { drag.current = { px: e.nativeEvent.pageX, py: e.nativeEvent.pageY, sx: scrollPos.current.x, sy: scrollPos.current.y }; }}
                onResponderMove={(e) => {
                  const d = drag.current;
                  hScroll.current?.scrollTo({ x: Math.max(0, d.sx - (e.nativeEvent.pageX - d.px)), animated: false });
                  vScroll.current?.scrollTo({ y: Math.max(0, d.sy - (e.nativeEvent.pageY - d.py)), animated: false });
                }} />
            ) : null}
            {area && !hand ? (
              <View style={[StyleSheet.absoluteFill, { cursor: 'crosshair' } as object]}
                onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false}
                onResponderGrant={(e) => { const t = tileAtPoint(e.nativeEvent.locationX, e.nativeEvent.locationY); const a = { col: Math.round(t.col), row: Math.round(t.row) }; setSel({ a, b: a }); }}
                onResponderMove={(e) => { const t = tileAtPoint(e.nativeEvent.locationX, e.nativeEvent.locationY); setSel((s0) => (s0 ? { a: s0.a, b: { col: Math.round(t.col), row: Math.round(t.row) } } : s0)); }}
                onResponderRelease={() => {
                  const s0 = sel; setSel(null);
                  if (!s0) return;
                  if (Math.abs(s0.a.col - s0.b.col) + Math.abs(s0.a.row - s0.b.row) < 2) tapTile(s0.a.col, s0.a.row);
                  else layoutBetween(s0.a, s0.b);
                }} />
            ) : null}
            {zoom >= 0.2 ? (hive.others ?? []).filter((o, i, all) => !all.some((q, j) => j !== i && q.name === o.name && ((q.col1 - q.col0) * (q.row1 - q.row0) > (o.col1 - o.col0) * (o.row1 - o.row0) || ((q.col1 - q.col0) * (q.row1 - q.row0) === (o.col1 - o.col0) * (o.row1 - o.row0) && j < i)))).map((o) => {
              const [cx, cy] = P((o.col0 + o.col1) / 2, (o.row0 + o.row1) / 2).split(',').map(Number) as [number, number];
              return (
                <View key={`ot${o.id}`} pointerEvents="none" style={{ position: 'absolute', left: cx - 90, top: cy - 12, width: 180, alignItems: 'center' }}>
                  <Text numberOfLines={1} style={{ color: '#fff', backgroundColor: 'rgba(92,58,30,0.9)', paddingHorizontal: 6, borderRadius: 4, fontSize: 12, fontWeight: '700' }}>{o.name}</Text>
                </View>
              );
            }) : null}
            {zoom >= 0.4 ? shown.filter((p) => p.size > 1).map((p) => {
              const { cx, cy } = middle(p);
              // 2D: larger tags centred on the tile (the full diamond width is free); 3D: tags at the foot of the building.
              const w = p.size * A * (hive.flat ? 2 : 1.5);
              const xy = coordsOf(hive, p.col, p.row);
              const full = Math.max(6, Math.round((SHORT_LABEL[p.kind] ? 8 : 10) * zoom * (hive.flat ? (p.kind === 'member' ? 1.35 : 1.1) : 1)));
              // With the coordinates on, 2D names are smaller so they don't cover the numbers beside them.
              const fs = hive.flat && showCoords ? Math.min(full, Math.max(7, Math.round(A * 0.4))) : full;
              return <PieceTag key={`t${p.id}`} left={cx - w / 2} top={hive.flat ? cy - fs * 0.8 - (zoom >= 0.9 || showCoords ? fs * 0.5 : 0) : cy + p.size * A * 0.12} width={w} fs={fs}
                label={p.kind === 'member' ? p.name ?? '' : (SHORT_LABEL[p.kind] ?? KIND_LABELS[p.kind]).toUpperCase()} color={p.color ? HIVE_COLOR_HEX[p.color] : null} bold={p.kind !== 'member'}
                xy={zoom >= 0.9 || showCoords ? `${xy.x}:${xy.y}` : null} />;
            }) : null}
          </View>
          </View>
        </ScrollView>
      </ScrollView>
      {/* Not when only a strip of map is left (small phones with a form open): it would cover the form's buttons. */}
      {view.w > 0 && view.h >= 150 ? (() => {
        // Overview: the whole map with the forest, the hive and a box for the part on screen. Tap to jump there.
        const MW = 180, k = MW / W, MH = H * k;
        const pt = (c: number, r: number) => `${((c - r + hive.rows) * A * k).toFixed(1)},${(((c + r) * A) / 2 * k).toFixed(1)}`;
        const q4 = (c0: number, r0: number, c1: number, r1: number) => `${pt(c0, r0)} ${pt(c1, r0)} ${pt(c1, r1)} ${pt(c0, r1)}`;
        const vx = Math.max(0, view.x * k), vy = Math.max(0, view.y * k);
        const vw = Math.max(0, Math.min(MW - vx, Math.max(3, view.w * k))), vh = Math.max(0, Math.min(MH - vy, Math.max(3, view.h * k)));
        return (
          <Pressable ref={miniRef} accessibilityLabel="Map overview: tap to jump there" onPress={(e) => {
              // Position inside the overview: measured from its box on the web (locationX can be relative to a child there).
              const el = miniRef.current as unknown as { getBoundingClientRect?: () => DOMRect } | null;
              const r0 = el?.getBoundingClientRect?.();
              const lx = r0 ? e.nativeEvent.pageX - r0.left - 4 - window.scrollX : e.nativeEvent.locationX - 4;
              const ly = r0 ? e.nativeEvent.pageY - r0.top - 4 - window.scrollY : e.nativeEvent.locationY - 4;
              const mx = lx / k, my = ly / k;
              hScroll.current?.scrollTo({ x: Math.max(0, mx - view.w / 2 + MAP_PAD), animated: false });
              vScroll.current?.scrollTo({ y: Math.max(0, my - view.h / 2 + MAP_PAD), animated: false });
            }}
            style={{ position: 'absolute', right: space.sm, bottom: space.sm, width: MW + 8, height: MH + 8, padding: 4, borderRadius: radius.sm, backgroundColor: 'rgba(15,23,42,0.85)', borderWidth: 1, borderColor: 'rgba(148,163,184,0.5)' }}>
            <Svg width={MW} height={MH} pointerEvents="none">
              <Polygon points={q4(0, 0, hive.cols, hive.rows)} fill={hive.dark ? '#1E293B' : MAP.light.bg} stroke="#94A3B8" strokeWidth={1} />
              {hall ? <Polygon points={q4(hc + ZONE.forest.from, hr + ZONE.forest.from, hc + ZONE.forest.to + 1, hr + ZONE.forest.to + 1)} fill={FOREST_MINI} /> : null}
              {hall ? LANDFORMS.map((l) => <Polygon key={`${l.u0}:${l.v0}`} points={q4(hc + l.u0, hr + l.v0, hc + l.u1 + 1, hr + l.v1 + 1)} fill={l.kind === 'lake' ? HALL : TERRAIN} />) : null}
              {hive.pieces.length ? <Polygon points={q4(extent.c0, extent.r0, extent.c1, extent.r1)} fill="#FACC15" /> : null}
              <Rect x={vx} y={vy} width={vw} height={vh} fill="rgba(56,189,248,0.15)" stroke="#38BDF8" strokeWidth={1.5} />
            </Svg>
          </Pressable>
        );
      })() : null}
      </View>

      {editing ? (
        <PieceSheet hive={hive} editing={editing} waiting={waiting} onSizeChange={setPreviewSize} onClose={() => setEditing(null)}
          onSave={(h) => { commit(h); setEditing(null); }}
          onMove={(p) => { setEditing(null); setMoving(p); }} />
      ) : null}
      {busy ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' }}>
          <View style={{ backgroundColor: palette.surface, padding: space.lg, borderRadius: 12, alignItems: 'center', gap: space.sm }}>
            <ActivityIndicator color={palette.cyan} />
            <Text style={[type.body, { color: palette.text }]}>Working out the layout…</Text>
          </View>
        </View>
      ) : null}
      <MembersSheet key={hive.id} open={panel === 'members'} hive={hive} onClose={() => setPanel('none')} onSave={saveHive}
        onTemplate={(h) => Alert.alert('Build a full hive?', 'This lays out a full hive around the middle of the screen (anything already there is replaced) and places your members in list order. Undo brings the old layout back.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Build', onPress: () => { setPanel('none'); setBusy(true); setTimeout(() => { let r: ReturnType<typeof applyTemplate>; try { r = applyTemplate(h, centerTile(), defOpts); } finally { setBusy(false); } if (r.ok) commit(r.hive); else Alert.alert('No room here', 'Scroll to open grass, away from the forest, and try again.'); }, 30); } },
        ])}
        onFill={(h) => { const r = fillSpots(h); if (!r.filled) { Alert.alert('Nothing to fill', 'There are no "Spot" castles left, or every name on your list is already placed.'); return; } commit(r.hive); setPanel('none'); }} />
      <SettingsSheet open={panel === 'settings'} hive={hive} onClose={() => setPanel('none')} onSave={saveHive}
        onImport={() => setPanel('import')} onGoTo={goTo}
        onDelete={deletePlan} />
      <ImportSheet open={panel === 'import'} onClose={() => setPanel('none')} onImport={addPlan} />
    </View>
    {desktop && panelOpen ? <DesktopMembersPanel hive={hive} waiting={waiting} onGoTo={goTo} onPlace={(p) => setMoving(p)} onOpenMembers={() => setPanel('members')} q={query} setQ={setQuery} /> : null}
    </View>
  );
}

function IconPill({ icon: Icon, label, onPress, disabled, active, a11y }: { icon: typeof Users; label?: string; onPress: () => void; disabled?: boolean; active?: boolean; a11y?: string }) {
  const c = disabled ? palette.textMuted : palette.cyan;
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[st.pill, disabled && { opacity: 0.5 }, active && { borderColor: palette.cyan, backgroundColor: 'rgba(56,189,248,0.15)' }]} accessibilityRole="button" accessibilityState={{ disabled, selected: active }} accessibilityLabel={a11y ?? label}>
      <Icon size={16} color={c} />
      {label ? <Text style={[type.numberSmall, { color: c }]}>{label}</Text> : null}
    </Pressable>
  );
}

function PieceSheet({ hive, editing, waiting, onSizeChange, onClose, onSave, onMove }: {
  hive: Hive; editing: Editing; waiting: string[]; onSizeChange: (size: number) => void; onClose: () => void; onSave: (h: Hive) => void; onMove: (p: HivePiece) => void;
}) {
  const existing = 'piece' in editing ? editing.piece : null;
  const startCol = existing ? existing.col : (editing as { col: number }).col;
  const startRow = existing ? existing.row : (editing as { row: number }).row;
  // "Place at X:Y": typing a game coordinate moves the spot (the piece's top-left tile) there.
  const start = coordsOf(hive, startCol, startRow);
  const [xy, setXY] = useState(start);
  const t = tileOf(hive, xy.x, xy.y);
  const xyProblem = xy.x === start.x && xy.y === start.y ? ''
    : (xy.x + xy.y) % 2 ? 'In-game X + Y is always even. Check the numbers.'
    : t.col < 0 || t.row < 0 || t.col >= hive.cols || t.row >= hive.rows ? 'That spot is off the map.' : '';
  const typed = !xyProblem && (xy.x !== start.x || xy.y !== start.y);
  const col = typed ? t.col : startCol;
  const row = typed ? t.row : startRow;
  const [kind, setKind] = useState<PieceKind>(existing?.kind ?? 'member');
  useEffect(() => { onSizeChange(KIND_SIZE[kind]); }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  const [name, setName] = useState(existing?.name ?? '');
  const [color, setColor] = useState<HiveColor | undefined>(existing ? existing.color : MEMBER_COLOR);
  const c = coordsOf(hive, col, row);
  const sz = KIND_SIZE[kind];
  const moved = !!existing && (col !== existing.col || row !== existing.row);
  const blockedByForest = (!existing || moved) && (inForest(hive, Math.min(col, hive.cols - sz), Math.min(row, hive.rows - sz), sz) || inLandform(hive, Math.min(col, hive.cols - sz), Math.min(row, hive.rows - sz), sz));
  const blockedByTerrain = (!existing || moved) && !blockedByForest && inTerrain(hive, Math.min(col, hive.cols - sz), Math.min(row, hive.rows - sz), sz);
  const suggestions = waiting.filter((m) => !name || m.toLowerCase().includes(name.toLowerCase())).slice(0, 12);

  const save = () => {
    const size = KIND_SIZE[kind];
    // New pieces near the bottom/right edge are nudged inside the plan.
    const pc = existing && !moved ? col : Math.min(col, hive.cols - size);
    const pr = existing && !moved ? row : Math.min(row, hive.rows - size);
    if (xyProblem) { Alert.alert('Check the coordinates', xyProblem); return; }
    if (kind === 'member' && !name.trim()) { Alert.alert('Add a name', 'Type the member name or pick one from your list.'); return; }
    if (!canPlace(hive, pc, pr, size, existing?.id)) { Alert.alert('No room here', inForest(hive, pc, pr, size) || inLandform(hive, pc, pr, size) ? 'Nothing can be built in the forest, on a lake or on a mountain. Pick a spot on the grass.' : inTerrain(hive, pc, pr, size) ? 'Part of this spot is terrain nobody can move to. Pick open ground.' : `A ${KIND_LABELS[kind].toLowerCase()} needs ${size}×${size} free tiles. Move or clear what is in the way.`); return; }
    if (kind === 'outpost' && existing?.kind !== 'outpost' && outpostCount(hive) >= MAX_OUTPOSTS) { Alert.alert('Outpost limit', `An alliance can have at most ${MAX_OUTPOSTS} outposts. Move or remove one first.`); return; }
    const next = putPiece(hive, { id: existing?.id, kind, col: pc, row: pr, name, color });
    if (next) onSave(next);
  };

  return (
    <BottomSheet visible onClose={onClose} title={existing ? (existing.kind === 'member' ? existing.name ?? 'Castle' : KIND_LABELS[existing.kind]) : 'Place on the map'} subtitle={`X:${c.x} Y:${c.y}${hive.ref.x || hive.ref.y ? ` · ${zoneOf(c.x, c.y)}` : ''}`}>
      {blockedByForest ? <Text style={[type.body, { color: palette.danger, marginBottom: space.sm }]}>Nothing can be built in the forest, on a lake or on a mountain: tap a spot on the grass instead.</Text> : null}
      {blockedByTerrain ? <Text style={[type.body, { color: palette.danger, marginBottom: space.sm }]}>A {KIND_LABELS[kind].toLowerCase()} here would cover terrain nobody can move to. Pick open ground, or a smaller piece.</Text> : null}
      <Text style={type.caption}>{existing ? 'Move to X:Y (top-left tile)' : 'Place at X:Y (top-left tile)'}</Text>
      <Row>
        <NumberField label="X" value={xy.x} onChange={(x) => setXY((v) => ({ ...v, x: x || 0 }))} min={MAP_X.min} max={MAP_X.max} />
        <NumberField label="Y" value={xy.y} onChange={(y) => setXY((v) => ({ ...v, y: y || 0 }))} min={MAP_Y.min} max={MAP_Y.max} />
      </Row>
      {xyProblem ? <Text style={[type.caption, { color: palette.danger, marginTop: 4 }]}>{xyProblem}</Text> : null}
      <ChipRow>{KINDS.map((k) => <Chip key={k} label={`${KIND_LABELS[k]} (${KIND_SIZE[k]}×${KIND_SIZE[k]})`} active={kind === k} onPress={() => setKind(k)} />)}</ChipRow>
      {kind === 'member' ? (
        <>
          <Field label="Member name" value={name} onChangeText={setName} autoCapitalize="none" placeholder="Type or pick below" />
          {suggestions.length ? (
            <>
              <Text style={[type.caption, { marginTop: space.sm }]}>Not placed yet</Text>
              <ChipRow>{suggestions.map((m) => <Chip key={m} label={m} onPress={() => setName(m)} />)}</ChipRow>
            </>
          ) : null}
        </>
      ) : null}
      <Text style={[type.caption, { marginTop: space.md }]}>Colour (optional)</Text>
      <Row style={{ marginTop: 6, flexWrap: 'wrap' }} gap={6}>
        <Pressable onPress={() => setColor(undefined)} style={[st.swatch, !color && st.swatchOn]}><Text style={type.caption}>None</Text></Pressable>
        {HIVE_COLORS.map((k) => (
          <Pressable key={k} onPress={() => { haptic(); setColor(k); }} style={[st.swatch, color === k && st.swatchOn]} accessibilityLabel={hive.legend[k]}>
            <View style={[st.dot, { backgroundColor: HIVE_COLOR_HEX[k] }]} />
            <Text style={type.caption}>{hive.legend[k]}</Text>
          </Pressable>
        ))}
      </Row>
      <Row style={{ marginTop: space.md }}>
        {existing ? <View style={{ flex: 1 }}><Button variant="secondary" icon={Trash} label="Remove" onPress={() => onSave(removePiece(hive, existing.id))} /></View> : null}
        <View style={{ flex: 1 }}><Button label={existing ? 'Save' : 'Place'} onPress={save} disabled={blockedByForest || blockedByTerrain || !!xyProblem} /></View>
      </Row>
      {existing ? (
        <View style={{ marginTop: space.sm, gap: 4 }}>
          <Button compact variant="ghost" icon={Move} label="Move" onPress={() => onMove(existing)} />
        </View>
      ) : null}
    </BottomSheet>
  );
}

function MembersSheet({ open, hive, onClose, onSave, onTemplate, onFill }: { open: boolean; hive: Hive; onClose: () => void; onSave: (h: Hive) => void; onTemplate: (h: Hive) => void; onFill: (h: Hive) => void }) {
  const relocated = useAppStore((st) => st.relocated);
  const toggleRelocated = useAppStore((st) => st.toggleRelocated);
  const snapRef = useRef<HiveSnapshotHandle>(null);
  const names = hive.members.join('\n');
  const [base, setBase] = useState(names);
  const [text, setText] = useState(names);
  // The list changed elsewhere (a linked device, Undo): show the new one, unless something is being typed here.
  if (names !== base) { setBase(names); if (text === base) setText(names); }
  const waiting = unplaced(hive);
  return (
    <BottomSheet visible={open} onClose={onClose} title="Alliance members" subtitle={`${hive.members.length} listed · ${waiting.length} not placed yet`}>
      <Text style={type.caption}>Paste your member list, one name per line (or separated by commas). Placed names drop off the "not placed" list.</Text>
      <TextInput value={text} onChangeText={setText} multiline placeholder={'Crisa\nSemiX\n~-Ice-~'} placeholderTextColor={palette.textMuted} style={[type.body, st.textarea]} autoCapitalize="none" />
      <Button label="Save list" onPress={() => { const over = namesOverLimit(text); const members = parseMembers(text); setText(members.join('\n')); onSave({ ...hive, members }); onClose(); if (over) Alert.alert('List shortened', `A list holds at most ${MAX_LIST_NAMES} names. The last ${over} ${over === 1 ? 'name was' : 'names were'} left out.`); }} />
      {hive.members.length > MAX_MEMBERS ? <Text style={[type.caption, { color: palette.warning, marginTop: 4 }]}>Alliances hold at most {MAX_MEMBERS} members, so only the first {MAX_MEMBERS} names are laid out.</Text> : null}
      <SectionHeader title="How list order works" subtitle="Strongest at the top" />
      <Text style={type.caption}>Put your strongest players at the top of the list. When the planner lays out castles, the first names go right beside the gate and the rest follow ring by ring outwards, so weaker players and farms end up at the back. Castles are kept inside outpost territory (the green lines) and castles are packed right up against the fort, with one row of castles between the fort and the gate. Move anyone afterwards by tapping their castle.</Text>
      <Text style={[type.caption, { marginTop: 4 }]}>To choose where the hive goes, use the dashed-box button on the map. Castles past the end of your list are named "Spot 1", "Spot 2" and so on: rename them by tapping, or add names to the list and use Fill spots.</Text>
      <Row style={{ marginTop: space.sm }}>
        <View style={{ flex: 1 }}><Button label="Build a full hive" variant="secondary" onPress={() => onTemplate({ ...hive, members: parseMembers(text) })} /></View>
        <View style={{ flex: 1 }}><Button label="Fill spots" variant="secondary" onPress={() => onFill({ ...hive, members: parseMembers(text) })} /></View>
      </Row>
      {waiting.length ? <Text style={[type.caption, { marginTop: space.md }]}>Not placed: {waiting.join(', ')}</Text> : null}
      <SectionHeader title="Tell members where to go" subtitle="Tap a row to copy its X:Y" />
      {(() => {
        const rows = relocationRows(hive);
        if (!rows.length) return <Text style={type.caption}>Place castles on the map first.</Text>;
        const copy = (t: string, what: string) => { Clipboard.setStringAsync(t).then(() => Alert.alert('Copied', what)).catch(() => undefined); };
        const text = relocationText(hive);
        return (
          <>
            <Row style={{ flexWrap: 'wrap' }}>
              <View style={{ flex: 1, minWidth: 140 }}><Button icon={Copy} variant="secondary" label="Copy instructions" onPress={() => copy(text, 'Paste it into alliance chat or Discord.')} /></View>
              <View style={{ flex: 1, minWidth: 140 }}><Button icon={Share2} variant="secondary" label="Share" onPress={() => { void shareText(text, 'The instructions are'); }} /></View>
            </Row>
            <Row style={{ flexWrap: 'wrap', marginTop: space.sm }}>
                {Platform.OS === 'web' ? <View style={{ flex: 1, minWidth: 140 }}><Button variant="secondary" label="Print list" onPress={() => { if (!printRelocation(text)) Alert.alert('Could not print', 'Allow pop-ups for this site and try again.'); }} /></View> : null}
                <View style={{ flex: 1, minWidth: 140 }}><Button icon={Download} variant="secondary" label={Platform.OS === 'web' ? "Save map image" : "Share map image"} onPress={async () => { if (!(Platform.OS === 'web' ? await downloadHiveImage(hive) : await snapRef.current?.share())) Alert.alert('Unable to create map image', 'Your hive plan has not been changed. Try again, or use the relocation list instead.'); }} /></View>
            </Row>
            {Platform.OS !== 'web' ? <HiveSnapshot ref={snapRef} hive={hive} /> : null}
            <Text style={[type.caption, { marginTop: space.xs }]}>Anyone can view the plan without changing yours: share the plan code and they import it as their own copy.</Text>
            {(() => {
              const keyOf = (r: (typeof rows)[number]) => `${r.name}@${r.x}:${r.y}`;
              const done = new Set((relocated[hive.id] ?? []).filter((k) => rows.some((r) => keyOf(r) === k)));
              const left = rows.filter((r) => !done.has(keyOf(r)));
              return (
                <>
                  <Row style={{ justifyContent: 'space-between', marginTop: space.sm }}>
                    <Text style={type.heading}>Relocation checklist</Text>
                    <Text style={[type.numberSmall, { color: palette.success }]}>{done.size}/{rows.length}</Text>
                  </Row>
                  <Text style={type.caption}>Tick each castle once it has moved. Ticks sync with your linked devices; tap a row to copy its coordinates.</Text>
                  {rows.map((r, i) => {
                    const k = keyOf(r); const on = done.has(k);
                    return (
                      <View key={`${r.name}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: palette.border }}>
                        <Pressable onPress={() => { haptic(); toggleRelocated(hive.id, k); }} accessibilityRole="checkbox" accessibilityState={{ checked: on }} hitSlop={8}
                          style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? palette.success : palette.textMuted, backgroundColor: on ? palette.success : 'transparent' }} />
                        <Pressable onPress={() => copy(`X:${r.x} Y:${r.y}`, `${r.name}: X:${r.x} Y:${r.y}`)} accessibilityRole="button" style={{ flex: 1, flexDirection: 'row' }}>
                          <Text style={[type.body, { flex: 1, opacity: on ? 0.55 : 1 }]} numberOfLines={1}>{r.name}</Text>
                          <Text style={[type.caption, { color: on ? palette.success : palette.gold, marginRight: space.sm }]}>{on ? 'Moved' : 'Waiting'}</Text>
                          <Text style={type.numberSmall}>{`X:${r.x} Y:${r.y}`}</Text>
                        </Pressable>
                      </View>
                    );
                  })}
                  <Row style={{ flexWrap: 'wrap', marginTop: space.sm }}>
                    <View style={{ flex: 1, minWidth: 140 }}><Button variant="secondary" icon={Copy} label="Copy outstanding" onPress={() => copy(left.map((r) => `${r.name}: X:${r.x} Y:${r.y}`).join('\n') || 'Everyone has moved.', `${left.length} still to move.`)} /></View>
                    {done.size ? <View style={{ flex: 1, minWidth: 140 }}><Button variant="ghost" label="Clear ticks" onPress={() => toggleRelocated(hive.id, null)} /></View> : null}
                  </Row>
                </>
              );
            })()}
          </>
        );
      })()}
    </BottomSheet>
  );
}

function SettingsSheet({ open, hive, onClose, onSave, onDelete, onImport, onGoTo }: { open: boolean; hive: Hive; onClose: () => void; onSave: (h: Hive) => void; onDelete: () => void; onImport: () => void; onGoTo: (x: number, y: number) => void }) {
  const set = (patch: Partial<Hive>) => onSave({ ...hive, ...patch });
  const [go, setGo] = useState({ x: CENTER.x, y: CENTER.y + 2 * (ZONE.forest.to + 6) });
  return (
    <BottomSheet visible={open} onClose={onClose} title="Plan settings">
      <View style={{ flex: 1, gap: 4 }}><Text style={type.caption}>Plan name</Text><NameBox value={hive.name} onChange={(name) => set({ name })} max={40} label="Plan name" /></View>
      <SectionHeader title="Go to X:Y" subtitle="Jump the map to a spot from the game" />
      <Row>
        <NumberField label={`X (${MAP_X.min}–${MAP_X.max})`} value={go.x} onChange={(x) => setGo((g) => ({ ...g, x: x || 0 }))} min={MAP_X.min} max={MAP_X.max} />
        <NumberField label={`Y (${MAP_Y.min}–${MAP_Y.max})`} value={go.y} onChange={(y) => setGo((g) => ({ ...g, y: y || 0 }))} min={MAP_Y.min} max={MAP_Y.max} />
      </Row>
      <View style={{ marginTop: space.sm }}><Button label="Go there" onPress={() => onGoTo(go.x, go.y)} /></View>
      <Text style={[type.caption, { marginTop: 4 }]}>The planner is the whole map: every tile already has its in-game X:Y, so build where your hive really is.</Text>
      <RealmOverview hive={hive} />
      <Text style={[type.caption, { marginTop: 4 }]}>Map: X {MAP_X.min}–{MAP_X.max}, Y {MAP_Y.min}–{MAP_Y.max}. In-game X + Y is always even. Forest ring within about 40 of the Hall of Might. Landmarks: {LANDMARKS.map((l) => `${l.name} ${l.x}:${l.y}`).join(' · ')}.</Text>
      <Row style={{ marginTop: space.sm, justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={type.body}>Y goes up as you move down the plan</Text>
          <Text style={type.caption}>Check two castles in-game: if the lower one has the bigger Y, leave this on.</Text>
        </View>
        <Switch accessibilityLabel="Y goes up as you move down the plan" value={hive.yDown} onValueChange={(yDown) => set({ yDown })} trackColor={{ true: palette.cyan, false: palette.border }} thumbColor={palette.text} />
      </Row>
      <Row style={{ marginTop: space.sm }}>
        <NumberField label="Outpost territory (tiles wide)" min={2} max={40} value={hive.outpostTiles ?? DEFAULT_OUTPOST_TILES} onChange={(n) => set({ outpostTiles: Math.max(2, Math.min(40, n || DEFAULT_OUTPOST_TILES)) })} />
      </Row>
      <SectionHeader title="Colour meanings" subtitle="Rename to match your alliance" />
      {HIVE_COLORS.map((k) => (
        <Row key={k} style={{ marginBottom: 6, alignItems: 'center' }}>
          <View style={[st.dot, { backgroundColor: HIVE_COLOR_HEX[k], width: 14, height: 14 }]} />
          <NameBox value={hive.legend[k]} onChange={(v) => set({ legend: { ...hive.legend, [k]: v } })} max={24} label={`Meaning of ${k}`} />
        </Row>
      ))}
      <View style={{ marginTop: space.lg, gap: space.sm }}>
        <Button icon={Copy} variant="secondary" label="Share plan code" onPress={() => { void shareText(exportCode(hive), 'The plan code is'); }} />
        <Button icon={Download} variant="secondary" label="Import a shared plan" onPress={onImport} />
        <Button icon={Trash} variant="ghost" label="Delete this plan" onPress={onDelete} />
      </View>
    </BottomSheet>
  );
}

/** Name box: saves as you type but keeps showing exactly what was typed, so spaces and an empty box are fine. */
function NameBox({ value, onChange, max, label }: { value: string; onChange: (v: string) => void; max: number; label: string }) {
  const [text, setText] = useState<string | null>(null);
  return <TextInput value={text ?? value} onChangeText={(v) => { const t = v.slice(0, max); setText(t); onChange(t); }} onBlur={() => setText(null)} accessibilityLabel={label} style={[type.body, st.legendInput]} />;
}

function ImportSheet({ open, onClose, onImport }: { open: boolean; onClose: () => void; onImport: (h: Hive) => void }) {
  const [text, setText] = useState('');
  return (
    <BottomSheet visible={open} onClose={onClose} title="Import a hive plan" subtitle="Paste the code someone shared (starts with FCHIVE)">
      <TextInput value={text} onChangeText={setText} multiline placeholder="FCHIVE2:{...}" placeholderTextColor={palette.textMuted} style={[type.body, st.textarea]} autoCapitalize="none" autoCorrect={false} />
      <Button icon={Download} label="Import" onPress={() => {
        try { onImport(importCode(text, newId())); setText(''); onClose(); }
        catch (e) { Alert.alert('Could not import', e instanceof Error ? e.message : String(e)); }
      }} />
    </BottomSheet>
  );
}

const st = StyleSheet.create({
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, paddingHorizontal: space.sm },
  piece: { position: 'absolute', borderWidth: 1, borderRadius: 3, alignItems: 'center', justifyContent: 'center', padding: 2 },
  pieceText: { fontWeight: '600', textAlign: 'center' },
  pieceXY: { fontSize: 8, marginTop: 1 },
  plate: { color: '#F8FAFC', backgroundColor: 'rgba(15,23,42,0.72)', paddingHorizontal: 4, borderRadius: 3, overflow: 'hidden' },
  ruler: { position: 'absolute', fontSize: 9, textAlign: 'center' },
  banner: { alignItems: 'center', gap: 8, borderWidth: 1, borderColor: palette.goldLine, borderRadius: radius.md, padding: space.sm, backgroundColor: palette.surface },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, paddingHorizontal: 10, paddingVertical: 9 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  swatch: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 6, borderRadius: radius.sm, borderWidth: 1, borderColor: palette.border },
  swatchOn: { borderColor: palette.cyan, backgroundColor: palette.cyanDim },
  otherInput: { borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: space.sm, marginTop: 4, color: palette.text },
  textarea: { minHeight: 140, borderWidth: 1, borderColor: palette.border, borderRadius: radius.md, padding: space.sm, marginVertical: space.sm, textAlignVertical: 'top' },
  legendInput: { flex: 1, borderWidth: 1, borderColor: palette.border, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: 6 },
});

/** Whole realm at a glance: forest ring, Hall of Might island and where this plan sits. */
function RealmOverview({ hive }: { hive: Hive }) {
  // Same angle as the game screen: X across, Y at half scale.
  const k = 0.55; // px per X step
  const W = MAP_X.max * k, H = (MAP_Y.max * k) / 2;
  const P = (x: number, y: number) => `${x * k},${(y * k) / 2}`;
  const dia = (r: number) => [P(CENTER.x, CENTER.y - r), P(CENTER.x + r, CENTER.y), P(CENTER.x, CENTER.y + r), P(CENTER.x - r, CENTER.y)].join(' ');
  // The hive: the area its pieces cover.
  const set = hive.pieces.length > 0;
  const c0 = set ? Math.min(...hive.pieces.map((p) => p.col)) : 0, r0 = set ? Math.min(...hive.pieces.map((p) => p.row)) : 0;
  const c1 = set ? Math.max(...hive.pieces.map((p) => p.col + p.size)) : 0, r1 = set ? Math.max(...hive.pieces.map((p) => p.row + p.size)) : 0;
  const cs = [coordsOf(hive, c0, r0), coordsOf(hive, c1, r0), coordsOf(hive, c1, r1), coordsOf(hive, c0, r1)];
  const x0 = Math.min(...cs.map((c) => c.x)), x1 = Math.max(...cs.map((c) => c.x)), y0 = Math.min(...cs.map((c) => c.y)), y1 = Math.max(...cs.map((c) => c.y));
  return (
    <View style={{ marginTop: space.sm, alignItems: 'center' }}>
      <Svg width={W} height={H} style={{ backgroundColor: BLANK, borderRadius: 4 }}>
        <Polygon points={dia(ZONE_R.forest + GRASS_R)} fill={MAP.light.bg} />
        <Rect x={0.5} y={0.5} width={W - 1} height={H - 1} fill="none" stroke="#94A3B8" />
        <Polygon points={dia(ZONE_R.forest)} fill={FOREST} fillOpacity={0.85} stroke={FOREST} />
        <Polygon points={dia(ZONE_R.hall)} fill={HALL} fillOpacity={0.85} stroke={HALL} />
        {LANDFORMS.map((l) => <Polygon key={`${l.u0}:${l.v0}`} fill={l.kind === 'lake' ? HALL : TERRAIN} points={([[l.u0, l.v0, 0, -1], [l.u1, l.v0, 1, 0], [l.u1, l.v1, 0, 1], [l.u0, l.v1, -1, 0]] as const).map(([u, v, x, y]) => P(CENTER.x + u - v + x, CENTER.y + u + v + y)).join(' ')} />)}
        <Circle cx={CENTER.x * k} cy={CENTER.y * k} r={2} fill="#0F172A" />
        {set ? <Polygon points={cs.map((c) => P(c.x, c.y)).join(' ')} fill="#F59E0B" stroke="#B45309" strokeWidth={1.5} /> : null}
      </Svg>
      <Text style={[type.caption, { marginTop: 4, textAlign: 'center' }]}>
        Whole realm (X 1–{MAP_X.max}, Y 1–{MAP_Y.max}, top is Y 1, drawn at the game's angle). Grass: from the forest's edge out 400 on every side. Dark green: forest. Blue: water. Grey: mountains. {set ? `Orange: your hive (X ${x0}–${x1}, Y ${y0}–${y1}).` : 'Your hive shows in orange once you place something.'}
      </Text>
    </View>
  );
}

/** Desktop: members beside the map. Waiting names and pieces to place, and every placed castle's X:Y (click to jump there). */
function DesktopMembersPanel({ hive, waiting, onGoTo, onPlace, onOpenMembers, q, setQ }: { hive: Hive; waiting: string[]; onGoTo: (x: number, y: number) => void; onPlace: (p: HivePiece) => void; onOpenMembers: () => void; q: string; setQ: (v: string) => void }) {
  const rows = relocationRows(hive).filter((r) => !q.trim() || r.name.toLowerCase().includes(q.trim().toLowerCase()));
  const placed = hive.pieces.filter((p) => p.kind === 'member').length;
  return (
    <View style={{ width: 300, borderLeftWidth: 1, borderLeftColor: palette.border, backgroundColor: '#0A1020' }}>
      <ScrollView contentContainerStyle={{ padding: space.md, gap: space.sm }}>
        <Text style={[type.heading, { color: palette.gold }]}>Alliance members</Text>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={[type.body, { color: palette.success }]}>{`${placed} placed`}</Text>
          <Text style={[type.body, { color: waiting.length ? palette.gold : palette.textMuted }]}>{`${waiting.length} not placed`}</Text>
        </Row>
        <Button compact variant="secondary" label="Member list and instructions" onPress={onOpenMembers} />
        {hive.stray?.length ? (
          <View style={{ gap: 4 }}>
            <Text style={type.caption}>Need a new spot</Text>
            {hive.stray.map((p) => (
              <Row key={p.id} style={{ justifyContent: 'space-between' }}>
                <Text style={[type.bodySecondary, { flex: 1 }]} numberOfLines={1}>{p.kind === 'member' ? p.name : KIND_LABELS[p.kind]}</Text>
                <Button compact variant="secondary" label="Place" onPress={() => onPlace(p)} />
              </Row>
            ))}
          </View>
        ) : null}
        {waiting.length ? <Text style={type.caption} numberOfLines={6}>{`Not placed: ${waiting.join(', ')}. Click an empty tile to add one.`}</Text> : null}
        <TextInput value={q} onChangeText={setQ} placeholder="Find a member" placeholderTextColor={palette.textMuted} style={[type.body, st.search, { paddingVertical: 8 }]} autoCapitalize="none" />
        {rows.map((r, i) => (
          <Pressable key={`${r.name}-${i}`} onPress={() => onGoTo(r.x, r.y)} accessibilityRole="button" accessibilityLabel={`Show ${r.name} on the map`}
            style={({ hovered }: { hovered?: boolean }) => ({ flexDirection: 'row', paddingVertical: 6, paddingHorizontal: 4, borderRadius: 6, backgroundColor: hovered ? 'rgba(248,250,252,0.06)' : 'transparent' })}>
            <Text style={[type.body, { flex: 1 }]} numberOfLines={1}>{r.name}</Text>
            <Text style={type.numberSmall}>{`${r.x}:${r.y}`}</Text>
          </Pressable>
        ))}
        <Text style={[type.caption, { marginTop: space.sm }]}>Drag the map to move around · scroll to zoom · click a castle or empty tile to edit · after clicking the map: Ctrl+Z undo, + / − zoom · Esc cancels</Text>
      </ScrollView>
    </View>
  );
}
