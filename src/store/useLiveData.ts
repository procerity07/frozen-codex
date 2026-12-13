import { create } from 'zustand';
import { events as seedEvents, giftCodes as seedCodes } from '@/data/seed';
import { listEvents, listGiftCodes } from '@/db/repo';
import type { GameEvent, GiftCode } from '@/types/game';

/**
 * The one current copy of the data that data updates can change (events and gift codes).
 * It starts as the bundled data so screens draw at once, then switches to the on-device database,
 * which holds downloaded updates and codes the user added. Call reloadLiveData() after either changes.
 */
/** `version` goes up each time the database is re-read, so screens that query it directly can load again. */
interface LiveData { events: GameEvent[]; giftCodes: GiftCode[]; loaded: boolean; version: number }
export const useLiveData = create<LiveData>(() => ({ events: seedEvents, giftCodes: seedCodes, loaded: false, version: 0 }));
export const useDataVersion = () => useLiveData((s) => s.version);

let pending: Promise<void> | null = null;
export function reloadLiveData(): Promise<void> {
  pending = Promise.all([listEvents(), listGiftCodes()])
    .then(([events, giftCodes]) => {
      useLiveData.setState((s) => ({ events: events.length ? events : seedEvents, giftCodes, loaded: true, version: s.version + 1 }));
    })
    .catch(() => undefined) // keep the bundled data if the database can't be read
    .finally(() => { pending = null; });
  return pending;
}
let started = false;
const start = () => { if (!started) { started = true; void reloadLiveData(); } };

export const useEvents = () => { start(); return useLiveData((s) => s.events); };
export const useGiftCodes = () => { start(); return useLiveData((s) => s.giftCodes); };
/** For code outside React (notifications etc.). */
export const currentEvents = () => { start(); return useLiveData.getState().events; };
