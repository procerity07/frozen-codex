/**
 * Reading equipment levels from Lord Info screenshots.
 * Positions are measured between two steady anchors on the screen: the "LORD INFO" title (top) and the
 * GEAR / RUNE / TOTEM / HOLYSTONE tab row (bottom), so phones with other screen shapes still line up.
 * x is a share of the screenshot width; t is 0 at the title and 1 at the tab row. Checked against genuine
 * 1080×2340 screenshots of Gear, Rune set 1, Totem I and Holystone I (December 2026).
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
  holystone: [{ x: 0.18, t: 0.404 }, { x: 0.43, t: 0.439 }, { x: 0.675, t: 0.404 }],
};

/** Size of the box read around each label, as a share of the screenshot width. */
const BOX_W = 0.15;
const BOX_H = 0.065;

export interface Word { text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }
export interface Anchors { titleY: number; tabsY: number; /** One anchor was worked out from the other. */ derived?: boolean }
export interface Rect { x: number; y: number; w: number; h: number }

const cy = (w: Word) => (w.bbox.y0 + w.bbox.y1) / 2;

/**
 * Distance from the title to the tab row, in screenshot widths. Measured on genuine Lord Info screenshots
 * (923×2000 and 1080×2340: 1.361 and 1.360); the game scales its layout with the screen width.
 */
export const SPAN_PER_WIDTH = 1.36;

/** Tab names, tolerant of reader slips seen on real screenshots ("|HOLYSTONE|", "oLvstond]", "coMmBATSET"). */
const TAB_RE = /GEAR|RUNE|TOTEM|HOLYST|L[VY]STON|DRAGON/;
const letters = (t: string) => t.toUpperCase().replace(/[^A-Z]/g, '');

/**
 * Finds the title and the GEAR / RUNE / TOTEM / HOLYSTONE tab row. Either one is enough: the other is worked
 * out from the screen width. Returns null when neither is found.
 */
export function findAnchors(words: Word[], height: number, width?: number): Anchors | null {
  const title = words.find((w) => /^LORD$/i.test(w.text.trim()) && cy(w) < height * 0.2)
    ?? words.find((w) => /LORD/i.test(w.text) && cy(w) < height * 0.2);
  // Main tabs are in capitals; "Training Gear" (a Gear sub-tab, Title Case) sits above them and must not count.
  const tabs = words.filter((w) => TAB_RE.test(letters(w.text)) && !/SET$/.test(letters(w.text)) && !/^[A-Z][a-z]+$/.test(w.text.trim()) && cy(w) > height * 0.4);
  const tabsY = tabs.length ? tabs.map(cy).sort((a, b) => a - b)[Math.floor(tabs.length / 2)]! : null;
  const titleY = title ? cy(title) : null;
  if (titleY !== null && tabsY !== null) {
    // Both found: keep them unless the gap is clearly wrong for this width (a misread word), then trust the tabs.
    // Shorter screens (e.g. 16:9, 587×1047) squeeze the gap to about 1.05 widths, so allow 0.9–1.6.
    if (!width || ((tabsY - titleY) / width > 0.9 && (tabsY - titleY) / width < 1.6)) {
      // The pieces sit centred between title and tabs at a fixed size (in widths): extra height on taller or
      // shorter screens goes to the background. Express that as anchors 1.36 widths apart around the middle.
      if (!width) return { titleY, tabsY, derived: false };
      const mid = (titleY + tabsY) / 2;
      return { titleY: mid - (SPAN_PER_WIDTH / 2) * width, tabsY: mid + (SPAN_PER_WIDTH / 2) * width, derived: false };
    }
    return { titleY: tabsY - SPAN_PER_WIDTH * width, tabsY, derived: true };
  }
  if (!width) return null;
  if (tabsY !== null) return { titleY: tabsY - SPAN_PER_WIDTH * width, tabsY, derived: true };
  if (titleY !== null) return { titleY, tabsY: titleY + SPAN_PER_WIDTH * width, derived: true };
  return null;
}

/**
 * Last resort when no frame text was read (blurred or heavily compressed screenshot) but the image has a phone
 * screen's shape: assume the tab row sits where it does on the screenshots measured (about 0.67–0.69 of the
 * height). The nearby search and the re-fit from certain pieces correct the rest; every value stays "check".
 */
export function assumedAnchors(width: number, height: number): Anchors | null {
  if (height / width < 1.9 || height / width > 2.4) return null;
  const tabsY = height * 0.678;
  return { titleY: tabsY - SPAN_PER_WIDTH * width, tabsY, derived: true };
}

export function slotRects(kind: EquipKind, a: Anchors, width: number): Rect[] {
  const span = a.tabsY - a.titleY;
  return SLOT_SPOTS[kind].map((s) => {
    const y = a.titleY + s.t * span;
    // Tight box around the label only (measured on real screenshots), so the artwork beside it stays out.
    return { x: Math.max(0, (s.x - 0.012) * width), y: y - 0.026 * width, w: 0.105 * width, h: 0.052 * width };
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

// ---------------------------------------------------------------------------------------------
// Confidence-based recognition (replaces the old all-or-nothing "is this Lord Info?" check).
// The title and tab row are helpful anchors but no longer required: a cropped screenshot, a
// stylised title the text reader can't read, or another language can still be read from the
// "+N" labels alone. Nothing here was measured on genuine Totem/Holystone screenshots yet;
// the layout numbers in SLOT_SPOTS are the original estimates and are only used when both
// anchors are found.
// ---------------------------------------------------------------------------------------------

export type ScanCode = 'ok' | 'partial' | 'wrong-category' | 'unreadable' | 'unsupported-layout' | 'no-levels';

export interface ScanDiagnostics {
  kind: EquipKind;
  width: number;
  height: number;
  wordCount: number;
  /** Interface hints found (names only, never the screenshot's text). */
  indicators: string[];
  plusLabels: number;
  /** Title and tab-row heights found (pixels), and where the "+N" labels were seen (pixels). */
  anchorYs?: { titleY: number; tabsY: number; derived: boolean };
  labelSpots?: { x: number; y: number; v: number }[];
  /** Tab-name words found (only the tab names) and their heights. */
  tabSpots?: { t: string; y: number }[];
  method: 'anchors' | 'labels' | 'none';
  layoutGuess: EquipKind | 'three-in-a-row' | 'unknown';
  confidence: number;
  code: ScanCode;
  /** Per-piece reader results (numbers only), filled in by the scanner. */
  pieces?: object[];
}

export interface Recognition {
  code: ScanCode;
  /** 0–1. ≥0.75 high, ≥0.4 partial (review), below that the screenshot is not used. */
  confidence: number;
  method: 'anchors' | 'labels' | 'none';
  /** Boxes for the close-up second read, one per piece (null when that piece wasn't located). */
  rects: (Rect | null)[];
  /** Readings from the whole-screen text (before the close-up read). */
  reads: SlotRead[];
  message: string;
  diag: ScanDiagnostics;
}

const EXPECTED: Record<EquipKind, number> = { gear: 6, rune: 4, totem: 3, holystone: 3 };
const KIND_LABEL: Record<EquipKind, string> = { gear: 'Gear', rune: 'Rune', totem: 'Totem', holystone: 'Holystone' };
/** Piece names as the app lists them (equipFocus PIECES). Used only as weak hints. */
const PIECE_WORDS: Record<EquipKind, RegExp> = {
  gear: /^(weapon|shield|armou?r|helm|ring|boots?)$/i,
  rune: /^(infantry|archer|cavalry)$/i,
  totem: /^(bear|eagle|wolf)$/i,
  holystone: /^(strength|eternal|life)$/i,
};

interface Plus { value: number; x: number; y: number; w: Word }

function plusLabels(words: Word[]): Plus[] {
  return words.flatMap((w) => {
    const t = w.text.trim();
    // A level label is short: "+16", "+ 9". Longer text ("+16% ATK") is a stat line, not a level.
    if (!/^[+#]\s?\S{1,3}$/.test(t)) return [];
    const v = parsePlus(t);
    return v === null ? [] : [{ value: v, x: (w.bbox.x0 + w.bbox.x1) / 2, y: cy(w), w }];
  });
}

/** Finds the biggest group of labels sharing (roughly) one row. */
function bestRow(ps: Plus[], tol: number): Plus[] {
  let best: Plus[] = [];
  for (const p of ps) {
    const row = ps.filter((q) => Math.abs(q.y - p.y) <= tol);
    if (row.length > best.length) best = row;
  }
  return [...best].sort((a, b) => a.x - b.x);
}

function guessLayout(ps: Plus[], width: number): ScanDiagnostics['layoutGuess'] {
  const left = ps.filter((p) => p.x < width * 0.3); const right = ps.filter((p) => p.x > width * 0.7);
  if (left.length >= 2 && right.length >= 2 && left.length + right.length >= ps.length - 1) return 'gear';
  const row = bestRow(ps, width * 0.06);
  if (row.length >= 4) return 'rune';
  if (row.length === 3) return 'three-in-a-row';
  return 'unknown';
}

/** Labels that sit in the column of one of this kind's pieces: [spot index, label]. */
function spotLabels(kind: EquipKind, ps: Plus[], width: number, a?: Anchors): [number, Plus][] {
  return ps.flatMap((p) => {
    // Gear has three pieces per column: pick the one nearest in height (using the anchors found so far).
    const cand = SLOT_SPOTS[kind].map((s, i) => ({ s, i })).filter(({ s }) => Math.abs(p.w.bbox.x0 - s.x * width) < 0.05 * width);
    if (!cand.length) return [];
    const dy = (s: SlotSpot) => (a ? Math.abs(a.titleY + s.t * (a.tabsY - a.titleY) - p.y) : 0);
    const best = cand.sort((x, y) => dy(x.s) - dy(y.s))[0]!;
    // Too far from every piece of that column: not one of this kind's labels.
    if (a && dy(best.s) > 0.12 * width) return [];
    return [[best.i, p] as [number, Plus]];
  });
}

/**
 * The title-to-tabs gap differs between phones (1.36 widths on the Android screenshots measured, 1.24 on an
 * iPhone 1179×2556). When "+N" labels are read in a piece's column, they show where the title must be: use them.
 */
function fitAnchors(kind: EquipKind, a: Anchors, ps: Plus[], width: number): Anchors {
  const implied = spotLabels(kind, ps, width, a).map(([i, p]) => { const t = SLOT_SPOTS[kind][i]!.t; return (p.y - t * a.tabsY) / (1 - t); })
    .filter((y) => Math.abs(y - a.titleY) < 0.25 * width).sort((x, y) => x - y);
  if (!implied.length) return a;
  return { titleY: implied[Math.floor(implied.length / 2)]!, tabsY: a.tabsY, derived: a.derived };
}

const rectAround = (p: Plus, width: number): Rect => ({ x: Math.max(0, p.w.bbox.x0 - 0.02 * width), y: p.y - (BOX_H / 2) * width, w: BOX_W * width, h: BOX_H * width });

/** Places labels into piece order without the anchors (gear: two columns; others: one row, left to right). */
function placeByLabels(kind: EquipKind, ps: Plus[], width: number): (Plus | null)[] {
  const n = EXPECTED[kind];
  if (kind === 'gear') {
    const col = (f: (p: Plus) => boolean) => ps.filter(f).sort((a, b) => a.y - b.y).slice(0, 3);
    const l = col((p) => p.x < width / 2); const r = col((p) => p.x >= width / 2);
    // Only trust a column order when the column is complete; otherwise we can't tell which piece is missing.
    const fill = (c: Plus[]) => (c.length === 3 ? c : [null, null, null]);
    return [...fill(l), ...fill(r)];
  }
  const row = bestRow(ps, width * 0.06);
  if (row.length === n) return row;
  // Runes sit on a slight arc: the outer two are a little higher than the middle two.
  if (kind === 'rune') { const wide = bestRow(ps, width * 0.09); if (wide.length === n) return wide; }
  return Array(n).fill(null);
}

/**
 * Decides how sure we are that the screenshot shows the chosen equipment tab, and locates each piece.
 * `kind` (the step the player picked) is a hint, not taken on trust: a clearly different layout is reported.
 */
export function recognise(kind: EquipKind, words: Word[], width: number, height: number): Recognition {
  const indicators: string[] = [];
  const found = findAnchors(words, height, width);
  const hasTitle = words.some((w) => /^LORD$|LORD\s*INFO/i.test(w.text.trim()));
  const tabWords = words.filter((w) => TAB_RE.test(letters(w.text)) && !/SET$/.test(letters(w.text)));
  if (hasTitle) indicators.push('title');
  if (tabWords.length) indicators.push('tab-row');
  if (found) indicators.push('anchors');
  const pieceHits = (Object.keys(PIECE_WORDS) as EquipKind[]).map((k) => ({ k, n: words.filter((w) => PIECE_WORDS[k].test(w.text.trim())).length }));
  for (const h of pieceHits) if (h.n) indicators.push(`${h.k}-names:${h.n}`);
  const ps = plusLabels(words);
  // Only for a Lord Info screen (its name was read somewhere) whose frame text was not.
  const guessed = !found && hasTitle ? assumedAnchors(width, height) : null;
  const anchors = found ? fitAnchors(kind, found, ps, width) : guessed;
  if (guessed) indicators.push('assumed-frame');
  const layoutGuess = guessLayout(ps, width);
  const n = EXPECTED[kind];

  const finish = (code: ScanCode, confidence: number, method: Recognition['method'], rects: (Rect | null)[], reads: SlotRead[], message: string): Recognition => ({
    code, confidence: Math.round(confidence * 100) / 100, method, rects, reads, message,
    diag: { kind, width, height, wordCount: words.length, indicators, plusLabels: ps.length, anchorYs: anchors ? { titleY: Math.round(anchors.titleY), tabsY: Math.round(anchors.tabsY), derived: !!anchors.derived } : undefined, tabSpots: tabWords.map((w) => ({ t: letters(w.text), y: Math.round(cy(w)) })), labelSpots: ps.map((p) => ({ x: Math.round(p.w.bbox.x0), y: Math.round(p.y), v: p.value })), method, layoutGuess, confidence: Math.round(confidence * 100) / 100, code },
  });

  if (!words.length) return finish('unreadable', 0, 'none', Array(n).fill(null), Array(n).fill({ value: null, sure: false }),
    'No text could be read from this image. It may be too small, blurred or heavily compressed. Try a fresh full-size screenshot (not a photo of the screen).');

  // Contradictions: the layout or the names clearly belong to another tab.
  const other = pieceHits.filter((h) => h.k !== kind && h.n >= 2).sort((a, b) => b.n - a.n)[0];
  const own = pieceHits.find((h) => h.k === kind)!.n;
  const layoutClash = (kind !== 'gear' && layoutGuess === 'gear') || (kind === 'gear' && (layoutGuess === 'rune' || layoutGuess === 'three-in-a-row')) || ((kind === 'totem' || kind === 'holystone') && layoutGuess === 'rune') || (kind === 'rune' && (layoutGuess === 'gear' || layoutGuess === 'three-in-a-row'));
  // Labels standing where this kind's pieces stand outweigh a layout guess (a stray "+N" can fake a 4-in-a-row).
  const ownSpots = anchors ? new Set(spotLabels(kind, ps, width, anchors).filter(([i, p]) => Math.abs(p.y - (anchors.titleY + SLOT_SPOTS[kind][i]!.t * (anchors.tabsY - anchors.titleY))) < 0.04 * width).map(([i]) => i)).size : 0;
  if ((other && own === 0) || (layoutClash && own === 0 && ps.length >= 3 && ownSpots < 2)) {
    const seen = other?.k ?? (layoutGuess === 'gear' || layoutGuess === 'rune' ? layoutGuess : null);
    return finish('wrong-category', 0.1, 'none', Array(n).fill(null), Array(n).fill({ value: null, sure: false }),
      `This looks like ${seen ? `the ${KIND_LABEL[seen]} tab` : 'a different tab'}, not ${KIND_LABEL[kind]}. Open the ${KIND_LABEL[kind].toUpperCase()} tab in Lord Info and try again, or add it to the ${seen ? KIND_LABEL[seen] : 'matching'} step instead.`);
  }

  // 1) Title and/or tab row found: use the measured positions. The whole-screen reader rarely reads the "+N"
  //    labels over the artwork, so the close-up read of each box (withCrops) does most of the work.
  if (anchors) {
    const rects = slotRects(kind, anchors, width);
    const reads = combineReads(rects, words, rects.map(() => null));
    const conf = guessed ? 0.45 : anchors.derived ? 0.65 : 0.85;
    return finish(anchors.derived ? 'partial' : 'ok', conf + (own ? 0.05 : 0), 'anchors', rects, reads,
      anchors.derived ? 'Only part of the screen frame was recognised, so please check each value against your screenshot.' : '');
  }

  // 2) No anchors (cropped, other language, stylised title not read): place the "+N" labels by layout.
  if (!ps.length) {
    const looksLikeGame = hasTitle || tabWords.length > 0 || own > 0;
    return looksLikeGame
      ? finish('no-levels', 0.3, 'none', Array(n).fill(null), Array(n).fill({ value: null, sure: false }),
        `The screen was found but no "+N" levels could be read. Check that ${KIND_LABEL[kind]} pieces are unlocked and fully visible, then try again — or enter the levels by hand.`)
      : finish('unsupported-layout', 0.05, 'none', Array(n).fill(null), Array(n).fill({ value: null, sure: false }),
        `No equipment levels were found. This doesn't look like the ${KIND_LABEL[kind].toUpperCase()} tab of Lord Info. Open that tab and take a screenshot that shows the pieces and their "+N" levels.`);
  }
  const placed = placeByLabels(kind, ps, width);
  const hit = placed.filter(Boolean).length;
  if (!hit) {
    return finish('unsupported-layout', 0.2, 'labels', Array(n).fill(null), Array(n).fill({ value: null, sure: false }),
      `Found ${ps.length} level label${ps.length === 1 ? '' : 's'} but couldn't tell which ${KIND_LABEL[kind]} piece each belongs to (expected ${n}${kind === 'gear' ? ' in two columns' : ' side by side'}). Take the screenshot without cutting off any pieces, or enter the levels by hand.`);
  }
  // Label-only placement is never marked sure: the player reviews every value.
  const conf = 0.4 + (hasTitle ? 0.1 : 0) + (tabWords.length >= 2 ? 0.1 : 0) + (own ? 0.05 : 0);
  return finish('partial', Math.min(0.7, conf), 'labels', placed.map((p) => (p ? rectAround(p, width) : null)), placed.map((p) => ({ value: p ? p.value : null, sure: false })),
    'Read without the usual screen markers (the title or tab row wasn’t found), so please check each value against your screenshot.');
}

/** Merges the close-up reads into a recognition's readings. Agreement makes a value sure only for the anchor method. */
/** `agreed[i]`: two independent readers (text reader + game-font matcher) gave the same value for piece i. */
export function withCrops(rec: Recognition, crops: (string | null)[], agreed: boolean[] = []): SlotRead[] {
  const direct = rec.method === 'anchors' && rec.code === 'ok';
  return rec.reads.map((r, i) => {
    const raw = crops[i]?.trim() ?? '';
    const c = raw ? parsePlus(raw) : null;
    // A close-up that reads exactly "+N" on a fully recognised screen is trusted; anything else is "check".
    const clean = /^\+\s?\d{1,2}$/.test(raw);
    const closeUpSure = rec.method === 'anchors' && clean && (direct || !!agreed[i]);
    // The close-up readers disagreed with each other and with the whole-screen read: the whole-screen "+N" wins.
    if (r.value !== null && c !== null && c !== r.value && agreed[i] === false && !(c >= 10 && String(c).startsWith(String(r.value)))) return { value: r.value, sure: false };
    if (r.value !== null && c !== null) return { value: c, sure: rec.method === 'anchors' && (c === r.value || (clean && !!agreed[i])) };
    if (c !== null) return { value: c, sure: closeUpSure };
    return { value: r.value, sure: false };
  });
}

/** Same values as another step already holds → probably the same screenshot picked twice. */
export function looksDuplicate(values: (number | null)[], others: (number | null)[][]): boolean {
  const known = values.filter((v) => v !== null).length;
  return known >= 2 && others.some((o) => o.length === values.length && o.every((v, i) => v === values[i]));
}

/** Which scanned values would replace a different level the player already has, without being confirmed. */
export function risky(values: (number | null)[], sure: boolean[], existing: (number | undefined)[]): number[] {
  return values.flatMap((v, i) => (v !== null && !sure[i] && existing[i] !== undefined && existing[i] !== v ? [i] : []));
}
