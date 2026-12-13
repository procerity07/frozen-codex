/**
 * Linked devices: keeps one profile the same on several devices without accounts.
 * Data is locked on the device (see syncCore) and only scrambled text goes to the link store.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { uuid } from 'expo-modules-core';
import { AppState, Platform } from 'react-native';
import { heroes } from '@/data/seed';
import { BACKUP_SCHEMA, validateBackup } from '@/lib/backupSchema';
import { codeFromBytes, dropOldTombstones, fingerprint, joinUnits, keysFromCode, liveValues, mergeUnits, normalizeCode, open, seal, splitUnits, stampLocal, type Units } from '@/lib/syncCore';
import { saveRecovery } from '@/services/backup';
import { defaultState, PROFILE_KEYS, selectPersisted, useAppStore, type PersistedState } from '@/store/useAppStore';

const LINK_KEY = 'frozen-codex-link';

export const SYNC_URL: string = ((Constants.expoConfig?.extra as { syncUrl?: string } | undefined)?.syncUrl ?? '').replace(/\/+$/, '');
export const syncAvailable = () => SYNC_URL.length > 0;

export interface LinkInfo {
  code: string;
  /** The profile on this device that is linked. */
  profileId: string;
  /** Fingerprint and change time of each unit at the last sync. */
  seen: Record<string, { f: string; t: number }>;
  rev: number;
  lastSync?: string;
  lastError?: string;
}

type Listener = (l: LinkInfo | null, busy: boolean) => void;
const listeners = new Set<Listener>();
let cached: LinkInfo | null | undefined;
let busy = false;
function emit() { for (const f of listeners) f(cached ?? null, busy); }
export function onLinkChange(f: Listener): () => void { listeners.add(f); return () => { listeners.delete(f); }; }

export async function getLink(): Promise<LinkInfo | null> {
  if (cached !== undefined) return cached;
  try {
    const raw = await AsyncStorage.getItem(LINK_KEY);
    cached = raw ? (JSON.parse(raw) as LinkInfo) : null;
  } catch { cached = null; }
  return cached;
}
async function saveLink(l: LinkInfo | null) {
  cached = l;
  if (l) await AsyncStorage.setItem(LINK_KEY, JSON.stringify(l)); else await AsyncStorage.removeItem(LINK_KEY);
  emit();
}

/** 16 random bytes from the system's secure random source. */
function randomBytes(n: number): Uint8Array {
  const g = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (g?.getRandomValues) return g.getRandomValues(new Uint8Array(n));
  // Phones: Expo's built-in UUIDs come from the system's secure random source (122 random bits each).
  const out = new Uint8Array(n);
  let i = 0;
  while (i < n) {
    const hex = uuid.v4().replace(/-/g, '');
    // Skip the fixed version and variant digits.
    const bytes = (hex.slice(0, 12) + hex.slice(13, 16) + hex.slice(17)).match(/../g) ?? [];
    for (const b of bytes) { if (i < n) out[i++] = parseInt(b, 16); }
  }
  return out;
}

export function newCode(): string { return codeFromBytes(randomBytes(16)); }

/** Local clock that never goes backwards, so a later change always has a later time. */
function clock(seen: LinkInfo['seen']): number {
  let max = 0;
  for (const s of Object.values(seen)) if (s.t > max) max = s.t;
  return Math.max(Date.now(), max + 1);
}

interface Remote { rev: number; units: Units }

async function request(method: string, id: string, body?: unknown): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    return await fetch(`${SYNC_URL}/v1/box/${id}`, { method, signal: ctrl.signal, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new Error('Could not reach the link store. Check your internet connection.'); }
  finally { clearTimeout(timer); }
}

function readRemote(key: Uint8Array, body: { rev?: number; data?: string }): Remote {
  if (!body.data) return { rev: body.rev ?? 0, units: {} };
  let parsed: { schema?: number; units?: Units };
  try { parsed = JSON.parse(open(key, body.data)); }
  catch (e) { throw new Error(e instanceof Error && e.message.includes('newer') ? e.message : 'The linked data could not be unlocked. The link code may be wrong.'); }
  if ((parsed.schema ?? 0) > BACKUP_SCHEMA) throw new Error('Another linked device has a newer version of the app. Update this app to keep syncing.');
  return { rev: body.rev ?? 0, units: parsed.units ?? {} };
}

async function fetchRemote(code: string): Promise<Remote | null> {
  const { id, key } = keysFromCode(code);
  const res = await request('GET', id);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`The link store answered with an error (${res.status}). Try again later.`);
  return readRemote(key, await res.json());
}

function profileUnits(st: PersistedState): Record<string, unknown> {
  return splitUnits(st as unknown as Record<string, unknown>, PROFILE_KEYS);
}

let applying = false;
let lastRecovery = 0;

/** Puts merged data into the app. Everything is checked like a backup first; nothing is applied if the check fails. */
async function applyMerged(merged: Units) {
  const st = useAppStore.getState();
  const current = profileUnits(st);
  const wanted = liveValues(merged);
  const changed = new Set<string>();
  for (const u of new Set([...Object.keys(current), ...Object.keys(wanted)])) {
    if (fingerprint(current[u]) !== fingerprint(wanted[u])) changed.add(u.split('/')[0]!);
  }
  if (!changed.size) return;
  const joined = joinUnits(wanted, PROFILE_KEYS);
  const candidate = { ...selectPersisted(st), ...joined };
  const checked = validateBackup<PersistedState>({ app: 'frozen-codex', schema: BACKUP_SCHEMA, profile: candidate }, heroes).data;
  if (Date.now() - lastRecovery > 30 * 60_000) {
    const name = st.profiles.find((p) => p.id === st.activeProfile)?.name ?? '';
    await saveRecovery(st.activeProfile, name, selectPersisted(st));
    lastRecovery = Date.now();
  }
  const patch: Record<string, unknown> = {};
  for (const k of changed) if (k in checked) patch[k] = (checked as Record<string, unknown>)[k];
  applying = true;
  try { useAppStore.setState(patch as Partial<PersistedState>); } finally { applying = false; }
}

let running: Promise<void> | null = null;
/** Set when this device was unlinked because the online copy was deleted elsewhere. */
export let unlinkNotice = '';
export function clearUnlinkNotice() { unlinkNotice = ''; }

/** Sends this device's changes and gets the other devices' changes. Safe to call often. */
export function syncNow(): Promise<void> {
  if (running) return running;
  running = (async () => {
    const link = await getLink();
    if (!link || !syncAvailable()) return;
    if (useAppStore.getState().activeProfile !== link.profileId) return;
    busy = true; emit();
    try {
      const { id, key } = keysFromCode(link.code);
      for (let attempt = 0; attempt < 4; attempt++) {
        const st = useAppStore.getState();
        const current = profileUnits(st);
        const seen = stampLocal(current, link.seen, clock(link.seen));
        const local: Units = {};
        for (const [u, s] of Object.entries(seen)) local[u] = u in current ? { t: s.t, v: current[u] } : { t: s.t };
        const found = await fetchRemote(link.code);
        if (!found && link.rev > 0) {
          // Another device chose "Unlink and delete online copy": stop here instead of uploading it again.
          unlinkNotice = 'The online copy was deleted from another device, so this device was unlinked. Your data is still here.';
          await saveLink(null);
          return;
        }
        const remote = found ?? { rev: 0, units: {} };
        const merged = dropOldTombstones(mergeUnits(remote.units, local), Date.now());
        // The player may have switched profile while this was loading.
        if (useAppStore.getState().activeProfile !== link.profileId) return;
        await applyMerged(merged);
        let rev = remote.rev;
        if (fingerprint(merged) !== fingerprint(remote.units)) {
          const data = seal(key, JSON.stringify({ schema: BACKUP_SCHEMA, units: merged }), randomBytes(12));
          const res = await request('PUT', id, { rev: remote.rev, data });
          if (res.status === 409) continue; // Another device saved first: merge again on top of it.
          if (res.status === 413) throw new Error('Your data is too big to sync (over 1 MB). Delete some old hive plans and try again.');
          if (!res.ok) throw new Error(`The link store answered with an error (${res.status}). Try again later.`);
          rev = ((await res.json()) as { rev: number }).rev;
        }
        const nextSeen: LinkInfo['seen'] = {};
        for (const [u, r] of Object.entries(merged)) nextSeen[u] = { f: r.v === undefined ? '-' : fingerprint(r.v), t: r.t };
        // Values the backup check adjusted get a fresh time on the next sync.
        await saveLink({ ...link, seen: nextSeen, rev, lastSync: new Date().toISOString(), lastError: undefined });
        return;
      }
      throw new Error('Other devices kept saving at the same moment. Try again.');
    } catch (e) {
      const cur = await getLink();
      if (cur) await saveLink({ ...cur, lastError: e instanceof Error ? e.message : String(e) });
      throw e;
    } finally {
      busy = false; emit();
    }
  })().finally(() => { running = null; });
  return running;
}

/** Starts a new link from this device's data. Returns the code to enter on the other device. */
export async function createLink(): Promise<string> {
  if (!syncAvailable()) throw new Error('Linking is not available in this version.');
  const code = newCode();
  unlinkNotice = '';
  // Settings still at their starting values count as oldest, so they never replace real data from a device linked later.
  const defaults = profileUnits(defaultState);
  const seen: LinkInfo['seen'] = {};
  for (const [u, v] of Object.entries(profileUnits(useAppStore.getState()))) if (u in defaults && fingerprint(defaults[u]) === fingerprint(v)) seen[u] = { f: fingerprint(v), t: 0 };
  await saveLink({ code, profileId: useAppStore.getState().activeProfile, seen, rev: 0 });
  try { await syncNow(); } catch (e) { await saveLink(null); throw e; }
  return code;
}

/** Joins a link made on another device. Where both devices have the same thing, the other device's copy is
 *  kept; anything only this device has is added. A recovery copy of this profile is saved first. */
export async function joinLink(text: string): Promise<void> {
  if (!syncAvailable()) throw new Error('Linking is not available in this version.');
  const code = normalizeCode(text);
  if (!code) throw new Error('That is not a whole link code. It has 25 letters and numbers, like ABCDE-FGHJK-MNPQR-STVWX-YZ012.');
  const remote = await fetchRemote(code);
  if (!remote) throw new Error('No linked data was found for this code. Check the code, or link again from the other device.');
  const st = useAppStore.getState();
  const name = st.profiles.find((p) => p.id === st.activeProfile)?.name ?? '';
  await saveRecovery(st.activeProfile, name, selectPersisted(st));
  lastRecovery = Date.now();
  // This device's copies count as older than anything already linked (time 1), and settings still at their
  // starting values as oldest of all (time 0), so they never replace real data from the other device.
  const defaults = profileUnits(defaultState);
  const seen: LinkInfo['seen'] = {};
  for (const [u, v] of Object.entries(profileUnits(st))) seen[u] = { f: fingerprint(v), t: u in defaults && fingerprint(defaults[u]) === fingerprint(v) ? 0 : 1 };
  unlinkNotice = '';
  await saveLink({ code, profileId: st.activeProfile, seen, rev: 0 });
  try { await syncNow(); } catch (e) { await saveLink(null); throw e; }
}

/** Stops syncing on this device. Its data stays. With `deleteOnline`, the scrambled copy in the link store is
 *  removed too, which also stops every other device linked with this code. */
export async function unlink(deleteOnline: boolean): Promise<void> {
  const link = await getLink();
  if (!link) return;
  if (deleteOnline) {
    const res = await request('DELETE', keysFromCode(link.code).id);
    if (!res.ok && res.status !== 404) throw new Error(`Could not delete the online copy (${res.status}). Nothing was changed. Try again.`);
  }
  await saveLink(null);
}

let started = false;
/** Syncs on start, when the app comes back, a few seconds after each change, and every minute while open. */
export function startAutoSync(): void {
  if (started || !syncAvailable()) return;
  started = true;
  const quiet = () => { syncNow().catch(() => undefined); };
  let timer: ReturnType<typeof setTimeout> | undefined;
  useAppStore.subscribe(() => {
    if (applying || !cached) return;
    clearTimeout(timer);
    timer = setTimeout(quiet, 3000);
  });
  AppState.addEventListener('change', (s) => { if (s === 'active') quiet(); });
  if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) quiet(); });
  setInterval(() => { if (AppState.currentState === 'active' || Platform.OS === 'web') quiet(); }, 60_000);
  getLink().then(quiet).catch(() => undefined);
}
