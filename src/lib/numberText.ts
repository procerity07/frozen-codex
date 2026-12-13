/** Reads what a player typed or pasted into a number box. Returns null for anything that isn't a clear number,
 *  so a value is never silently changed (e.g. "12.5" in a whole-number box, or "-50" where negatives aren't allowed).
 *  Accepts thousands commas (1,500) and the game's K / M / B short forms (1.5M = 1,500,000). */
export function parseNumberText(text: string, opts: { decimal?: boolean; negative?: boolean } = {}): number | null {
  const t = text.trim().replace(/\s+/g, '');
  const m = /^(-?)(\d{1,3}(?:,\d{3})+|\d*)(?:\.(\d+))?([kmb])?$/i.exec(t);
  if (!m || (!m[2] && !m[3])) return null;
  const [, sign, whole, frac, unit] = m;
  if (sign && !opts.negative) return null;
  const base = Number(`${(whole || '0').replace(/,/g, '')}${frac ? `.${frac}` : ''}`);
  const mult = unit ? { k: 1e3, m: 1e6, b: 1e9 }[unit.toLowerCase() as 'k' | 'm' | 'b'] : 1;
  const n = Math.round(base * mult * 1e6) / 1e6 * (sign ? -1 : 1);
  if (!Number.isFinite(n)) return null;
  if (!opts.decimal && !Number.isInteger(n)) return null;
  return n;
}
