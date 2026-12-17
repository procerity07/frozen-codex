/** Static art for each castle stage (statically required so Expo and the web bundler include them). */
import type { CastleStageId } from '@/lib/keep/castleStages';

export const CASTLE_ART: Record<CastleStageId, { wide: number; narrow: number }> = {
  settlement: { wide: require('../../../assets/royal-keep/castles/settlement.webp'), narrow: require('../../../assets/royal-keep/castles/mobile/settlement.webp') },
  outpost: { wide: require('../../../assets/royal-keep/castles/outpost.webp'), narrow: require('../../../assets/royal-keep/castles/mobile/outpost.webp') },
  fortress: { wide: require('../../../assets/royal-keep/castles/fortress.webp'), narrow: require('../../../assets/royal-keep/castles/mobile/fortress.webp') },
  stronghold: { wide: require('../../../assets/royal-keep/castles/stronghold.webp'), narrow: require('../../../assets/royal-keep/castles/mobile/stronghold.webp') },
  'royal-city': { wide: require('../../../assets/royal-keep/castles/royal-city.webp'), narrow: require('../../../assets/royal-keep/castles/mobile/royal-city.webp') },
  'grand-capital': { wide: require('../../../assets/royal-keep/castles/grand-capital.webp'), narrow: require('../../../assets/royal-keep/castles/mobile/grand-capital.webp') },
  'ascendant-kingdom': { wide: require('../../../assets/royal-keep/castles/ascendant-kingdom.webp'), narrow: require('../../../assets/royal-keep/castles/mobile/ascendant-kingdom.webp') },
};
/** Wide art is 5:2; the phone crop is 3:2 (taken from x 21–81% of the master). */
export const CASTLE_RATIO = { wide: 1920 / 768, narrow: 900 / 600 };
