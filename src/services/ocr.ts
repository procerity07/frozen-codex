import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import * as DocumentPicker from 'expo-document-picker';
import type { Hero } from '@/types/game';
import { matchNameWord, parseEnhStrip, parseLevelStrip } from '@/lib/heroScan';
import { readEnhancement, readLevel, readOrangeStars, readPlusNumber, type Bits } from '@/lib/digitMatch';
import { parsePlus, recognise, withCrops, type EquipKind, type Recognition, type ScanCode, type ScanDiagnostics, type SlotRead } from '@/lib/equipScan';

interface NWord { text: string; x0: number; y0: number; x1: number; y1: number }
interface OcrNative {
  recognizeText(uri: string): Promise<string[]>;
  recognizeLayout?(uri: string): Promise<{ width: number; height: number; words: NWord[]; lines: string[] }>;
  cropBits?(uri: string, x: number, y: number, w: number, h: number, gold: boolean): Promise<{ w: number; h: number; bits: string }>;
  readCrop?(uri: string, x: number, y: number, w: number, h: number, gold: boolean): Promise<string>;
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

/** Same crop at full size as on/off pixels, for the digit matcher. */
function cropBits(img: HTMLImageElement, x: number, y: number, w: number, h: number, mode: 'gold' | 'white' | 'orange' | 'label'): Bits {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d')!;
  g.drawImage(img, Math.round(x), Math.round(y), c.width, c.height, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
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
  /** Orange pixels (the 6★/7★ stars); not available in the phone app yet. */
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
    // Stars sit just under the name, centred in the card.
    const stars = io.orange ? readOrangeStars(await io.orange(col * colW + 0.2 * colW, w.bbox.y1, 0.6 * colW, 0.2 * colW), colW) : null;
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
    const reads = withCrops(rec, crops, agreed);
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
      const crops: (string | null)[] = []; const dbg: object[] = []; const agreed: boolean[] = [];
      if (rec.code === 'ok' || rec.code === 'partial') for (const [i, b] of rec.rects.entries()) { onProgress?.(`Reading piece ${i + 1} of ${rec.rects.length}…`); if (!b) { crops.push(null); continue; }
        const text = (await plus.recognize(cleanCrop(img, b.x, b.y, b.w, b.h, 'label'))).data.text.trim();
        const dm = readPlusNumber(cropBits(img, b.x, b.y, b.w, b.h, 'label'));
        dbg.push({ ocr: parsePlus(text), font: dm.value, fontSure: dm.sure });
        agreed[i] = dm.value !== null && parsePlus(text) === dm.value;
        // Two independent readers: the text reader and the game-font matcher. Agreement → a clean "+N".
        crops.push(dm.value !== null && parsePlus(text) === dm.value ? `+${dm.value}` : dm.sure && parsePlus(text) === null ? `#${dm.value}` : text);
      }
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
