import type { Hero } from '@/types/game';

export interface ScanMatch { heroId: string; name: string; level: number | null; stars: number | null; enhancement: number | null }

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');

interface Vals { enhancement: number | null; level: number | null }

/** "+5 Lv.310 +4 Lv.295" → one entry per card, left to right. */
function valuesIn(line: string): Vals[] {
  const out: Vals[] = [];
  const re = /\+\s?([0-8])(?!\d)|\b(?:lv|lvl|level)\.?\s*(\d{1,3})\b/gi;
  for (let m = re.exec(line); m; m = re.exec(line)) {
    if (m[1] !== undefined) out.push({ enhancement: Number(m[1]), level: null });
    else {
      const last = out[out.length - 1];
      if (last && last.level === null) last.level = Number(m[2]);
      else out.push({ enhancement: null, level: Number(m[2]) });
    }
  }
  return out;
}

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
  clean.forEach((line, i) => {
    let n = norm(line);
    const names: { h: Pick<Hero, 'id' | 'name' | 'rarity'>; at: number }[] = [];
    for (const { h, k } of keys) {
      const at = n.indexOf(k);
      if (at < 0 || found.has(h.id)) continue;
      names.push({ h, at });
      n = n.slice(0, at) + '#'.repeat(k.length) + n.slice(at + k.length);
    }
    if (!names.length) return;
    names.sort((a, b) => a.at - b.at);
    // Values for this row: the nearest unused line above (within 3) with as many cards as names.
    let vals: Vals[] = [];
    for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
      if (used.has(j)) continue;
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
