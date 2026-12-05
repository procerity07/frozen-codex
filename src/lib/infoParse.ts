/** Turns dense data lines ("Title: a 50 · b 100 · c") into a heading and tidy rows for display. */
export interface InfoRow { label: string; value?: string; /** Shown first, in gold (e.g. "No.1", "2,000 points"). */ lead?: string; /** Small text under the label (e.g. "Limit 200"). */ note?: string; /** Item tags, for long comma lists of rewards. */ chips?: string[] }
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
  // Shop lines: "20 recipes candelabra (200)", "5,000 recipes + 500 globes skin (1)", "2 recipes Gold Dragon Statue (unlimited)".
  const shop = /^([\d,]+\s+[a-z]+(?:\s*\+\s*[\d,]+\s+[a-z]+)?)\s+(.+?)\s*\((\d[\d,]*|unlimited)\)$/i.exec(t);
  if (shop) return { lead: shop[1]!, label: cap(shop[2]!), note: /unlimited/i.test(shop[3]!) ? 'No limit' : `Limit ${shop[3]}` };
  // Levels: "L1 3 Speedups 10m".
  const lvl = /^(L\d+(?:\s*[–-]\s*\d+)?)\s+(.+)$/.exec(t);
  if (lvl) return withChips({ lead: lvl[1]!, label: cap(lvl[2]!) });
  // Ranks: "No.1 150x …", "#1 50 shards …", "Top 1% 15 cards …", "No.4–10 …".
  const rank = /^((?:no\.?\s*|#)\d+(?:\s*[–-]\s*\d+)?|top\s+[\d.]+%|last\s+\d+%)\s+(.+)$/i.exec(t);
  if (rank) return withChips({ lead: rank[1]!.replace(/^no\.?\s*/i, 'No.'), label: cap(rank[2]!) });
  // Named recipients: "Dauntless Leader's 8 puzzle pieces, …" / "Loyal Warrior's Trophy …".
  const who = /^([A-Z][A-Za-z ]{2,30}'s(?: Trophy)?)\s+(\d.+)$/.exec(t);
  if (who) return withChips({ lead: who[1]!, label: cap(who[2]!) });
  // Thresholds: "19,800 → …", "5 at 120 (…)", "6 6,500,000 (…)", "150 recruits …".
  let m0 = /^([\d,]+)\s*→\s*(.+)$/.exec(t);
  if (m0) return withChips({ lead: `${m0[1]} points`, label: cap(m0[2]!) });
  m0 = /^(\d{1,2})\s+(?:at\s+)?([\d,]{3,})\s*\((.+)\)$/.exec(t);
  if (m0) return withChips({ lead: `Phase ${m0[1]} · ${m0[2]}`, label: cap(m0[3]!) });
  m0 = /^([\d,]+\s+(?:recruits?|draws?|points?))\s+(.+)$/i.exec(t);
  if (m0) return withChips({ lead: m0[1]!, label: cap(m0[2]!) });
  // "Sword ×3: …" / "Energy Crystal Choice Chest = …"
  m0 = /^([^:=]{2,40}?)\s*(?::|=)\s+(.+)$/.exec(t);
  if (m0 && !/\.\s/.test(m0[1]!)) return withChips({ lead: m0[1]!, label: cap(m0[2]!) });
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

/** Long comma lists of items ("1 Echo shard, 1,000-Diamond chest, …") become tags. */
function withChips(r: InfoRow): InfoRow {
  const parts = r.label.split(/,\s+(?![^(]*\))/).map((x) => x.trim()).filter(Boolean);
  if (parts.length >= 3 && parts.every((x) => x.length <= 40) && !/[.;]\s/.test(r.label)) return { ...r, label: '', chips: parts.map((x) => x.replace(/^and\s+/i, '')) };
  return r;
}

export function parseInfo(line: string): InfoBlock {
  const s = line.trim();
  // Heading: text before the first colon outside brackets, if it is short.
  let title: string | undefined; let body = s;
  const parts = splitTop(s, ': ');
  if (parts.length > 1 && (parts[0]!.length <= 60 || (parts[0]!.length <= 110 && /\)$/.test(parts[0]!)))) { title = tidy(parts[0]!); body = parts.slice(1).join(': '); }
  let items = splitTop(body, ' · ');
  if (items.length === 1) {
    // Long single paragraphs: one row per sentence or per "; " part.
    const semi = splitTop(body, '; ');
    if (semi.length > 1) items = semi;
    else if (body.length > 90) { const sent = body.split(/(?<!\b(?:Lv|No|lv|no|vs|e\.g|i\.e|Ch|approx)\.)(?<=\.)\s+(?=[A-Z0-9])/); if (sent.length > 1) items = sent; }
  }
  const rows = items.map(toRow);
  if (title && rows.length === 1 && !rows[0]!.lead && !rows[0]!.value) rows[0] = withChips(rows[0]!);
  return { title, rows };
}

/** One reward cell: "3 Speedups 10m" → qty 3, item "Speedups 10m". */
function cell(x: string): { key: string; name: string; qty: string } | null {
  const m = /^([\d,]+)\s*[x×]?\s+(\D.*)$/.exec(x.trim());
  if (!m) return /^[A-Z][A-Za-z ]{1,20}$/.test(x.trim()) ? { key: x.trim().toLowerCase(), name: x.trim(), qty: '✓' } : null;
  const name = m[2]!.trim();
  return { key: name.toLowerCase().replace(/s\b/g, ''), name, qty: m[1]! };
}

export interface RewardTable { cols: string[]; rows: { lead: string; cells: string[] }[] }

/** Rows like "No.1 6 Diamond chests, 40 Dragon EXP 5K" become a table with one column per item. */
export function toRewardTable(rows: InfoRow[]): RewardTable | null {
  if (rows.length < 3 || rows.some((r) => !r.lead)) return null;
  const keys: string[] = []; const names: string[] = [];
  const parsed: Map<string, string>[] = [];
  for (const r of rows) {
    const parts = r.chips ?? r.label.split(/,\s+(?![^(]*\))/);
    const map = new Map<string, string>();
    for (const p of parts) {
      const c = cell(p); if (!c) return null;
      if (!keys.includes(c.key)) { keys.push(c.key); names.push(c.name.replace(/^(.)/, (z) => z.toUpperCase())); }
      map.set(c.key, c.qty);
    }
    parsed.push(map);
  }
  if (keys.length < 1 || keys.length > 7) return null;
  return { cols: names, rows: rows.map((r, i) => ({ lead: r.lead!.replace(/^No\.(?=top|last)/i, ''), cells: keys.map((k) => parsed[i]!.get(k) ?? '–') })) };
}
