/**
 * Builds the Discord #release-notes message for a new release. Run: npx tsx scripts/discord-release-post.ts <prev-tag> <version>
 * Prints the webhook JSON, or nothing when there is nothing for players (every change was "Release-Note: skip").
 *
 * Only the player-facing "Release-Note:" lines (and scripts/release-note-overrides.json) are used: never commit
 * subjects, bodies, file names or anything else from the repository. Any line that looks confidential (secrets,
 * tokens, keys, passwords, webhooks, environment settings, links other than the app's own pages, or long
 * random-looking strings) is dropped rather than posted.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The server's "App updates" role: only people who chose it see #release-notes. */
export const APP_UPDATES_ROLE = '1586006088182927431';
const SITE = 'https://frozen-codex.pages.dev';
const ALLOWED_LINK = /^https:\/\/(frozen-codex\.pages\.dev|github\.com\/procerity07\/frozen-codex\/releases)(\/|$)/i;

const SENSITIVE = [
  /\b(secret|secrets|token|tokens|password|passwd|api[ _-]?key|private[ _-]?key|credential|credentials|webhook|bearer|ssh|oauth)\b/i,
  /\b(env|\.env|environment variable|wrangler|cloudflare dashboard|github actions|ci secret)\b/i,
  /\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/, // SETTING_NAMES such as DISCORD_WEBHOOK_URL
  /[A-Za-z0-9_\-]{24,}/, // long random-looking strings (keys, ids, hashes)
  /@(everyone|here)\b/i,
  /[\w.+-]+@[\w-]+\.[\w.]+/, // email addresses
];

/** True when a line is safe to post publicly. */
export function isSafe(line: string): boolean {
  const links = line.match(/https?:\/\/\S+/gi) ?? [];
  if (links.some((l) => !ALLOWED_LINK.test(l))) return false;
  const withoutLinks = line.replace(/https?:\/\/\S+/gi, '');
  return !SENSITIVE.some((re) => re.test(withoutLinks));
}

/** Player-facing notes from commit bodies (oldest first). Commits without a Release-Note line are left out. */
export function notesFrom(commits: { sha: string; body: string }[], overrides: Record<string, string | string[]>): string[] {
  const out: string[] = [];
  for (const c of commits) {
    const trailer = c.body.split('\n').filter((l) => /^release-note:/i.test(l.trim())).map((l) => l.trim().slice('release-note:'.length).trim());
    const o = Object.entries(overrides).find(([k]) => c.sha.startsWith(k))?.[1];
    const notes = trailer.length ? trailer : o === undefined ? [] : Array.isArray(o) ? o : [o];
    for (const n of notes) if (n && n.toLowerCase() !== 'skip' && isSafe(n)) out.push(n.replace(/\s+/g, ' ').trim());
  }
  return [...new Set(out)];
}

export function message(version: string, notes: string[]): object | null {
  if (!notes.length) return null;
  let body = '';
  for (const n of notes) { const line = `• ${n.slice(0, 300)}\n`; if (body.length + line.length > 1500) break; body += line; }
  return {
    username: 'Frozen Codex',
    content: `<@&${APP_UPDATES_ROLE}> **Frozen Codex v${version}** is out!\n${body}\nOpen the app to update, or get the latest version at ${SITE}`,
    allowed_mentions: { parse: [], roles: [APP_UPDATES_ROLE] },
  };
}

function main() {
  const [prev, version] = process.argv.slice(2);
  if (!version) throw new Error('usage: discord-release-post.ts <prev-tag> <version>');
  const hasPrev = !!prev && (() => { try { execFileSync('git', ['rev-parse', '-q', '--verify', `refs/tags/${prev}`], { stdio: 'ignore' }); return true; } catch { return false; } })();
  const raw = execFileSync('git', ['log', ...(hasPrev ? [`${prev}..HEAD`] : ['-1']), '--no-merges', '--reverse', '--format=%x1e%H%x1f%b'], { encoding: 'utf8' });
  const commits = raw.split('\x1e').filter((e) => e.trim()).map((e) => { const [sha, body = ''] = e.replace(/^\n+/, '').split('\x1f'); return { sha: sha!.trim(), body }; });
  const file = join(__dirname, 'release-note-overrides.json');
  const overrides = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const m = message(version, notesFrom(commits, overrides));
  if (m) process.stdout.write(JSON.stringify(m));
}

if (require.main === module) main();
