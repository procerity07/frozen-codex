/**
 * Website only: keeps several open tabs working together. On Android there is one app, so these do nothing special.
 */
interface Locks { request(name: string, fn: () => Promise<unknown>): Promise<unknown> }
const locks = (): Locks | undefined => (typeof document !== 'undefined' ? (globalThis as { navigator?: { locks?: Locks } }).navigator?.locks : undefined);

/** Calls `fn` when another tab changes this saved item (null when it was removed). */
export function onOtherTabChange(key: string, fn: (value: string | null) => void): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  window.addEventListener('storage', (e) => { if (e.key === key) fn(e.newValue); });
}

/** Runs `fn` in one tab at a time: now if no other tab has it, otherwise once that tab is closed. */
export function inOneTab(name: string, fn: (waited: boolean) => void): void {
  const l = locks();
  if (!l) { fn(false); return; }
  l.request(name, () => { fn(true); return new Promise(() => undefined); }).catch(() => undefined);
}

/** Runs `fn` while no other tab is running something under the same name. */
export async function oneTabAtATime<T>(name: string, fn: () => Promise<T>): Promise<T> {
  const l = locks();
  return l ? (await l.request(name, fn)) as T : fn();
}
