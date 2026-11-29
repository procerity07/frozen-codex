import type { Hero } from '@/types/game';

export interface ScanMatch { heroId: string; name: string; level: number | null; stars: number | null; enhancement: number | null }

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');

/**
 * Finds hero names in text read from a screenshot (roster list or hero page) and the level, stars
 * and enhancement written nearest to each name. Unknown values stay null so the player fills them in.
 */
export function parseHeroScan(lines: string[], heroes: Pick<Hero, 'id' | 'name' | 'rarity'>[]): ScanMatch[] {
  const keys = heroes
    .map((h) => ({ h, k: norm(h.name.split('&')[0]!) }))
    .filter((x) => x.k.length >= 3)
    .sort((a, b) => b.k.length - a.k.length);
  const clean = lines.map((l) => l.trim()).filter(Boolean);
  // First find which line names which hero, then read values only up to the next named hero.
  const hits: { i: number; h: Pick<Hero, 'id' | 'name' | 'rarity'> }[] = [];
  const seen = new Set<string>();
  clean.forEach((line, i) => {
    let n = norm(line);
    for (const { h, k } of keys) {
      if (seen.has(h.id) || !n.includes(k)) continue;
      seen.add(h.id); hits.push({ i, h }); n = n.replace(k, '');
    }
  });
  const found = new Map<string, ScanMatch>();
  hits.forEach(({ i, h }, j) => {
    const next = hits.slice(j + 1).find((x) => x.i > i)?.i ?? clean.length;
    const near = clean.slice(i, Math.min(next, i + 4)).join(' ');
    const lv = /\b(?:lv|lvl|level)\.?\s*(\d{1,3})\b/i.exec(near);
    const enh = /(?:^|\s)\+\s?([0-8])\b/.exec(near);
    const st = /\b([2-6])\s?[★☆*]/.exec(near);
    found.set(h.id, { heroId: h.id, name: h.name, level: lv ? Number(lv[1]) : null, enhancement: enh ? Number(enh[1]) : null, stars: st ? Number(st[1]) : null });
  });
  return [...found.values()];
}
