/**
 * Frozen Codex device link store.
 * Holds one scrambled (end-to-end encrypted) blob per link. The id is a hash of the player's link code and the
 * blob is encrypted on the device, so this server never sees a name, a key or readable game data.
 */
import { cleanConquest, handleConquest } from './conquest';
import { dailyUsage, handleCount } from './usage';

interface Env {
  DB: D1Database;
  /** Optional: where the daily totals are posted (see usage.ts). */
  STATS_WEBHOOK_URL?: string;
  /** Optional Cloudflare rate-limit binding (see wrangler.toml). Without it the worker still runs, just unlimited. */
  WRITE_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}

const MAX_BYTES = 1_000_000;
/** Links no device has read or saved for a year are removed. */
const KEEP_DAYS = 365;
const ID = /^[0-9a-f]{64}$/;
const enc = new TextEncoder();

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Key, X-Sid',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Expose-Headers': 'X-Store-Time',
};
/** Every answer carries the store's clock, so devices with a wrong clock can correct their change times. */
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Store-Time': String(Date.now()) } });

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const path = new URL(req.url).pathname;
    if (path === '/v1/cl' || path.startsWith('/v1/cl/')) return handleConquest(req, env, path, json);
    if (path === '/v1/count') return handleCount(req, env, json);
    const m = path.match(/^\/v1\/box\/([^/]+)$/);
    if (!m) return json({ error: 'not found' }, 404);
    const id = m[1];
    if (!ID.test(id)) return json({ error: 'bad id' }, 400);

    if (req.method === 'GET') {
      const row = await env.DB.prepare('SELECT rev, data, updated FROM boxes WHERE id = ?').bind(id).first<{ rev: number; data: string; updated: number }>();
      if (!row) return json({ rev: 0 }, 404);
      // Reading counts as use, so a link that is synced but rarely changed is not removed (checked at most daily).
      const now = Date.now();
      if (now - row.updated > 86_400_000) await env.DB.prepare('UPDATE boxes SET updated = ? WHERE id = ?').bind(now, id).run();
      return json({ rev: row.rev, data: row.data });
    }

    if (req.method === 'DELETE') {
      await env.DB.prepare('DELETE FROM boxes WHERE id = ?').bind(id).run();
      return new Response(null, { status: 204, headers: cors });
    }

    if (req.method === 'PUT') {
      // Writes (which can create new rows) are limited per address, so one client can't fill the database.
      if (env.WRITE_LIMITER) {
        const ip = req.headers.get('CF-Connecting-IP') ?? 'unknown';
        if (!(await env.WRITE_LIMITER.limit({ key: ip })).success) return json({ error: 'slow down' }, 429);
      }
      const declared = Number(req.headers.get('Content-Length') ?? 0);
      if (declared > MAX_BYTES) return json({ error: 'too large' }, 413);
      const text = await req.text();
      // Counted in bytes, not characters: accented and emoji text takes up to 4 bytes per character.
      if (enc.encode(text).length > MAX_BYTES) return json({ error: 'too large' }, 413);
      let parsed: unknown;
      try { parsed = JSON.parse(text); } catch { return json({ error: 'bad json' }, 400); }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return json({ error: 'bad body' }, 400);
      const body = parsed as { rev?: unknown; data?: unknown; proto?: unknown };
      const rev = body.rev;
      if (typeof rev !== 'number' || !Number.isSafeInteger(rev) || rev < 0 || typeof body.data !== 'string' || !body.data) return json({ error: 'bad body' }, 400);
      const proto = body.proto === undefined ? 1 : body.proto;
      if (typeof proto !== 'number' || !Number.isSafeInteger(proto) || proto < 1 || proto > 1000) return json({ error: 'bad body' }, 400);
      const now = Date.now();
      // Only writes on top of the version the device last saw, so two devices never overwrite each other, and
      // never from an app older than the one that last saved (it could not read the newer format correctly).
      const res = rev === 0
        ? await env.DB.prepare('INSERT OR IGNORE INTO boxes (id, rev, data, updated, proto) VALUES (?, 1, ?, ?, ?)').bind(id, body.data, now, proto).run()
        : await env.DB.prepare('UPDATE boxes SET rev = rev + 1, data = ?, updated = ?, proto = ? WHERE id = ? AND rev = ? AND proto <= ?').bind(body.data, now, proto, id, rev, proto).run();
      if (res.meta.changes === 1) return json({ rev: rev + 1 });
      const row = await env.DB.prepare('SELECT rev, data, proto FROM boxes WHERE id = ?').bind(id).first<{ rev: number; data: string; proto: number }>();
      if (row && row.proto > proto) return json({ error: 'update the app', proto: row.proto }, 426);
      return json(row ? { rev: row.rev, data: row.data } : { rev: 0 }, 409);
    }
    return json({ error: 'method' }, 405);
  },

  async scheduled(_e: ScheduledController, env: Env): Promise<void> {
    await env.DB.prepare('DELETE FROM boxes WHERE updated < ?').bind(Date.now() - KEEP_DAYS * 86_400_000).run();
    await cleanConquest(env);
    await dailyUsage(env);
  },
};
