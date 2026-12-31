/**
 * Device linking: the parts that need no phone or network, so they can be tested on their own.
 *
 * A link code is 125 random bits written as 25 letters and digits. From it each device works out
 *  - a mailbox id (a one-way hash: the server can't get the code back from it), and
 *  - a separate 256-bit key that locks the data before it leaves the device.
 * The server only ever holds the mailbox id and scrambled text.
 */
import { gcm } from '@noble/ciphers/aes.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { mergeChronicle } from './keep/chronicle';
import type { ChronEvent } from './keep/types';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

/** Crockford base32: no I, L, O or U, so codes are easy to read out and type. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const CODE_CHARS = 25;

export function codeFromBytes(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5 && out.length < CODE_CHARS) { out += ALPHABET[(value >>> (bits - 5)) & 31]; bits -= 5; }
    value &= (1 << bits) - 1;
  }
  if (out.length < CODE_CHARS) throw new Error('Not enough random bytes for a link code');
  return out;
}

/** "ABCDEFGHJK..." → "ABCDE-FGHJK-…" */
export function formatCode(code: string): string {
  return code.match(/.{1,5}/g)?.join('-') ?? code;
}

/** Accepts the code with or without dashes or spaces, in any case, and with O/I/L typed for 0/1/1.
 *  Returns null when it isn't a whole code. */
export function normalizeCode(text: string): string | null {
  const c = text.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (c.length !== CODE_CHARS) return null;
  for (const ch of c) if (!ALPHABET.includes(ch)) return null;
  return c;
}

export interface LinkKeys { id: string; key: Uint8Array }

export function keysFromCode(code: string): LinkKeys {
  const secret = utf8ToBytes(`frozen-codex-link:${code}`);
  return {
    id: bytesToHex(sha256(utf8ToBytes(`frozen-codex-mailbox:${code}`))),
    key: hkdf(sha256, secret, utf8ToBytes('frozen-codex-sync'), utf8ToBytes('data key v1'), 32),
  };
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function toB64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    s += B64[(n >> 18) & 63]! + B64[(n >> 12) & 63]! + (i + 1 < bytes.length ? B64[(n >> 6) & 63]! : '=') + (i + 2 < bytes.length ? B64[n & 63]! : '=');
  }
  return s;
}
function fromB64(s: string): Uint8Array {
  const clean = s.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let bits = 0;
  let value = 0;
  let j = 0;
  for (const ch of clean) {
    const v = B64.indexOf(ch);
    if (v < 0) throw new Error('Bad data');
    value = (value << 6) | v;
    bits += 6;
    if (bits >= 8) { out[j++] = (value >>> (bits - 8)) & 255; bits -= 8; value &= (1 << bits) - 1; }
  }
  return out;
}

/** Locks text with AES-256-GCM. `nonce` must be 12 fresh random bytes for every call. */
export function seal(key: Uint8Array, text: string, nonce: Uint8Array): string {
  if (nonce.length !== 12) throw new Error('Nonce must be 12 bytes');
  const ct = gcm(key, nonce).encrypt(utf8ToBytes(text));
  const all = new Uint8Array(12 + ct.length);
  all.set(nonce);
  all.set(ct, 12);
  return `v1.${toB64(all)}`;
}

/** Unlocks text from seal(). Throws if the key is wrong or anything was changed. */
export function open(key: Uint8Array, data: string): string {
  if (!data.startsWith('v1.')) throw new Error('This linked data is from a newer app version. Update the app.');
  const all = fromB64(data.slice(3));
  if (all.length < 28) throw new Error('Bad data');
  const pt = gcm(key, all.slice(0, 12)).decrypt(all.slice(12));
  return new TextDecoder().decode(pt);
}

// ---------------------------------------------------------------- merging

/**
 * The change time for an edit made now: this device's clock corrected by `offset` (the link store's clock minus
 * this device's), and always later than every change already seen, so a device whose clock is set wrong can't
 * make its edits look older or newer than they are by more than the correction leaves.
 * Two edits to the same thing: the later change time wins; an exact tie goes to the larger fingerprint, so every
 * device picks the same one.
 */
export function changeTime(localNow: number, offset: number, seen: Record<string, { t: number }>): number {
  let max = 0;
  for (const s of Object.values(seen)) if (s.t > max) max = s.t;
  return Math.max(Math.round(localNow + offset), max + 1);
}

/** One piece of synced data, with the time it was last changed. No `v` means it was deleted. */
export interface Unit { t: number; v?: unknown }
export type Units = Record<string, Unit>;

/** Parts where each item is synced on its own, so two devices editing different heroes or hives don't clash. */
const BY_ITEM = ['roster', 'hives', 'curioChoice', 'soulficeChoice', 'speedups', 'myStats', 'savedCalcs', 'cooldowns', 'bagInventory', 'wishlist', 'formations', 'relocated', 'armouryInventory', 'keepOverrides', 'trophies', 'eventProgress', 'eventThemes', 'myStatsAt', 'homeFocus', 'briefingState', 'checklist'] as const;

/** Keys added to BY_ITEM in protocols 3 and 4; older data held each as one unit. */
const BY_ITEM_ADDED = ['wishlist', 'formations', 'relocated', 'armouryInventory', 'keepOverrides', 'trophies', 'eventProgress', 'eventThemes', 'myStatsAt', 'homeFocus', 'briefingState', 'checklist'] as const;

/** Lists synced one entry at a time (protocol 4; the Chronicle since 5): "keepGoals/<id>", with the order kept in the unit "keepGoals". */
const LISTS = ['keepGoals', 'mailDesigns', 'armouryPlans', 'castles', 'claimedCodes', 'favouriteHeroes', 'favouriteEvents', 'bonusBase', 'chronicle'] as const;
const listSince = (k: string) => (k === 'chronicle' ? 5 : 4);
type ListKey = (typeof LISTS)[number];
const isList = (k: string): k is ListKey => (LISTS as readonly string[]).includes(k);
/** A list's entries with a steady id for each. Saved messages have none, so theirs comes from what they hold;
 *  a plain text (a gift code, a hero's name) is its own id. */
function listEntries(k: ListKey, v: unknown): [string, unknown][] {
  const list = k === 'armouryPlans' ? (isMap(v) ? v.plans : null) : v;
  if (!Array.isArray(list)) return [];
  const used = new Set<string>();
  return list.flatMap((x): [string, unknown][] => {
    if (typeof x === 'string' && x && !used.has(x)) { used.add(x); return [[x, x]]; }
    if (!isMap(x)) return [];
    const own = k === 'mailDesigns' ? fingerprint([x.name, x.code]) : x.id;
    if (typeof own !== 'string' || !own) return [];
    let id = own;
    for (let i = 2; used.has(id); i++) id = `${own}#${i}`;
    used.add(id);
    return [[id, x]];
  });
}

/** Daily checklist ticks are synced one at a time: "checklist/<day 0-6>|<castle>:<item>" holding the date and the tick.
 *  With only seven days in the name, old days are written over instead of piling up. */
const checkDay = (date: string) => { const t = Date.parse(date); return Number.isFinite(t) ? Math.floor(t / 86_400_000) % 7 : 0; };

/** Relocation ticks are synced one castle at a time: "relocated/<hiveId>|<castle>". */
const TICK = '|';

/** Keys whose nested lists are synced entry by entry too (e.g. each building level on its own). */
const NESTED = ['citadel', 'library'] as const;
/** The protocol each of those was first split in. */
const NESTED_SINCE: Record<string, number> = { citadel: 2, library: 4 };
const isMap = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** The top-level key a unit belongs to: "citadel.equipLevels/x" → "citadel". */
export function unitKey(u: string): string { return u.split(/[/.]/)[0]!; }

/** Splits profile data into units: "roster/<heroId>", "hives/<hiveId>", or a whole key like "citadel". */
export function splitUnits(data: Record<string, unknown>, keys: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of keys) {
    const v = data[k];
    if (v === undefined) continue;
    if ((BY_ITEM as readonly string[]).includes(k)) {
      if (k === 'hives') {
        if (!Array.isArray(v)) continue;
        // How a plan is shown (dark background, 2D view, coordinates) belongs to each device and isn't synced.
        v.forEach((h: { id?: unknown; dark?: unknown; flat?: unknown; coords?: unknown }, i: number) => {
          if (!h || typeof h.id !== 'string') return;
          const { dark: _d, flat: _f, coords: _c, moved: _m, ...plan } = h as typeof h & { moved?: unknown };
          out[`hives/${h.id}`] = { ...plan, _order: i };
        });
      } else if (k === 'checklist') {
        if (isMap(v) && isMap(v.done) && typeof v.dateKey === 'string') for (const [id, on] of Object.entries(v.done)) out[`checklist/${checkDay(v.dateKey)}${TICK}${id}`] = { d: v.dateKey, on };
      } else if (k === 'relocated' && isMap(v)) {
        for (const [hid, list] of Object.entries(v)) if (Array.isArray(list)) for (const c of list) out[`relocated/${hid}${TICK}${c}`] = true;
      } else if (v && typeof v === 'object') {
        for (const [id, item] of Object.entries(v as Record<string, unknown>)) out[`${k}/${id}`] = item;
      }
    } else if (isList(k)) {
      const entries = listEntries(k, v);
      for (const [id, x] of entries) out[`${k}/${id}`] = x;
      // The Chronicle is ordered by date, so it needs no saved order.
      out[k] = { _ids: k === 'chronicle' ? [] : entries.map(([id]) => id) };
      if (k === 'armouryPlans' && isMap(v) && v.active !== undefined) out['armouryPlans.active'] = v.active;
    } else if ((NESTED as readonly string[]).includes(k) && isMap(v)) {
      const maps: string[] = [];
      for (const [f, fv] of Object.entries(v)) {
        if (isMap(fv)) { maps.push(f); for (const [id, item] of Object.entries(fv)) out[`${k}.${f}/${id}`] = item; }
        else if (fv !== undefined) out[`${k}.${f}`] = fv;
      }
      out[k] = { _maps: maps.sort() };
    } else out[k] = v;
  }
  return out;
}

/** Rebuilds profile data from units (the reverse of splitUnits). Only keys with at least one unit, or
 *  per-item keys in `keys`, are returned. */
export function joinUnits(units: Record<string, unknown>, keys: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of keys) if ((BY_ITEM as readonly string[]).includes(k)) out[k] = k === 'hives' ? [] : k === 'checklist' ? { dateKey: '', done: {} } : {};
  const hives: { _order: number }[] = [];
  const lists: Partial<Record<ListKey, Record<string, unknown>>> = {};
  const nested: [string, string, string, unknown][] = [];
  const scalarsNested: [string, string, unknown][] = [];
  for (const [u, v] of Object.entries(units)) {
    // Names that would change JavaScript's own objects are never ours.
    if (/__proto__|\.(constructor|prototype)(\/|$)/.test(u)) continue;
    const slash = u.indexOf('/');
    const dot0 = u.indexOf('.');
    if (slash < 0 && dot0 > 0) { scalarsNested.push([u.slice(0, dot0), u.slice(dot0 + 1), v]); continue; }
    if (slash < 0) {
      if (!keys.includes(u)) continue;
      if (isList(u)) { lists[u] ??= {}; continue; }
      if ((NESTED as readonly string[]).includes(u) && isMap(v) && Array.isArray(v._maps)) {
        const { _maps, ...scalars } = v as Record<string, unknown> & { _maps: string[] };
        const obj: Record<string, unknown> = { ...scalars };
        for (const f of _maps) obj[f] = {};
        out[u] = obj;
      } else out[u] = v;
      continue;
    }
    const dot = u.indexOf('.');
    if (dot > 0 && dot < slash) { nested.push([u.slice(0, dot), u.slice(dot + 1, slash), u.slice(slash + 1), v]); continue; }
    const k = u.slice(0, slash);
    if (!keys.includes(k)) continue;
    if (k === 'hives') hives.push(v as { _order: number });
    else if (isList(k)) (lists[k] ??= {})[u.slice(slash + 1)] = v;
    else if (k === 'checklist') {
      // Only the newest day counts.
      const rest = u.slice(slash + 1); const bar = rest.indexOf(TICK); const c = out.checklist as { dateKey: string; done: Record<string, unknown> };
      if (bar <= 0 || !isMap(v) || typeof v.d !== 'string' || v.d < c.dateKey) continue;
      if (v.d > c.dateKey) { c.dateKey = v.d; c.done = {}; }
      c.done[rest.slice(bar + 1)] = v.on;
    }
    else if (k === 'relocated') {
      const rest = u.slice(slash + 1); const bar = rest.indexOf(TICK);
      if (bar <= 0 || v !== true) continue;
      const m = out.relocated as Record<string, string[]>; (m[rest.slice(0, bar)] ??= []).push(rest.slice(bar + 1));
    }
    else (out[k] as Record<string, unknown>)[u.slice(slash + 1)] = v;
  }
  for (const [k, items] of Object.entries(lists) as [ListKey, Record<string, unknown>][]) {
    const base = isMap(units[k]) ? (units[k] as { _ids?: unknown }) : {};
    const order = Array.isArray(base._ids) ? (base._ids as string[]) : [];
    // In the saved order; entries another device added meanwhile go last.
    const at = new Map(order.map((id, i) => [id, i]));
    const list = Object.keys(items).sort((a, b) => (at.get(a) ?? order.length) - (at.get(b) ?? order.length) || (a < b ? -1 : 1)).map((id) => items[id]);
    out[k] = k === 'armouryPlans' ? { plans: list } : k === 'chronicle' ? mergeChronicle((list as ChronEvent[]).filter((e) => isMap(e) && typeof e.at === 'string' && typeof e.id === 'string')) : list;
  }
  for (const [k, f, v] of scalarsNested) {
    if (keys.includes(k) && isMap(out[k])) (out[k] as Record<string, unknown>)[f] = v;
  }
  for (const [k, f, id, v] of nested) {
    if (!keys.includes(k) || !isMap(out[k])) continue;
    const obj = out[k] as Record<string, unknown>;
    if (!isMap(obj[f])) obj[f] = {};
    (obj[f] as Record<string, unknown>)[id] = v;
  }
  if (keys.includes('hives')) {
    out.hives = hives.sort((a, b) => (a._order ?? 0) - (b._order ?? 0)).map((h) => { const { _order, ...rest } = h; return rest; });
  }
  return out;
}

/** A short fingerprint of a value, to tell whether it changed since the last sync. */
export function fingerprint(v: unknown): string {
  return bytesToHex(sha256(utf8ToBytes(JSON.stringify(v) ?? 'undefined'))).slice(0, 24);
}

/**
 * Marks what changed on this device since the last sync.
 * `seen` holds each unit's fingerprint and time from the last sync. Returns the new record.
 */
export function stampLocal(current: Record<string, unknown>, seen: Record<string, { f: string; t: number; r?: string }>, now: number, editTimes: Record<string, number> = {}): Record<string, { f: string; t: number; r?: string }> {
  // A change gets the time the player made it (from the edit journal, by section) when known, else `now`;
  // always later than that unit's previous change, but never pushed past other devices' newer edits.
  const when = (u: string) => {
    const e = editTimes[u];
    // '~' marks a value that may have changed before an app update, at an unknown time (see upgradeSeen).
    if (e === undefined && seen[u]?.f === '~') return seen[u]!.t + 1;
    // Older versions noted a hive plan's online form, not the tidied-up form kept here: without a recorded edit
    // that isn't a new change, so it must not beat another device's newer one.
    if (e === undefined && u.startsWith('hives/') && seen[u] && seen[u]!.f !== '-') return seen[u]!.t + 1;
    return Math.max(e !== undefined && e <= now ? e : now, (seen[u]?.t ?? 0) + 1);
  };
  const next: Record<string, { f: string; t: number; r?: string }> = {};
  for (const [u, v] of Object.entries(current)) {
    const f = fingerprint(v);
    next[u] = seen[u]?.f === f ? seen[u]! : { f, t: when(u) };
  }
  for (const [u, s] of Object.entries(seen)) if (!(u in current)) next[u] = s.f === '-' ? s : { f: '-', t: when(u) };
  return next;
}

/** Version of the synced data format. 1 = whole Citadel in one unit (app 2.0.0-2.0.2); 2 = Citadel split into
 *  single settings and entries; 3 = wish list, saved marches and relocation ticks split per item;
 *  4 = the guide library, goals, saved messages, Armoury plans and counts, own costs, achievements,
 *  event scores, claimed codes, favourites, castles and daily ticks split per item; 5 = Chronicle entries split. Older data is converted on reading, keeping each value's change time. */
export const SYNC_PROTOCOL = 5;

/** Converts units saved in an older format to the current one, keeping change times, so a newer value saved in
 *  the old format still beats an older value saved in the new one. */
export function upgradeUnits(units: Units, protocol: number): Units {
  units = stripViewPrefs(units);
  if (protocol >= SYNC_PROTOCOL) return units;
  const out: Units = {};
  const legacy: [string, Unit][] = [];
  for (const [u, r] of Object.entries(units)) {
    if (protocol < (NESTED_SINCE[u] ?? 0) && isMap(r.v)) legacy.push([u, r]);
    else if (isList(u) && protocol < listSince(u)) {
      // Old whole list: each entry becomes its own unit with the old change time.
      if (r.v !== undefined) for (const [k, v] of Object.entries(splitUnits({ [u]: r.v }, [u]))) if (!out[k] || r.t > out[k]!.t) out[k] = { t: r.t, v };
    }
    else if ((BY_ITEM_ADDED as readonly string[]).includes(u)) {
      // Old whole-map unit: each item becomes its own unit with the old change time (newer per-item units win).
      if (isMap(r.v)) for (const [k, v] of Object.entries(splitUnits({ [u]: r.v }, [u]))) if (!out[k] || r.t > out[k]!.t) out[k] = { t: r.t, v };
    } else if (!out[u] || r.t > out[u]!.t) out[u] = r;
  }
  // Old Citadel unit: every setting and entry becomes its own unit with the old unit's change time. Where the
  // new format already holds the same value, the newer change time wins.
  const put = (k: string, r: Unit) => { if (!out[k] || r.t > out[k]!.t) out[k] = r; };
  for (const [u, r] of legacy) {
    const maps = Array.isArray((r.v as { _maps?: unknown })._maps) ? (r.v as { _maps: string[] })._maps : [];
    const exploded = splitUnits({ [u]: { ...(r.v as Record<string, unknown>), _maps: undefined } }, [u]);
    for (const [k, v] of Object.entries(exploded)) {
      if (k === u) out[k] = { t: r.t, v: { _maps: [...new Set([...(v as { _maps: string[] })._maps, ...maps])].sort() } };
      else put(k, { t: r.t, v });
    }
  }
  return out;
}

/** Removes a hive plan's dark/2D view from synced units: older app versions sent it, but it belongs to each device. */
export function stripViewPrefs(units: Units): Units {
  let out: Units | null = null;
  for (const [u, r] of Object.entries(units)) {
    if (!u.startsWith('hives/') || !isMap(r.v) || !('dark' in r.v || 'flat' in r.v || 'coords' in r.v || 'moved' in r.v)) continue;
    const { dark: _d, flat: _f, coords: _c, moved: _m, ...plan } = r.v as Record<string, unknown>;
    (out ??= { ...units })[u] = { ...r, v: plan };
  }
  return out ?? units;
}

/** Brings the record of what was last synced into the current format after an upgrade, so values that were
 *  only split into smaller units (not edited) aren't mistaken for new edits. Units with a recorded edit are left
 *  for stampLocal to treat as edits. */
export function upgradeSeen(seen: Record<string, { f: string; t: number; keep?: boolean }>, current: Record<string, unknown>, editTimes: Record<string, number>, legacy: Record<string, unknown> = {}, now = Infinity, protocol = 1): Record<string, { f: string; t: number; keep?: boolean }> {
  const out = { ...seen };
  // The old format noted one edit time for the whole section: what was changed in it counts from then.
  const since = (n: string, t: number) => { const e = editTimes[n]; return e !== undefined && e <= now ? Math.max(t, e - 1) : t; };
  for (const n of BY_ITEM_ADDED) {
    const old = seen[n];
    if (!old) continue;
    delete out[n];
    for (const [u, v] of Object.entries(current)) {
      if (unitKey(u) !== n || u in seen || u in editTimes) continue;
      const unchanged = n in legacy && fingerprint(legacy[n]) === old.f;
      out[u] = unchanged ? { f: fingerprint(v), t: old.t } : { f: '~', t: since(n, old.t) };
    }
  }
  for (const n of [...NESTED, ...LISTS]) {
    if (protocol >= (NESTED_SINCE[n] ?? listSince(n))) continue;
    const old = seen[n];
    // Only a record from the old format: the whole Citadel (or library, or list) as one unit, nothing split out.
    if (!old || Object.keys(seen).some((k) => k !== n && unitKey(k) === n)) continue;
    for (const [u, v] of Object.entries(current)) {
      if (u !== n && unitKey(u) !== n) continue;
      if (u !== n && u in seen) continue;
      if (u in editTimes) continue;
      // If the section changed since the last sync (an unsent edit made before the update), we can't tell which
      // value changed: every value counts as changed just after the last sync, so it beats what was synced then
      // but loses to anything another device changed since.
      const unchanged = n in legacy && fingerprint(legacy[n]) === old.f;
      out[u] = unchanged ? { f: fingerprint(v), t: old.t } : { f: '~', t: since(n, old.t) };
    }
  }
  return out;
}

/**
 * Deletions made while a section was still one unit, worked out once, when this device first syncs in the new format
 * (a missing entry would otherwise look new and come back). `drop`: entries this device still has that were deleted
 * elsewhere. `gone`: entries still online that were deleted here, with the time. Where both sides changed the
 * section, nothing is taken as deleted.
 */
export function upgradeDeletions(seen: Record<string, { f: string; t: number; r?: string }>, protocol: number, current: Record<string, unknown>, online: Units, editTimes: Record<string, number>, legacy: Record<string, unknown>): { drop: Set<string>; gone: Record<string, number> } {
  const drop = new Set<string>(); const gone: Record<string, number> = {};
  const split: [string, number][] = [...BY_ITEM_ADDED.map((n): [string, number] => [n, n === 'wishlist' || n === 'formations' || n === 'relocated' ? 3 : 4]), ...LISTS.map((n): [string, number] => [n, listSince(n)]), ...Object.entries(NESTED_SINCE)];
  for (const [n, first] of split) {
    const old = seen[n];
    // `r`: this device couldn't show everything in it, so something missing here may never have been deleted.
    if (protocol >= first || !old || old.r || Object.keys(seen).some((k) => k !== n && unitKey(k) === n)) continue;
    const edited = Object.keys(editTimes).some((k) => unitKey(k) === n);
    if (!edited && fingerprint(legacy[n]) === old.f) {
      for (const u of Object.keys(current)) if (u !== n && unitKey(u) === n && !(u in online)) drop.add(u);
    } else {
      // Same change time as at this device's last sync: it was here then.
      for (const [u, r] of Object.entries(online)) if (u !== n && unitKey(u) === n && r.v !== undefined && r.t === old.t && !(u in current)) gone[u] = Math.max(editTimes[u] ?? editTimes[n] ?? 0, old.t + 1);
    }
  }
  return { drop, gone };
}

/** The newest version of every unit from both sides. Ties go to the larger fingerprint so every device picks the same one. */
export function mergeUnits(a: Units, b: Units): Units {
  const out: Units = { ...a };
  for (const [u, rb] of Object.entries(b)) {
    const ra = out[u];
    if (!ra || rb.t > ra.t || (rb.t === ra.t && fingerprint(rb.v) > fingerprint(ra.v))) out[u] = rb;
  }
  return out;
}

/** Units that are still there (not deleted), as plain values. */
export function liveValues(units: Units): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [u, r] of Object.entries(units)) if ('v' in r && r.v !== undefined) out[u] = r.v;
  return out;
}

/** Deleted items are remembered for 90 days so a device that was offline doesn't bring them back, then forgotten. */
export const TOMBSTONE_DAYS = 90;
export function dropOldTombstones(units: Units, now: number): Units {
  const out: Units = {};
  for (const [u, r] of Object.entries(units)) if (r.v !== undefined || now - r.t < TOMBSTONE_DAYS * 86_400_000) out[u] = r;
  return out;
}
