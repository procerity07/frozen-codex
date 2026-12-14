/**
 * Reads the game's "+N" and "Lv.N" by matching each character against pictures of the game's own font
 * (src/data/digitTemplates.json, cut from real screenshots). Much more reliable than a general text reader.
 * Each result says whether it is sure; unsure values are checked by the text reader and shown in gold.
 */
import templatesRaw from '@/data/digitTemplates.json';

export interface Bits { w: number; h: number; bits: Uint8Array }
interface Glyph { v: Float32Array; aspect: number; rh: number; x0?: number; x1?: number; h?: number }
interface Template extends Glyph { ch: string }

const GW = 12; const GH = 16;
const templates: Template[] = (templatesRaw as { ch: string; b: string; a: number; r: number }[]).map((t) => ({
  ch: t.ch, aspect: t.a, rh: t.r, v: Float32Array.from(t.b.split(''), Number),
}));

interface Comp { px: number[]; x0: number; x1: number; y0: number; y1: number }

export function components(b: Bits): Comp[] {
  const { w, h, bits } = b;
  const seen = new Uint8Array(w * h);
  const out: Comp[] = [];
  for (let i = 0; i < w * h; i++) {
    if (!bits[i] || seen[i]) continue;
    const stack = [i]; seen[i] = 1; const px: number[] = [];
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    while (stack.length) {
      const p = stack.pop()!; px.push(p);
      const x = p % w; const y = (p - x) / w;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx; const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx;
        if (!seen[q] && bits[q]) { seen[q] = 1; stack.push(q); }
      }
    }
    out.push({ px, x0, x1, y0, y1 });
  }
  return out;
}

export function glyphs(b: Bits): Glyph[] {
  let cs = components(b).filter((c) => c.px.length >= 6);
  if (!cs.length) return [];
  const hMax = Math.max(...cs.map((c) => c.y1 - c.y0));
  const band = cs.filter((c) => c.y1 - c.y0 >= hMax * 0.5);
  const top = Math.min(...band.map((c) => c.y0)); const bot = Math.max(...band.map((c) => c.y1));
  cs = cs.filter((c) => c.y1 >= top - 2 && c.y0 <= bot + 2).sort((a, c) => a.x0 - c.x0);
  const groups: Comp[] = [];
  for (const c of cs) {
    const g = groups[groups.length - 1];
    const ov = g ? Math.min(g.x1, c.x1) - Math.max(g.x0, c.x0) : -1;
    if (g && ov >= Math.min(g.x1 - g.x0, c.x1 - c.x0) * 0.4) {
      g.px.push(...c.px); g.x0 = Math.min(g.x0, c.x0); g.x1 = Math.max(g.x1, c.x1); g.y0 = Math.min(g.y0, c.y0); g.y1 = Math.max(g.y1, c.y1);
    } else groups.push({ ...c, px: [...c.px] });
  }
  return groups.map((g) => {
    const gw = g.x1 - g.x0 + 1; const gh = g.y1 - g.y0 + 1; const set = new Set(g.px); const v = new Float32Array(GW * GH);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const sx = g.x0 + Math.floor(((x + 0.5) * gw) / GW); const sy = g.y0 + Math.floor(((y + 0.5) * gh) / GH);
      v[y * GW + x] = set.has(sy * b.w + sx) ? 1 : 0;
    }
    return { v, aspect: gw / gh, rh: gh / (bot - top + 1), x0: g.x0, x1: g.x1, h: gh };
  });
}

function dist(a: Glyph, b: Glyph): number {
  let d = 0;
  for (let i = 0; i < a.v.length; i++) d += Math.abs(a.v[i]! - b.v[i]!);
  return d / a.v.length + Math.abs(a.aspect - b.aspect) * 0.3 + Math.abs(a.rh - b.rh) * 0.5;
}

function classify(g: Glyph, allowed: (ch: string) => boolean) {
  const best: Record<string, number> = {};
  for (const t of templates) {
    if (!allowed(t.ch)) continue;
    const d = dist(g, t);
    if (best[t.ch] === undefined || d < best[t.ch]!) best[t.ch] = d;
  }
  const s = Object.entries(best).sort((a, b) => a[1] - b[1]);
  return { ch: s[0]?.[0] ?? '?', d: s[0]?.[1] ?? 9, margin: s[1] ? s[1][1] - s[0]![1] : 1 };
}

export interface DigitRead { value: number | null; sure: boolean }

/** Tested on real screenshots: every value marked sure was right; all misreads were marked unsure. */
const isSure = (c: { d: number; margin: number }[]) => c.length > 0 && c.every((x) => x.margin >= 0.05 && x.d <= 0.3);

export function readEnhancement(b: Bits): DigitRead {
  const cls = glyphs(b).map((g) => classify(g, (ch) => ch !== 'L' && ch !== 'v'));
  const digits = cls.filter((c) => /\d/.test(c.ch));
  const d = digits[0];
  const value = d && Number(d.ch) <= 8 ? Number(d.ch) : null;
  return { value, sure: value !== null && isSure(digits.slice(0, 1)) };
}

/** "+N" equipment level (0–60): every digit after the plus sign, in the same game font as hero cards. */
export function readPlusNumber(b: Bits): DigitRead {
  const gs = glyphs(b);
  const cls = gs.map((g) => classify(g, (ch) => ch !== 'L' && ch !== 'v'));
  const plus = cls.findIndex((c) => c.ch === '+');
  const idx = cls.map((c, i) => i).slice(plus + 1).filter((i) => /\d/.test(cls[i]!.ch)).slice(0, 2);
  // A second digit must sit right beside the first and be as tall: artwork next to "+5" is not "+54".
  if (idx.length === 2) {
    const [a, c] = [gs[idx[0]!]!, gs[idx[1]!]!]; const wA = (a.h ?? 0) * 0.7;
    if (idx[1] !== idx[0]! + 1 || (c.x0 ?? 0) - (a.x1 ?? 0) > wA * 0.9 || c.rh < a.rh * 0.8 || c.rh > a.rh * 1.25) idx.pop();
  }
  const digits = idx.map((i) => cls[i]!);
  const n = digits.length ? Number(digits.map((c) => c.ch).join('')) : null;
  const value = n !== null && n <= 60 ? n : null;
  return { value, sure: value !== null && plus >= 0 && isSure(digits) };
}

export function readLevel(b: Bits): DigitRead {
  const cls = glyphs(b).map((g) => classify(g, (ch) => ch !== '+'));
  // Digits after the "Lv" letters.
  const lastLetter = cls.map((c) => c.ch).lastIndexOf('v');
  const digits = cls.slice(lastLetter + 1).filter((c) => /\d/.test(c.ch));
  const n = digits.length ? Number(digits.map((c) => c.ch).join('')) : null;
  const value = n !== null && n >= 1 && n <= 400 ? n : null;
  return { value, sure: value !== null && isSure(digits) };
}

/**
 * Orange stars under a hero's name: one = 6★, two = 7★ (gold stars below that are not counted).
 * Counts star-sized orange blobs in the strip; null when there are none.
 */
export function readOrangeStars(b: Bits, colW: number): number | null {
  const min = colW * colW * 0.0005; const max = colW * colW * 0.012;
  const n = components(b).filter((c) => {
    const w = c.x1 - c.x0 + 1; const h = c.y1 - c.y0 + 1;
    return c.px.length >= min && c.px.length <= max && w / h > 0.6 && w / h < 1.7;
  }).length;
  return n === 1 ? 6 : n === 2 ? 7 : null;
}
