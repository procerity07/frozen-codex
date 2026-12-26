/**
 * Anonymous daily count: at most once a UTC day, a device says it was used, as "website" or "app" plus the version.
 * Nothing else is sent. The Settings switch stops it completely. Pure, so scripts/test-usage.ts can check it.
 */
export const utcDay = (now: number) => new Date(now).toISOString().slice(0, 10);

export interface CountInput {
  on: boolean;
  countedDay: string;
  now: number;
  platform: string;
  version: string;
  url: string;
  /** Website address; test copies and local builds are not counted. */
  host?: string;
  dev?: boolean;
  /** Driven by a test tool or crawler. */
  automated?: boolean;
}

const LIVE_HOST = 'frozen-codex.pages.dev';

/** What to send now, or null when nothing should be sent. */
export function countToSend(i: CountInput): { p: 'web' | 'app'; v: string } | null {
  if (!i.on || !i.url || i.dev || i.countedDay === utcDay(i.now)) return null;
  if (i.platform === 'web') return i.host === LIVE_HOST && !i.automated ? { p: 'web', v: i.version } : null;
  return { p: 'app', v: i.version };
}
