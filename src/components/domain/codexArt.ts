/** Static Codex illustrations (assets/codex). Literal requires so Metro bundles each file. Decorative only. */
export const CODEX_PANORAMA = {
  hall: { wide: require('../../../assets/codex/hall-of-legends.webp'), narrow: require('../../../assets/codex/hall-of-legends-mobile.webp') },
  aceLord: { wide: require('../../../assets/codex/ace-lord-week.webp'), narrow: require('../../../assets/codex/ace-lord-week-mobile.webp') },
  armsRace: { wide: require('../../../assets/codex/arms-race-week.webp'), narrow: require('../../../assets/codex/arms-race-week-mobile.webp') },
} as const;
/** Wide files are 1536 × 336, mobile crops 840 × 336. */
export const PANORAMA_RATIO = { wide: 1536 / 336, narrow: 840 / 336 } as const;
export const CODEX_SPOT = {
  warCouncil: require('../../../assets/codex/war-council.webp'),
  myKingdom: require('../../../assets/codex/my-kingdom.webp'),
  buildTheCodex: require('../../../assets/codex/build-the-codex.webp'),
  royalArmoury: require('../../../assets/codex/royal-armoury.webp'),
} as const;
