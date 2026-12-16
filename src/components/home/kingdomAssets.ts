import type { KingdomPhase } from '@/lib/kingdom';

/** Shipped Living Kingdom art (1080 × 356). Explicit requires so the bundler includes each file. */
export const KINGDOM_STILLS: Record<KingdomPhase, number> = {
  morning: require('../../../assets/kingdom/morning.webp'),
  afternoon: require('../../../assets/kingdom/afternoon.webp'),
  evening: require('../../../assets/kingdom/evening.webp'),
  night: require('../../../assets/kingdom/night.webp'),
};
export const KINGDOM_VIDEOS: Record<KingdomPhase, number> = {
  morning: require('../../../assets/kingdom/morning.mp4'),
  afternoon: require('../../../assets/kingdom/afternoon.mp4'),
  evening: require('../../../assets/kingdom/evening.mp4'),
  night: require('../../../assets/kingdom/night.mp4'),
};
export const KINGDOM_RATIO = 1080 / 356;
