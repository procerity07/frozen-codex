/**
 * Community question board store.
 *
 * Players ask questions and answer them; nothing is shown to anyone until the owner approves it from a private
 * Discord channel. Each device has a random token that only it knows; the server keeps a hash of it (to let the
 * owner block a spammer and players delete their own posts) and a random display name made from that hash.
 * No accounts, names, emails or IP addresses are stored.
 *
 * Owner actions arrive as signed links in Discord. Opening a link shows a confirmation page; only its button
 * (a POST) changes anything, so Discord's link previews can never approve or remove a post.
 */
export interface BoardEnv {
  DB: D1Database;
  WRITE_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  /** Discord webhook for the private #board-queue channel. */
  BOARD_WEBHOOK_URL?: string;
  /** Secret used to sign the owner's Discord links. */
  BOARD_SIGNING_KEY?: string;
}

type Json = (body: unknown, status?: number) => Response;

const enc = new TextEncoder();
const POST_ID = /^[A-Za-z0-9]{10}$/;
const TOKEN = /^[A-Za-z0-9_-]{20,64}$/;
const TOPIC = /^(general|(event|hero|tool|guide):[a-z0-9][a-z0-9-]{0,59})$/;
export const LIMITS = { title: 150, body: 800, answer: 800, label: 60, reason: 200 };
/** Posts one device may send per hour, and pending posts it may have waiting at once. */
const PER_HOUR = 6;
const MAX_PENDING_DEVICE = 15;
const MAX_PENDING_ALL = 400;
/** Different devices reporting a live post before it is hidden for the owner to check. */
export const HIDE_AFTER_REPORTS = 3;
/** Owner links stop working after this long. */
export const LINK_DAYS = 14;
/** Pending posts the owner never acted on are removed after this long. */
const PENDING_DAYS = 30;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

const random = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => ALPHABET[x % ALPHABET.length]).join('');
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
export const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));

/* ------------------------------------------------------------------ names */

const ADJ = ['Frost', 'Ember', 'Iron', 'Silver', 'Storm', 'Snow', 'Ash', 'Amber', 'Shadow', 'Golden', 'Crystal', 'Thunder', 'Winter', 'Swift', 'Quiet', 'Bright', 'Misty', 'Royal', 'Lunar', 'Solar'];
const NOUN = ['Wolf', 'Bear', 'Eagle', 'Fox', 'Lynx', 'Owl', 'Stag', 'Hawk', 'Raven', 'Tiger', 'Dragon', 'Falcon', 'Badger', 'Otter', 'Boar', 'Heron', 'Seal', 'Hare', 'Ram', 'Viper'];
/** A friendly display name from the device hash: the same device always gets the same name. */
export function nameFor(devHash: string): string {
  const n = parseInt(devHash.slice(0, 8), 16);
  return `${ADJ[n % ADJ.length]} ${NOUN[Math.floor(n / ADJ.length) % NOUN.length]} ${(Math.floor(n / 400) % 99) + 1}`;
}

/* ------------------------------------------------------------------ text checks */

/** Web addresses and invite links: posts carry none. */
const LINK = /(https?:\/\/|www\.|discord\.gg|\b[a-z0-9-]{2,}\.(com|net|org|gg|io|co|uk|xyz|ru|ly|me|app|dev|info|biz|link|site|top|tk|shop|store|online)\b)/i;
/** A short word filter. Matches are not refused (everything waits for approval anyway) but flagged for the owner. */
const FLAG = /\b(f+u+c+k+|sh[i1]t|c+u+n+t+|n[i1]gg|f[a@]g+(ot)?|retard|wh[o0]re|sl[u*]t|k[i1]ll\s*(yo)?ur\s*self|kys|nazi|porn|nude|sex)\w*/i;

/** Plain text only: control characters removed, @ mentions defused, spaces tidied, at most 3 blank-line breaks. */
export function cleanText(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  let t = v.normalize('NFC').replace(/[\u0000-\u0008\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '');
  t = t.replace(/@/g, '@\u200B').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if ([...t].length > max) return null;
  return t;
}
export const hasLink = (t: string) => LINK.test(t);
export const flagged = (t: string) => FLAG.test(t);

/* ------------------------------------------------------------------ signed owner links */

export type ModAction = 'approve' | 'confirm' | 'reject' | 'block' | 'keep' | 'remove';
const ACTIONS: ModAction[] = ['approve', 'confirm', 'reject', 'block', 'keep', 'remove'];
const ACTION_WORDS: Record<ModAction, { title: string; button: string; done: string }> = {
  approve: { title: 'Approve this post?', button: 'Approve', done: 'Approved: the post is now live.' },
  confirm: { title: 'Approve and mark as confirmed?', button: 'Approve and confirm', done: 'Approved and marked "Confirmed by Frozen Codex".' },
  reject: { title: 'Reject or remove this post?', button: 'Reject / remove', done: 'Removed: the post is deleted.' },
  block: { title: 'Block this device?', button: 'Block device', done: 'Blocked: this device can no longer post, and its waiting posts are deleted.' },
  keep: { title: 'Keep this reported post?', button: 'Keep', done: 'Kept: the reports are cleared and the post is live.' },
  remove: { title: 'Remove this reported post?', button: 'Remove', done: 'Removed: the post is deleted.' },
};

async function hmac(key: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

export async function modLink(base: string, key: string, post: string, action: ModAction, now = Date.now()): Promise<string> {
  const exp = now + LINK_DAYS * 86_400_000;
  const sig = await hmac(key, `${post}|${action}|${exp}`);
  return `${base}/v1/board/mod?p=${post}&a=${action}&e=${exp}&s=${sig}`;
}
export async function checkLink(key: string, p: string | null, a: string | null, e: string | null, s: string | null, now = Date.now()): Promise<{ post: string; action: ModAction } | string> {
  if (!p || !POST_ID.test(p) || !a || !ACTIONS.includes(a as ModAction) || !e || !/^\d{13}$/.test(e) || !s || !/^[0-9a-f]{64}$/.test(s)) return 'This link is not valid.';
  if (!same(await hmac(key, `${p}|${a}|${e}`), s)) return 'This link is not valid.';
  if (Number(e) < now) return 'This link has expired. Links work for 14 days.';
  return { post: p, action: a as ModAction };
}

/* ------------------------------------------------------------------ Discord */

/** Post text inside a code block, so Discord shows it exactly as written (no formatting, links or mentions). */
const block = (t: string) => '```\n' + t.replace(/`/g, 'ʼ').slice(0, 1700) + '\n```';

async function discord(env: BoardEnv, content: string): Promise<boolean> {
  if (!env.BOARD_WEBHOOK_URL) return false;
  try {
    const r = await fetch(env.BOARD_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: content.slice(0, 1990), allowed_mentions: { parse: [] } }) });
    return r.ok;
  } catch { return false; }
}

interface Row {
  id: string; kind: 'q' | 'a'; parent: string | null; topic: string; label: string; title: string; body: string;
  author: string; name: string; status: 'pending' | 'live' | 'hidden'; confirmed: number; helpful: number; reports: number; created: number; updated: number;
}

async function announce(env: BoardEnv, base: string, r: Row, parentTitle: string | null, flag: boolean) {
  const key = env.BOARD_SIGNING_KEY!;
  const L = (a: ModAction) => modLink(base, key, r.id, a);
  const head = r.kind === 'q' ? `**New question** · ${r.label} · from ${r.name}` : `**New answer** to "${(parentTitle ?? '').slice(0, 80)}" · ${r.label} · from ${r.name}`;
  const text = r.kind === 'q' ? `${r.title}${r.body ? `\n\n${r.body}` : ''}` : r.body;
  const links = r.kind === 'a'
    ? `[Approve](${await L('approve')}) · [Approve and confirm](${await L('confirm')}) · [Reject / remove](${await L('reject')}) · [Block device](${await L('block')})`
    : `[Approve](${await L('approve')}) · [Reject / remove](${await L('reject')}) · [Block device](${await L('block')})`;
  await discord(env, `${head}${flag ? '\n⚠️ The word filter flagged this post.' : ''}\n${block(text)}${links}`);
}

async function announceReport(env: BoardEnv, base: string, r: Row, reason: string, hidden: boolean) {
  const key = env.BOARD_SIGNING_KEY!;
  const text = r.kind === 'q' ? `${r.title}${r.body ? `\n\n${r.body}` : ''}` : r.body;
  const head = hidden ? `**Post hidden after ${HIDE_AFTER_REPORTS} reports** · ${r.label} · by ${r.name}` : `**Reported ${r.kind === 'q' ? 'question' : 'answer'}** · ${r.label} · by ${r.name}`;
  await discord(env, `${head}${reason ? `\nReason given: ${block(reason)}` : '\n'}${block(text)}[Keep](${await modLink(base, key, r.id, 'keep')}) · [Remove](${await modLink(base, key, r.id, 'remove')}) · [Block device](${await modLink(base, key, r.id, 'block')})`);
}

/* ------------------------------------------------------------------ pages for owner links */

const page = (title: string, inner: string, status = 200) => new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{font-family:system-ui,sans-serif;background:#0A1428;color:#F6EEDC;margin:0;padding:24px;line-height:1.45}main{max-width:560px;margin:auto}h1{font-size:20px}pre{white-space:pre-wrap;background:#14213d;border:1px solid #2a3a5e;border-radius:8px;padding:12px;font:inherit}button{font:inherit;font-weight:700;background:#38BDF8;color:#0A1428;border:0;border-radius:8px;padding:12px 20px}.muted{color:#9fb0cc}</style></head><body><main>${inner}</main></body></html>`,
  { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' } });
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/* ------------------------------------------------------------------ public views */

const publicPost = (r: Row) => ({ id: r.id, kind: r.kind, topic: r.topic, label: r.label, title: r.kind === 'q' ? r.title : undefined, body: r.body, name: r.name, confirmed: !!r.confirmed, helpful: r.helpful, created: r.created });

async function limit(req: Request, env: BoardEnv): Promise<boolean> {
  if (!env.WRITE_LIMITER) return true;
  return (await env.WRITE_LIMITER.limit({ key: `board:${req.headers.get('CF-Connecting-IP') ?? 'unknown'}` })).success;
}
async function device(req: Request): Promise<string | null> {
  const t = req.headers.get('X-Board-Token');
  return t && TOKEN.test(t) ? sha(`board:${t}`) : null;
}
async function body(req: Request, max = 8_000): Promise<Record<string, unknown> | null> {
  const t = await req.text();
  if (enc.encode(t).length > max) return null;
  try { const v = JSON.parse(t); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
}

/* ------------------------------------------------------------------ handler */

export async function handleBoard(req: Request, env: BoardEnv, path: string, json: Json): Promise<Response> {
  const url = new URL(req.url);
  const base = url.origin;
  const now = Date.now();
  const sub = path.slice('/v1/board'.length) || '/';

  // Owner links from Discord.
  if (sub === '/mod') {
    if (!env.BOARD_SIGNING_KEY) return page('Not set up', '<h1>Not set up</h1><p>The board signing key is missing.</p>', 503);
    const ok = await checkLink(env.BOARD_SIGNING_KEY, url.searchParams.get('p'), url.searchParams.get('a'), url.searchParams.get('e'), url.searchParams.get('s'), now);
    if (typeof ok === 'string') return page('Link not valid', `<h1>${esc(ok)}</h1>`, 400);
    const words = ACTION_WORDS[ok.action];
    const row = await env.DB.prepare('SELECT * FROM board_posts WHERE id = ?').bind(ok.post).first<Row>();
    if (req.method === 'GET') {
      if (!row) return page('Already handled', '<h1>Already handled</h1><p class="muted">This post no longer exists: it was removed or rejected.</p>');
      const text = row.kind === 'q' ? `${row.title}${row.body ? `\n\n${row.body}` : ''}` : row.body;
      const state = row.status === 'pending' ? 'Waiting for approval' : row.status === 'hidden' ? 'Hidden after reports' : row.confirmed ? 'Live · confirmed' : 'Live';
      return page(words.title, `<h1>${words.title}</h1><p class="muted">${row.kind === 'q' ? 'Question' : 'Answer'} · ${esc(row.label)} · ${esc(row.name)} · ${state}</p><pre>${esc(text)}</pre><form method="post"><button type="submit">${words.button}</button></form>`);
    }
    if (req.method !== 'POST') return page('Not allowed', '<h1>Not allowed</h1>', 405);
    if (!row) return page('Already handled', '<h1>Already handled</h1><p class="muted">This post no longer exists.</p>');
    const done = (msg: string) => page('Done', `<h1>Done</h1><p>${msg}</p><p class="muted">You can close this page.</p>`);
    switch (ok.action) {
      case 'approve':
      case 'confirm':
        if (row.kind === 'a') {
          const parent = await env.DB.prepare('SELECT status FROM board_posts WHERE id = ?').bind(row.parent).first<{ status: string }>();
          if (!parent) { await env.DB.prepare('DELETE FROM board_posts WHERE id = ?').bind(row.id).run(); return done('Its question has been removed, so this answer was deleted too.'); }
        }
        if (row.status === 'hidden') return done('This post was hidden after reports. Use the Keep or Remove link from the report message instead.');
        await env.DB.prepare('UPDATE board_posts SET status = ?, confirmed = CASE WHEN ? THEN 1 ELSE confirmed END, updated = ? WHERE id = ?').bind('live', ok.action === 'confirm' && row.kind === 'a' ? 1 : 0, now, row.id).run();
        return done(row.status === 'live' && ok.action === 'approve' ? 'This post was already live.' : words.done);
      case 'reject':
      case 'remove':
        await env.DB.batch([
          env.DB.prepare('DELETE FROM board_votes WHERE post_id = ? OR post_id IN (SELECT id FROM board_posts WHERE parent = ?)').bind(row.id, row.id),
          env.DB.prepare('DELETE FROM board_posts WHERE id = ? OR parent = ?').bind(row.id, row.id),
        ]);
        return done(row.kind === 'q' ? `${words.done} Its answers were removed with it.` : words.done);
      case 'keep':
        await env.DB.batch([
          env.DB.prepare("DELETE FROM board_votes WHERE post_id = ? AND kind = 'r'").bind(row.id),
          env.DB.prepare("UPDATE board_posts SET reports = 0, status = CASE WHEN status = 'hidden' THEN 'live' ELSE status END, updated = ? WHERE id = ?").bind(now, row.id),
        ]);
        return done(words.done);
      case 'block':
        await env.DB.batch([
          env.DB.prepare('INSERT OR IGNORE INTO board_blocks (dev_hash, created) VALUES (?, ?)').bind(row.author, now),
          env.DB.prepare("DELETE FROM board_votes WHERE post_id IN (SELECT id FROM board_posts WHERE author = ? AND status = 'pending') OR post_id = ?").bind(row.author, row.id),
          env.DB.prepare("DELETE FROM board_posts WHERE (author = ? AND status = 'pending') OR id = ? OR parent = ?").bind(row.author, row.id, row.id),
        ]);
        return done(words.done);
    }
  }

  // Public reads.
  if (req.method === 'GET' && sub === '/') {
    const topic = url.searchParams.get('topic');
    const area = url.searchParams.get('area');
    const q = (url.searchParams.get('q') ?? '').trim().slice(0, 60);
    const lim = Math.min(50, Math.max(1, Number(url.searchParams.get('limit')) || 30));
    const where: string[] = ["p.kind = 'q'", "p.status = 'live'"];
    const args: unknown[] = [];
    if (topic) { if (!TOPIC.test(topic)) return json({ error: 'bad topic' }, 400); where.push('p.topic = ?'); args.push(topic); }
    else if (area) { if (!/^(general|event|hero|tool|guide)$/.test(area)) return json({ error: 'bad area' }, 400); where.push(area === 'general' ? "p.topic = 'general'" : 'p.topic LIKE ?'); if (area !== 'general') args.push(`${area}:%`); }
    if (q) { where.push('(p.title LIKE ? OR p.body LIKE ?)'); const like = `%${q.replace(/[%_]/g, '')}%`; args.push(like, like); }
    const rows = await env.DB.prepare(`SELECT p.*, (SELECT COUNT(*) FROM board_posts a WHERE a.parent = p.id AND a.status = 'live') AS answers, (SELECT MAX(confirmed) FROM board_posts a WHERE a.parent = p.id AND a.status = 'live') AS has_confirmed FROM board_posts p WHERE ${where.join(' AND ')} ORDER BY p.updated DESC LIMIT ?`).bind(...args, lim).all<Row & { answers: number; has_confirmed: number | null }>();
    return json({ questions: rows.results.map((r) => ({ ...publicPost(r), answers: r.answers, answered: !!r.has_confirmed })) });
  }
  const qm = sub.match(/^\/q\/([A-Za-z0-9]{10})$/);
  if (req.method === 'GET' && qm) {
    const q = await env.DB.prepare("SELECT * FROM board_posts WHERE id = ? AND kind = 'q' AND status = 'live'").bind(qm[1]).first<Row>();
    if (!q) return json({ error: 'not found' }, 404);
    const a = await env.DB.prepare("SELECT * FROM board_posts WHERE parent = ? AND status = 'live' ORDER BY confirmed DESC, helpful DESC, created ASC LIMIT 100").bind(q.id).all<Row>();
    return json({ question: publicPost(q), answers: a.results.map(publicPost) });
  }
  if (req.method === 'GET' && sub === '/mine') {
    const dev = await device(req);
    if (!dev) return json({ error: 'no token' }, 400);
    const rows = await env.DB.prepare('SELECT * FROM board_posts WHERE author = ? ORDER BY created DESC LIMIT 100').bind(dev).all<Row>();
    return json({ name: nameFor(dev), posts: rows.results.map((r) => ({ ...publicPost(r), status: r.status === 'hidden' ? 'pending' : r.status, parent: r.parent })) });
  }

  // Writes: a device token, the rate limit, and not blocked.
  if (req.method === 'POST' || req.method === 'DELETE') {
    const dev = await device(req);
    if (!dev) return json({ error: 'no token' }, 400);
    if (!(await limit(req, env))) return json({ error: 'slow down' }, 429);

    const dm = sub.match(/^\/p\/([A-Za-z0-9]{10})$/);
    if (req.method === 'DELETE' && dm) {
      const r = await env.DB.prepare('SELECT id, author FROM board_posts WHERE id = ?').bind(dm[1]).first<{ id: string; author: string }>();
      if (!r) return new Response(null, { status: 204 });
      if (r.author !== dev) return json({ error: 'not yours' }, 403);
      await env.DB.batch([
        env.DB.prepare('DELETE FROM board_votes WHERE post_id = ? OR post_id IN (SELECT id FROM board_posts WHERE parent = ?)').bind(r.id, r.id),
        env.DB.prepare('DELETE FROM board_posts WHERE id = ? OR parent = ?').bind(r.id, r.id),
      ]);
      return json({ ok: true });
    }

    const vm = sub.match(/^\/p\/([A-Za-z0-9]{10})\/(helpful|report)$/);
    if (req.method === 'POST' && vm) {
      const r = await env.DB.prepare("SELECT * FROM board_posts WHERE id = ? AND status = 'live'").bind(vm[1]).first<Row>();
      if (!r) return json({ error: 'not found' }, 404);
      if (vm[2] === 'helpful') {
        if (r.kind !== 'a') return json({ error: 'answers only' }, 400);
        const res = await env.DB.prepare("INSERT OR IGNORE INTO board_votes (post_id, dev_hash, kind, created) VALUES (?, ?, 'h', ?)").bind(r.id, dev, now).run();
        if (res.meta.changes) await env.DB.prepare('UPDATE board_posts SET helpful = helpful + 1 WHERE id = ?').bind(r.id).run();
        return json({ ok: true, helpful: r.helpful + (res.meta.changes ? 1 : 0) });
      }
      const b = await body(req, 2_000);
      const reason = cleanText(b?.reason ?? '', LIMITS.reason) ?? '';
      const res = await env.DB.prepare("INSERT OR IGNORE INTO board_votes (post_id, dev_hash, kind, created) VALUES (?, ?, 'r', ?)").bind(r.id, dev, now).run();
      if (!res.meta.changes) return json({ ok: true });
      const reports = r.reports + 1;
      const hide = reports >= HIDE_AFTER_REPORTS;
      await env.DB.prepare('UPDATE board_posts SET reports = ?, status = ? WHERE id = ?').bind(reports, hide ? 'hidden' : r.status, r.id).run();
      if (env.BOARD_SIGNING_KEY && (reports === 1 || reports === HIDE_AFTER_REPORTS)) await announceReport(env, base, r, reason, hide);
      return json({ ok: true });
    }

    const isQ = req.method === 'POST' && sub === '/q';
    const am = sub.match(/^\/q\/([A-Za-z0-9]{10})\/a$/);
    if (isQ || (req.method === 'POST' && am)) {
      if (!env.BOARD_WEBHOOK_URL || !env.BOARD_SIGNING_KEY) return json({ error: 'not set up' }, 503);
      if (await env.DB.prepare('SELECT 1 FROM board_blocks WHERE dev_hash = ?').bind(dev).first()) return json({ error: 'blocked' }, 403);
      const b = await body(req);
      if (!b) return json({ error: 'bad body' }, 400);
      if (typeof b.website === 'string' && b.website) return json({ ok: true, id: random(10), status: 'pending' }); // bots fill the hidden field
      const counts = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM board_posts WHERE author = ? AND created > ?) AS hour, (SELECT COUNT(*) FROM board_posts WHERE author = ? AND status = 'pending') AS mine, (SELECT COUNT(*) FROM board_posts WHERE status = 'pending') AS everyone").bind(dev, now - 3_600_000, dev).first<{ hour: number; mine: number; everyone: number }>();
      if (counts && (counts.hour >= PER_HOUR || counts.mine >= MAX_PENDING_DEVICE)) return json({ error: 'slow down' }, 429);
      if (counts && counts.everyone >= MAX_PENDING_ALL) return json({ error: 'busy' }, 503);

      let parent: Row | null = null;
      let topic: string, label: string, title = '', text: string;
      if (isQ) {
        topic = typeof b.topic === 'string' ? b.topic : '';
        if (!TOPIC.test(topic)) return json({ error: 'bad topic' }, 400);
        label = topic === 'general' ? 'General' : cleanText(b.label, LIMITS.label) || topic;
        const t = cleanText(b.title, LIMITS.title);
        const d = cleanText(b.body ?? '', LIMITS.body);
        if (t === null || d === null) return json({ error: 'too long' }, 400);
        if ([...t].length < 8) return json({ error: 'too short' }, 400);
        title = t; text = d;
      } else {
        parent = await env.DB.prepare("SELECT * FROM board_posts WHERE id = ? AND kind = 'q' AND status = 'live'").bind(am![1]).first<Row>();
        if (!parent) return json({ error: 'not found' }, 404);
        topic = parent.topic; label = parent.label;
        const d = cleanText(b.body, LIMITS.answer);
        if (d === null) return json({ error: 'too long' }, 400);
        if ([...d].length < 2) return json({ error: 'too short' }, 400);
        text = d;
      }
      if (hasLink(`${title} ${text}`)) return json({ error: 'no links' }, 400);
      const row: Row = { id: random(10), kind: isQ ? 'q' : 'a', parent: parent?.id ?? null, topic, label, title, body: text, author: dev, name: nameFor(dev), status: 'pending', confirmed: 0, helpful: 0, reports: 0, created: now, updated: now };
      await env.DB.prepare('INSERT INTO board_posts (id, kind, parent, topic, label, title, body, author, name, status, confirmed, helpful, reports, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?)')
        .bind(row.id, row.kind, row.parent, row.topic, row.label, row.title, row.body, row.author, row.name, row.status, now, now).run();
      // An approved answer moves its question to the top of the board.
      await announce(env, base, row, parent?.title ?? null, flagged(`${title} ${text}`));
      return json({ ok: true, id: row.id, status: 'pending', name: row.name });
    }
  }
  return json({ error: 'not found' }, 404);
}

/** Nightly: pending posts the owner never handled, and votes on posts that no longer exist. */
export async function cleanBoard(env: BoardEnv, now = Date.now()): Promise<void> {
  await env.DB.batch([
    env.DB.prepare("DELETE FROM board_posts WHERE status = 'pending' AND created < ?").bind(now - PENDING_DAYS * 86_400_000),
    env.DB.prepare('DELETE FROM board_posts WHERE parent IS NOT NULL AND parent NOT IN (SELECT id FROM board_posts)'),
    env.DB.prepare('DELETE FROM board_votes WHERE post_id NOT IN (SELECT id FROM board_posts)'),
  ]);
}
