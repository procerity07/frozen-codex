import { AppState, Keyboard, Platform } from 'react-native';
import { useEffect, useState } from 'react';
import * as Updates from 'expo-updates';
import { readAppId } from '@/lib/appUpdate';

const web = Platform.OS === 'web';
const CHECK_EVERY_MS = 15 * 60 * 1000;
/** Which version of the app's own files the open page was built from (scripts/web-postbuild.js); gift-code updates don't change it. */
const page = () => (globalThis as { __fcApp?: string }).__fcApp ?? '';

/** Whether the published page is newer than the one that is open. */
async function pageChanged(): Promise<boolean> {
  const mine = page();
  if (!mine) return false;
  // Every address on the site answers with the same page, so the open one works wherever the site is hosted.
  const res = await fetch(window.location.pathname, { cache: 'no-store' });
  const live = readAppId(await res.text());
  return !!live && live !== mine;
}

/**
 * True once a newer version is ready and only needs a restart (app) or a reload (website). The app downloads updates
 * by itself when it starts; this also looks again when someone comes back to it, for people who never close it.
 */
export function useUpdateReady(): boolean {
  const { isUpdatePending } = Updates.useUpdates();
  const [newPage, setNewPage] = useState(false);
  const ready = web ? newPage : isUpdatePending;
  useEffect(() => {
    if (ready || (!web && !Updates.isEnabled)) return;
    let last = Date.now(), alive = true;
    const look = async () => {
      if (Date.now() - last < CHECK_EVERY_MS) return;
      last = Date.now();
      if (web) { const changed = await pageChanged(); if (alive && changed) setNewPage(true); return; }
      if ((await Updates.checkForUpdateAsync()).isAvailable) await Updates.fetchUpdateAsync();
    };
    const run = () => { look().catch(() => undefined); }; // offline: tried again next time
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') run(); });
    const timer = web ? setInterval(run, CHECK_EVERY_MS) : undefined;
    return () => { alive = false; sub.remove(); clearInterval(timer); };
  }, [ready]);
  return ready;
}

/** The app can restart itself, except in a development build. */
export const canRestart = web || Updates.isEnabled;

/** Restarts the app (reloads the page on the website), into the newest version if one has been downloaded. */
export async function restartApp(): Promise<void> {
  // Closing the keyboard finishes the field being typed in; then a moment for the last change to be saved.
  if (web) (document.activeElement as HTMLElement | null)?.blur?.(); else Keyboard.dismiss();
  await new Promise((r) => setTimeout(r, 400));
  if (web) window.location.reload(); else await Updates.reloadAsync();
}
