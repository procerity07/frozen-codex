import { resetCodexCache } from '@/services/content';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import type { DataManifest } from '@/types/game';
import { parseManifest, shopsToStore, type ParsedManifest } from './ota-parse';

import { reloadLiveData } from '@/store/useLiveData';
export { parseManifest };
import { getDb } from './client';
import { sophiaQuestions } from '@/data/seed';
import { getMeta, setMeta } from './repo';
import { mergePackEvents, mergePackHeroes, upsertGiftCodes, upsertSophia } from './seed';

export const DEFAULT_MANIFEST_URL: string =
  (Constants.expoConfig?.extra as { dataManifestUrl?: string } | undefined)?.dataManifestUrl ??
  'https://raw.githubusercontent.com/procerity07/frozen-codex/main/data-pack/manifest.json';

export interface SyncResult {
  status: 'updated' | 'up-to-date' | 'error';
  version: number;
  counts: { heroes: number; events: number; giftCodes: number; sophia: number };
  message: string;
  /** Hero and event ids the pack contained but did not apply because stored data is a newer revision. */
  skippedHeroes?: string[];
  /** Records the pack contained that failed validation and were not applied. */
  rejected?: number;
}

export async function applyManifest(manifest: DataManifest | ParsedManifest): Promise<SyncResult['counts'] & { skippedHeroes: string[] }> {
  const db = await getDb();
  const { heroes = [], events = [], giftCodes = [], sophia = [] } = manifest.packs;
  let heroResult = { applied: 0, skipped: [] as string[] };
  let eventResult = { applied: 0, skipped: [] as string[] };
  await db.withTransactionAsync(async () => {
    heroResult = await mergePackHeroes(db, heroes);
    eventResult = await mergePackEvents(db, events);
    await upsertGiftCodes(db, giftCodes, 'ota');
    // Online questions can add to the bundled list but never replace a bundled (real in-game) question.
    const bundledIds = new Set(sophiaQuestions.map((q) => q.id));
    await upsertSophia(db, sophia.filter((q) => !bundledIds.has(q.id)), 'ota');
    // Shops and the version number are written in the same transaction, so a failure part-way never leaves
    // new records under an old version number (or a new version number over old records).
    const put = (k: string, v: string) => db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', k, v);
    const shops = shopsToStore(manifest);
    if (shops) await put('ota_shops', JSON.stringify(shops));
    // Requests replace the stored list only when every one in the pack is valid (like shops).
    if (manifest.packs.codexRequests?.length && !('incomplete' in manifest && manifest.incomplete.includes('codexRequests'))) { await put('ota_codex', JSON.stringify(manifest.packs.codexRequests)); await put('ota_codex_version', String(manifest.version)); }
    if (manifest.packs.codexVerified?.length) await put('ota_codex_verified', JSON.stringify(manifest.packs.codexVerified));
    await put('ota_version', String(manifest.version));
    await put('ota_synced_at', new Date().toISOString());
  });
  return { heroes: heroResult.applied, events: eventResult.applied, giftCodes: giftCodes.length, sophia: sophia.length, skippedHeroes: [...heroResult.skipped, ...eventResult.skipped] };
}

// Only one sync runs at a time. A manual check that arrives during another sync waits for it, then runs.
let running: Promise<unknown> = Promise.resolve();
let busy = false;
export function checkForUpdates(url: string = DEFAULT_MANIFEST_URL, force = false): Promise<SyncResult> {
  const next = running.then(async () => { busy = true; try { return await runSync(url, force); } finally { busy = false; } });
  running = next.catch(() => {});
  return next;
}

async function runSync(url: string, force: boolean): Promise<SyncResult> {
  const empty = { heroes: 0, events: 0, giftCodes: 0, sophia: 0 };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    // Browsers block custom headers to raw.githubusercontent.com (CORS), so the web uses cache: 'no-store' instead.
    const res = await fetch(url, Platform.OS === 'web'
      ? { signal: controller.signal, cache: 'no-store' }
      : { signal: controller.signal, headers: { 'Cache-Control': 'no-cache' } });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`Server responded ${res.status}`);
    const manifest = parseManifest(await res.json());
    const local = Number((await getMeta('ota_version')) ?? 0);
    if (!force && manifest.version <= local) {
      return { status: 'up-to-date', version: local, counts: empty, message: `Data pack v${local} is current.` };
    }
    if (manifest.rejected.length) {
      // Keep a short note of what was left out, for the data-gaps screen and bug reports.
      await setMeta('ota_rejected', JSON.stringify(manifest.rejected.slice(0, 50)));
    }
    const { skippedHeroes, ...counts } = await applyManifest(manifest);
    resetCodexCache();
    await reloadLiveData();
    const skippedNote = skippedHeroes.length ? ` Kept newer local data for ${skippedHeroes.length} hero/event record${skippedHeroes.length === 1 ? '' : 's'}.` : '';
    const n = manifest.rejected.length;
    const rejectedNote = n ? ` Left out ${n} invalid record${n === 1 ? '' : 's'}; the copy already on your device was kept.` : '';
    return { status: 'updated', version: manifest.version, counts, skippedHeroes, rejected: n, message: `Merged data pack v${manifest.version}.${skippedNote}${rejectedNote}` };
  } catch (e) {
    return { status: 'error', version: 0, counts: empty, message: e instanceof Error ? e.message : 'Unknown error' };
  }
}

const AUTO_SYNC_EVERY_MS = 3 * 60 * 60 * 1000;

/**
 * Quietly checks the online data pack when the app opens (at most every 3 hours), so data fixes
 * arrive without installing a new APK. Never throws.
 */
export async function autoSync(url: string = DEFAULT_MANIFEST_URL): Promise<SyncResult | null> {
  try {
    if (busy) return null; // a sync is already running
    const last = Date.parse((await getMeta('ota_checked_at')) ?? '');
    if (Number.isFinite(last) && Date.now() - last < AUTO_SYNC_EVERY_MS) return null;
    const r = await checkForUpdates(url, false);
    if (r.status !== 'error') await setMeta('ota_checked_at', new Date().toISOString());
    return r;
  } catch {
    return null;
  }
}
