/**
 * Changes to the personal library (bookmarks, reading progress, notes, collections). Pure functions that return
 * a new LibraryState, so they are easy to test and never touch guide content.
 */
import { LIBRARY_LIMITS as L, pruneByTime, withLibraryDefaults, type Appreciation, type LibraryState } from '@/lib/library';

type Op = (l: LibraryState) => LibraryState;
const without = <T>(m: Record<string, T>, k: string): Record<string, T> => { const n = { ...m }; delete n[k]; return n; };
const newId = (prefix: string, taken: Record<string, unknown>) => { let id = `${prefix}${Date.now().toString(36)}`; while (id in taken) id += 'x'; return id; };

export const toggleBookmark = (id: string, now = Date.now()): Op => (l) =>
  ({ ...l, bookmarks: l.bookmarks[id] ? without(l.bookmarks, id) : { ...l.bookmarks, [id]: now } });

/** Saves where the reader is. Called at most every few seconds and when a guide closes, never per scroll event. */
export const saveProgress = (id: string, s: number, p: number, version: number, now = Date.now()): Op => (l) => {
  const cur = l.progress[id];
  const next = { ...cur, s: Math.max(0, Math.round(s)), p: Math.max(cur?.done ? cur.p : 0, Math.min(100, Math.round(p))), t: now, v: version };
  return { ...l, progress: pruneByTime({ ...l.progress, [id]: next }, L.progress, (x) => x.t) };
};

export const setDone = (id: string, done: boolean, version: number, now = Date.now()): Op => (l) => {
  if (!done) return { ...l, progress: without(l.progress, id) };
  return { ...l, progress: pruneByTime({ ...l.progress, [id]: { s: l.progress[id]?.s ?? 0, p: 100, t: now, done: true, v: version } }, L.progress, (x) => x.t) };
};

/** Clears reading history (progress and read marks). Bookmarks, notes and collections stay. */
export const clearHistory: Op = (l) => ({ ...l, progress: {} });

export const toggleSection = (id: string, section: number, now = Date.now()): Op => (l) => {
  const k = `${id}#${section}`;
  return { ...l, sections: l.sections[k] ? without(l.sections, k) : pruneByTime({ ...l.sections, [k]: now }, L.sections, (x) => x) };
};

export const toggleAuthor = (authorId: string, now = Date.now()): Op => (l) =>
  ({ ...l, authors: l.authors[authorId] ? without(l.authors, authorId) : { ...l.authors, [authorId]: now } });

const cleanName = (s: string) => s.trim().replace(/\s+/g, ' ').slice(0, L.collectionName);

/** Creates a collection (optionally with a first guide). Returns the state and the new id; null id when full or nameless. */
export function createCollection(l: LibraryState, name: string, firstGuide?: string, now = Date.now()): { lib: LibraryState; id: string | null } {
  const n = cleanName(name);
  if (!n || Object.keys(l.collections).length >= L.collections) return { lib: l, id: null };
  const id = newId('c', l.collections);
  return { lib: { ...l, collections: { ...l.collections, [id]: { name: n, ids: firstGuide ? [firstGuide] : [], t: now } } }, id };
}

export const renameCollection = (cid: string, name: string): Op => (l) => {
  const c = l.collections[cid]; const n = cleanName(name);
  return c && n ? { ...l, collections: { ...l.collections, [cid]: { ...c, name: n } } } : l;
};

export const deleteCollection = (cid: string): Op => (l) => ({ ...l, collections: without(l.collections, cid) });

/** Adds a guide to a collection, or removes it when it is already there. A guide can be in many collections. */
export const toggleInCollection = (cid: string, guideId: string): Op => (l) => {
  const c = l.collections[cid];
  if (!c) return l;
  const ids = c.ids.includes(guideId) ? c.ids.filter((x) => x !== guideId) : [...c.ids, guideId].slice(0, L.collectionSize);
  return { ...l, collections: { ...l.collections, [cid]: { ...c, ids } } };
};

/** Adds or edits a private note. Empty text deletes it. Notes are stored apart from the guide. */
export function saveNote(l: LibraryState, noteId: string | null, g: string, s: number | undefined, text: string, now = Date.now()): { lib: LibraryState; id: string | null } {
  const t = text.trim().slice(0, L.noteText);
  if (!t) return { lib: noteId ? { ...l, notes: without(l.notes, noteId) } : l, id: null };
  const id = noteId && l.notes[noteId] ? noteId : newId('n', l.notes);
  const notes = pruneByTime({ ...l.notes, [id]: { g, ...(s !== undefined ? { s } : {}), text: t, t: now } }, L.notes, (x) => x.t);
  return { lib: { ...l, notes }, id };
}
export const deleteNote = (noteId: string): Op => (l) => ({ ...l, notes: without(l.notes, noteId) });

export const toggleAppreciation = (guideId: string, kind: Appreciation): Op => (l) => {
  const cur = l.thanks[guideId] ?? [];
  const next = cur.includes(kind) ? cur.filter((k) => k !== kind) : [...cur, kind];
  return { ...l, thanks: next.length ? { ...l.thanks, [guideId]: next } : without(l.thanks, guideId) };
};

export const dismissRecommendation = (guideId: string, now = Date.now()): Op => (l) =>
  ({ ...l, dismissed: pruneByTime({ ...l.dismissed, [guideId]: now }, L.dismissed, (x) => x) });
export const restoreRecommendations: Op = (l) => ({ ...l, dismissed: {} });

/** Applies an op to possibly-missing saved data (older profiles have no library yet). */
export const applyOp = (cur: Partial<LibraryState> | undefined, op: Op): LibraryState => op(withLibraryDefaults(cur));
