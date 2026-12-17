import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { ALL_TOOLS, RENAMED, type Tool } from '@/lib/toolCatalog';

/** Tools opened recently on this device, newest first. Kept on the device only, never synced or backed up. */
const KEY = 'frozen-codex-recent-tools';
interface Recent { label: string; at: number }
interface RecentState { list: Recent[]; note: (path: string) => void; noteLabel: (label: string) => void; remove: (label: string) => void; clear: () => void }

const pathOf = (t: Tool) => String(t.href).split('?')[0]!;

export const useRecentTools = create<RecentState>((set, get) => ({
  list: [],
  remove: (label) => { const list = get().list.filter((r) => r.label !== label); set({ list }); AsyncStorage.setItem(KEY, JSON.stringify(list)).catch(() => undefined); },
  clear: () => { set({ list: [] }); AsyncStorage.setItem(KEY, '[]').catch(() => undefined); },
  /** For tools whose screen is shared (e.g. /progression views), recorded by label. */
  noteLabel: (label) => {
    if (!ALL_TOOLS.some((t) => t.label === label)) return;
    const list = [{ label, at: Date.now() }, ...get().list.filter((r) => r.label !== label)].slice(0, 6);
    set({ list });
    AsyncStorage.setItem(KEY, JSON.stringify(list)).catch(() => undefined);
  },
  note: (path) => {
    if (!path.startsWith('/tools/')) return;
    const tool = ALL_TOOLS.find((t) => pathOf(t) === path && t.label !== 'Search');
    if (!tool) return;
    const list = [{ label: tool.label, at: Date.now() }, ...get().list.filter((r) => r.label !== tool.label)].slice(0, 6);
    set({ list });
    AsyncStorage.setItem(KEY, JSON.stringify(list)).catch(() => undefined);
  },
}));

AsyncStorage.getItem(KEY).then((raw) => {
  try {
    const parsed = (raw ? JSON.parse(raw) : []) as Recent[];
    if (!Array.isArray(parsed)) return;
    const saved = parsed.map((r) => (r && RENAMED[r.label] ? { ...r, label: RENAMED[r.label]! } : r));
    const ok = saved.filter((r) => r && typeof r.label === 'string' && typeof r.at === 'number' && ALL_TOOLS.some((t) => t.label === r.label));
    // Visits recorded while loading come first.
    const cur = useRecentTools.getState().list;
    useRecentTools.setState({ list: [...cur, ...ok.filter((r) => !cur.some((c) => c.label === r.label))].slice(0, 6) });
  } catch { /* start empty */ }
}).catch(() => undefined);

/** "5 minutes ago", "Yesterday"... */
export function ago(at: number, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - at) / 60_000));
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} minute${m === 1 ? '' : 's'} ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'Yesterday' : `${d} days ago`;
}
