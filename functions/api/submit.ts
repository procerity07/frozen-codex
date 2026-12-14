/**
 * Cloudflare Pages Function: players send screenshots / notes from the app or website.
 * Forwards them to the private Discord #for-codex channel via the DISCORD_WEBHOOK_URL secret
 * (never exposed to players). Nothing is added to the app without review.
 */
interface Env { DISCORD_WEBHOOK_URL?: string }

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const MAX_FILES = 6;
const MAX_FILE = 8 * 1024 * 1024;
const json = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

export const onRequestOptions = () => new Response(null, { headers: CORS });

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  if (!env.DISCORD_WEBHOOK_URL) return json(503, { error: 'Sending is not set up yet.' });
  let form: FormData;
  try { form = await request.formData(); } catch { return json(400, { error: 'Could not read the upload.' }); }
  if (String(form.get('website') ?? '')) return json(200, { ok: true }); // honeypot for bots
  const page = String(form.get('page') ?? '').slice(0, 120);
  const note = String(form.get('note') ?? '').slice(0, 1500).replace(/@(everyone|here)/g, '@​$1');
  const version = String(form.get('version') ?? '').slice(0, 30);
  // Build the Codex context (only what is needed to check the request).
  const field = (k: string, n: number) => String(form.get(k) ?? '').slice(0, n).replace(/@(everyone|here)/g, '@\u200b$1');
  const codex = [['Request', field('request', 80)], ['Record', field('record', 200)], ['Category', field('category', 40)], ['Data version', field('dataVersion', 12)], ['Activity', field('activity', 20)], ['Bonuses', field('bonuses', 10)], ['Recorded bonuses (shared by player)', field('recordedBonuses', 200)], ['From', field('name', 40)]]
    .filter(([, v]) => v).map(([k, v]) => `**${k}:** ${v}`);
  const files = form.getAll('files').filter((f): f is File => typeof f !== 'string').slice(0, MAX_FILES);
  if (!note.trim() && !files.length) return json(400, { error: 'Add a screenshot or a note.' });
  for (const f of files) {
    if (f.size > MAX_FILE) return json(413, { error: `${f.name} is too large (max 8 MB).` });
    if (!/^image\/(png|jpe?g|webp)$/.test(f.type)) return json(415, { error: `${f.name} is not an image.` });
  }
  const out = new FormData();
  out.append('payload_json', JSON.stringify({
    username: 'Frozen Codex submissions',
    content: [`**Page:** ${page || 'not given'}`, ...codex, note ? `**Note:** ${note}` : '', version ? `App ${version}` : ''].filter(Boolean).join('\n').slice(0, 1990),
    allowed_mentions: { parse: [] },
  }));
  files.forEach((f, i) => out.append(`files[${i}]`, f, f.name || `screenshot-${i + 1}.jpg`));
  const res = await fetch(env.DISCORD_WEBHOOK_URL, { method: 'POST', body: out });
  if (!res.ok) return json(502, { error: 'Could not deliver it right now. Try again later.' });
  return json(200, { ok: true });
};
