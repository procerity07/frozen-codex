import type { Hero } from '@/types/game';

export interface ScanMatch { heroId: string; name: string; level: number | null; stars: number | null; enhancement: number | null; /** false = please check (shown in gold) */ enhSure?: boolean; levelSure?: boolean }

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');

interface Vals { enhancement: number | null; level: number | null }

/** Reads a level from text-reader output where "Lv." is often misread ("10237" = Lv.237, "3100" = Lv.310°). */
export function cleanLevel(raw: string): number | null {
  const d = raw.replace(/\D/g, '');
  if (!d) return null;
  const ok = (x: number) => x >= 1 && x <= 400;
  const tries = d.length >= 5 ? [d.slice(-3), d.slice(0, 3)]
    : d.length === 4 ? (d[0] === '1' ? [d.slice(1), d.slice(0, 3)] : [d.slice(0, 3), d.slice(1)])
    : [d];
  for (const t of tries) { const n = Number(t); if (ok(n)) return n; }
  return null;
}

/** "+5 Lv.310 +4 Lv.295" (or misread "#5 3100 +4. £:295") → one entry per card, left to right. */
export function valuesIn(line: string): Vals[] {
  // Misread digits right after "+": U/O = 0, z = 2, S = 5, l/I = 1.
  const DIG: Record<string, string> = { U: '0', O: '0', o: '0', D: '0', z: '2', Z: '2', S: '5', s: '5', l: '1', I: '1', '|': '1' };
  const fixed = line.replace(/([+#])\s?([UOoDzZSsIl|])(?![A-Za-z])/g, (_, p: string, c: string) => p + DIG[c]);
  const segs = fixed.split(/(?=[+#]\s?[0-8](?!\d))/).filter((x) => /^[+#]\s?[0-8]/.test(x));
  return segs.map((seg) => {
    const enh = Number(/^[+#]\s?([0-8])/.exec(seg)![1]);
    const rest = seg.replace(/^[+#]\s?[0-8]/, '');
    const nums = rest.match(/\d[\d:.,]*\d|\d/g) ?? [];
    // "Lv.1" is often read as "Lvl" or "wl".
    const lv = nums.length ? cleanLevel(nums[nums.length - 1]!) : /(?:lv|w|v)[l1I|]\b/i.test(rest) ? 1 : null;
    return { enhancement: enh, level: lv };
  });
}

const lev1 = (a: string, b: string) => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; let j = 0; let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
};

/**
 * Finds hero names in text read from screenshots. On the game's hero grid the "+N  Lv.N" line sits
 * above each row of names (three cards per row), so values are matched to names left to right from
 * the line above. A single name with values on its own or the next lines (a hero's own page) also works.
 * Stars are icons and are not read.
 */
export function parseHeroScan(lines: string[], heroes: Pick<Hero, 'id' | 'name' | 'rarity'>[]): ScanMatch[] {
  const keys = heroes
    .map((h) => ({ h, k: norm(h.name.split('&')[0]!) }))
    .filter((x) => x.k.length >= 3)
    .sort((a, b) => b.k.length - a.k.length);
  const clean = lines.map((l) => l.trim()).filter(Boolean);
  const found = new Map<string, ScanMatch>();
  const used = new Set<number>();
  const nameLines = new Set<number>();
  clean.forEach((line, i) => {
    let n = norm(line);
    const names: { h: Pick<Hero, 'id' | 'name' | 'rarity'>; at: number }[] = [];
    for (const { h, k } of keys) {
      const at = n.indexOf(k);
      if (at < 0 || found.has(h.id)) continue;
      names.push({ h, at });
      n = n.slice(0, at) + '#'.repeat(k.length) + n.slice(at + k.length);
    }
    // Fuzzy: one misread letter in a single-word name of 5+ letters ("Lyla" = Lylia).
    for (const w of line.split(/\s+/)) {
      const t = norm(w);
      if (t.length < 4 || keys.some((x) => x.k === t)) continue;
      const k = keys.find((x) => x.k.length >= 5 && !found.has(x.h.id) && !names.some((nm) => nm.h.id === x.h.id) && lev1(t, x.k));
      if (k) names.push({ h: k.h, at: norm(line).indexOf(t) });
    }
    if (!names.length) return;
    nameLines.add(i);
    names.sort((a, b) => a.at - b.at);
    // Values for this row: the nearest unused line above (within 3) with as many cards as names.
    let vals: Vals[] = [];
    for (let j = i - 1; j >= Math.max(0, i - 12); j--) {
      if (used.has(j) || nameLines.has(j)) break;
      const v = valuesIn(clean[j]!);
      if (v.length === names.length || (v.length && names.length === 1)) { vals = v; used.add(j); break; }
    }
    if (!vals.length) {
      // Same line or just below (single hero page).
      const v = valuesIn(line);
      if (v.length === names.length) vals = v;
      else if (names.length === 1) { const below = valuesIn(clean.slice(i + 1, i + 3).join(' ')); if (below.length) vals = [{ enhancement: below.find((x) => x.enhancement !== null)?.enhancement ?? null, level: below.find((x) => x.level !== null)?.level ?? null }]; }
    }
    names.forEach(({ h }, idx) => {
      const v = vals[idx];
      found.set(h.id, { heroId: h.id, name: h.name, level: v?.level ?? null, enhancement: v?.enhancement ?? null, stars: null });
    });
  });
  return [...found.values()];
}

/** Enhancement from a cropped, cleaned "+N" strip ("+17" = +1, "+71" = +1, "414" = +4). */
export function parseEnhStrip(raw: string): number | null {
  const ds = raw.trim().startsWith('+') ? raw.trim().slice(1) : raw.trim();
  const i = ds.search(/[0-8]/);
  if (i < 0) return null;
  // The game's italic "+1" is often read as "7" or "71"; real +7 is rare (fix it on the review screen).
  if (ds[i] === '7') return 1;
  return Number(ds[i]);
}

/** Level from a cropped "Lv.N" strip: digits after the "Lv." part; "Lv." with no digits = Lv. 1 (the thin "1" is often dropped). */
export function parseLevelStrip(raw: string): number | null {
  const t = raw.trim();
  const hasL = /[Lv.]/.test(t);
  let d = t.replace(/^.*[Lv.]/, '').replace(/\D/g, '');
  if (!d) return hasL ? 1 : null;
  if (!hasL && d.length >= 2 && d[0] === '1' && (d.length === 4 || Number(d) > 400)) d = d.slice(1);
  const n = Number(d);
  return n >= 1 && n <= 400 ? n : null;
}

/** Name word → hero (exact first word, or one misread letter for names of 5+ letters). */
export function matchNameWord(word: string, heroes: Pick<Hero, 'id' | 'name'>[]): Pick<Hero, 'id' | 'name'> | null {
  const w = norm(word);
  if (w.length < 3) return null;
  return heroes.find((h) => norm(h.name.split(' ')[0]!) === w)
    ?? heroes.find((h) => { const k = norm(h.name.split(' ')[0]!); return k.length >= 5 && lev1(w, k); })
    ?? null;
}
