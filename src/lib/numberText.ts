/** Reads what a player typed or pasted into a number box. Returns null for anything that isn't a clear number,
 *  so a value is never silently changed (e.g. "12.5" in a whole-number box, "1 2", or "-50" where negatives
 *  aren't allowed). Accepts thousands commas (1,500) and the game's K / M / B short forms (1.5M = 1,500,000).
 *  Nothing is rounded: a value that can't be held exactly is refused. */
export function parseNumberText(text: string, opts: { decimal?: boolean; negative?: boolean } = {}): number | null {
  const m = /^(-?)(\d{1,3}(?:,\d{3})+|\d*)(?:\.(\d+))?([kmb])?$/i.exec(text.trim());
  if (!m || (!m[2] && !m[3])) return null;
  const [, sign, whole, rawFrac = '', unit] = m;
  if (sign && !opts.negative) return null;
  const frac = rawFrac.replace(/0+$/, '');
  const zeros = unit ? { k: 3, m: 6, b: 9 }[unit.toLowerCase() as 'k' | 'm' | 'b'] : 0;
  // Shift the decimal point by the unit using the digits themselves, so 1.1K is exactly 1100.
  const digits = `${(whole || '0').replace(/,/g, '')}${frac}${'0'.repeat(Math.max(0, zeros - frac.length))}`;
  const left = Math.max(0, frac.length - zeros);
  if (left && !opts.decimal) return null; // whole-number box: any fraction left over is refused, not rounded
  if (left > 6) return null; // more precision than any field needs
  if (digits.replace(/^0+/, '').length > 15) return null; // a number can only hold about 15 digits exactly
  const n = Number(left ? `${digits.slice(0, digits.length - left) || '0'}.${digits.slice(digits.length - left)}` : digits);
  if (!Number.isFinite(n)) return null;
  if (left === 0 && !Number.isSafeInteger(n)) return null;
  // Decimals: refuse anything too big to keep its fractional digits exactly (no game value comes close).
  if (left > 0 && Math.abs(n) >= 1e12) return null;
  return sign ? -n : n;
}
