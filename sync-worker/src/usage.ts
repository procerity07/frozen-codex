/**
 * Anonymous daily count. Each device sends "website" or "app" and its version once a day, and this adds 1 to that
 * day's total. No id, address, name or device detail is stored, so totals can't be traced back to anyone.
 */
interface Env {
  DB: D1Database;
  /** Discord webhook for the private stats channel (worker secret). Without it, totals are kept but not posted. */
  STATS_WEBHOOK_URL?: string;
  WRITE_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}
type Json = (body: unknown, status?: number) => Response;
type Row = { day: string; platform: string; version: string; n: number };

const DAY = 86_400_000;
const KEEP_DAYS = 365;
const VERSION = /^\d{1,2}\.\d{1,3}\.\d{1,5}$/;
/** Made-up versions can't fill the table: past this many in a day, the rest are counted as "other". */
const MAX_VERSIONS = 40;
const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);

export async function handleCount(req: Request, env: Env, json: Json): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  if (env.WRITE_LIMITER) {
    // Used only for this check, never stored.
    const ip = req.headers.get('CF-Connecting-IP') ?? 'unknown';
    if (!(await env.WRITE_LIMITER.limit({ key: `count:${ip}` })).success) return json({ error: 'slow down' }, 429);
  }
  const text = await req.text();
  if (text.length > 200) return json({ error: 'too large' }, 413);
  let body: { p?: unknown; v?: unknown } | null;
  try { body = JSON.parse(text); } catch { return json({ error: 'bad json' }, 400); }
  const p = body?.p;
  if (p !== 'web' && p !== 'app') return json({ error: 'bad body' }, 400);
  const day = dayOf(Date.now());
  let v = typeof body?.v === 'string' && VERSION.test(body.v) ? body.v : 'other';
  const seen = await env.DB.prepare('SELECT COUNT(*) AS c, COALESCE(SUM(version = ?), 0) AS known FROM usage_daily WHERE day = ? AND platform = ?').bind(v, day, p).first<{ c: number; known: number }>();
  if (seen && !seen.known && seen.c >= MAX_VERSIONS) v = 'other';
  await env.DB.prepare('INSERT INTO usage_daily (day, platform, version, n) VALUES (?, ?, ?, 1) ON CONFLICT (day, platform, version) DO UPDATE SET n = n + 1').bind(day, p, v).run();
  return json({ ok: true });
}

const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const total = (rows: Row[], platform?: string) => rows.reduce((a, r) => a + (!platform || r.platform === platform ? r.n : 0), 0);
const nice = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** The morning message about yesterday (UTC). `rows` holds the 7 days up to and including yesterday; `first` is the first day ever counted. */
export function summary(rows: Row[], now: number, first: string | null): string {
  const yesterday = dayOf(now - DAY);
  const y = rows.filter((r) => r.day === yesterday);
  const lines = [`📊 **Yesterday (${nice(yesterday)}):** 🌐 Website ${fmt(total(y, 'web'))} · 📱 App ${fmt(total(y, 'app'))} · Total ${fmt(total(y))}`];
  // Days before counting began are left out, so the first week's average isn't dragged down.
  const days = first && first <= yesterday ? Math.min(7, Math.round((Date.parse(yesterday) - Date.parse(first)) / DAY) + 1) : 0;
  const all = total(rows);
  if (days > 1 && all) {
    const web = Math.round((total(rows, 'web') / all) * 100);
    lines.push(`Last ${days} days: average ${fmt(Math.round(all / days))} a day (website ${web}% · app ${100 - web}%)`);
  }
  if (new Date(now).getUTCDay() === 1) {
    const by = new Map<string, number>();
    for (const r of rows) if (r.platform === 'app') by.set(r.version, (by.get(r.version) ?? 0) + r.n);
    const apps = total(rows, 'app');
    const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (apps) lines.push(`App versions this week: ${top.map(([v, n]) => `${v === 'other' ? 'other' : `v${v}`} ${Math.round((n / apps) * 100)}%`).join(' · ')}`);
  }
  return lines.join('\n');
}

/** Once a day: post yesterday's totals and remove totals older than a year. */
export async function dailyUsage(env: Env, now = Date.now()): Promise<void> {
  await env.DB.prepare('DELETE FROM usage_daily WHERE day < ?').bind(dayOf(now - KEEP_DAYS * DAY)).run();
  if (!env.STATS_WEBHOOK_URL) return;
  const first = await env.DB.prepare('SELECT MIN(day) AS d FROM usage_daily').first<{ d: string | null }>();
  // Nothing to report until a full day has been counted.
  if (!first?.d || first.d > dayOf(now - DAY)) return;
  const { results } = await env.DB.prepare('SELECT day, platform, version, n FROM usage_daily WHERE day >= ? AND day <= ?').bind(dayOf(now - 7 * DAY), dayOf(now - DAY)).all<Row>();
  const res = await fetch(env.STATS_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'Codex Numbers', content: summary(results, now, first.d), allowed_mentions: { parse: [] } }) });
  // Only the status is logged, never the address.
  if (!res.ok) console.error(`Stats message refused: ${res.status}`);
}
