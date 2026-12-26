/**
 * Conquest of Lords sign-up planner store.
 *
 * One event per row. Anyone with the event id can read its settings, the published plan and the battle-day
 * status, and send or change their own sign-up (kept behind a random token only their device knows). Only a
 * leader holding the event's leader key can read the sign-ups, change the settings, save the draft plan,
 * publish it and update battle day. The server stores hashes of keys and tokens, never the keys themselves.
 */
import { allowed, caller, type Limits } from './limits';

export interface ClEnv extends Limits { DB: D1Database }

const enc = new TextEncoder();
const EVENT_ID = /^[A-Za-z0-9]{6}$/;
const SECRET = /^[A-Za-z0-9_-]{20,64}$/;
const HASH = /^[0-9a-f]{64}$/;
const LIMIT = { settings: 4_000, signup: 2_000, draft: 140_000, pub: 140_000, live: 20_000 };
const MAX_SIGNUPS = 300;
/** Room a leader has for adding people by hand when members have filled the event. More would not fit in a saved plan. */
const MAX_WITH_LEADER = 310;
/** Events nobody has opened or changed for 90 days are removed with their sign-ups. */
export const CL_KEEP_DAYS = 90;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

const random = (n: number) => {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join('');
};
const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))), (b) => b.toString(16).padStart(2, '0')).join('');
const bytes = (s: string) => enc.encode(s).length;

type Json = (body: unknown, status?: number) => Response;

/** A JSON object (not an array), within the byte limit, written back out in canonical form; or null. */
function objText(v: unknown, max: number): string | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const t = JSON.stringify(v);
  return bytes(t) <= max ? t : null;
}
/** A sign-up the planner can show: an object with a name and a troop type. Anything else would take a place nobody can see. */
function signupText(v: unknown): string | null {
  const o = v as { name?: unknown; troop?: unknown } | null | undefined;
  if (typeof o?.name !== 'string' || !o.name.trim() || !['Infantry', 'Cavalry', 'Archer'].includes(o.troop as string)) return null;
  return objText(v, LIMIT.signup);
}
/** settings.closesAt: when member sign-ups stop being accepted (ms since 1970), if the leader set one. */
function closesAt(settings: string): number | null {
  try { const n = (JSON.parse(settings) as { closesAt?: unknown }).closesAt; return typeof n === 'number' && Number.isFinite(n) ? n : null; } catch { return null; }
}

export async function handleConquest(req: Request, env: ClEnv, path: string, json: Json): Promise<Response> {
  const parts = path.split('/').filter(Boolean); // ['v1','cl', id?, 's'|'r'?, token?]
  const id = parts[2];
  const key = req.headers.get('X-Key') ?? '';
  const write = req.method !== 'GET';

  // Its own budget, so the planner and "Link my devices" don't use up each other's writes.
  if (write && !(await allowed(env.WRITE_LIMITER, `cl:${caller(req)}`))) return json({ error: 'slow down' }, 429);
  let body: Record<string, unknown> = {};
  if (req.method === 'POST' || req.method === 'PUT') {
    if (Number(req.headers.get('Content-Length') ?? 0) > 320_000) return json({ error: 'too large' }, 413);
    const text = await req.text();
    if (bytes(text) > 320_000) return json({ error: 'too large' }, 413);
    try { const p = JSON.parse(text || '{}'); if (!p || typeof p !== 'object' || Array.isArray(p)) throw 0; body = p; } catch { return json({ error: 'bad json' }, 400); }
  }
  const now = Date.now();

  // Create an event: returns its id and the leader key (shown once; the server keeps only its hash).
  if (!id) {
    if (req.method !== 'POST') return json({ error: 'method' }, 405);
    const settings = objText(body.settings, LIMIT.settings);
    if (!settings) return json({ error: 'bad settings' }, 400);
    if (!(await allowed(env.NEW_LIMITER, `cl:${caller(req)}`))) return json({ error: 'slow down' }, 429);
    const leaderKey = random(24);
    const keyHash = await sha(leaderKey);
    for (let i = 0; i < 5; i++) {
      const newId = random(6);
      const r = await env.DB.prepare('INSERT OR IGNORE INTO cl_events (id, key_hash, settings, rev, created, updated) VALUES (?, ?, ?, 1, ?, ?)').bind(newId, keyHash, settings, now, now).run();
      if (r.meta.changes === 1) return json({ id: newId, key: leaderKey, rev: 1 }, 201);
    }
    return json({ error: 'try again' }, 503);
  }
  if (!EVENT_ID.test(id)) return json({ error: 'not found' }, 404);
  const ev = await env.DB.prepare('SELECT key_hash, settings, draft, pub, live, rev, updated FROM cl_events WHERE id = ?').bind(id)
    .first<{ key_hash: string; settings: string; draft: string | null; pub: string | null; live: string | null; rev: number; updated: number }>();
  if (!ev) return json({ error: 'not found' }, 404);
  const leader = SECRET.test(key) && (await sha(key)) === ev.key_hash;
  const touch = async () => { if (now - ev.updated > 86_400_000) await env.DB.prepare('UPDATE cl_events SET updated = ? WHERE id = ?').bind(now, id).run(); };
  const sub = parts[3];
  const token = parts[4];

  // The event itself.
  if (!sub) {
    if (req.method === 'GET') {
      await touch();
      const count = (await env.DB.prepare('SELECT COUNT(*) AS n FROM cl_signups WHERE event_id = ?').bind(id).first<{ n: number }>())?.n ?? 0;
      const out: Record<string, unknown> = { settings: JSON.parse(ev.settings), pub: ev.pub ? JSON.parse(ev.pub) : null, live: ev.live ? JSON.parse(ev.live) : null, count, rev: ev.rev, leader };
      const sid = req.headers.get('X-Sid') ?? '';
      if (SECRET.test(sid)) {
        const you = await sha(sid);
        const row = await env.DB.prepare('SELECT data FROM cl_signups WHERE event_id = ? AND sid_hash = ?').bind(id, you).first<{ data: string }>();
        out.you = you; out.mine = row ? JSON.parse(row.data) : null;
      }
      if (leader) {
        const rows = await env.DB.prepare('SELECT sid_hash, data, updated FROM cl_signups WHERE event_id = ? ORDER BY updated').bind(id).all<{ sid_hash: string; data: string; updated: number }>();
        out.draft = ev.draft ? JSON.parse(ev.draft) : null;
        out.signups = rows.results.map((r) => ({ id: r.sid_hash, data: JSON.parse(r.data), updated: r.updated }));
      }
      return json(out);
    }
    if (!leader) return json({ error: 'leader key needed' }, 403);
    if (req.method === 'DELETE') {
      await env.DB.batch([env.DB.prepare('DELETE FROM cl_signups WHERE event_id = ?').bind(id), env.DB.prepare('DELETE FROM cl_events WHERE id = ?').bind(id)]);
      return json({ ok: true });
    }
    if (req.method !== 'PUT') return json({ error: 'method' }, 405);
    // Saves any of settings / draft / pub / live, only on top of the version the leader last saw.
    const rev = body.rev;
    if (typeof rev !== 'number' || !Number.isSafeInteger(rev)) return json({ error: 'bad body' }, 400);
    const cols: string[] = []; const vals: (string | null)[] = [];
    for (const f of ['settings', 'draft', 'pub', 'live'] as const) {
      if (!(f in body)) continue;
      if (body[f] === null && f !== 'settings') { cols.push(`${f} = ?`); vals.push(null); continue; }
      const t = objText(body[f], LIMIT[f]);
      if (!t) return json({ error: `bad ${f}` }, 400);
      cols.push(`${f} = ?`); vals.push(t);
    }
    if (!cols.length) return json({ rev: ev.rev });
    const r = await env.DB.prepare(`UPDATE cl_events SET ${cols.join(', ')}, rev = rev + 1, updated = ? WHERE id = ? AND rev = ?`).bind(...vals, now, id, rev).run();
    if (r.meta.changes === 1) return json({ rev: rev + 1 });
    return json({ error: 'changed', rev: ev.rev }, 409);
  }

  // A member's own sign-up, behind the random token their device made.
  if (sub === 's') {
    if (!token || !SECRET.test(token)) return json({ error: 'bad token' }, 400);
    const h = await sha(token);
    if (req.method === 'GET') {
      const row = await env.DB.prepare('SELECT data FROM cl_signups WHERE event_id = ? AND sid_hash = ?').bind(id, h).first<{ data: string }>();
      return row ? json({ id: h, data: JSON.parse(row.data) }) : json({ error: 'not found' }, 404);
    }
    if (req.method === 'DELETE') {
      await env.DB.prepare('DELETE FROM cl_signups WHERE event_id = ? AND sid_hash = ?').bind(id, h).run();
      return json({ ok: true });
    }
    if (req.method !== 'PUT') return json({ error: 'method' }, 405);
    const close = closesAt(ev.settings);
    if (!leader && close !== null && now > close) return json({ error: 'closed' }, 423);
    const data = signupText(body.data);
    if (!data) return json({ error: 'bad sign-up' }, 400);
    const exists = await env.DB.prepare('SELECT 1 AS x FROM cl_signups WHERE event_id = ? AND sid_hash = ?').bind(id, h).first();
    if (!exists) {
      const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM cl_signups WHERE event_id = ?').bind(id).first<{ n: number }>())?.n ?? 0;
      if (n >= (leader ? MAX_WITH_LEADER : MAX_SIGNUPS)) return json({ error: 'full' }, 409);
    }
    await env.DB.batch([
      env.DB.prepare('INSERT INTO cl_signups (event_id, sid_hash, data, updated) VALUES (?, ?, ?, ?) ON CONFLICT (event_id, sid_hash) DO UPDATE SET data = excluded.data, updated = excluded.updated').bind(id, h, data, now),
      env.DB.prepare('UPDATE cl_events SET updated = ? WHERE id = ?').bind(now, id),
    ]);
    return json({ id: h });
  }

  // A leader changing or removing someone's sign-up by its id (the hash they see in the list). A changed sign-up
  // keeps its id, so the person stays in the plan and can still change it from their own device.
  if (sub === 'r') {
    if (!leader) return json({ error: 'leader key needed' }, 403);
    if ((req.method !== 'DELETE' && req.method !== 'PUT') || !token || !HASH.test(token)) return json({ error: 'bad request' }, 400);
    if (req.method === 'PUT') {
      const data = signupText(body.data);
      if (!data) return json({ error: 'bad sign-up' }, 400);
      const r = await env.DB.prepare('UPDATE cl_signups SET data = ?, updated = ? WHERE event_id = ? AND sid_hash = ?').bind(data, now, id, token).run();
      if (r.meta.changes !== 1) return json({ error: 'gone' }, 410);
      await env.DB.prepare('UPDATE cl_events SET updated = ? WHERE id = ?').bind(now, id).run();
      return json({ id: token });
    }
    await env.DB.prepare('DELETE FROM cl_signups WHERE event_id = ? AND sid_hash = ?').bind(id, token).run();
    return json({ ok: true });
  }
  return json({ error: 'not found' }, 404);
}

export async function cleanConquest(env: ClEnv): Promise<void> {
  const cut = Date.now() - CL_KEEP_DAYS * 86_400_000;
  await env.DB.batch([
    env.DB.prepare('DELETE FROM cl_signups WHERE event_id IN (SELECT id FROM cl_events WHERE updated < ?)').bind(cut),
    env.DB.prepare('DELETE FROM cl_events WHERE updated < ?').bind(cut),
  ]);
}
