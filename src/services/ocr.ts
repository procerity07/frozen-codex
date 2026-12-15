import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import * as DocumentPicker from 'expo-document-picker';
import type { Hero } from '@/types/game';
import { matchNameWord, parseEnhStrip, parseLevelStrip } from '@/lib/heroScan';
import { readEnhancement, readLevel, readOrangeStars, readPlusNumber, type Bits } from '@/lib/digitMatch';
import { SLOT_SPOTS, parsePlus, recognise, slotRects, withCrops, type EquipKind, type Recognition, type ScanCode, type ScanDiagnostics, type SlotRead } from '@/lib/equipScan';

interface NWord { text: string; x0: number; y0: number; x1: number; y1: number }
interface OcrNative {
  recognizeText(uri: string): Promise<string[]>;
  recognizeLayout?(uri: string): Promise<{ width: number; height: number; words: NWord[]; lines: string[] }>;
  cropBits?(uri: string, x: number, y: number, w: number, h: number, gold: boolean): Promise<{ w: number; h: number; bits: string }>;
  readCrop?(uri: string, x: number, y: number, w: number, h: number, gold: boolean): Promise<string>;
  labelBits?(uri: string, x: number, y: number, w: number, h: number): Promise<{ w: number; h: number; bits: string }>;
  orangeBits?(uri: string, x: number, y: number, w: number, h: number): Promise<{ w: number; h: number; bits: string }>;
  readLabel?(uri: string, x: number, y: number, w: number, h: number): Promise<string>;
}
const native = Platform.OS === 'android' ? requireOptionalNativeModule<OcrNative>('MlTranslate') : null;

interface TWord { text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }
interface TResult { data: { text: string; blocks?: { paragraphs: { lines: { text: string; words: TWord[] }[] }[] }[] | null } }
interface TWorker { recognize(img: string | HTMLCanvasElement, opts?: object, out?: object): Promise<TResult>; setParameters(p: Record<string, string>): Promise<unknown>; terminate(): Promise<unknown> }
declare global { interface Window { Tesseract?: { createWorker(lang: string, oem?: number, opts?: object): Promise<TWorker> } } }

// The text reader (tesseract.js 5.1.1, its engine and the English data) is served from this site (public/ocr),
// not a third-party CDN. Screenshots are read in the browser and never uploaded.
const OCR_BASE = '/ocr';
const TESSERACT_URL = `${OCR_BASE}/tesseract.min.js`;
const TESSERACT_SRI = 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F';
const WORKER_OPTS = { workerPath: `${OCR_BASE}/worker.min.js`, corePath: OCR_BASE, langPath: OCR_BASE, workerBlobURL: false };

function loadTesseract(): Promise<NonNullable<Window['Tesseract']>> {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = TESSERACT_URL;
    s.integrity = TESSERACT_SRI;
    s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('Text reader failed to load')));
    s.onerror = () => reject(new Error('The text reader could not load. Check your connection and try again (it downloads about 7 MB the first time)'));
    document.head.appendChild(s);
  });
}

export const canScan = () => Platform.OS === 'web' || !!native?.recognizeText;

/** Values read from one hero card's own number strip (more reliable than reading the whole screenshot). */
export interface CardRead { heroId: string; enhancement: number | null; level: number | null; stars: number | null; enhSure: boolean; levelSure: boolean }
export interface ScanResult { lines: string[]; cards: CardRead[] }

const loadImage = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not open the screenshot')); i.src = src; });

const isOn = (r: number, g: number, b: number, mode: 'gold' | 'white' | 'orange' | 'label') => (mode === 'label' ? r > 185 && g > 115 && g < 230 && b < 150 && r - b > 85 : mode === 'orange' ? r > 215 && g > 60 && g < 140 && b < 90 : mode === 'gold' ? (r > 170 && g > 130 && b < 150) || (r > 200 && g > 200) : r > 185 && g > 185 && b > 185);

/**
 * Darker screenshots (night mode, lower brightness, some phones' colour handling) push the gold labels below the
 * colour thresholds. Scale the crop so its brightest pixels reach full brightness again (at most ×1.8).
 */
function brighten(d: Uint8ClampedArray) {
  const hist = new Uint32Array(256); const n = d.length / 4;
  for (let i = 0; i < d.length; i += 4) hist[Math.max(d[i]!, d[i + 1]!, d[i + 2]!)]!++;
  let seen = 0; let p = 255; for (; p > 0; p--) { seen += hist[p]!; if (seen >= n * 0.01) break; }
  if (p >= 235 || p < 60) return;
  const k = Math.min(1.8, 250 / p);
  for (let i = 0; i < d.length; i += 4) { d[i] = d[i]! * k; d[i + 1] = d[i + 1]! * k; d[i + 2] = d[i + 2]! * k; }
}

/**
 * Searches around an expected label box with the game-font matcher (cheap) and returns the nearest box where
 * it reads a clean "+N". Phones differ slightly in layout, so the label is not always exactly where expected.
 */
type Box = { x: number; y: number; w: number; h: number };
/** Equipment-label readers, the same steps on the website (canvas + Tesseract) and in the app (ML Kit). */
interface LabelIO { W: number; H: number; bits(r: Box): Promise<Bits>; text(r: Box): Promise<string> }

async function locateLabel(io: LabelIO, b: Box): Promise<Box> {
  const W = io.W; const step = 0.01 * W;
  const offs: [number, number][] = [];
  for (let k = 0; k <= 8; k++) for (const dy of k ? [-k, k] : [0]) for (const dx of [0, -1.5, 1.5]) offs.push([dx * step, dy * step]);
  for (const [dx, dy] of offs) {
    const x = Math.max(0, b.x + dx); const y = Math.max(0, b.y + dy);
    const r = readPlusNumber(await io.bits({ x, y, w: b.w, h: b.h }));
    if (!r.sure || r.value === null) continue;
    // Artwork can look like "+N" at one exact spot; a real label still reads the same a few pixels lower.
    const again = readPlusNumber(await io.bits({ x, y: y + 0.4 * step, w: b.w, h: b.h }));
    if (again.value !== r.value) continue;
    // A two-digit label can be cut short by the tight box ("+10" → "+1"): try a slightly wider box.
    const wide = readPlusNumber(await io.bits({ x, y, w: b.w + 0.035 * W, h: b.h }));
    if (wide.sure && wide.value !== null && wide.value >= 10 && String(wide.value).startsWith(String(r.value))) return { x, y, w: b.w + 0.035 * W, h: b.h };
    return { x, y, w: b.w, h: b.h };
  }
  return b;
}

/** Same crop at full size as on/off pixels, for the digit matcher. */
function cropBits(img: HTMLImageElement, x: number, y: number, w: number, h: number, mode: 'gold' | 'white' | 'orange' | 'label'): Bits {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d')!;
  g.drawImage(img, Math.round(x), Math.round(y), c.width, c.height, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  if (mode === 'label') brighten(d);
  const bits = new Uint8Array(c.width * c.height);
  for (let i = 0; i < bits.length; i++) bits[i] = isOn(d[i * 4]!, d[i * 4 + 1]!, d[i * 4 + 2]!, mode) ? 1 : 0;
  return { w: c.width, h: c.height, bits };
}

/** Crops part of the image, scales it up and keeps only bright text (white or gold), as black on white. */
function cleanCrop(img: HTMLImageElement, x: number, y: number, w: number, h: number, mode: 'gold' | 'white' | 'label'): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * 3)); c.height = Math.max(1, Math.round(h * 3));
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = true;
  g.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height);
  if (mode === 'label') brighten(d.data);
  for (let i = 0; i < d.data.length; i += 4) {
    const r = d.data[i]!; const gg = d.data[i + 1]!; const b = d.data[i + 2]!;
    const v = isOn(r, gg, b, mode) ? 0 : 255;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
  }
  g.putImageData(d, 0, 0);
  return c;
}

interface CardIO {
  bits(x: number, y: number, w: number, h: number, gold: boolean): Promise<Bits>;
  enhText(x: number, y: number, w: number, h: number): Promise<string>;
  levelText(x: number, y: number, w: number, h: number): Promise<string>;
  /** Orange pixels (the 6★/7★ stars). */
  orange?(x: number, y: number, w: number, h: number): Promise<Bits>;
}

/**
 * For each hero name on the screenshot, reads that card's "+N" and "Lv.N" from small crops above the name:
 * 1) digit matching against the game's own font; 2) if unsure, the text reader as backup (agreeing = sure).
 */
async function readCards(words: TWord[], imgW: number, heroes: Pick<Hero, 'id' | 'name'>[], cards: CardRead[], progress: (i: number, n: number) => void, io: CardIO) {
  const named = words.map((w) => ({ w, h: matchNameWord(w.text, heroes) })).filter((x) => x.h && !cards.some((c) => c.heroId === x.h!.id));
  const colW = imgW / 3;
  // Cards in one row share a number row; the bottom edge of the names is the steadiest anchor.
  const rowBottom = (y: number) => { const ys = named.map((n) => n.w.bbox.y1).filter((v) => Math.abs(v - y) < 0.2 * colW).sort((a, b) => a - b); return ys[Math.floor(ys.length / 2)] ?? y; };
  for (const [i, { w, h }] of named.entries()) {
    if (cards.some((c) => c.heroId === h!.id)) continue;
    progress(i + 1, named.length);
    const col = Math.min(2, Math.floor((w.bbox.x0 + w.bbox.x1) / 2 / colW));
    const top = Math.max(0, rowBottom(w.bbox.y1) - 1.135 * colW);
    const h16 = colW * 0.16;
    const ex = col * colW + 0.02 * colW; const lx = col * colW + 0.55 * colW;
    const em = readEnhancement(await io.bits(ex, top, 0.28 * colW, h16, true));
    const lm = readLevel(await io.bits(lx, top, 0.43 * colW, h16, false));
    let enh = em.value; let enhSure = em.sure; let lvl = lm.value; let levelSure = lm.sure;
    // The text reader turns the game's italic "+1" into "7", so its "7 means 1" guess is ignored when the font matcher itself saw a 7.
    if (!enhSure) { const t = parseEnhStrip(await io.enhText(ex, top, 0.28 * colW, h16)); if (t !== null && !(enh === 7 && t === 1)) { enhSure = t === enh; enh = t; } }
    if (!levelSure) { const t = parseLevelStrip(await io.levelText(lx, top, 0.43 * colW, h16)); if (t !== null) { levelSure = t === lvl; lvl = t; } }
    // Stars sit just under the name, centred in the card. The strip is generous because the two text readers (website and app) box the name a little differently; only orange stars count.
    const stars = io.orange ? readOrangeStars(await io.orange(col * colW + 0.15 * colW, Math.max(0, w.bbox.y1 - 0.04 * colW), 0.7 * colW, 0.3 * colW), colW) : null;
    cards.push({ heroId: h!.id, enhancement: enh, level: lvl, stars, enhSure, levelSure });
  }
}

/**
 * Lets the player pick screenshots and reads them on the device.
 * Website: finds hero names first, then reads each card's "+N" and "Lv.N" from its own small, cleaned crop,
 * which ignores the artwork. Slower (a few seconds per hero) but much more accurate.
 */
export async function scanScreenshots(heroes: Pick<Hero, 'id' | 'name'>[], onProgress?: (msg: string) => void): Promise<ScanResult | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'image/*', multiple: true, copyToCacheDirectory: true });
  if (res.canceled || !res.assets.length) return null;
  const lines: string[] = [];
  const cards: CardRead[] = [];
  if (Platform.OS !== 'web') {
    if (!native) throw new Error('Screenshot reading needs the latest app version.');
    if (!native.recognizeLayout || !native.cropBits || !native.readCrop) {
      for (const a of res.assets) lines.push(...(await native.recognizeText(a.uri)));
      return { lines, cards };
    }
    for (const [ai, a] of res.assets.entries()) {
      onProgress?.(`Reading screenshot ${ai + 1} of ${res.assets.length}…`);
      const L = await native.recognizeLayout(a.uri);
      lines.push(...L.lines);
      const words = L.words.map((w) => ({ text: w.text, bbox: { x0: w.x0, y0: w.y0, x1: w.x1, y1: w.y1 } }));
      const r = (n: number) => Math.round(n);
      await readCards(words, L.width, heroes, cards, (i, n) => onProgress?.(`Screenshot ${ai + 1}: reading hero ${i} of ${n}…`), {
        bits: async (x, y, w, h, gold) => { const b = await native.cropBits!(a.uri, r(x), r(y), r(w), r(h), gold); return { w: b.w, h: b.h, bits: Uint8Array.from(b.bits, (c) => (c === '1' ? 1 : 0)) }; },
        enhText: (x, y, w, h) => native.readCrop!(a.uri, r(x), r(y), r(w), r(h), true),
        levelText: (x, y, w, h) => native.readCrop!(a.uri, r(x), r(y), r(w), r(h), false),
        orange: native.orangeBits ? async (x, y, w, h) => { const b = await native.orangeBits!(a.uri, r(x), r(y), r(w), r(h)); return { w: b.w, h: b.h, bits: Uint8Array.from(b.bits, (c) => (c === '1' ? 1 : 0)) }; } : undefined,
      });
    }
    return { lines, cards };
  }
  onProgress?.('Loading the text reader…');
  const T = await loadTesseract();
  const full = await T.createWorker('eng', 1, WORKER_OPTS);
  const plus = await T.createWorker('eng', 1, WORKER_OPTS);
  await plus.setParameters({ tessedit_char_whitelist: '+0123456789', tessedit_pageseg_mode: '7' });
  const lv = await T.createWorker('eng', 1, WORKER_OPTS);
  await lv.setParameters({ tessedit_char_whitelist: 'Lv.0123456789', tessedit_pageseg_mode: '7' });
  try {
    for (const [ai, a] of res.assets.entries()) {
      onProgress?.(`Reading screenshot ${ai + 1} of ${res.assets.length}…`);
      const img = await loadImage(a.uri);
      const r = await full.recognize(img.src, {}, { blocks: true, text: true });
      lines.push(...r.data.text.split('\n'));
      const words = (r.data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
      await readCards(words, img.naturalWidth, heroes, cards, (i, n) => onProgress?.(`Screenshot ${ai + 1}: reading hero ${i} of ${n}…`), {
        bits: async (x, y, w, h, gold) => cropBits(img, x, y, w, h, gold ? 'gold' : 'white'),
        orange: async (x, y, w, h) => cropBits(img, x, y, w, h, 'orange'),
        enhText: async (x, y, w, h) => (await plus.recognize(cleanCrop(img, x, y, w, h, 'gold'))).data.text,
        levelText: async (x, y, w, h) => (await lv.recognize(cleanCrop(img, x, y, w, h, 'white'))).data.text,
      });
    }
  } finally {
    await Promise.all([full.terminate(), plus.terminate(), lv.terminate()]);
  }
  return { lines, cards };
}

/** Reads each piece's "+N" (two readers must agree), searching nearby and refitting the frame when needed. */
async function readPieces(kind: EquipKind, rec: Recognition, io: LabelIO, onProgress?: (msg: string) => void) {
  const crops: (string | null)[] = []; const dbg: object[] = []; const agreed: boolean[] = []; const used: ({ x: number; y: number; w: number; h: number } | null)[] = [];
  const readAt = async (r: Box) => {
    const text = (await io.text(r).catch(() => '')).trim();
    return { text, tv: parsePlus(text), dm: readPlusNumber(await io.bits(r)), at: r };
  };
  if (rec.code === 'ok' || rec.code === 'partial') for (const [i, b] of rec.rects.entries()) { onProgress?.(`Reading piece ${i + 1} of ${rec.rects.length}…`); if (!b) { crops.push(null); continue; }
    // The expected spot first; only when the two readers disagree there, search nearby (layouts vary a little).
    let rd = await readAt(b);
    if (rd.dm.value === null || rd.tv !== rd.dm.value) {
      const moved = await locateLabel(io, b);
      if (moved !== b) { const r2 = await readAt(moved); if (r2.dm.value !== null && r2.tv === r2.dm.value) rd = r2; else if (rd.tv === null && rd.dm.value === null) rd = r2; }
    }
    const { text, tv, dm } = rd; used[i] = rd.at;
    dbg.push({ ocr: tv, font: dm.value, fontSure: dm.sure });
    agreed[i] = dm.value !== null && tv === dm.value;
    // Two independent readers: the text reader and the game-font matcher. Agreement → a clean "+N".
    // A second digit is easily lost ("+10" read as "+1"); the longer reading that starts the same way wins.
    const whole = rec.reads[i]?.value ?? null;
    const extends_ = (v: number | null) => v !== null && v < 10 && dm.value !== null && String(dm.value).startsWith(String(v));
    const longer = dm.value !== null && dm.value >= 10 && (dm.sure ? (tv === null || extends_(tv)) : extends_(tv) || (tv === null && extends_(whole)));
    crops.push(dm.value !== null && tv === dm.value ? `+${dm.value}` : (dm.sure && tv === null) || longer ? `#${dm.value}` : text);
  }
  // Screen frame only partly found: the pieces read with certainty show where the frame really is.
  // Re-read the other pieces at the corrected spots (phones differ in the title-to-tabs gap).
  // Title not read: the tab row alone does not say how tall the layout is (screens of other shapes squeeze it:
  // 1.36 widths on 1080×2340, 1.24 on an iPhone 1179×2556, 1.05 on 1080×1920). Try each and keep the best.
  const fa0 = rec.diag.anchorYs;
  if (fa0?.derived && agreed.filter(Boolean).length < rec.rects.filter(Boolean).length) {
    const W0 = io.W; let bestN = agreed.filter(Boolean).length;
    // Any screen shape: sweep every plausible layout height (0.9–1.6 widths) with the cheap game-font matcher,
    // then read the two best candidates properly. Tablets, foldables and 16:9 phones all land somewhere in here.
    const sweep: { span: number; score: number }[] = [];
    for (let span = 0.9; span <= 1.6001; span += 0.03) {
      const alt = slotRects(kind, { titleY: fa0.tabsY - span * W0, tabsY: fa0.tabsY }, W0);
      let score = 0;
      for (const r of alt) { const d = readPlusNumber(await io.bits(r)); if (d.value !== null) score += d.sure ? 2 : 1; }
      sweep.push({ span: Math.round(span * 100) / 100, score });
    }
    // Expected height from the screen shape (1080×1920 → about 1.05, 1080×2340 → about 1.3): used to break ties,
    // because gear has three identical rows and a layout one row off can score as well as the right one.
    const pred = Math.max(0.9, Math.min(1.6, 1.05 + (io.H / W0 - 1.78) * 0.64));
    const near = (x: number) => Math.abs(x - pred);
    const spans = sweep.sort((a2, b2) => b2.score - a2.score || near(a2.span) - near(b2.span)).slice(0, 2).filter((c) => c.score > 0).map((c) => c.span);
    for (const span of [...new Set([Math.round(pred * 100) / 100, ...spans, 1.24, 1.05])]) {
      const alt = slotRects(kind, { titleY: fa0.tabsY - span * W0, tabsY: fa0.tabsY }, W0);
      const res: { rd: Awaited<ReturnType<typeof readAt>>; ok: boolean }[] = [];
      for (const r of alt) { let rd2 = await readAt(r); if (rd2.dm.value === null || rd2.tv !== rd2.dm.value) { const m = await locateLabel(io, r); if (m !== r) rd2 = await readAt(m); } res.push({ rd: rd2, ok: rd2.dm.value !== null && rd2.tv === rd2.dm.value }); }
      const n2 = res.filter((x) => x.ok).length;
      // Labels read, less a penalty for a layout height that doesn't suit this screen shape.
      const fit = (n: number, sp: number) => n - 3 * near(sp);
      if (n2 > 0 && fit(n2, span) > fit(bestN, (fa0.tabsY - fa0.titleY) / W0)) {
        bestN = n2; fa0.titleY = Math.round(fa0.tabsY - span * W0);
        res.forEach((x, i) => { agreed[i] = x.ok; used[i] = x.rd.at; crops[i] = x.ok ? `+${x.rd.dm.value}` : x.rd.text; dbg[i] = { ocr: x.rd.tv, font: x.rd.dm.value, fontSure: x.rd.dm.sure, span }; });
      }
    }
  }
  const fa = rec.diag.anchorYs;
  if (fa && agreed.some(Boolean) && agreed.some((g, i) => !g && rec.rects[i])) {
    // Fit where labels really are from the pieces read with certainty: y = a + b·t (t = 0 title, 1 tabs).
    // With pieces at two or more heights both the start and the spacing are fitted (screens of other
    // shapes squeeze the layout); with one height only the start is moved, and only if the frame was guessed.
    const H0 = 0.026 * io.W;
    const pts = agreed.flatMap((g, i) => { const u = used[i]; return g && u ? [{ t: SLOT_SPOTS[kind][i]!.t, y: u.y + H0 }] : []; });
    const ts = new Set(pts.map((q) => q.t));
    let A0: number | null = null, B0: number | null = null;
    if (ts.size >= 2) {
      const mt = pts.reduce((m, q) => m + q.t, 0) / pts.length, my = pts.reduce((m, q) => m + q.y, 0) / pts.length;
      const b = pts.reduce((m, q) => m + (q.t - mt) * (q.y - my), 0) / pts.reduce((m, q) => m + (q.t - mt) ** 2, 0);
      if (b > 0) { B0 = b; A0 = my - b * mt; }
    } else if (fa.derived) {
      const ys = pts.map((q) => (q.y - q.t * fa.tabsY) / (1 - q.t)).sort((p, q) => p - q);
      A0 = ys[Math.floor(ys.length / 2)]!; B0 = fa.tabsY - A0;
    }
    if (A0 !== null && B0 !== null) {
      const fixed = slotRects(kind, { titleY: A0, tabsY: A0 + B0 }, io.W);
      for (const [i, g] of agreed.entries()) {
        if (g || !fixed[i]) continue;
        onProgress?.(`Checking piece ${i + 1} again…`);
        let r2 = await readAt(fixed[i]!);
        if (r2.dm.value === null || r2.tv !== r2.dm.value) { const m = await locateLabel(io, fixed[i]!); if (m !== fixed[i]) r2 = await readAt(m); }
        if (r2.dm.value !== null && r2.tv === r2.dm.value) { crops[i] = `+${r2.dm.value}`; agreed[i] = true; dbg[i] = { ocr: r2.tv, font: r2.dm.value, fontSure: r2.dm.sure, refit: true }; }
      }
    }
  }
  return { crops, agreed, dbg };
}

export type EquipScanResult =
  | { ok: true; reads: SlotRead[]; code: ScanCode; confidence: number; message: string; fingerprint: string; diag: ScanDiagnostics }
  | { ok: false; code: ScanCode | 'failed'; reason: string; diag?: ScanDiagnostics };

/** Logs what the reader saw (hints, counts, scores) without the screenshot or its text. */
function logScan(d: ScanDiagnostics | { kind: EquipKind; code: 'failed'; error: string }) {
  if (typeof console !== 'undefined') console.info('[equip-scan]', JSON.stringify(d));
}

/**
 * Lets the player pick one Lord Info screenshot and reads the "+N" level of each piece on it.
 * Everything runs on the device; nothing is uploaded.
 */
export async function scanEquipmentShot(kind: EquipKind, onProgress?: (msg: string) => void): Promise<EquipScanResult | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: 'image/*', multiple: false, copyToCacheDirectory: true });
  if (res.canceled || !res.assets.length) return null;
  const a = res.assets[0]!;
  const fingerprint = `${a.name ?? ''}|${a.size ?? ''}`;
  onProgress?.('Reading the screenshot…');
  const done = (rec: Recognition, crops: (string | null)[], agreed: boolean[] = []): EquipScanResult => {
    logScan(rec.diag);
    if (rec.code !== 'ok' && rec.code !== 'partial') return { ok: false, code: rec.code, reason: rec.message, diag: rec.diag };
    // Frame only assumed (no screen text read): never mark a value as certain.
    // Frame only assumed, or gear placed without its title (three identical rows: one row off looks just as
    // convincing): never mark a value as certain.
    const unsureAll = rec.diag.indicators.includes('assumed-frame') || (rec.diag.kind === 'gear' && !!rec.diag.anchorYs?.derived);
    const reads = withCrops(rec, crops, agreed).map((r) => (unsureAll ? { ...r, sure: false } : r));
    const hit = reads.filter((r) => r.value !== null).length;
    if (!hit) return { ok: false, code: 'no-levels', reason: `No levels could be read for ${kind}. Check that the pieces are unlocked and fully visible, or enter them by hand.`, diag: rec.diag };
    const code = reads.every((r) => r.sure) ? 'ok' : 'partial';
    const unsure = reads.filter((r) => r.value !== null && !r.sure).length; const missing = reads.length - hit;
    const message = code === 'ok' ? '' : [
      unsure ? `${unsure} value${unsure === 1 ? '' : 's'} marked “check”: compare with your screenshot.` : '',
      missing ? `${missing} piece${missing === 1 ? '' : 's'} not read: type ${missing === 1 ? 'it' : 'them'} in or try a clearer screenshot.` : '',
      rec.method === 'labels' ? rec.message : '',
    ].filter(Boolean).join(' ');
    return { ok: true, reads, code, confidence: rec.confidence, message, fingerprint, diag: { ...rec.diag, code } };
  };
  try {
    if (Platform.OS !== 'web') {
      if (!native?.recognizeLayout || !native.readCrop) return { ok: false, code: 'failed', reason: 'Screenshot reading needs the latest app version. Update the app, or enter the levels by hand.' };
      const L = await native.recognizeLayout(a.uri);
      const words = L.words.map((w) => ({ text: w.text, bbox: { x0: w.x0, y0: w.y0, x1: w.x1, y1: w.y1 } }));
      const rec = recognise(kind, words, L.width, L.height);
      const r = (n: number) => Math.round(n);
      if (native.labelBits && native.readLabel) {
        const io: LabelIO = { W: L.width, H: L.height,
          bits: async (b) => { const x = await native.labelBits!(a.uri, r(b.x), r(b.y), r(b.w), r(b.h)); return { w: x.w, h: x.h, bits: Uint8Array.from(x.bits, (c) => (c === '1' ? 1 : 0)) }; },
          text: (b) => native.readLabel!(a.uri, r(b.x), r(b.y), r(b.w), r(b.h)) };
        if (rec.code !== 'ok' && rec.code !== 'partial') return done(rec, []);
        const { crops, agreed, dbg } = await readPieces(kind, rec, io, onProgress);
        rec.diag.pieces = dbg;
        return done(rec, crops, agreed);
      }
      // Older app builds without the label readers.
      const crops: (string | null)[] = [];
      if (rec.code === 'ok' || rec.code === 'partial') for (const [i, b] of rec.rects.entries()) { onProgress?.(`Reading piece ${i + 1} of ${rec.rects.length}…`); crops.push(b ? await native.readCrop(a.uri, r(b.x), r(b.y), r(b.w), r(b.h), true).catch(() => null) : null); }
      return done(rec, crops);
    }
    onProgress?.('Loading the text reader…');
    const T = await loadTesseract();
    const full = await T.createWorker('eng', 1, WORKER_OPTS);
    const plus = await T.createWorker('eng', 1, WORKER_OPTS);
    await plus.setParameters({ tessedit_char_whitelist: '+0123456789', tessedit_pageseg_mode: '7' });
    try {
      const img = await loadImage(a.uri);
      onProgress?.('Reading the screenshot…');
      const r = await full.recognize(img.src, {}, { blocks: true, text: true });
      const words = (r.data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
      const rec = recognise(kind, words, img.naturalWidth, img.naturalHeight);
      const io: LabelIO = { W: img.naturalWidth, H: img.naturalHeight, bits: async (r) => cropBits(img, r.x, r.y, r.w, r.h, 'label'), text: async (r) => (await plus.recognize(cleanCrop(img, r.x, r.y, r.w, r.h, 'label'))).data.text.trim() };
      const { crops, agreed, dbg } = await readPieces(kind, rec, io, onProgress);
      rec.diag.pieces = dbg;
      return done(rec, crops, agreed);
    } finally {
      await Promise.all([full.terminate(), plus.terminate()]);
    }
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    logScan({ kind, code: 'failed', error });
    return { ok: false, code: 'failed', reason: `The screenshot couldn't be processed (${error}). Try again, pick a different image, or enter the levels by hand.` };
  }
}
