/*
 * Automatic gift-code checker (runs on GitHub twice a day, see .github/workflows/check-codes.yml).
 * Reads public code-listing pages, adds codes the app doesn't have yet as "unknown" (shown as
 * "New - unverified"), and marks codes listed under an "Expired" heading as expired.
 * Results go to src/data/seed/autoCodes.json; the data pack then updates, and players get them with
 * "Check for database updates". It never marks a code as working: no site can prove that.
 * Run locally: npx tsx scripts/check-codes.ts [--dry]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const SOURCES = [
  'https://www.pocketgamer.com/puzzles-chaos-frozen-castle/codes/',
  'https://gamepretty.com/puzzles-chaos-frozen-castle-code/',
  'https://progameguides.com/puzzles-chaos-frozen-castle/puzzles-and-chaos-codes',
  'https://www.destructoid.com/puzzles-and-chaos-codes/',
];
/** The community wiki's Gift Codes page, as wiki text (tables with start and end dates). */
export const WIKI_SOURCE = 'https://puzzlesandchaos.wiki.gg/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&titles=Gift_Codes&format=json&formatversion=2';

export interface AutoCode { code: string; rewards: string; addedOn: string; status: 'unknown' | 'expired'; source: string }

// Uppercase words that look like codes but are page text.
const STOP = new Set(['CODES', 'CODE', 'ACTIVE', 'EXPIRED', 'UPDATE', 'UPDATED', 'REDEEM', 'REWARDS', 'NEW', 'WORKING', 'FAQ', 'NOTE', 'TIP',
  'IOS', 'ANDROID', 'DISCORD', 'FACEBOOK', 'PUZZLES', 'CHAOS', 'FROZEN', 'CASTLE', 'GAME', 'GAMES', 'FREE', 'DIAMONDS', 'HTTPS', 'HTML',
  'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER', 'NONE', 'LIST', 'MORE', 'CLAIM']);

const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&#8211;|&ndash;/g, '–').replace(/&nbsp;/g, ' ').replace(/&#\d+;/g, ' ');
const strip = (s: string) => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
/** "Expires January 5th" with no year: still to come if the next such day is at most 150 days away, else it has passed. */
export function isPast(month: string, day: number, now = new Date()): boolean {
  const m = MONTHS.indexOf(month.toLowerCase());
  if (m < 0) return false;
  const end = (y: number) => Date.UTC(y, m, day, 23, 59);
  const y = now.getUTCFullYear();
  const next = end(y) >= now.getTime() ? end(y) : end(y + 1);
  return next - now.getTime() > 150 * 86_400_000;
}

/** Codes on one page: the first token of each list item / bold text, split into active and expired by headings. */
export function parseCodes(html: string): { active: Map<string, string>; expired: Set<string> } {
  let body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<aside[\s\S]*?<\/aside>|<nav[\s\S]*?<\/nav>|<footer[\s\S]*?<\/footer>/gi, '');
  // Only the article: from <article> (or the first "codes" heading) to the end of it.
  const art = /<article[\s\S]*?<\/article>/i.exec(body);
  if (art) body = art[0];
  else { const h = /<h[12][^>]*>[^<]*codes?[^<]*<\/h[12]>/i.exec(body); if (h) body = body.slice(h.index); }
  const active = new Map<string, string>();
  const expired = new Set<string>();
  let inExpired = false;
  const re = /<(h[1-4])[^>]*>([\s\S]*?)<\/\1>|<li[^>]*>([\s\S]*?)<\/li>|<(?:strong|b|code)[^>]*>([\s\S]*?)<\/(?:strong|b|code)>/gi;
  for (let m = re.exec(body); m; m = re.exec(body)) {
    if (m[1]) { const h = strip(m[2]!).toLowerCase(); if (/related|more (guides|games|codes for)|popular|trending|you may also|recommended|latest (posts|news)/.test(h)) break; if (/expired|inactive|no longer/.test(h)) inExpired = true; else if (/active|working|new|valid|latest/.test(h)) inExpired = false; continue; }
    const text = strip(m[3] ?? m[4] ?? '');
    const tok = /^([A-Z0-9]{5,14})\b(?:\s*[:–—-]\s*(.*))?$/.exec(text) ?? /^([A-Z0-9]{5,14})\s*[:–—-]\s*(.*)$/.exec(text);
    if (!tok) continue;
    const code = tok[1]!;
    if (STOP.has(code) || !/[A-Z]/.test(code) || /^\d+$/.test(code)) continue;
    const rest = tok[2] ?? '';
    // Sidebar / link lists: long titles after the token, not rewards.
    if (/walkthrough|guide|endings|locations|review|tier list/i.test(rest)) continue;
    const exp = /expire[sd]?\s+(?:on\s+)?([A-Za-z]+)\s+(\d{1,2})/i.exec(rest);
    const pastExpiry = exp ? isPast(exp[1]!, Number(exp[2])) : false;
    if (inExpired || pastExpiry) expired.add(code);
    else if (!active.has(code)) active.set(code, (tok[2] ?? '').replace(/\(.*?\)/g, '').trim().slice(0, 80));
  }
  return { active, expired };
}

/** Codes in the wiki's tables: code, start date, end date. Expired when under a "Past" heading or when the end date has passed. */
export function parseWikiCodes(text: string, now = new Date()): { active: Map<string, string>; expired: Set<string> } {
  const active = new Map<string, string>();
  const expired = new Set<string>();
  const today = now.toISOString().slice(0, 10);
  for (const section of text.split(/^(?===[^=])/m)) {
    const heading = /^==\s*(.*?)\s*==/.exec(section)?.[1] ?? '';
    if (!/codes/i.test(heading)) continue;
    const past = /past|expired|inactive/i.test(heading);
    for (const row of section.split(/^\|-.*$/m).slice(1)) {
      const cells = row.split(/^\||\|\|/m).slice(1).map((c) => c.replace(/\n\}[\s\S]*$/, '').trim());
      const code = cells[0] ?? '';
      if (!/^[A-Za-z0-9]{5,14}$/.test(code) || !/[A-Za-z]/.test(code) || STOP.has(code.toUpperCase())) continue;
      const end = /^\d{4}-\d{2}-\d{2}$/.test(cells[2] ?? '') ? cells[2]! : '';
      if (past || (end && end < today)) { expired.add(code); continue; }
      const [, m, d] = end.split('-').map(Number);
      const month = m ? MONTHS[m - 1] : undefined;
      active.set(code, month && d ? `Expires ${month[0]!.toUpperCase()}${month.slice(1)} ${d}` : '');
    }
  }
  expired.forEach((c) => active.delete(c));
  return { active, expired };
}

/** Marks codes listed as expired. A mark is only taken back when every page could be read, one of them lists the code
 *  as active and none lists it as expired, so a page being down for a day can't bring an old code back. */
export function markExpired(codes: AutoCode[], active: Set<string>, expired: Set<string>, allRead: boolean): void {
  for (const c of codes) {
    if (expired.has(c.code)) c.status = 'expired';
    else if (allRead && active.has(c.code)) c.status = 'unknown';
  }
}

async function main() {
  const dry = process.argv.includes('--dry');
  const seedFile = join(__dirname, '..', 'src', 'data', 'seed', 'codes.ts');
  const autoFile = join(__dirname, '..', 'src', 'data', 'seed', 'autoCodes.json');
  const known = new Set([...readFileSync(seedFile, 'utf8').matchAll(/code: '([^']+)'/g)].map((m) => m[1]!.toUpperCase()));
  const auto: AutoCode[] = JSON.parse(readFileSync(autoFile, 'utf8'));
  const byCode = new Map(auto.map((c) => [c.code, c]));
  const today = new Date().toISOString().slice(0, 10);
  const expiredAll = new Set<string>();
  const activeAll = new Set<string>();
  let reached = 0;
  const sources = [...SOURCES, WIKI_SOURCE];
  for (const url of sources) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FrozenCodexCodeChecker/1.0)' }, signal: AbortSignal.timeout(20000) });
      if (!res.ok) { console.log(`skip ${url}: HTTP ${res.status}`); continue; }
      let found: ReturnType<typeof parseCodes>;
      if (url === WIKI_SOURCE) {
        const page = (await res.json()) as { query?: { pages?: { revisions?: { slots?: { main?: { content?: string } } }[] }[] } };
        found = parseWikiCodes(page.query?.pages?.[0]?.revisions?.[0]?.slots?.main?.content ?? '');
        if (!found.active.size && !found.expired.size) { console.log('skip wiki: no code tables found'); continue; }
      } else found = parseCodes(await res.text());
      const { active, expired } = found;
      reached++;
      console.log(`${url}: ${active.size} listed, ${expired.size} expired`);
      expired.forEach((c) => expiredAll.add(c));
      for (const [code, rewards] of active) {
        activeAll.add(code);
        if (known.has(code.toUpperCase()) || byCode.has(code)) continue;
        const r0 = rewards || 'Found online, rewards not listed';
        const entry: AutoCode = { code, rewards: r0[0]!.toUpperCase() + r0.slice(1), addedOn: today, status: 'unknown', source: new URL(url).hostname };
        byCode.set(code, entry);
        console.log(`  new: ${code}`);
      }
    } catch (e) { console.log(`skip ${url}: ${e instanceof Error ? e.message : e}`); }
  }
  // Mark expired; also expired codes from the hand-made list (handled in codes.ts via EXPIRED_ONLINE).
  markExpired([...byCode.values()], activeAll, expiredAll, reached === sources.length);
  const knownExpired = [...expiredAll].filter((c) => known.has(c)).sort();
  const out = [...byCode.values()].sort((a, b) => b.addedOn.localeCompare(a.addedOn) || a.code.localeCompare(b.code));
  const payload = { checkedOn: today, sourcesReached: reached, expiredSeedCodes: knownExpired, codes: out };
  if (reached === 0) { console.log('No source reachable; nothing changed.'); return; }
  const prev = readFileSync(autoFile.replace('autoCodes.json', 'autoCodesMeta.json'), 'utf8');
  const prevMeta = JSON.parse(prev) as { expiredSeedCodes: string[] };
  const changed = JSON.stringify(out) !== JSON.stringify(auto) || JSON.stringify(knownExpired) !== JSON.stringify(prevMeta.expiredSeedCodes);
  console.log(changed ? `Changes: ${out.length} found codes, ${knownExpired.length} listed codes expired.` : 'No changes.');
  if (dry || !changed) return;
  writeFileSync(autoFile, JSON.stringify(out, null, 2) + '\n');
  writeFileSync(autoFile.replace('autoCodes.json', 'autoCodesMeta.json'), JSON.stringify({ checkedOn: payload.checkedOn, expiredSeedCodes: knownExpired }, null, 2) + '\n');
}

if (require.main === module) void main();
