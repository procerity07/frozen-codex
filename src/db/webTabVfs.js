/**
 * Website only, used by the SQLite worker in place of expo-sqlite's own file store (see metro.config.js).
 * A browser lets one tab at a time open the database files, so each open tab uses its own copy: the first tab
 * the normal one, others a numbered copy that is reused later. Where the browser allows no files (some private
 * windows), the copy is kept in memory. It holds game data; progress is saved elsewhere.
 */
import { AccessHandlePoolVFS as Base } from '../../node_modules/expo-sqlite/web/wa-sqlite/AccessHandlePoolVFS.js';
import { MemoryVFS } from '../../node_modules/expo-sqlite/web/wa-sqlite/MemoryVFS.js';

const MAX_TABS = 20;
/** Long enough for a tab that is just being reloaded or closed to let go of the main copy. */
const WAIT_MS = 400;

/** Holds the lock until this tab closes or the returned function is called; null when another tab has it. */
async function hold(name, wait) {
  if (!navigator.locks) return () => undefined;
  return new Promise((resolve) => {
    const stop = new AbortController();
    const timer = wait ? setTimeout(() => stop.abort(), wait) : undefined;
    navigator.locks.request(name, wait ? { signal: stop.signal } : { ifAvailable: true }, (lock) => {
      clearTimeout(timer);
      if (!lock) { resolve(null); return undefined; }
      return new Promise((release) => resolve(release));
    }).catch(() => resolve(null));
  });
}

export class AccessHandlePoolVFS extends Base {
  static async create(name, module) {
    for (let i = 1; i <= MAX_TABS; i++) {
      const folder = i === 1 ? name : `${name}-tab${i}`;
      const release = await hold(`frozen-codex-db-${i}`, i === 1 ? WAIT_MS : 0);
      if (!release) continue;
      const vfs = new AccessHandlePoolVFS(folder, module);
      vfs.name = name; // the name SQLite knows it by; only the folder differs
      vfs.release = release;
      try {
        await vfs.isReady();
        return vfs;
      } catch (e) {
        await vfs.close();
        // Only "another tab has these files" moves on to the next copy; otherwise files can't be used here.
        if (e?.name !== 'NoModificationAllowedError') break;
      }
    }
    return MemoryVFS.create(name, module);
  }

  async close() {
    await super.close();
    this.release?.();
  }
}
