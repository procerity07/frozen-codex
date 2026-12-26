/*
 * Reads new official posts that your private Discord server receives by following #official-post,
 * and opens one GitHub issue per new post for review. Nothing goes into the app automatically.
 * Needs repository secrets DISCORD_BOT_TOKEN and DISCORD_CHANNEL_ID; does nothing without them.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

interface Msg { id: string; type?: number; webhook_id?: string; timestamp: string; content: string; embeds?: { title?: string; description?: string }[]; attachments?: { url: string }[] }

async function main() {
  await readChannel(process.env.DISCORD_CHANNEL_ID, 'discord-last.json', 'official-post', 'Official post');
  // Player submissions are never copied here: these issues are public, and players send them to the app maker only.
}

async function readChannel(channel: string | undefined, file: string, label: string, prefix: string) {
  const token = process.env.DISCORD_BOT_TOKEN;
  const gh = process.env.GITHUB_TOKEN; const repo = process.env.GITHUB_REPOSITORY;
  if (!token || !channel) { console.log(`${prefix}: Discord secrets not set; skipping.`); return; }
  const stateFile = join(__dirname, '..', 'data-pack', file);
  let last = '0';
  try { last = JSON.parse(readFileSync(stateFile, 'utf8')).lastId ?? '0'; } catch { /* first run */ }
  const res = await fetch(`https://discord.com/api/v10/channels/${channel}/messages?limit=50${last !== '0' ? `&after=${last}` : ''}`, { headers: { Authorization: `Bot ${token}` } });
  if (!res.ok) { console.log(`Discord responded ${res.status}: ${await res.text()}`); process.exitCode = 1; return; }
  const msgs = ((await res.json()) as Msg[]).sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));
  // First run: only remember where we are, don't flood issues with old posts.
  const fresh = last === '0' && label === 'official-post' ? msgs.slice(-3) : msgs;
  console.log(`${msgs.length} new message(s), reporting ${fresh.length}.`);
  // Posts are only marked as read once their issue exists, so a failed one is tried again next time.
  let done = msgs[msgs.length - 1]?.id;
  for (const [i, m] of fresh.entries()) {
    // Only real posts (type 0 default, 19 reply); skip system notices such as "channel followed" (type 12).
    if (m.type !== undefined && m.type !== 0 && m.type !== 19) continue;
    const text = [m.content, ...(m.embeds ?? []).map((e) => [e.title, e.description].filter(Boolean).join('\n'))].filter(Boolean).join('\n\n').trim();
    if (!text && !m.attachments?.length) continue;
    const firstLine = (text.split('\n').find((l) => l.replace(/[^A-Za-z0-9]/g, '').length > 3) ?? 'Official post').replace(/[*_#<>@]/g, '').trim().slice(0, 90);
    const body = `${prefix} from ${m.timestamp.slice(0, 16).replace('T', ' ')} UTC\n\n${text.replace(/@everyone|@here/g, '')}\n\n${(m.attachments ?? []).map((a) => a.url).join('\n')}\n\n_Collected by the Discord reader. Review before adding anything to the app._`;
    if (gh && repo) {
      // A lost connection counts like a refusal: this post is tried again next time.
      const r = await fetch(`https://api.github.com/repos/${repo}/issues`, { method: 'POST', headers: { Authorization: `Bearer ${gh}`, Accept: 'application/vnd.github+json' }, body: JSON.stringify({ title: `${prefix}: ${firstLine}`, body, labels: [label] }) }).catch(() => ({ ok: false, status: 0 }));
      console.log(`issue for ${m.id}: ${r.status}`);
      if (r.status === 422) { console.log(`::warning::GitHub can't accept post ${m.id}, so it was skipped. Look at it in Discord.`); continue; }
      if (!r.ok) { console.log(`::warning::No issue was made for post ${m.id} (${r.status}). It is tried again next time.`); process.exitCode = 1; done = i ? fresh[i - 1]!.id : msgs[msgs.indexOf(m) - 1]?.id; break; }
    } else console.log(body);
  }
  if (done) writeFileSync(stateFile, JSON.stringify({ lastId: done }, null, 2) + '\n');
}

void main();
