import type { GiftCode } from '@/types/game';
import autoCodes from './autoCodes.json';
import autoMeta from './autoCodesMeta.json';

export const GIFT_CODE_URL = 'https://gevents.37games.com/gamecode/index.html?gameId=285';

/** Codes publicly shared by the publisher; status is "unknown" until a user marks it. */
const listedCodes: GiftCode[] = [
  // Community wiki Gift Codes page (puzzlesandchaos.wiki.gg), read 28 Dec 2026. Not redeemed by us.
  { code: 'PNCXMAS26', rewards: 'Expires January 22nd', addedOn: '2026-12-25', status: 'unknown' },
  { code: 'PNCREDEC12', rewards: 'Expires January 8th', addedOn: '2026-12-24', status: 'unknown' },
  { code: 'SNOWJOY', rewards: 'Expires January 8th', addedOn: '2026-12-19', status: 'unknown' },
  { code: 'PNC333', rewards: 'Diamonds, speedups', addedOn: '2024-01-15', status: 'unknown' },
  { code: 'PNC888', rewards: 'Diamonds, resources', addedOn: '2024-02-01', status: 'unknown' },
  { code: 'PNC168', rewards: 'Speedups, stamina', addedOn: '2024-03-10', status: 'unknown' },
  { code: 'PC777', rewards: 'Diamonds', addedOn: '2024-04-01', status: 'unknown' },
  { code: 'PNCGO', rewards: 'Starter resources', addedOn: '2024-04-20', status: 'unknown' },
  { code: 'HAPPY777', rewards: 'Diamonds, recruit tickets', addedOn: '2024-05-05', status: 'unknown' },
  { code: 'R2M6N9', rewards: 'Speedups', addedOn: '2024-06-01', status: 'unknown' },
  { code: 'DC55DV', rewards: 'Discord milestone pack', addedOn: '2024-07-01', status: 'unknown' },
  { code: 'DV60DC', rewards: 'Discord milestone pack', addedOn: '2024-08-01', status: 'unknown' },
  { code: 'HP70DC', rewards: 'Discord milestone pack', addedOn: '2024-09-01', status: 'unknown' },
  { code: 'PS80DC', rewards: 'Discord milestone pack', addedOn: '2024-10-01', status: 'unknown' },
  { code: 'PNC2ndY', rewards: '2nd anniversary pack', addedOn: '2025-01-10', status: 'unknown' },
  { code: 'HP90DC', rewards: 'Discord milestone pack', addedOn: '2025-02-01', status: 'unknown' },
  { code: 'PNC123', rewards: 'Diamonds, speedups', addedOn: '2025-03-01', status: 'unknown' },
];

/** Codes found online by the automatic checker (scripts/check-codes.ts). Never marked working automatically. */
const found: GiftCode[] = (autoCodes as { code: string; rewards: string; addedOn: string; status: string }[])
  .map((c) => ({ code: c.code, rewards: c.rewards, addedOn: c.addedOn, status: c.status === 'expired' ? 'expired' : 'unknown' }));
const expiredOnline = new Set<string>(autoMeta.expiredSeedCodes as string[]);

export const giftCodes: GiftCode[] = [
  ...found,
  ...listedCodes.map((c) => (c.status === 'unknown' && expiredOnline.has(c.code) ? { ...c, status: 'expired' as const } : c)),
];

/** Date the automatic checker last ran ('' = never). */
export const CODES_CHECKED_ON: string = autoMeta.checkedOn;
