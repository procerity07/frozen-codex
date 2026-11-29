import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import * as DocumentPicker from 'expo-document-picker';
import type { Hero } from '@/types/game';
import { matchNameWord, parseEnhStrip, parseLevelStrip } from '@/lib/heroScan';

interface OcrNative { recognizeText(uri: string): Promise<string[]> }
const native = Platform.OS === 'android' ? requireOptionalNativeModule<OcrNative>('MlTranslate') : null;

interface TWord { text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }
interface TResult { data: { text: string; blocks?: { paragraphs: { lines: { text: string; words: TWord[] }[] }[] }[] | null } }
interface TWorker { recognize(img: string | HTMLCanvasElement, opts?: object, out?: object): Promise<TResult>; setParameters(p: Record<string, string>): Promise<unknown>; terminate(): Promise<unknown> }
declare global { interface Window { Tesseract?: { createWorker(lang: string, oem?: number): Promise<TWorker> } } }

const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';

function loadTesseract(): Promise<NonNullable<Window['Tesseract']>> {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = TESSERACT_URL;
    s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('Text reader failed to load')));
    s.onerror = () => reject(new Error('Text reader needs internet the first time on the website'));
    document.head.appendChild(s);
  });
}

export const canScan = () => Platform.OS === 'web' || !!native?.recognizeText;

/** Values read from one hero card's own number strip (more reliable than reading the whole screenshot). */
export interface CardRead { heroId: string; enhancement: number | null; level: number | null }
export interface ScanResult { lines: string[]; cards: CardRead[] }

const loadImage = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not open the screenshot')); i.src = src; });

/** Crops part of the image, scales it up and keeps only bright text (white or gold), as black on white. */
function cleanCrop(img: HTMLImageElement, x: number, y: number, w: number, h: number, mode: 'gold' | 'white'): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * 3)); c.height = Math.max(1, Math.round(h * 3));
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = true;
  g.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) {
    const r = d.data[i]!; const gg = d.data[i + 1]!; const b = d.data[i + 2]!;
    const on = mode === 'gold' ? (r > 170 && gg > 130 && b < 150) || (r > 200 && gg > 200) : r > 185 && gg > 185 && b > 185;
    const v = on ? 0 : 255;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
  }
  g.putImageData(d, 0, 0);
  return c;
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
    for (const a of res.assets) lines.push(...(await native.recognizeText(a.uri)));
    return { lines, cards };
  }
  onProgress?.('Loading the text reader…');
  const T = await loadTesseract();
  const full = await T.createWorker('eng', 1);
  const plus = await T.createWorker('eng', 1);
  await plus.setParameters({ tessedit_char_whitelist: '+0123456789', tessedit_pageseg_mode: '7' });
  const lv = await T.createWorker('eng', 1);
  await lv.setParameters({ tessedit_char_whitelist: 'Lv.0123456789', tessedit_pageseg_mode: '7' });
  try {
    for (const [ai, a] of res.assets.entries()) {
      onProgress?.(`Reading screenshot ${ai + 1} of ${res.assets.length}…`);
      const img = await loadImage(a.uri);
      const r = await full.recognize(img.src, {}, { blocks: true, text: true });
      lines.push(...r.data.text.split('\n'));
      const words = (r.data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
      const named = words.map((w) => ({ w, h: matchNameWord(w.text, heroes) })).filter((x) => x.h && !cards.some((c) => c.heroId === x.h!.id));
      const colW = img.naturalWidth / 3;
      for (const [i, { w, h }] of named.entries()) {
        onProgress?.(`Screenshot ${ai + 1}: reading hero ${i + 1} of ${named.length}…`);
        const col = Math.min(2, Math.floor(((w.bbox.x0 + w.bbox.x1) / 2) / colW));
        const top = Math.max(0, w.bbox.y0 - 1.06 * colW);
        const h16 = colW * 0.16;
        const e = await plus.recognize(cleanCrop(img, col * colW + 0.02 * colW, top, 0.28 * colW, h16, 'gold'));
        const l = await lv.recognize(cleanCrop(img, col * colW + 0.55 * colW, top, 0.43 * colW, h16, 'white'));
        cards.push({ heroId: h!.id, enhancement: parseEnhStrip(e.data.text), level: parseLevelStrip(l.data.text) });
      }
    }
  } finally {
    await Promise.all([full.terminate(), plus.terminate(), lv.terminate()]);
  }
  return { lines, cards };
}
