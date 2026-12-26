/**
 * Website only: keeps several open tabs working together. On Android there is one app, so these do nothing special.
 */
interface Locks { request(name: string, options: { steal?: boolean; signal?: AbortSignal }, fn: () => Promise<unknown>): Promise<unknown> }
const locks = (): Locks | undefined => (typeof document !== 'undefined' ? (globalThis as { navigator?: { locks?: Locks } }).navigator?.locks : undefined);

/** Calls `fn` when another tab changes this saved item (null when it was removed). */
export function onOtherTabChange(key: string, fn: (value: string | null) => void): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  window.addEventListener('storage', (e) => { if (e.key === key) fn(e.newValue); });
}

/** Keeps a job running in one tab: the one last brought to the front. Phones pause background tabs, so the job
 *  is taken over from the old tab instead of waiting for it. `stop` runs in a tab that lost the job. */
export function inFrontTab(name: string, start: (web: boolean) => void, stop: () => void): void {
  const l = locks();
  if (!l) { start(false); return; }
  let mine = false;
  const take = () => {
    if (mine || document.hidden) return;
    mine = true;
    l.request(name, { steal: true }, () => { start(true); return new Promise(() => undefined); }).catch(() => { mine = false; stop(); });
  };
  document.addEventListener('visibilitychange', take);
  take();
}

/** How long to wait for another tab before taking over: longer than a normal sync, so only a paused tab loses. */
const TAKE_OVER_MS = 45_000;

/** Runs `fn` while no other tab is running something under the same name. `lost` is called if another tab took
 *  over because this one was paused. */
export async function oneTabAtATime<T>(name: string, fn: () => Promise<T>, lost: () => void): Promise<T> {
  const l = locks();
  if (!l) return fn();
  let run: Promise<T> | undefined;
  const go = () => { run = fn(); return run; };
  const wait = new AbortController();
  const timer = setTimeout(() => wait.abort(), TAKE_OVER_MS);
  try {
    await l.request(name, { signal: wait.signal }, () => { clearTimeout(timer); return go(); });
  } catch (e) {
    if (!run && wait.signal.aborted) await l.request(name, { steal: true }, go).catch((err) => { if ((err as Error)?.name !== 'AbortError') throw err; lost(); });
    else if ((e as Error)?.name === 'AbortError') lost();
    else throw e;
  } finally { clearTimeout(timer); }
  return run!;
}
