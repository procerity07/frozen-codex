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
import { SYNC_PROTOCOL, upgradeUnits, unitKey, codeFromBytes, dropOldTombstones, fingerprint, joinUnits, keysFromCode, liveValues, mergeUnits, normalizeCode, open, seal, splitUnits, stampLocal, type Units } from '@/lib/syncCore';
import { saveRecovery } from '@/services/backup';
import { listHeroes } from '@/db/repo';
import { defaultState, PROFILE_KEYS, selectPersisted, useAppStore, type PersistedState } from '@/store/useAppStore';

const LINK_KEY = 'frozen-codex-link';

export const SYNC_URL: string = ((Constants.expoConfig?.extra as { syncUrl?: string } | undefined)?.syncUrl ?? '').replace(/\/+$/, '');
export const syncAvailable = () => SYNC_URL.length > 0;

export interface LinkInfo {
  code: string;
  /** The profile on this device that is linked. */
  profileId: string;
  /** Fingerprint and change time of each unit at the last sync. */
  seen: Record<string, { f: string; t: number; keep?: boolean }>;
  rev: number;
  /** Last known difference between the link store's clock and this device's. */
  offset?: number;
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
    if (cached?.offset && !clockOffset) clockOffset = cached.offset;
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

/** How far this device's clock is from the link store's clock, so a phone set to the wrong time doesn't decide
 *  which change is newer. Updated from every answer the store gives. */
let clockOffset = 0;
function noteServerTime(serverNow: unknown, sentAt: number) {
  if (typeof serverNow !== 'number' || !Number.isFinite(serverNow)) return;
  clockOffset = serverNow - (sentAt + Date.now()) / 2;
}

/** Now, by the link store's clock (as far as this device knows it). */
function storeNow(): number { return Math.round(Date.now() + clockOffset); }

export const UPDATE_NEEDED = 'Your linked data was saved by a newer version of Frozen Codex. Your data here is safe: close and reopen the app to update it, then syncing carries on. You can keep using the app meanwhile.';

// ---------------------------------------------------------------- edit journal
/** When each section of the linked profile was last changed on this device, by the store's clock. Kept across
 *  restarts, so a change made offline keeps the time it was made, not the time it was finally sent. */
const EDITS_KEY = 'frozen-codex-edits';
let edits: { profileId: string; times: Record<string, number> } | null = null;
let editsTimer: ReturnType<typeof setTimeout> | undefined;
async function loadEdits() {
  if (edits) return;
  try { const raw = await AsyncStorage.getItem(EDITS_KEY); edits = raw ? JSON.parse(raw) : null; } catch { edits = null; }
}
function saveEditsSoon() {
  clearTimeout(editsTimer);
  editsTimer = setTimeout(() => { AsyncStorage.setItem(EDITS_KEY, JSON.stringify(edits)).catch(() => undefined); }, 500);
}
function noteEdit(profileId: string, keys: string[]) {
  if (!edits || edits.profileId !== profileId) edits = { profileId, times: {} };
  const t = storeNow();
  for (const k of keys) edits.times[k] = t;
  saveEditsSoon();
}
function editTimes(profileId: string): Record<string, number> { return edits?.profileId === profileId ? { ...edits.times } : {}; }
/** Forgets edits that are now online; edits made after `upTo` (during the upload) stay for the next sync. */
async function clearEdits(profileId: string, upTo: number) {
  if (!edits || edits.profileId !== profileId) return;
  for (const [k, t] of Object.entries(edits.times)) if (t <= upTo) delete edits.times[k];
  clearTimeout(editsTimer);
  await AsyncStorage.setItem(EDITS_KEY, JSON.stringify(edits)).catch(() => undefined);
}

interface Remote { rev: number; units: Units }

async function request(method: string, id: string, body?: unknown): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  const sentAt = Date.now();
  try {
    const res = await fetch(`${SYNC_URL}/v1/box/${id}`, { method, signal: ctrl.signal, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
    const now = Number(res.headers.get('X-Store-Time'));
    if (now) noteServerTime(now, sentAt);
    return res;
  } catch { throw new Error('Could not reach the link store. Check your internet connection.'); }
  finally { clearTimeout(timer); }
}

function readRemote(key: Uint8Array, body: { rev?: number; data?: string }): Remote {
  if (!body.data) return { rev: body.rev ?? 0, units: {} };
  let parsed: { protocol?: number; schema?: number; units?: Units };
  try { parsed = JSON.parse(open(key, body.data)); }
  catch (e) { throw new Error(e instanceof Error && e.message.includes('newer') ? e.message : 'The linked data could not be unlocked. The link code may be wrong.'); }
  const protocol = typeof parsed.protocol === 'number' ? parsed.protocol : 1;
  if ((parsed.schema ?? 0) > BACKUP_SCHEMA || protocol > SYNC_PROTOCOL) throw new Error(UPDATE_NEEDED);
  return { rev: body.rev ?? 0, units: upgradeUnits(parsed.units ?? {}, protocol) };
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
const lastRecovery = new Map<string, number>();

/** Heroes the app knows now, including ones added by a data update (falls back to the bundled list). */
async function knownHeroes() {
  try { const list = await listHeroes(); return list.length ? list : heroes; } catch { return heroes; }
}

type ApplyResult = { status: 'applied'; dropped: string[] } | { status: 'stale' | 'moved' };

/**
 * Puts merged data into the app. Everything is checked like a backup first. Nothing is applied if the player
 * switched profile (`moved`) or changed something (`stale`) since `before` was taken; the caller then starts again.
 */
async function applyMerged(merged: Units, profileId: string, before: string): Promise<ApplyResult> {
  const wanted = liveValues(merged);
  const known = await knownHeroes();
  const st0 = useAppStore.getState();
  const current0 = profileUnits(st0);
  const changed = new Set<string>();
  for (const u of new Set([...Object.keys(current0), ...Object.keys(wanted)])) {
    if (fingerprint(current0[u]) !== fingerprint(wanted[u])) changed.add(unitKey(u));
  }
  let checked: Record<string, unknown> = {};
  if (changed.size) {
    const joined = joinUnits(wanted, PROFILE_KEYS);
    // Each device keeps its own dark/2D view of a plan.
    if (Array.isArray(joined.hives)) joined.hives = (joined.hives as { id: string }[]).map((h) => {
      const mine = st0.hives.find((x) => x.id === h.id);
      return { ...h, ...(mine?.dark ? { dark: true } : {}), ...(mine?.flat ? { flat: true } : {}) };
    });
    const candidate = { ...selectPersisted(st0), ...joined };
    checked = validateBackup<PersistedState>({ app: 'frozen-codex', schema: BACKUP_SCHEMA, profile: candidate }, known).data as Record<string, unknown>;
    if (Date.now() - (lastRecovery.get(profileId) ?? 0) > 30 * 60_000) {
      if (useAppStore.getState().activeProfile !== profileId) return { status: 'moved' };
      const name = st0.profiles.find((p) => p.id === profileId)?.name ?? '';
      await saveRecovery(profileId, name, selectPersisted(st0));
      lastRecovery.set(profileId, Date.now());
    }
  }
  // Checked again right before writing, with nothing awaited in between.
  const st = useAppStore.getState();
  if (st.activeProfile !== profileId) return { status: 'moved' };
  if (fingerprint(profileUnits(st)) !== before) return { status: 'stale' };
  if (changed.size) {
    const patch: Record<string, unknown> = {};
    for (const k of changed) if (k in checked) patch[k] = checked[k];
    applying = true;
    try { useAppStore.setState(patch as Partial<PersistedState>); } finally { applying = false; }
  }
  // Units the check refused (for example a hero this device doesn't know yet) are kept online, never deleted.
  const after = profileUnits(useAppStore.getState());
  return { status: 'applied', dropped: Object.keys(wanted).filter((u) => !(u in after)) };
}

/** Linking, joining, syncing and unlinking all run one at a time through this queue. */
let chain: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const p = chain.then(fn);
  chain = p.catch(() => undefined);
  return p;
}
let pendingSync: Promise<void> | null = null;
/** Set when this device was unlinked because the online copy was deleted elsewhere. */
export let unlinkNotice = '';
export function clearUnlinkNotice() { unlinkNotice = ''; }

/** True while `link` is still this device's link (it wasn't unlinked or replaced meanwhile). */
async function stillLinked(link: LinkInfo) { return (await getLink())?.code === link.code; }

/** Sends this device's changes and gets the other devices' changes. Safe to call often. */
export function syncNow(): Promise<void> {
  if (pendingSync) return pendingSync;
  pendingSync = serial(doSync).finally(() => { pendingSync = null; });
  return pendingSync;
}

async function doSync(): Promise<void> {
  {
    let link = await getLink();
    if (!link || !syncAvailable()) return;
    if (useAppStore.getState().activeProfile !== link.profileId) return;
    busy = true; emit();
    try {
      const { id, key } = keysFromCode(link.code);
      for (let attempt = 0; attempt < 6; attempt++) {
        // Fetch first: the answer corrects this device's clock before any change is given a time.
        const found = await fetchRemote(link.code);
        if (!(await stillLinked(link))) return;
        if (!found && link.rev > 0) {
          // Another device chose "Unlink and delete online copy": stop here instead of uploading it again.
          unlinkNotice = 'The online copy was deleted from another device, so this device was unlinked. Your data is still here.';
          await saveLink(null);
          return;
        }
        const st = useAppStore.getState();
        if (st.activeProfile !== link.profileId) return;
        const current = profileUnits(st);
        const before = fingerprint(current);
        const startedAt = storeNow();
        const seen = stampLocal(current, link.seen, startedAt, editTimes(link.profileId));
        const local: Units = {};
        for (const [u, s] of Object.entries(seen)) {
          if (u in current) local[u] = { t: s.t, v: current[u] };
          // Kept units this device can't show aren't deletions: leave the online copy alone.
          else if (!link.seen[u]?.keep) local[u] = { t: s.t };
        }
        const remote = found ?? { rev: 0, units: {} };
        const merged = dropOldTombstones(mergeUnits(remote.units, local), Date.now());
        const applied = await applyMerged(merged, link.profileId, before);
        if (applied.status === 'moved') return;
        if (applied.status === 'stale') continue; // The player changed something meanwhile: start again with it.
        if (!(await stillLinked(link))) return;
        // Remember what was just applied with its real change times, before uploading. If the upload is refused
        // (another device saved first) or the app closes, downloaded values are never mistaken for new local edits.
        const dropped = new Set(applied.status === 'applied' ? applied.dropped : []);
        const nextSeen: LinkInfo['seen'] = {};
        for (const [u, r] of Object.entries(merged)) nextSeen[u] = { f: r.v === undefined ? '-' : fingerprint(r.v), t: r.t, ...(dropped.has(u) ? { keep: true } : {}) };
        link = { ...link, seen: nextSeen };
        await saveLink(link);
        let rev = remote.rev;
        if (fingerprint(merged) !== fingerprint(remote.units)) {
          const data = seal(key, JSON.stringify({ protocol: SYNC_PROTOCOL, schema: BACKUP_SCHEMA, units: merged }), randomBytes(12));
          const res = await request('PUT', id, { rev: remote.rev, data, proto: SYNC_PROTOCOL });
          if (res.status === 426) throw new Error(UPDATE_NEEDED);
          if (res.status === 409) continue; // Another device saved first: merge again on top of it.
          if (res.status === 413) throw new Error('Your data is too big to sync (over 1 MB). Delete some old hive plans and try again.');
          if (!res.ok) throw new Error(`The link store answered with an error (${res.status}). Try again later.`);
          rev = ((await res.json()) as { rev: number }).rev;
        }
        if (!(await stillLinked(link))) return;
        link = { ...link, rev, offset: clockOffset, lastSync: new Date().toISOString(), lastError: undefined };
        await saveLink(link);
        await clearEdits(link.profileId, startedAt);
        return;
      }
      throw new Error('Your data kept changing while syncing. Try Sync now again in a moment.');
    } catch (e) {
      const cur = await getLink();
      if (cur && link && cur.code === link.code) await saveLink({ ...cur, lastError: e instanceof Error ? e.message : String(e) });
      throw e;
    } finally {
      busy = false; emit();
    }
  }
}


/** Starts a new link from this device's data. Returns the code to enter on the other device. */
export function createLink(): Promise<string> { return serial(createLinkNow); }
async function createLinkNow(): Promise<string> {
  if (!syncAvailable()) throw new Error('Linking is not available in this version.');
  const code = newCode();
  unlinkNotice = '';
  // Settings still at their starting values count as oldest, so they never replace real data from a device linked later.
  const defaults = profileUnits(defaultState);
  const seen: LinkInfo['seen'] = {};
  for (const [u, v] of Object.entries(profileUnits(useAppStore.getState()))) if (u in defaults && fingerprint(defaults[u]) === fingerprint(v)) seen[u] = { f: fingerprint(v), t: 0 };
  await saveLink({ code, profileId: useAppStore.getState().activeProfile, seen, rev: 0 });
  try { await doSync(); } catch (e) { await saveLink(null); throw e; }
  return code;
}

/** Joins a link made on another device. Where both devices have the same thing, the other device's copy is
 *  kept; anything only this device has is added. A recovery copy of this profile is saved first. */
export function joinLink(text: string): Promise<void> { return serial(() => joinLinkNow(text)); }
async function joinLinkNow(text: string): Promise<void> {
  if (!syncAvailable()) throw new Error('Linking is not available in this version.');
  const code = normalizeCode(text);
  if (!code) throw new Error('That is not a whole link code. It has 25 letters and numbers, like ABCDE-FGHJK-MNPQR-STVWX-YZ012.');
  const profileId = useAppStore.getState().activeProfile;
  const remote = await fetchRemote(code);
  if (!remote) throw new Error('No linked data was found for this code. Check the code, or link again from the other device.');
  const moved = () => new Error('You switched profile while linking, so nothing was changed. Open the profile you want to link and try again.');
  if (useAppStore.getState().activeProfile !== profileId) throw moved();
  const st = useAppStore.getState();
  const name = st.profiles.find((p) => p.id === st.activeProfile)?.name ?? '';
  await saveRecovery(st.activeProfile, name, selectPersisted(st));
  lastRecovery.set(st.activeProfile, Date.now());
  if (useAppStore.getState().activeProfile !== profileId) throw moved();
  // This device's copies count as older than anything already linked (time 1), and settings still at their
  // starting values as oldest of all (time 0), so they never replace real data from the other device.
  const defaults = profileUnits(defaultState);
  const seen: LinkInfo['seen'] = {};
  for (const [u, v] of Object.entries(profileUnits(useAppStore.getState()))) seen[u] = { f: fingerprint(v), t: u in defaults && fingerprint(defaults[u]) === fingerprint(v) ? 0 : 1 };
  unlinkNotice = '';
  await saveLink({ code, profileId, seen, rev: remote.rev });
  try { await doSync(); } catch (e) { await saveLink(null); throw e; }
}

/** Stops syncing on this device. Its data stays. With `deleteOnline`, the scrambled copy in the link store is
 *  removed too, which also stops every other device linked with this code. */
export function unlink(deleteOnline: boolean): Promise<void> { return serial(() => unlinkNow(deleteOnline)); }
async function unlinkNow(deleteOnline: boolean): Promise<void> {
  const link = await getLink();
  if (!link) return;
  // Unlinked first, so no sync can start and upload the copy again while it is being deleted.
  await saveLink(null);
  if (!deleteOnline) return;
  let res: Response;
  try { res = await request('DELETE', keysFromCode(link.code).id); }
  catch (e) { await saveLink(link); throw e; }
  if (!res.ok && res.status !== 404) {
    await saveLink(link);
    throw new Error(`Could not delete the online copy (${res.status}). Nothing was changed. Try again.`);
  }
}

let started = false;
/** Syncs on start, when the app comes back, a few seconds after each change, and every minute while open. */
export function startAutoSync(): void {
  if (started || !syncAvailable()) return;
  started = true;
  const quiet = () => { syncNow().catch(() => undefined); };
  let timer: ReturnType<typeof setTimeout> | undefined;
  loadEdits().catch(() => undefined);
  useAppStore.subscribe((now, prev) => {
    if (applying || !cached) return;
    // Only real edits to the linked profile; switching profile isn't an edit.
    if (now.activeProfile !== prev.activeProfile || now.activeProfile !== cached.profileId) return;
    const changed = PROFILE_KEYS.filter((k) => now[k] !== prev[k]);
    if (!changed.length) return;
    noteEdit(cached.profileId, changed);
    clearTimeout(timer);
    timer = setTimeout(quiet, 3000);
  });
  AppState.addEventListener('change', (s) => { if (s === 'active') quiet(); });
  if (Platform.OS === 'web' && typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) quiet(); });
  setInterval(() => { if (AppState.currentState === 'active' || Platform.OS === 'web') quiet(); }, 60_000);
  getLink().then(quiet).catch(() => undefined);
}
