/** Checks the anonymous daily count: what the app sends, what the server keeps, and the morning message. Run: npx tsx scripts/test-usage.ts */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { countToSend, type CountInput } from '../src/lib/usageCount';
import { dailyUsage, handleCount, summary } from '../sync-worker/src/usage';

let n = 0;
const test = async (_name: string, fn: () => void | Promise<void>) => { await fn(); n++; };
const NOW = Date.parse('2026-12-29T09:00:00Z');
const base: CountInput = { on: true, countedDay: '', now: NOW, platform: 'android', version: '2.0.125', url: 'https://sync.example' };

/** A small stand-in for Cloudflare's database, on real SQLite. */
function database() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(join(__dirname, '../sync-worker/migrations-4-usage.sql'), 'utf8'));
  const prepare = (sql: string) => {
    let args: (string | number)[] = [];
    const api = {
      bind: (...a: (string | number)[]) => { args = a; return api; },
      first: async () => db.prepare(sql).get(...args) ?? null,
      all: async () => ({ results: db.prepare(sql).all(...args) }),
      run: async () => db.prepare(sql).run(...args),
    };
    return api;
  };
  return { raw: db, DB: { prepare } as never };
}
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
const post = (body: string) => new Request('https://sync.example/v1/count', { method: 'POST', body, headers: { 'CF-Connecting-IP': '203.0.113.9' } });

async function main() {
  await test('sends only platform and version', () => {
    assert.deepEqual(countToSend(base), { p: 'app', v: '2.0.125' });
    assert.deepEqual(countToSend({ ...base, platform: 'web', host: 'frozen-codex.pages.dev' }), { p: 'web', v: '2.0.125' });
  });
  await test('sends nothing when off, already counted, in development, on test copies or without a server', () => {
    assert.equal(countToSend({ ...base, on: false }), null);
    assert.equal(countToSend({ ...base, countedDay: '2026-12-29' }), null);
    assert.ok(countToSend({ ...base, countedDay: '2026-12-28' }));
    assert.equal(countToSend({ ...base, dev: true }), null);
    assert.equal(countToSend({ ...base, url: '' }), null);
    assert.equal(countToSend({ ...base, platform: 'web', host: 'localhost' }), null);
    assert.equal(countToSend({ ...base, platform: 'web', host: 'frozen-codex.pages.dev', automated: true }), null);
  });
  await test('server adds to totals and keeps nothing about the sender', async () => {
    const d = database(); const env = { DB: d.DB };
    for (let i = 0; i < 3; i++) assert.equal((await handleCount(post('{"p":"app","v":"2.0.125","name":"x"}'), env, json)).status, 200);
    await handleCount(post('{"p":"web","v":"<script>"}'), env, json);
    const rows = d.raw.prepare('SELECT platform, version, n FROM usage_daily ORDER BY platform').all().map((r) => ({ ...r }));
    assert.deepEqual(rows, [{ platform: 'app', version: '2.0.125', n: 3 }, { platform: 'web', version: 'other', n: 1 }]);
    assert.deepEqual(d.raw.prepare('PRAGMA table_info(usage_daily)').all().map((c) => c.name), ['day', 'platform', 'version', 'n']);
  });
  await test('server refuses bad requests and rate limits', async () => {
    const env = { DB: database().DB };
    assert.equal((await handleCount(post('nope'), env, json)).status, 400);
    assert.equal((await handleCount(post('null'), env, json)).status, 400);
    assert.equal((await handleCount(post('{"p":"tv"}'), env, json)).status, 400);
    assert.equal((await handleCount(post(`{"p":"app","v":"${'1'.repeat(300)}"}`), env, json)).status, 413);
    assert.equal((await handleCount(new Request('https://sync.example/v1/count'), env, json)).status, 405);
    assert.equal((await handleCount(post('{"p":"app"}'), { ...env, WRITE_LIMITER: { limit: async () => ({ success: false }) } }, json)).status, 429);
  });
  await test('made-up versions cannot fill the table', async () => {
    const d = database();
    for (let i = 0; i < 60; i++) await handleCount(post(`{"p":"app","v":"9.9.${i}"}`), { DB: d.DB }, json);
    const r = d.raw.prepare("SELECT COUNT(*) AS c, SUM(n) AS n, SUM(CASE WHEN version = 'other' THEN n ELSE 0 END) AS o FROM usage_daily").get()!;
    assert.deepEqual({ ...r }, { c: 41, n: 60, o: 20 });
  });
  const row = (day: string, platform: string, k: number, version = '2.0.125') => ({ day, platform, version, n: k });
  await test('morning message', () => {
    const rows = [row('2026-12-27', 'web', 100), row('2026-12-28', 'web', 1142), row('2026-12-28', 'app', 58)];
    assert.equal(summary(rows, NOW, '2026-12-27'), '📊 **Yesterday (28 Dec):** 🌐 Website 1,142 · 📱 App 58 · Total 1,200\nLast 2 days: average 650 a day (website 96% · app 4%)');
    assert.equal(summary([row('2026-12-28', 'web', 5)], NOW, '2026-12-28').split('\n').length, 1, 'no average after one day');
    assert.ok(summary([], NOW, '2026-12-01').includes('Total 0'), 'a quiet day is reported');
    const monday = Date.parse('2026-12-28T03:17:00Z');
    assert.ok(summary([row('2026-12-27', 'app', 3), row('2026-12-26', 'app', 1, '2.0.124')], monday, '2026-12-26').endsWith('App versions this week: v2.0.125 75% · v2.0.124 25%'));
  });
  await test('daily job posts once a full day is counted, never pings, and clears old totals', async () => {
    const d = database(); const sent: string[] = []; const real = globalThis.fetch;
    globalThis.fetch = (async (_u: string, i: RequestInit) => { sent.push(String(i.body)); return new Response(null, { status: 204 }); }) as never;
    try {
      const add = d.raw.prepare('INSERT INTO usage_daily VALUES (?, ?, ?, ?)'); const env = { DB: d.DB, STATS_WEBHOOK_URL: 'https://discord.example' };
      add.run('2026-12-29', 'web', '2.0.125', 4); await dailyUsage(env, NOW); assert.equal(sent.length, 0, 'today is not finished');
      add.run('2026-12-28', 'web', '2.0.125', 7); add.run('2025-01-01', 'web', '1.0.0', 9);
      await dailyUsage({ DB: d.DB }, NOW); assert.equal(sent.length, 0, 'no webhook, no message');
      await dailyUsage(env, NOW); assert.equal(sent.length, 1);
      const m = JSON.parse(sent[0]!); assert.ok(m.content.includes('Website 7')); assert.deepEqual(m.allowed_mentions, { parse: [] });
      assert.equal(d.raw.prepare("SELECT COUNT(*) AS c FROM usage_daily WHERE day = '2025-01-01'").get()!.c, 0);
    } finally { globalThis.fetch = real; }
  });
  console.log(`daily count: ${n} tests passed`);
}
main().catch((e) => { console.error(e); process.exit(1); });
