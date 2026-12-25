/** Checks the Discord release post never carries anything confidential. Run: npx tsx scripts/test-release-post.ts */
import assert from 'node:assert/strict';
import { isSafe, message, notesFrom, APP_UPDATES_ROLE } from './discord-release-post';

let n = 0;
const test = (name: string, fn: () => void) => { fn(); n++; void name; };
const c = (sha: string, body: string) => ({ sha, body });

test('only Release-Note lines, never subjects or bodies', () => {
  const notes = notesFrom([
    c('aaa1', 'Internal refactor of the store\n\nRelease-Note: New: join the Frozen Codex Discord from Settings.'),
    c('bbb2', 'Some technical body with no note'),
    c('ccc3', 'Release-Note: skip'),
  ], {});
  assert.deepEqual(notes, ['New: join the Frozen Codex Discord from Settings.']);
});
test('overrides apply, skip is respected', () => {
  assert.deepEqual(notesFrom([c('d0cbddd99', ''), c('213f1a7aa', '')], { d0cbddd: 'skip', '213f1a7': 'New guide: Where to Focus.' }), ['New guide: Where to Focus.']);
});
test('confidential lines are dropped', () => {
  for (const bad of [
    'Moved DISCORD_WEBHOOK_URL to a new secret', 'Rotated the API key', 'Updated the GitHub Actions token',
    'Set the password for sync', 'See https://discord.com/api/webhooks/123/abc', 'New env setting',
    'Key 9MIl_DT6905jk72urIkOx7lAA44jNF_DU4br', 'Contact owner@example.com', 'Ping @everyone', 'Changed wrangler config',
    'Fixed the webhook delivery', 'Cloudflare dashboard change',
  ]) assert.equal(isSafe(bad), false, bad);
  for (const good of [
    'New: join the Frozen Codex Discord from Settings to ask questions.', 'Rune Enhance +22 is now confirmed in-game.',
    'Open https://frozen-codex.pages.dev/tools/strategy for your plan.', 'Hero shard wording is clearer (5★ Hero Shards).',
  ]) assert.equal(isSafe(good), true, good);
  assert.deepEqual(notesFrom([c('e1', 'Release-Note: Rotated the webhook secret'), c('e2', 'Release-Note: Faster Home screen.')], {}), ['Faster Home screen.']);
});
test('nothing to post when every change is skipped', () => {
  assert.equal(message('2.0.200', []), null);
});
test('message pings only the App updates role and nothing else', () => {
  const m = message('2.0.200', ['Faster Home screen.']) as { content: string; allowed_mentions: { parse: string[]; roles: string[] } };
  assert.ok(m.content.startsWith(`<@&${APP_UPDATES_ROLE}> **Frozen Codex v2.0.200** is out!`));
  assert.ok(m.content.includes('• Faster Home screen.'));
  assert.deepEqual(m.allowed_mentions, { parse: [], roles: [APP_UPDATES_ROLE] });
  assert.ok(m.content.length < 2000);
});
test('long notes stay under Discord limits', () => {
  const m = message('2.0.201', Array.from({ length: 40 }, (_, i) => `Change number ${i} with some words to fill the line up nicely for players.`)) as { content: string };
  assert.ok(m.content.length < 2000);
});
console.log(`release post: ${n} tests passed`);
