import type { AppState } from '@/store/useAppStore';

/** Whether the player has told the app their Citadel level. Older saves without the flag count as set only if the level or goal was changed from the starting values. */
export function citadelIsSet(c: AppState['citadel']) {
  return c.levelSet ?? (c.from !== 15 || c.to !== 25);
}
