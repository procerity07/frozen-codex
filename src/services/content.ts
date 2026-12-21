/** Game content that can be replaced by the online data pack without a new APK. */
import { useEffect, useState } from 'react';
import { CODEX_PACK_VERSION, codexRequests as bundledCodex, shops as bundledShops } from '@/data/seed';
import type { CodexRequest } from '@/lib/codex';
import { getMeta } from '@/db/repo';
import { parseManifest } from '@/db/ota-parse';
import type { Shop } from '@/types/game';

let cachedShops: Shop[] | null = null;

/** Shops from the latest data pack, or the ones built into the app. */
export async function loadShops(): Promise<Shop[]> {
  if (cachedShops) return cachedShops;
  try {
    const raw = await getMeta('ota_shops');
    const parsed = raw ? parseManifest({ version: 1, packs: { shops: JSON.parse(raw) } }).packs.shops ?? [] : [];
    cachedShops = parsed.length ? parsed : bundledShops;
  } catch {
    cachedShops = bundledShops;
  }
  return cachedShops;
}

/** Call after a data pack is applied so screens pick up the new content. */
export function clearContentCache() { cachedShops = null; cachedCodex = null; }

export function useShops(): Shop[] {
  const [list, setList] = useState<Shop[]>(cachedShops ?? bundledShops);
  useEffect(() => { let alive = true; loadShops().then((s) => { if (alive) setList(s); }).catch(() => undefined); return () => { alive = false; }; }, []);
  return list;
}

let cachedCodex: CodexRequest[] | null = null;

/** Build the Codex requests from the latest data pack, or the ones built into the app. */
export async function loadCodexRequests(): Promise<CodexRequest[]> {
  if (cachedCodex) return cachedCodex;
  try {
    // A list downloaded before this app version shipped is older than the built-in one: keep the built-in list.
    // The list's own version is kept apart from the pack version: an older app may have skipped a list it could not read.
    const packVersion = Number((await getMeta('ota_codex_version')) ?? 0);
    const raw = packVersion >= CODEX_PACK_VERSION ? await getMeta('ota_codex') : null;
    const parsed = raw ? parseManifest({ version: 1, packs: { codexRequests: JSON.parse(raw) } }).packs.codexRequests ?? [] : [];
    cachedCodex = parsed.length ? parsed : bundledCodex;
  } catch {
    cachedCodex = bundledCodex;
  }
  return cachedCodex;
}

export function useCodexRequests(): CodexRequest[] {
  const [list, setList] = useState<CodexRequest[]>(cachedCodex ?? bundledCodex);
  useEffect(() => { let alive = true; loadCodexRequests().then((s) => { if (alive) setList(s); }).catch(() => undefined); return () => { alive = false; }; }, []);
  return list;
}
