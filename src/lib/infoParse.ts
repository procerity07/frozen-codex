/** Turns dense data lines ("Title: a 50 · b 100 · c") into a heading and tidy rows for display. */
export interface InfoRow { label: string; value?: string; /** Shown first, in gold (e.g. "No.1", "2,000 points"). */ lead?: string }
export interface InfoBlock { title?: string; rows: InfoRow[] }

/** Splits on a separator only outside brackets. */
function splitTop(s: string, sep: string): string[] {
  const out: string[] = []; let depth = 0; let cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    if (depth === 0 && s.startsWith(sep, i)) { out.push(cur); cur = ''; i += sep.length - 1; continue; }
    cur += c;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
const tidy = (s: string) => cap(s.trim().replace(/\s+/g, ' ').replace(/[.;,]\s*$/, '').replace(/\s+([,.;])/g, '$1'));

/** "log in 50" → label + value; "Tier 3 at 180,000" → label + value; "Lv. 1–7 4,500" → label + value. */
function toRow(item: string): InfoRow {
  const t = tidy(item);
  const lead = /^((?:no\.?|tier|phase|rank|day|lv\.?|magnitude)\s*[\d–\-+]+|no\.(?:top|last) \d+%):\s+(.+)$/i.exec(t);
  if (lead) return { lead: lead[1]!.replace(/^no\.(?=top|last)/i, ''), label: tidy(lead[2]!) };
  const pts = /^([\d,]+ points)\s+(.+)$/i.exec(t);
  if (pts) return { lead: pts[1], label: tidy(pts[2]!) };
  let m = /^(.*?\S)\s+(?:at|=|:)\s+([\d][\d,.]*\s*(?:points|pts|min|K|M|%)?)$/i.exec(t);
  if (m) return { label: tidy(m[1]!), value: m[2] };
  // "Lv. 1–7 4,500" / "No.4–10 60" style: a range label, then the value.
  m = /^((?:lv\.?|level|no\.?|tier|phase|rank)\s*\d+(?:\s*[–-]\s*\d+)?\+?)\s+(\d[\d,.]*\s*(?:points|pts|%)?)$/i.exec(t);
  if (m) return { label: tidy(m[1]!), value: m[2] };
  m = /^(.*\D)\s+([+]?\d[\d,.]*(?:\s*(?:points|pts|%))?)$/i.exec(t);
  if (m && m[1]!.length >= 3 && !/\b(x|×|of|and|to|after|before|every|from|least|than|over|under|lv\.?|no\.?|tier|phase|magnitude|day)$/i.test(m[1]!.trim())) return { label: tidy(m[1]!), value: m[2] };
  return { label: t };
}

export function parseInfo(line: string): InfoBlock {
  const s = line.trim();
  // Heading: text before the first colon outside brackets, if it is short.
  let title: string | undefined; let body = s;
  const parts = splitTop(s, ': ');
  if (parts.length > 1 && parts[0]!.length <= 60) { title = tidy(parts[0]!); body = parts.slice(1).join(': '); }
  let items = splitTop(body, ' · ');
  if (items.length === 1) {
    // Long single paragraphs: one row per sentence or per "; " part.
    const semi = splitTop(body, '; ');
    if (semi.length > 1) items = semi;
    else if (body.length > 90) { const sent = body.split(/(?<!\b(?:Lv|No|lv|no|vs|e\.g|i\.e|Ch|approx)\.)(?<=\.)\s+(?=[A-Z0-9])/); if (sent.length > 1) items = sent; }
  }
  return { title, rows: items.map(toRow) };
}
