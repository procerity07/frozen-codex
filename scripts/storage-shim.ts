/** Test helper: a memory stand-in for the device storage, preloaded for a scenario. Import it before the store. */
export const mem = new Map<string, string>();
export const control = { failWrites: false };
(globalThis as { window?: unknown }).window = { localStorage: {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { if (control.failWrites) throw new Error('QuotaExceededError'); mem.set(k, v); },
  removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear(),
} };
const scenario = process.argv[2];
if (scenario === 'damaged') {
  mem.set('frozen-codex-profile', '{"state":{"profiles":[{"id":"p1","name":"Main'); // cut off mid-write
  mem.set('frozen-codex-profile-damaged', 'an earlier damaged copy');
} else if (scenario === 'migrate') {
  const longLayout = { order: ['council', 'realm', 'checklist'], hidden: [], collapsed: [] };
  mem.set('frozen-codex-profile', JSON.stringify({ version: 3, state: {
    profiles: [{ id: 'p1', name: 'One' }, { id: 'p2', name: 'Two' }], activeProfile: 'p1', homeLayout: longLayout,
    profileData: { p2: { homeLayout: longLayout, troopFocus: 'Infantry' } },
  } }));
}
