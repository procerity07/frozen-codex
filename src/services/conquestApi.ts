/**
 * Talks to the Conquest of Lords store on the Frozen Codex sync worker, and remembers on this device the
 * events you lead (their leader keys) and the events you signed up to (your private sign-up tokens).
 * Kept on this device only: not synced and not in backups, like the recent-tools list.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { create } from 'zustand';
import { onOtherTabChange } from '@/lib/otherTabs';
import { checkLive, checkPlan, cleanSettings, cleanSignup, type Entry, type Live, type Plan, type Settings, type Signup } from '@/lib/conquest';

const extra = Constants.expoConfig?.extra as { syncUrl?: string; conquestUrl?: string } | undefined;
/** The worker's address. A web build can point elsewhere with EXPO_PUBLIC_CONQUEST_URL (for local testing). */
export const API = (process.env.EXPO_PUBLIC_CONQUEST_URL || extra?.conquestUrl || extra?.syncUrl || '').replace(/\/+$/, '');
/** The public website, used for the links people share. */
export const SITE = 'https://frozen-codex.pages.dev';
export const eventLink = (id: string) => `${SITE}/cl/${id}`;
export const leaderLink = (id: string, key: string) => `${SITE}/cl/${id}?k=${key}`;

export interface EventView {
  settings: Settings;
  pub: Plan | null;
  live: Live | null;
  count: number;
  rev: number;
  leader: boolean;
  you?: string;
  mine?: Signup | null;
  draft?: Plan | null;
  signups?: Entry[];
}

export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }

const WORDS: Record<number, string> = {
  403: 'This needs the leader link.',
  404: 'This event was not found. It may have been deleted, or the link is wrong.',
  409: 'Someone else changed this at the same time. It has been reloaded: check and try again.',
  410: 'This sign-up was removed in the meantime. Check the list.',
  413: 'That is too much to save at once.',
  423: 'Sign-ups for this event have closed. Ask your organiser to add you.',
  429: 'Too many changes in a short time. Wait a minute and try again.',
};

async function call<T>(path: string, init: { method?: string; body?: unknown; key?: string; sid?: string } = {}): Promise<T> {
  if (!API) throw new ApiError('The planner server is not set up in this build.', 0);
  const headers: Record<string, string> = {};
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  if (init.key) headers['X-Key'] = init.key;
  if (init.sid) headers['X-Sid'] = init.sid;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15_000);
  let res: Response;
  try {
    res = await fetch(`${API}/v1/cl${path}`, { method: init.method ?? 'GET', headers, body: init.body !== undefined ? JSON.stringify(init.body) : undefined, signal: ctrl.signal });
  } catch {
    throw new ApiError("Couldn't reach the planner. Check your connection and try again.", 0);
  } finally { clearTimeout(timer); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const full = res.status === 409 && (data as { error?: string } | null)?.error === 'full';
    throw new ApiError(full ? 'This event is full (300 sign-ups). Ask your organiser to make room.' : WORDS[res.status] ?? `The planner answered with an error (${res.status}).`, res.status);
  }
  return data as T;
}

const randomToken = () => {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const b = new Uint8Array(24);
  (globalThis.crypto ?? { getRandomValues: (x: Uint8Array) => { for (let i = 0; i < x.length; i++) x[i] = Math.floor(Math.random() * 256); return x; } }).getRandomValues(b);
  return Array.from(b, (x) => a[x % a.length]).join('');
};

export const conquestApi = {
  create: (settings: Settings) => call<{ id: string; key: string; rev: number }>('', { method: 'POST', body: { settings } }),
  async get(id: string, opts: { key?: string; sid?: string } = {}): Promise<EventView> {
    const v = await call<Omit<EventView, 'signups'> & { signups?: { id: string; data: unknown; updated: number }[] }>(`/${id}`, opts);
    const signups = v.signups?.flatMap((r) => { const s = cleanSignup(r.data); return s ? [{ ...s, id: r.id, updated: r.updated }] : []; });
    return { ...v, settings: cleanSettings(v.settings), pub: checkPlan(v.pub), live: checkLive(v.live), ...('draft' in v ? { draft: checkPlan(v.draft) } : {}), mine: v.mine ? cleanSignup(v.mine) : v.mine, signups };
  },
  save: (id: string, key: string, rev: number, patch: Partial<{ settings: Settings; draft: Plan | null; pub: Plan | null; live: Live | null }>) =>
    call<{ rev: number }>(`/${id}`, { method: 'PUT', key, body: { rev, ...patch } }),
  remove: (id: string, key: string) => call(`/${id}`, { method: 'DELETE', key }),
  /** Sends or replaces a sign-up. A leader adding someone by hand passes their key (and gets a new token). */
  signup: (id: string, sid: string, data: Signup, key?: string) => call<{ id: string }>(`/${id}/s/${sid}`, { method: 'PUT', body: { data }, key }),
  withdraw: (id: string, sid: string) => call(`/${id}/s/${sid}`, { method: 'DELETE' }),
  dropSignup: (id: string, key: string, signupId: string) => call(`/${id}/r/${signupId}`, { method: 'DELETE', key }),
  /** A leader changing someone's sign-up. It keeps its id, so the person stays in the plan. */
  editSignup: (id: string, key: string, signupId: string, data: Signup) => call(`/${id}/r/${signupId}`, { method: 'PUT', key, body: { data } }),
  newToken: randomToken,
};

// ---------- what this device remembers ----------

const KEY = 'frozen-codex-conquest';
export interface Remembered { title: string; date: string; at: number }
interface ConquestState {
  loaded: boolean;
  /** Events you lead: id → leader key and a label. */
  lead: Record<string, Remembered & { key: string }>;
  /** Events you signed up to: id → your private sign-up token. */
  mine: Record<string, Remembered & { sid: string }>;
  /** Your last sign-up answers, to fill the next form. */
  last: Partial<Signup> | null;
  load: () => Promise<void>;
  rememberLead: (id: string, key: string, r: Remembered) => void;
  rememberMine: (id: string, sid: string, r: Remembered) => void;
  forget: (id: string) => void;
  forgetMine: (id: string) => void;
  setLast: (s: Signup) => void;
}
const save = (s: Pick<ConquestState, 'lead' | 'mine' | 'last'>) => { AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => undefined); };
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Reads the saved copy, keeping only entries in the right shape. */
function parse(text: string | null): Pick<ConquestState, 'lead' | 'mine' | 'last'> {
  const raw = JSON.parse(text ?? '{}');
  const label = (v: Record<string, unknown>) => ({ ...v, title: typeof v.title === 'string' ? v.title : 'Conquest of Lords', date: typeof v.date === 'string' ? v.date : '', at: typeof v.at === 'number' ? v.at : 0 });
  const pick = <T,>(o: unknown, ok: (v: Record<string, unknown>) => boolean) => (isObj(o) ? Object.fromEntries(Object.entries(o).flatMap(([k, v]) => (/^[A-Za-z0-9]{6}$/.test(k) && isObj(v) && ok(v) ? [[k, label(v)]] : []))) as T : ({} as T));
  return { lead: pick(raw.lead, (v) => typeof v.key === 'string'), mine: pick(raw.mine, (v) => typeof v.sid === 'string'), last: isObj(raw.last) ? (raw.last as Partial<Signup>) : null };
}

export const useConquest = create<ConquestState>((set, get) => ({
  loaded: false, lead: {}, mine: {}, last: null,
  load: async () => {
    if (get().loaded) return;
    try {
      set({ ...parse(await AsyncStorage.getItem(KEY)), loaded: true });
    } catch { set({ loaded: true }); }
  },
  rememberLead: (id, key, r) => { const lead = { ...get().lead, [id]: { ...r, key } }; set({ lead }); save({ ...get(), lead }); },
  rememberMine: (id, sid, r) => { const mine = { ...get().mine, [id]: { ...r, sid } }; set({ mine }); save({ ...get(), mine }); },
  forgetMine: (id) => { const mine = { ...get().mine }; delete mine[id]; set({ mine }); save({ ...get(), mine }); },
  forget: (id) => { const lead = { ...get().lead }; const mine = { ...get().mine }; delete lead[id]; delete mine[id]; set({ lead, mine }); save({ ...get(), lead, mine }); },
  setLast: (s) => { const last = { ...s, shifts: [false, false] as [boolean, boolean], ready: [false, false] as [boolean, boolean] }; set({ last }); save({ ...get(), last }); },
}));

/** Remembers a leader key from a link. When this device already has a different key for the event, the new one only
 *  replaces it if the server says it works: the saved one may be the only copy. */
export async function acceptLeaderKey(id: string, key: string): Promise<void> {
  await useConquest.getState().load();
  const had = useConquest.getState().lead[id];
  if (had?.key === key) return;
  if (had && !(await conquestApi.get(id, { key }).then((v) => v.leader, () => false))) return;
  useConquest.getState().rememberLead(id, key, { title: had?.title ?? 'Conquest of Lords', date: had?.date ?? '', at: Date.now() });
}

// Website: events saved in another tab are kept, not replaced by this tab's older list.
onOtherTabChange(KEY, (v) => { try { useConquest.setState(parse(v)); } catch { /* keep this tab's list */ } });
