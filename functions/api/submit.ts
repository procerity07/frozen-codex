/**
 * Cloudflare Pages Function: players send screenshots / notes from the app or website.
 * Forwards them to the private Discord #for-codex channel via the DISCORD_WEBHOOK_URL secret
 * (never exposed to players). Nothing is added to the app without review.
 */
import { formatMessage } from '../../src/lib/submitFormat';
import { sniffImage } from '../../src/lib/imageSniff';

interface Env { DISCORD_WEBHOOK_URL?: string }

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const MAX_FILES = 6;
const MAX_FILE = 8 * 1024 * 1024;
/** Whole upload, checked from the declared size before anything is read: files, note and form fields. */
const MAX_BODY = MAX_FILES * MAX_FILE + 256 * 1024;
const json = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

export const onRequestOptions = () => new Response(null, { headers: CORS });

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  if (!env.DISCORD_WEBHOOK_URL) return json(503, { error: 'Sending is not set up yet.' });
  // Some phone clients stream the upload without a declared size, so a missing size is allowed; the per-file checks below still apply.
  const declared = Number(request.headers.get('Content-Length') ?? 0);
  if (declared > MAX_BODY) return json(413, { error: 'That upload is too large.' });
  let form: FormData;
  try { form = await request.formData(); } catch { return json(400, { error: 'Could not read the upload.' }); }
  if (String(form.get('website') ?? '')) return json(200, { ok: true }); // honeypot for bots
  const { page, note, content, tooLong } = formatMessage(form);
  const files = form.getAll('files').filter((f): f is File => typeof f !== 'string').slice(0, MAX_FILES);
  if (!note.trim() && !files.length) return json(400, { error: 'Add a screenshot or a note.' });
  if (tooLong) return json(413, { error: 'Your note is too long. Shorten it, or send it in two parts.' });
  for (const f of files) {
    if (f.size > MAX_FILE) return json(413, { error: `${f.name} is too large (max 8 MB).` });
    if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) return json(415, { error: `${f.name} is not an image.` });
  }
  // The declared type is only the sender's word: check the real file header too.
  const bodies: ArrayBuffer[] = [];
  for (const f of files) {
    const bytes = await f.arrayBuffer();
    if (!sniffImage(new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 16)))) return json(415, { error: `${f.name} is not a PNG, JPEG or WebP image.` });
    bodies.push(bytes);
  }
  const out = new FormData();
  out.append('payload_json', JSON.stringify({
    username: 'Frozen Codex submissions',
    content,
    allowed_mentions: { parse: [] },
  }));
  files.forEach((f, i) => out.append(`files[${i}]`, new Blob([bodies[i]!], { type: f.type }), f.name || `screenshot-${i + 1}.jpg`));
  let res: Response;
  try {
    res = await fetch(env.DISCORD_WEBHOOK_URL, { method: 'POST', body: out });
  } catch {
    return json(502, { error: 'Could not deliver it right now. Try again later.', reason: 'Discord could not be reached' });
  }
  if (!res.ok) {
    // Discord's status and its short error code (never the webhook address), so delivery problems can be diagnosed.
    let code = '';
    try { const b = (await res.json()) as { code?: unknown; message?: unknown }; code = [b.code, b.message].filter((v) => typeof v === 'number' || typeof v === 'string').join(' ').slice(0, 120); } catch { /* not JSON */ }
    return json(502, { error: 'Could not deliver it right now. Try again later.', reason: `Discord answered ${res.status}${code ? ` (${code})` : ''}` });
  }
  return json(200, { ok: true });
};

