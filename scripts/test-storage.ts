/**
 * Saved-profile safety, checked with a memory storage in place of the device's:
 *  - a damaged saved profile never leaves the app waiting forever, and is set aside (never overwritten);
 *  - a failed save is reported instead of failing silently;
 *  - a store upgrade also brings the profiles that are not active up to date.
 * Each scenario runs in its own process because the store loads (and reads storage) when it is first imported.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

import { control, mem } from './storage-shim';
import { profileUnreadable, saveDidFail, useAppStore } from '../src/store/useAppStore';

const scenario = process.argv[2];
const tick = (ms = 150) => new Promise((r) => setTimeout(r, ms));
const withTimeout = <T,>(p: Promise<T>, ms: number, what: string) => Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error(`${what}: still waiting after ${ms} ms`)), ms))]);

async function run() {
  if (scenario === 'damaged') {
    await withTimeout(profileUnreadable, 3000, 'a damaged saved profile must let the app open');
    await tick();
    assert.equal(mem.get('frozen-codex-profile-damaged'), 'an earlier damaged copy', 'an earlier damaged copy is not replaced');
    const copies = [...mem.keys()].filter((k) => k.startsWith('frozen-codex-profile-damaged-'));
    assert.equal(copies.length, 1, 'the new damaged profile is kept under its own key');
    assert.ok(mem.get(copies[0]!)!.startsWith('{"state"'), 'the kept copy is the damaged text, untouched');
  } else if (scenario === 'save-fails') {
    await tick(300);
    assert.equal(saveDidFail(), false);
    control.failWrites = true;
    useAppStore.setState({ troopFocus: 'Cavalry' });
    await tick();
    assert.equal(saveDidFail(), true, 'a failed write is reported');
    assert.equal(useAppStore.getState().troopFocus, 'Cavalry', 'the change stays in memory');
    control.failWrites = false;
    useAppStore.setState({ troopFocus: 'Archer' });
    await tick();
    assert.equal(saveDidFail(), false, 'the report clears after the next successful save');
    assert.ok((mem.get('frozen-codex-profile') ?? '').includes('Archer'), 'and the latest state is saved');
  } else if (scenario === 'migrate') {
    await tick(400);
    const st = useAppStore.getState();
    assert.ok(st.homeLayout.hidden.includes('council'), 'the active profile is migrated');
    const other = st.profileData.p2 as { homeLayout: { hidden: string[]; collapsed: string[] }; troopFocus: string };
    assert.ok(other.homeLayout.hidden.includes('council') && other.homeLayout.collapsed.includes('checklist'), 'a profile that is not active is migrated too');
    assert.equal(other.troopFocus, 'Infantry', 'its other data is untouched');
  } else {
    for (const sc of ['damaged', 'save-fails', 'migrate']) {
      execFileSync(process.execPath, [...process.execArgv, __filename, sc], { stdio: 'inherit', timeout: 60_000 });
      console.log(`ok storage: ${sc}`);
    }
    console.log('Storage checks passed: 3 scenarios');
  }
}
run().then(() => { if (scenario) process.exit(0); }).catch((e) => { console.error(e); process.exit(1); });
