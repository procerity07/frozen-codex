/** Game content that can be replaced by the online data pack without a new APK. */
import { useEffect, useState } from 'react';
import { CODEX_PACK_VERSION, codexRequests as bundledCodex, codexVerified as bundledVerified, shops as bundledShops } from '@/data/seed';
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

let cachedVerified: Set<string> | null = null;

/**
 * The verification registry: bundled keys plus any from downloaded packs. Keys are only ever added, so a contribution
 * once recognised stays recognised (even if the value is later corrected).
 */
export async function loadVerified(): Promise<Set<string>> {
  if (cachedVerified) return cachedVerified;
  const set = new Set(bundledVerified);
  try {
    const raw = await getMeta('ota_codex_verified');
    if (raw) for (const k of parseManifest({ version: 1, packs: { codexVerified: JSON.parse(raw) } }).packs.codexVerified ?? []) set.add(k);
  } catch { /* bundled keys only */ }
  cachedVerified = set;
  return set;
}

/** Forget cached lists so the next read picks up a newly installed data pack. */
export function resetCodexCache() { cachedCodex = null; cachedVerified = null; }

export function useVerified(): Set<string> {
  const [set, setSet] = useState<Set<string>>(cachedVerified ?? new Set(bundledVerified));
  useEffect(() => { let alive = true; loadVerified().then((s) => { if (alive) setSet(s); }).catch(() => undefined); return () => { alive = false; }; }, []);
  return set;
}

export function useCodexRequests(): CodexRequest[] {
  const [list, setList] = useState<CodexRequest[]>(cachedCodex ?? bundledCodex);
  useEffect(() => { let alive = true; loadCodexRequests().then((s) => { if (alive) setList(s); }).catch(() => undefined); return () => { alive = false; }; }, []);
  return list;
}
